import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, extname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const OPTIONAL = new Set(['license', 'compatibility', 'allowed-tools', 'metadata']);
const TEXT = new Set(['.md', '.txt', '.json', '.yaml', '.yml', '.toml', '.csv', '.js', '.mjs', '.cjs', '.ts', '.py', '.sh', '.ps1', '.html', '.css', '.svg']);
const ASSET = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.pdf', '.woff', '.woff2']);
const RESOURCE = new Set(['agents', 'references', 'examples', 'scripts', 'assets']);
const SECRET = /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----|\bgh[pousr]_[A-Za-z0-9]{30,}\b|\bgithub_pat_[A-Za-z0-9_]{35,}\b|\bAKIA[A-Z0-9]{16}\b|\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}\b/;
const FILE_LIMIT = 1024 * 1024;
const SKILL_LIMIT = 64 * 1024;
const BODY_PLACEHOLDER = /\[(?:TODO|INSERT|REPLACE|COMPLETE)\s*:[^\]\r\n]+\]/i;

// Only messages created by this module may appear in diagnostics. Native
// exceptions may embed input fragments or absolute paths.
class CatalogValidationError extends Error {}

function safeIssue(issue, fallback) {
  return issue instanceof CatalogValidationError ? issue.message : fallback;
}

function scalar(value) {
  const trimmed = value.trim();
  if (trimmed.startsWith('"')) {
    let result;
    try { result = JSON.parse(trimmed); } catch {
      throw new CatalogValidationError('invalid double-quoted scalar');
    }
    if (typeof result !== 'string') throw new CatalogValidationError('expected a string scalar');
    return result;
  }
  if (trimmed.startsWith("'")) {
    if (!/^'(?:[^']|'')*'$/.test(trimmed)) throw new CatalogValidationError('invalid quoted scalar');
    return trimmed.slice(1, -1).replace(/''/g, "'");
  }
  if (!trimmed || /^[,\[\]{}#&*!|>%@\x60]/.test(trimmed) || /^[-?:](?:\s|$)/.test(trimmed) ||
      /(^|\s)#|:(?:\s|$)/.test(trimmed) || /^(?:true|false|null|~|[+-]?\d+(?:\.\d+)?)$/i.test(trimmed)) {
    throw new CatalogValidationError('expected a plain string or quoted scalar');
  }
  return trimmed;
}

