import test from 'node:test';
import assert from 'node:assert/strict';
import {hasDecisions} from '../scripts/lib/handoff.mjs';
const full = [1,2,3,4,5].map(i => '- S'+i+' | original | Layout '+i+' | Wrap').join('\n');
test('inspect accepts the current visual plan without a legacy English keyword', () => {
  assert.ok(hasDecisions(full, 'Programm in Wien'));
  for (const bad of ['', full.replace('S3','S1'), full.replace('Wrap', ''), full.replace('S1','S11')])
    assert.equal(hasDecisions(bad, 'Signature: header'), false);
});
test('legacy signatures work only without a current design file', () => {
  assert.ok(hasDecisions(null, 'Signature: index'));
  assert.equal(hasDecisions(null, 'Missing a signature.'), false);
});
