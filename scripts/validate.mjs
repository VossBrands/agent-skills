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

function scalar(value) {
  const trimmed = value.trim();
  if (trimmed.startsWith('"')) {
    const result = JSON.parse(trimmed);
    if (typeof result !== 'string') throw new Error('expected a string scalar');
    return result;
  }
  if (trimmed.startsWith("'")) {
    if (!/^'(?:[^']|'')*'$/.test(trimmed)) throw new Error('invalid quoted scalar');
    return trimmed.slice(1, -1).replace(/''/g, "'");
  }
  if (!trimmed || /^[,\[\]{}#&*!|>%@\x60]/.test(trimmed) || /^[-?:](?:\s|$)/.test(trimmed) ||
      /(^|\s)#|:(?:\s|$)/.test(trimmed) || /^(?:true|false|null|~|[+-]?\d+(?:\.\d+)?)$/i.test(trimmed)) {
    throw new Error('expected a plain string or quoted scalar');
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
    if (!match) throw new Error('invalid top-level metadata syntax');
    const [, key, value] = match;
    if (key !== 'name' && key !== 'description' && !OPTIONAL.has(key)) throw new Error('unknown metadata key');
    if (Object.hasOwn(result, key)) throw new Error('duplicate metadata key');
    if (key === 'metadata') {
      if (value.trim()) throw new Error('metadata must be an indented simple mapping');
      const map = Object.create(null);
      while (index < lines.length && /^ +/.test(lines[index])) {
        const item = /^ {2}([A-Za-z0-9_-]+): *(.*)$/.exec(lines[index++]);
        if (!item || Object.hasOwn(map, item[1])) throw new Error('invalid metadata mapping');
        map[item[1]] = scalar(item[2]);
      }
      if (!Object.keys(map).length) throw new Error('empty metadata mapping');
      result[key] = map;
    } else if (/^[>|][+-]?$/.test(value.trim())) {
      if (key === 'name') throw new Error('name must be a one-line scalar');
      const block = [];
      while (index < lines.length && (/^ {2}/.test(lines[index]) || !lines[index].trim())) {
        block.push(lines[index++].replace(/^ {2}/, ''));
      }
      if (!block.length) throw new Error('empty multiline scalar');
      result[key] = block.join(value.trim()[0] === '>' ? ' ' : '\n').trim();
    } else {
      result[key] = scalar(value);
    }
  }
  return result;
}

function parseSkill(source) {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  if (lines[0] !== '---') throw new Error('missing YAML frontmatter');
  const closing = lines.indexOf('---', 1);
  if (closing < 0) throw new Error('unclosed YAML frontmatter');
  const fields = metadata(lines.slice(1, closing));
  if (typeof fields.name !== 'string' || !NAME.test(fields.name) || fields.name.length > 64) {
    throw new Error('name must be lowercase, hyphenated and at most 64 characters');
  }
  if (typeof fields.description !== 'string' || !fields.description.trim() || fields.description.length > 1024) {
    throw new Error('description must contain 1–1024 characters');
  }
  if (typeof fields.compatibility === 'string' && fields.compatibility.length > 500) {
    throw new Error('compatibility must contain no more than 500 characters');
  }
  const body = lines.slice(closing + 1).join('\n');
  if (!body.trim()) throw new Error('missing skill instructions');
  if (BODY_PLACEHOLDER.test(source)) throw new Error('unfinished scaffold placeholder');
  return { fields, body };
}

function assertInside(root, pathname) {
  const subpath = relative(root, pathname);
  return subpath !== '..' && !subpath.startsWith('..' + sep) && !isAbsolute(subpath);
}