function metadata(lines) {
  const result = Object.create(null);
  let index = 0;
  while (index < lines.length) {
    const line = lines[index++];
    if (!line.trim() || /^\s*#/.test(line)) continue;
    const match = /^([a-z][a-z-]*):[ ]*(.*)$/.exec(line);
    if (!match) throw new CatalogValidationError('invalid top-level metadata syntax');
    const [, key, value] = match;
    if (key !== 'name' && key !== 'description' && !OPTIONAL.has(key)) throw new CatalogValidationError('unknown metadata key');
    if (Object.hasOwn(result, key)) throw new CatalogValidationError('duplicate metadata key');
    if (key === 'metadata') {
      if (value.trim()) throw new CatalogValidationError('metadata must be an indented simple mapping');
      const map = Object.create(null);
      while (index < lines.length && /^ +/.test(lines[index])) {
        const item = /^ {2}([A-Za-z0-9_-]+): *(.*)$/.exec(lines[index++]);
        if (!item || Object.hasOwn(map, item[1])) throw new CatalogValidationError('invalid metadata mapping');
        map[item[1]] = scalar(item[2]);
      }
      if (!Object.keys(map).length) throw new CatalogValidationError('empty metadata mapping');
      result[key] = map;
    } else if (/^[>|][+-]?$/.test(value.trim())) {
      if (key === 'name') throw new CatalogValidationError('name must be a one-line scalar');
      const block = [];
      while (index < lines.length && (/^ {2}/.test(lines[index]) || !lines[index].trim())) {
        block.push(lines[index++].replace(/^ {2}/, ''));
      }
      if (!block.length) throw new CatalogValidationError('empty multiline scalar');
      result[key] = block.join(value.trim()[0] === '>' ? ' ' : '\n').trim();
    } else {
      result[key] = scalar(value);
    }
  }
  return result;
}

function parseSkill(source) {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  if (lines[0] !== '---') throw new CatalogValidationError('missing YAML frontmatter');
  const closing = lines.indexOf('---', 1);
  if (closing < 0) throw new CatalogValidationError('unclosed YAML frontmatter');
  const fields = metadata(lines.slice(1, closing));
  if (typeof fields.name !== 'string' || !NAME.test(fields.name) || fields.name.length > 64) {
    throw new CatalogValidationError('name must be lowercase, hyphenated and at most 64 characters');
  }
  if (typeof fields.description !== 'string' || !fields.description.trim() || fields.description.length > 1024) {
    throw new CatalogValidationError('description must contain 1–1024 characters');
  }
  if (typeof fields.compatibility === 'string' && fields.compatibility.length > 500) {
    throw new CatalogValidationError('compatibility must contain no more than 500 characters');
  }
  const body = lines.slice(closing + 1).join('\n');
  if (!body.trim()) throw new CatalogValidationError('missing skill instructions');
  if (BODY_PLACEHOLDER.test(source)) throw new CatalogValidationError('unfinished scaffold placeholder');
  return { fields, body };
}

function assertInside(root, pathname) {
  const subpath = relative(root, pathname);
  return subpath !== '..' && !subpath.startsWith('..' + sep) && !isAbsolute(subpath);
}

function withoutCode(markdown, { skipIndented = true, stripInline = true } = {}) {
  let fence;
  let blockBoundary = true;
  let possibleList = false;
  let indentedCode = false;
  let plainParagraph = false;
  return markdown.split('\n').map(line => {
    const marker = /^ {0,3}(~{3,}|[\x60]{3,})(.*)$/.exec(line);
    if (fence) {
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length &&
          /^[ \t\r]*$/.test(marker[2])) {
        fence = undefined;
        blockBoundary = true;
        plainParagraph = false;
      }
      return '';
    }
    if (marker && (marker[1][0] !== '\x60' || !marker[2].includes('\x60'))) {
      fence = marker[1];
      indentedCode = false;
      plainParagraph = false;
      return '';
    }
    if (!line.trim()) {
      blockBoundary = true;
      plainParagraph = false;
      return '';
    }
    if (skipIndented) {
      // Four leading spaces can be continuation text in a paragraph or a
      // list item, not necessarily a code block. Only omit standalone
      // indented code that starts at a known block boundary outside a
      // possible list; retain ambiguous lines for conservative link checks.
      const indented = /^(?: {4}|\t)/.test(line);
      if (indented && (indentedCode || (blockBoundary && !possibleList))) {
        indentedCode = true;
        blockBoundary = false;
        plainParagraph = false;
        return '';
      }
      indentedCode = false;
      // A top-level thematic break or a setext underline immediately after
      // plain paragraph text closes that block. Do not infer these boundaries
      // in a possible list, where indentation has container-relative meaning.
      const thematicBreak = /^ {0,3}(?:\*(?:[ \t]*\*){2,}|-(?:[ \t]*-){2,}|_(?:[ \t]*_){2,})[ \t\r]*$/.test(line);
      const setextHeading = plainParagraph && /^ {0,3}(?:=+|-+)[ \t\r]*$/.test(line);
      if (!possibleList && (thematicBreak || setextHeading)) {
        blockBoundary = true;
        plainParagraph = false;
        return line;
      }
      if (/^ {0,3}(?:[-+*]|\d{1,9}[.)])(?:[ \t]+|$)/.test(line)) possibleList = true;
      else if (blockBoundary && /^\S/.test(line)) possibleList = false;
      blockBoundary = !possibleList && /^ {0,3}#{1,6}(?:[ \t]|$)/.test(line);
      plainParagraph = !possibleList && !blockBoundary && /^ {0,3}[^ \t#><]/.test(line);
    }
    return stripInline ? line.replace(/\x60[^\x60\n]*\x60/g, '') : line;
  }).join('\n');
}

