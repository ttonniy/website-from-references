import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const cli = fileURLToPath(new URL('../scripts/check-plan.mjs', import.meta.url));
const plan = ['original', 'client', 'ref.png', 'original', 'client'].map((source, i) =>
  '- S' + (i + 1) + ' | ' + source + ' | Choice ' + i + ' | Stack').reverse().join('\n');
function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'plan-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const root = join(dir, '.site-refs');
  mkdirSync(root);
  const put = (file, value) => writeFileSync(join(root, file), value);
  put('ref.png', 'image fixture');
  put('DESIGN.md', plan);
  put('direction.md', 'Intro S1, S2. List (S3) S4/S5');
  put('brief.md', 'Visit');
  put('content.md', 'CTA — Wybierz godzinę');
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], {cwd: dir, encoding:'utf8'});
  return {root, put, run};
}

test('supports implicit and explicit folders, unordered rows and verbatim copy', t => {
  const {root, put, run} = fixture(t);
  assert.equal(run().status, 0);
  put('client-copy.txt', '   Wybierz godzinę  \r\n\n');
  assert.equal(run(root).status, 0);
  put('client-copy.txt', 'Private text');
  const result = run();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /line 1/);
  assert.doesNotMatch(result.stderr + result.stdout, /Private text/);
});
test('rejects invalid decision rows and missing section references', t => {
  const {put, run} = fixture(t);
  for (const invalid of [plan.replace('S2', 'S1'), plan.replace('Choice 1', 'CHOICE  0'),
    plan.replace('Stack', ''), plan + '\n- S6 | original | More | Wrap', plan.split('\n').slice(1).join('\n')]) {
    put('DESIGN.md', invalid);
    assert.equal(run().status, 1);
  }
  put('DESIGN.md', plan);
  put('direction.md', 'S11 testS2 S3 S4 S5');
  put('brief.md', '  ');
  assert.match(run().stderr, /brief.md[\s\S]*S1[\s\S]*S2/);
});
test('rejects missing, empty, non-image, absolute and escaped sources', t => {
  const {root, put, run} = fixture(t);
  put('empty.png', '');
  put('../outside.png', 'outside');
  symlinkSync('../outside.png', join(root, 'escape.png'));
  for (const source of ['missing.png', 'empty.png', 'brief.md', join(root, 'ref.png'), '../outside.png', 'escape.png']) {
    put('DESIGN.md', plan.replace('ref.png', source));
    assert.equal(run().status, 1, source);
  }
});

test('lead mode requires a traceable card and usable first-screen measurements', t => {
  const {root,put,run} = fixture(t);
  const check = () => run('--lead','sample');
  mkdirSync(join(root,'refs/sample'),{recursive:true});
  put('refs/sample/card.json','{"title":"Test"}');
  put('refs/sample/origin.json','{"by":"person"}');
  assert.match(check().stderr,/hero.json/);
  const hero = {pictureCover:0,headlineWidth:90,headlineLines:1,objectCut:false,bleeds:[]};
  put('refs/sample/hero.json',JSON.stringify(hero));
  assert.equal(check().status,0);
  put('refs/sample/hero.json',JSON.stringify({...hero,bleeds:'left'}));
  assert.equal(check().status,1);
  assert.equal(run('--lead','..').status,2);
});