function withoutCode(markdown, { skipIndented = true, stripInline = true } = {}) {
  let fence;
  return markdown.split('\n').map(line => {
    const marker = /^ {0,3}(~{3,}|[\x60]{3,})(.*)$/.exec(line);
    if (fence) {
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length &&
          /^[ \t\r]*$/.test(marker[2])) fence = undefined;
      return '';
    }
    if (marker && (marker[1][0] !== '\x60' || !marker[2].includes('\x60'))) {
      fence = marker[1];
      return '';
    }
    if (skipIndented && /^(?: {4}|\t)/.test(line)) return '';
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
        if (lstatSync(cursor).isSymbolicLink()) throw new Error('symbolic link');
      }
    } catch {
      error(file, 'invalid or missing local resource link');
    }
  }
}

function readText(file, limit) {
  const stat = lstatSync(file);
  if (!stat.isFile() || stat.size > limit) throw new Error('nonregular or oversized file');
  const contents = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(file));
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(contents)) throw new Error('control character in text');
  return contents;
}

function inspectDirectory(directory, skillRoot, error) {
  for (const name of readdirSync(directory).sort()) {
    const file = resolve(directory, name);
    const lower = name.toLowerCase();
    const stat = lstatSync(file);
    if (stat.isSymbolicLink()) { error(file, 'symbolic links are not allowed'); continue; }
    if (name.startsWith('.') || /\.(?:pem|key|pfx|p12|sqlite|db)$/i.test(name) ||
        /^(?:credentials?|secrets?|id_rsa|id_ed25519)(?:\.[^.]+)?$/i.test(name)) {
      error(file, 'credential-like or hidden path is not allowed'); continue;
    }
    if (stat.isDirectory()) {
      if (directory === skillRoot && !RESOURCE.has(name)) {
        error(file, 'unsupported skill resource directory'); continue;
      }
      inspectDirectory(file, skillRoot, error);
      continue;
    }
    if (!stat.isFile() || stat.size > FILE_LIMIT) { error(file, 'unsupported or oversized file'); continue; }
    if (directory === skillRoot && name !== 'SKILL.md') {
      error(file, 'skill root must contain only SKILL.md and resource directories'); continue;
    }
    const ext = extname(lower);
    if (ASSET.has(ext) && relative(skillRoot, file).split(sep)[0] === 'assets') continue;
    if (!TEXT.has(ext)) { error(file, 'unsupported text resource format'); continue; }
    try {
      const contents = readText(file, name === 'SKILL.md' ? SKILL_LIMIT : FILE_LIMIT);
      if (SECRET.test(contents)) error(file, 'possible credential material');
      if (ext === '.md') checkLinks(contents, file, skillRoot, error);
    } catch (issue) {
      error(file, 'invalid text resource: ' + issue.message);
    }
  }
}

export function validateCatalog(catalogRoot) {
  const root = resolve(catalogRoot);
  const errors = [];
  let skillCount = 0;
  const error = (file, message) => errors.push((relative(root, file) || '.') + ': ' + message);
  try {
    const stat = lstatSync(root);
    if (!stat.isDirectory() || stat.isSymbolicLink()) throw new Error('root must be a real directory');
    for (const name of readdirSync(root).sort()) {
      const skillRoot = resolve(root, name);
      try {
        const item = lstatSync(skillRoot);
        if (item.isSymbolicLink() || !item.isDirectory() || !NAME.test(name) || name.length > 64) {
          error(skillRoot, 'invalid skill directory');
          continue;
        }
        skillCount++;
        const skillFile = resolve(skillRoot, 'SKILL.md');
        const stat = lstatSync(skillFile);
        if (stat.isSymbolicLink() || !stat.isFile()) throw new Error('SKILL.md must be a regular file');
        const { fields } = parseSkill(readText(skillFile, SKILL_LIMIT));
        if (fields.name !== name) error(skillFile, 'metadata name does not match directory');
        inspectDirectory(skillRoot, skillRoot, error);
      } catch (issue) {
        error(skillRoot, issue.code === 'ENOENT' ? 'missing SKILL.md or resource' : issue.message);
      }
    }
    if (!skillCount) error(root, 'catalog must contain at least one skill');
  } catch (issue) {
    error(root, issue.code === 'ENOENT' ? 'missing catalog directory' : issue.message);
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
