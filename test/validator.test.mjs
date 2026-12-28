import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { validateCatalog } from '../scripts/validate.mjs';

const valid = '---\nname: useful-skill\ndescription: Review a small code change when asked.\n---\n# Workflow\nInspect the authorized change and report evidence.\n';

function fixture(t, content = valid) {
  const root = mkdtempSync(join(tmpdir(), 'voss-skill-validator-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const folder = join(root, 'useful-skill');
  mkdirSync(folder);
  writeFileSync(join(folder, 'SKILL.md'), content);
  return { root, folder };
}

function fails(root, pattern) {
  const result = validateCatalog(root);
  assert.ok(result.errors.some(error => pattern.test(error)), result.errors.join('\n'));
}

test('accepts valid standalone skill', t => {
  const { root } = fixture(t);
  assert.deepEqual(validateCatalog(root), { skillCount: 1, errors: [] });
});

test('accepts quoted, folded and simple optional metadata fields', t => {
  const { root } = fixture(t, '---\nname: "useful-skill"\ndescription: >-\n  Review changes in context:\n  use evidence and prioritize scope.\ncompatibility: "Node 22 or later"\nmetadata:\n  owner: Voss Labs\n---\n# Workflow\nRead the diff.\n');
  assert.deepEqual(validateCatalog(root).errors, []);
});

test('rejects missing, empty and unclosed frontmatter', t => {
  const { root, folder } = fixture(t, '# No metadata\nInstructions\n');
  fails(root, /missing YAML/);
  writeFileSync(join(folder, 'SKILL.md'), '---\nname: useful-skill\n');
  fails(root, /unclosed YAML/);
  writeFileSync(join(folder, 'SKILL.md'), '---\nname: useful-skill\ndescription: ""\n---\nInstructions\n');
  fails(root, /description must/);
});

test('rejects duplicate metadata and directory-name mismatches', t => {
  const { root, folder } = fixture(t, valid.replace('description:', 'name: another\ndescription:'));
  fails(root, /duplicate metadata/);
  writeFileSync(join(folder, 'SKILL.md'), valid.replace('name: useful-skill', 'name: another'));
  fails(root, /does not match/);
});

test('rejects path-like or malformed skill names', t => {
  const { root } = fixture(t, valid.replace('name: useful-skill', 'name: ../useful'));
  fails(root, /name must/);
});

test('rejects missing instructions, excessive descriptions and placeholders', t => {
  const { root, folder } = fixture(t, valid.split('---\n# Workflow')[0] + '---\n');
  fails(root, /missing skill instructions/);
  writeFileSync(join(folder, 'SKILL.md'), valid.replace('Review a small code change when asked.', 'x'.repeat(1025)));
  fails(root, /description must/);
  writeFileSync(join(folder, 'SKILL.md'), valid + '[TODO: add workflow]\n');
  fails(root, /unfinished scaffold/);
});

test('accepts local links, external HTTPS links and code examples without reading external URLs', t => {
  const { root, folder } = fixture(t, valid + '[Guide](references/guide.md#usage)\n[External](https://example.invalid/unreachable)\n~~~md\n[Example](missing.md)\n~~~\n');
  mkdirSync(join(folder, 'references'));
  writeFileSync(join(folder, 'references', 'guide.md'), '# Usage\n');
  assert.deepEqual(validateCatalog(root).errors, []);
});

test('rejects missing links, escapes and unsafe resource protocols', t => {
  const { root, folder } = fixture(t, valid + '[Missing](references/no.md)\n[Escape](../outside.md)\n[Encoded](%2e%2e/outside.md)\n[Unsafe](javascript:alert)\n');
  const errors = validateCatalog(root).errors;
  assert.ok(errors.some(error => /missing local/.test(error)));
  assert.equal(errors.filter(error => /escapes skill/.test(error)).length, 2);
  assert.ok(errors.some(error => /unsafe local/.test(error)));
  writeFileSync(join(folder, 'SKILL.md'), valid + '[Absolute](/etc/passwd)\n');
  fails(root, /unsafe local/);
});

test('checks links in indented paragraph and nested list continuations', t => {
  const { root, folder } = fixture(t);
  const cases = [
    ['- Step one\n  - Step two\n    [Missing](references/nonexistent.md)', /missing local resource/],
    ['- Step one\n  - Step two\n    [Escape](../outside.md)', /escapes skill/],
    ['- Step one\n  - Step two\n\n    [Encoded](%2e%2e/outside.md)', /escapes skill/],
    ['1. Step one\n   1. Step two\n      [Missing](references/nonexistent.md)', /missing local resource/],
    ['- Step one\n  - Step two\n\t[Missing](references/nonexistent.md)', /missing local resource/],
    ['Paragraph continues below.\n    [Missing](references/nonexistent.md)', /missing local resource/],
    ['**\n    [Missing](references/nonexistent.md)', /missing local resource/],
    ['Example\n=== text\n    [Missing](references/nonexistent.md)', /missing local resource/],
    ['=======\n    [Missing](references/nonexistent.md)', /missing local resource/],
    ['- Step one\n  ***\n    [Missing](references/nonexistent.md)', /missing local resource/],
    ['- Step one\n  Example\n  =======\n    [Missing](references/nonexistent.md)', /missing local resource/],
  ];
  for (const [body, expected] of cases) {
    writeFileSync(join(folder, 'SKILL.md'), valid + '\n' + body + '\n');
    fails(root, expected);
  }
});

test('accepts resolved nested links and skips unambiguous code examples', t => {
  const { root, folder } = fixture(t);
  mkdirSync(join(folder, 'references'));
  writeFileSync(join(folder, 'references', 'guide.md'), '# Guide\n');
  for (const body of [
    '- Step one\n  - Step two\n    [Guide](references/guide.md)',
    '- Step one\n  - Step two\n\n    [Guide](references/guide.md)',
    'Standalone code example:\n\n    [Example](missing.md)\n    [Another](../outside.md)\n\n    [Third](missing.md)',
    '~~~md\n[Example](missing.md)\n~~~',
    '# Code example\n    [Example](missing.md)',
    '***\n    [Example](missing.md)',
    '* * *\n    [Example](missing.md)',
    '___\n    [Example](missing.md)',
    'Example\n=======\n    [Example](missing.md)',
    'Example\n-\n    [Example](missing.md)',
    '- Step one\n  - Step two\n    [Guide](references/guide.md)\n\nSeparate paragraph.\n\n    [Example](missing.md)'
  ]) {
    writeFileSync(join(folder, 'SKILL.md'), valid + '\n' + body + '\n');
    assert.deepEqual(validateCatalog(root).errors, []);
  }
});

test('rejects YAML-invalid plain scalars with a trailing colon or leading backtick', t => {
  const { root, folder } = fixture(t);
  const description = 'Review a small code change when asked.';
  for (const invalid of ['Review:', '\x60review a change']) {
    writeFileSync(join(folder, 'SKILL.md'), valid.replace(description, invalid));
    fails(root, /plain string or quoted scalar/);
  }
  for (const quoted of ['"Review:"', '"\x60review a change"']) {
    writeFileSync(join(folder, 'SKILL.md'), valid.replace(description, quoted));
    assert.deepEqual(validateCatalog(root).errors, []);
  }
});

test('rejects reference-style link definitions outside fenced examples', t => {
  const { root, folder } = fixture(t);
  for (const definition of [
    '[Missing][guide]\n\n[guide]: references/nonexistent.md',
    '[Escape][guide]\n\n[guide]: ../outside.md',
    '> [guide]: ../outside.md',
    '    [guide]: references/nonexistent.md',
    '[two\nlines]: ../outside.md',
    '[\x60guide\x60]: ../outside.md'
  ]) {
    writeFileSync(join(folder, 'SKILL.md'), valid + '\n' + definition + '\n');
    fails(root, /reference-style link definitions/);
  }
  writeFileSync(join(folder, 'SKILL.md'), valid + '\n~~~md\n[guide]: ../outside.md\n~~~\n');
  assert.deepEqual(validateCatalog(root).errors, []);
});

test('a fence with trailing content cannot close and conceal a subsequent missing link', t => {
  const { root, folder } = fixture(t, valid + '\n~~~md\n~~~not-a-closer\n~~~\n[Missing](references/nonexistent.md)\n');
  fails(root, /missing local resource/);
  writeFileSync(join(folder, 'SKILL.md'), valid + '\n~~~md\n[Example](missing.md)\n~~~~   \n[External](https://example.invalid/unreachable)\n');
  assert.deepEqual(validateCatalog(root).errors, []);
});

test('rejects credential-like paths and detects possible credentials without printing them', t => {
  const { root, folder } = fixture(t);
  mkdirSync(join(folder, 'references'));
  writeFileSync(join(folder, 'references', '.env'), 'example');
  fails(root, /credential-like/);
  const token = 'ghp_' + 'A'.repeat(36);
  writeFileSync(join(folder, 'references', 'guide.md'), token);
  const errors = validateCatalog(root).errors;
  assert.ok(errors.some(error => /possible credential/.test(error)));
  assert.ok(errors.every(error => !error.includes(token)));
});

test('rejects symbolic links without following them', t => {
  const { root, folder } = fixture(t);
  const references = join(folder, 'references');
  mkdirSync(references);
  try {
    symlinkSync(join(folder, 'SKILL.md'), join(references, 'linked.md'));
  } catch (error) {
    if (error.code === 'EPERM' || error.code === 'EACCES' || error.code === 'ENOSYS') {
      t.skip('symbolic links unavailable on this host'); return;
    }
    throw error;
  }
  fails(root, /symbolic links/);
});

test('rejects unsupported resource folders and invalid UTF-8', t => {
  const { root, folder } = fixture(t);
  mkdirSync(join(folder, 'unexpected'));
  mkdirSync(join(folder, 'references'));
  writeFileSync(join(folder, 'references', 'bad.md'), Buffer.from([0xff, 0xfe]));
  fails(root, /unsupported skill resource directory/);
  fails(root, /invalid text resource/);
});

test('rejects a missing catalog or empty catalog', t => {
  const root = mkdtempSync(join(tmpdir(), 'voss-skill-empty-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  fails(root, /at least one skill/);
  fails(join(root, 'missing'), /missing catalog/);
});


test('malformed quoted scalars never print the original input or parser exception', t => {
  const sensitive = 'synthetic-confidential-value';
  const { root, folder } = fixture(t, valid.replace('Review a small code change when asked.', `"${sensitive}`));
  const expected = 'catalog entry #1: invalid double-quoted scalar';
  assert.deepEqual(validateCatalog(root).errors, [expected]);
  writeFileSync(join(folder, 'SKILL.md'), valid.replace('Review a small code change when asked.', `"${sensitive}" unexpected`));
  assert.deepEqual(validateCatalog(root).errors, [expected]);
});

test('diagnostic paths use sorted ordinals even for valid-looking arbitrary names', t => {
  const { root, folder } = fixture(t);
  const sensitive = 'synthetic-private-folder';
  mkdirSync(join(root, sensitive));
  const references = join(folder, 'references');
  mkdirSync(references);
  writeFileSync(join(references, 'synthetic-private-filename.zzz'), 'fixture');
  const errors = validateCatalog(root).errors;
  assert.deepEqual(errors, [
    'catalog entry #1: missing SKILL.md or resource',
    'catalog entry #2 / entry #2 (references) / entry #1: unsupported text resource format'
  ]);
  assert.ok(errors.every(error => !error.includes('synthetic-private') && !error.includes(root)));
});

test('native failures and malformed paths use fixed diagnostics', t => {
  const { root } = fixture(t);
  assert.deepEqual(validateCatalog(join(root, 'synthetic-private-missing-path')).errors, ['catalog: missing catalog directory']);
  assert.deepEqual(validateCatalog(root + '\0synthetic-private-path').errors, ['catalog: could not safely inspect catalog directory']);
  assert.deepEqual(validateCatalog(undefined).errors, ['catalog: catalog path must be a nonempty string']);
});

test('CLI never echoes malformed content or filenames to stdout or stderr', t => {
  const { root, folder } = fixture(t);
  const references = join(folder, 'references');
  mkdirSync(references);
  const name = process.platform === 'win32'
    ? 'synthetic-private-name.zzz'
    : 'synthetic-private-name\n\u001b[31m\u202e##[error].zzz';
  writeFileSync(join(references, name), 'fixture');
  const cli = fileURLToPath(new URL('../scripts/validate.mjs', import.meta.url));
  const run = () => spawnSync(process.execPath, [cli, root], { encoding: 'utf8' });
  const failure = run();
  assert.equal(failure.status, 1);
  assert.equal(failure.stdout, '');
  assert.match(failure.stderr, /^catalog entry #1 \/ entry #2 \(references\) \/ entry #1: unsupported text resource format\r?\nValidation failed \(1 errors, 1 skill directories\)\.\r?\n$/);
  assert.doesNotMatch(failure.stderr, /synthetic-private|\p{Cf}|\x1b|##\[error\]/u);
  assert.ok(!failure.stderr.includes(root));
  rmSync(join(references, name));
  writeFileSync(join(folder, 'SKILL.md'), valid.replace('Review a small code change when asked.', '"synthetic-private-scalar'));
  const scalarFailure = run();
  assert.equal(scalarFailure.status, 1);
  assert.equal(scalarFailure.stdout, '');
  assert.match(scalarFailure.stderr, /^catalog entry #1: invalid double-quoted scalar\r?\nValidation failed \(1 errors, 1 skill directories\)\.\r?\n$/);
  writeFileSync(join(folder, 'SKILL.md'), valid);
  const success = run();
  assert.equal(success.status, 0);
  assert.equal(success.stderr, '');
  assert.match(success.stdout, /^Validated 1 skill\(s\)\. Structural check only\.\r?\n$/);
});