function checkLinks(source, file, skillRoot, error) {
  // Keep potentially nested/indented definitions visible. Literal examples of
  // reference definitions must use fenced code, since we do not parse containers.
  const outsideFences = withoutCode(source, { skipIndented: false, stripInline: false });
  if (/^[ \t]*(?:(?:>[ \t]*|(?:[-+*]|\d{1,9}[.)])[ \t]+))*\[(?:\\.|[^\]\\])+\]:/m.test(outsideFences)) {
    error(file, 'reference-style link definitions are unsupported; use inline links');
  }
  for (const match of withoutCode(source).matchAll(/\]\(\s*(?:<([^>\n]+)>|([^\s)]+))(?:\s+["'][^"'\n]*["'])?\s*\)/g)) {
    let target = match[1] ?? match[2];
    if (!target || target.startsWith('#') || /^https?:\/\//i.test(target) || /^mailto:/i.test(target)) continue;
    try {
      // A fragment or query is not part of a local file path.
      target = decodeURIComponent(target.split(/[?#]/, 1)[0]);
      if (!target || target.includes('\\') || /[\u0000-\u001f]/.test(target) ||
          /^[a-z][a-z0-9+.-]*:/i.test(target) || isAbsolute(target) || target.startsWith('/')) {
        error(file, 'unsafe local resource link'); continue;
      }
      const linked = resolve(dirname(file), target);
      if (!assertInside(skillRoot, linked)) { error(file, 'local link escapes skill directory'); continue; }
      const rel = relative(skillRoot, linked);
      let cursor = skillRoot;
      for (const segment of rel.split(sep).filter(Boolean)) {
        cursor = resolve(cursor, segment);
        if (lstatSync(cursor).isSymbolicLink()) throw new CatalogValidationError('symbolic link');
      }
    } catch {
      error(file, 'invalid or missing local resource link');
    }
  }
}

function readText(file, limit) {
  const stat = lstatSync(file);
  if (!stat.isFile() || stat.size > limit) throw new CatalogValidationError('nonregular or oversized file');
  const contents = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(file));
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(contents)) throw new CatalogValidationError('control character in text');
  return contents;
}

// Use ordinal locators instead of arbitrary filenames. Even a syntactically
// valid name can contain a token or personal information. Only constant,
// recognized resource names may be emitted. Ordinals are 1-based in sorted
// directory order and permit locating an entry without exposing its name.
function inspectDirectory(directory, skillRoot, locator, error) {
  for (const [index, name] of readdirSync(directory).sort().entries()) {
    const entry = `${locator} / entry #${index + 1}`;
    const where = directory === skillRoot && (name === 'SKILL.md' || RESOURCE.has(name))
      ? `${entry} (${name})` : entry;
    const file = resolve(directory, name);
    const lower = name.toLowerCase();
    const stat = lstatSync(file);
    if (stat.isSymbolicLink()) { error(where, 'symbolic links are not allowed'); continue; }
    if (name.startsWith('.') || /\.(?:pem|key|pfx|p12|sqlite|db)$/i.test(name) ||
        /^(?:credentials?|secrets?|id_rsa|id_ed25519)(?:\.[^.]+)?$/i.test(name)) {
      error(where, 'credential-like or hidden path is not allowed'); continue;
    }
    if (stat.isDirectory()) {
      if (directory === skillRoot && !RESOURCE.has(name)) {
        error(where, 'unsupported skill resource directory'); continue;
      }
      inspectDirectory(file, skillRoot, where, error);
      continue;
    }
    if (!stat.isFile() || stat.size > FILE_LIMIT) { error(where, 'unsupported or oversized file'); continue; }
    if (directory === skillRoot && name !== 'SKILL.md') {
      error(where, 'skill root must contain only SKILL.md and resource directories'); continue;
    }
    const ext = extname(lower);
    if (ASSET.has(ext) && relative(skillRoot, file).split(sep)[0] === 'assets') continue;
    if (!TEXT.has(ext)) { error(where, 'unsupported text resource format'); continue; }
    try {
      const contents = readText(file, name === 'SKILL.md' ? SKILL_LIMIT : FILE_LIMIT);
      if (SECRET.test(contents)) error(where, 'possible credential material');
      if (ext === '.md') checkLinks(contents, file, skillRoot, (_file, message) => error(where, message));
    } catch (issue) {
      error(where, 'invalid text resource: ' + safeIssue(issue, 'could not safely read or decode text'));
    }
  }
}

export function validateCatalog(catalogRoot) {
  const errors = [];
  let skillCount = 0;
  const error = (locator, message) => errors.push(locator + ': ' + message);
  try {
    if (typeof catalogRoot !== 'string' || !catalogRoot) throw new CatalogValidationError('catalog path must be a nonempty string');
    const root = resolve(catalogRoot);
    const stat = lstatSync(root);
    if (!stat.isDirectory() || stat.isSymbolicLink()) throw new CatalogValidationError('root must be a real directory');
    for (const [index, name] of readdirSync(root).sort().entries()) {
      const locator = `catalog entry #${index + 1}`;
      const skillRoot = resolve(root, name);
      try {
        const item = lstatSync(skillRoot);
        if (item.isSymbolicLink() || !item.isDirectory() || !NAME.test(name) || name.length > 64) {
          error(locator, 'invalid skill directory');
          continue;
        }
        skillCount++;
        const skillFile = resolve(skillRoot, 'SKILL.md');
        const stat = lstatSync(skillFile);
        if (stat.isSymbolicLink() || !stat.isFile()) throw new CatalogValidationError('SKILL.md must be a regular file');
        const { fields } = parseSkill(readText(skillFile, SKILL_LIMIT));
        if (fields.name !== name) error(`${locator} / SKILL.md`, 'metadata name does not match directory');
        inspectDirectory(skillRoot, skillRoot, locator, error);
      } catch (issue) {
        error(locator, issue?.code === 'ENOENT' ? 'missing SKILL.md or resource' : safeIssue(issue, 'could not safely inspect skill directory or resources'));
      }
    }
    if (!skillCount) error('catalog', 'catalog must contain at least one skill');
  } catch (issue) {
    error('catalog', issue?.code === 'ENOENT' ? 'missing catalog directory' : safeIssue(issue, 'could not safely inspect catalog directory'));
  }
  return { skillCount, errors };
}

const invokedDirectly = process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;
if (invokedDirectly) {
  const root = process.argv[2] ?? fileURLToPath(new URL('../skills/', import.meta.url));
  const { errors, skillCount } = validateCatalog(root);
  if (errors.length) {
    for (const error of errors) console.error(error);
    console.error('Validation failed (' + errors.length + ' errors, ' + skillCount + ' skill directories).');
    process.exitCode = 1;
  } else {
    console.log('Validated ' + skillCount + ' skill(s). Structural check only.');
  }
}
