import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, symlinkSync, readdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

function fixture() {
  const cwd = mkdtempSync(join(tmpdir(), 'blind-'));
  for (const dir of ['left', 'right']) {
    mkdirSync(join(cwd, dir, 'nested'), { recursive: true });
    writeFileSync(join(cwd, dir, 'direction.md'), dir);
    writeFileSync(join(cwd, dir, 'nested', 'intro.txt'), dir);
  }
  const run = (...args) => spawnSync(process.execPath, [fileURLToPath(new URL('./blind.mjs', import.meta.url)), ...args], { cwd, encoding: 'utf8' });
  const prepare = (...files) => run('prepare', 'left', 'right', 'run', ...files);
  return { cwd, prepare, run };
}

test('reveal agrees with both labels and keeps the key private', () => {
  const { cwd, prepare, run } = fixture();
  assert.equal(prepare().status, 0);
  assert.deepEqual(readdirSync(join(cwd,'run/judge')).sort(), ['A','B']);
  for (const label of ['A','B']) {
    const content = readFileSync(join(cwd,'run/judge',label,'01.md'),'utf8');
    assert.equal(run('reveal','run',label).stdout.trim(), content);
  }
  assert.equal(run('reveal','run','tie').stdout.trim(), 'tie');
  assert.equal(run('reveal','run','unknown').status, 1);
  assert.equal(prepare().status, 1);
});

test('same mapping for all evidence with neutral names', () => {
  const { cwd, prepare } = fixture();
  assert.equal(prepare('direction.md','nested/intro.txt').status, 0);
  const a = join(cwd,'run/judge/A');
  assert.equal(readFileSync(join(a,'01.md'),'utf8'),readFileSync(join(a,'02.txt'),'utf8'));
});

test('reject traversal, links, directories, missing and unsuitable evidence before writing', () => {
  const { cwd, prepare } = fixture();
  symlinkSync('nested', join(cwd,'left/alias'));
  symlinkSync('direction.md', join(cwd,'left/sym.md'));
  writeFileSync(join(cwd,'left/url.md'), 'https://example.com');
  for (const file of ['../left/direction.md','/x.md','nested','missing.md','sym.md','alias/intro.txt','app.js','url.md']) {
    assert.equal(prepare(file).status, 1);
    assert.ok(!existsSync(join(cwd,'run')));
  }
});
