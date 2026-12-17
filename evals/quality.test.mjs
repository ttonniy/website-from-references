import test from 'node:test';
import assert from 'node:assert/strict';
import { captureQuality, chooseCapture } from '../scripts/lib/capture-quality.mjs';
import { checkPool } from '../scripts/lib/pool-quality.mjs';

const shot = (shares, droppedBlank = 0, mode = 'steps') => ({
  img: { bands: shares.map(share => ({ palette: [{ share }] })), droppedBlank, ownScroll: { mode } }
});

test('85% colour coverage and 25% flat share are inclusive safe boundaries', () => {
  assert.deepEqual(captureQuality(shot([85, 40, 30, 86]).img),
    { total: 4, flat: 1, usable: 3, retry: false });
  assert.equal(captureQuality(shot([85.1, 40, 30, 86]).img).retry, true);
});

test('empty captures and discarded flat bands trigger retry', () => {
  assert.equal(captureQuality(shot([]).img).retry, true);
  assert.deepEqual(captureQuality(shot([], 5).img), { total: 5, usable: 0, flat: 5, retry: true });
  assert.deepEqual(captureQuality(shot([10, 20], 1).img),
    { total: 3, usable: 2, flat: 1, retry: true });
});

test('only an actual scroll capture can replace a poor native result', () => {
  const first = shot([89, 15], 2, 'native'), better = shot([10, 20]);
  assert.equal(chooseCapture(first, better), better);
  assert.equal(chooseCapture(shot([]), better), better);
  for (const other of [shot([]), shot([90]), shot([30, 10], 0, 'native'), shot([89, 15], 2)]) {
    assert.equal(chooseCapture(first, other), first);
  }
});

test('equal useful frames prefer fewer flat bands', () => {
  const first = shot([11, 12], 2), cleaner = shot([11, 12], 1);
  assert.equal(chooseCapture(first, cleaner), cleaner);
  assert.equal(chooseCapture(cleaner, first), cleaner);
});

const pool = (count = 15) => Array.from({ length: count }, (_, i) => ({
  n: i + 1, name: 'Site ' + i,
  source: i === 0 ? 'Awwwards SOTD' : i % 2 ? 'details.so site' : 'motionsites AI concept'
}));

test('hunt requires 15 different sites and 3 sources', () => {
  assert.equal(checkPool([]).ok, false);
  assert.equal(checkPool(pool(14)).ok, false);
  assert.equal(checkPool(pool()).ok, true);
  const two = checkPool(pool(16), ['1']);
  assert.equal(two.count, 15);
  assert.equal(two.sources.length, 2);
  assert.equal(two.ok, false);
});

test('one design from multiple galleries cannot inflate the count', () => {
  const rows = pool();
  rows[14].name = 'www.SITE-0';
  const result = checkPool(rows);
  assert.equal(result.ok, false);
  assert.deepEqual(result.excluded, [{ n: 15, reason: 'duplicate' }]);
});

test('loaders, blocks and missing proof cannot fill the last slot', () => {
  for (const source of ['details.so preloader only', 'Awwwards BLOCKED', 'proof needed — Behance', '', 'unknown']) {
    const rows = pool();
    rows[2].source = source;
    assert.equal(checkPool(rows).ok, false, source);
  }
});

test('visual exclusions run before deduplication and can be replenished', () => {
  const rows = pool(16);
  rows[15].name = rows[1].name;
  const result = checkPool(rows, ['2']);
  assert.equal(result.ok, true);
  assert.deepEqual(result.excluded, [{ n: 2, reason: 'visual reject' }]);
  assert.equal(checkPool(rows, ['2', '16']).ok, false);
});

test('different labels on the same live URL still count once', () => {
  const rows = pool();
  rows[0].url = 'https://www.example.org/?ref=curated';
  rows[1].url = 'https://example.org';
  assert.equal(checkPool(rows).count, 14);
});

test('two clips of one site cannot supply two candidates, including older pool files', () => {
  const rows = pool();
  rows[1] = { n:2, name:'Studio: Contact', source:'details.so clip', url:'https://details.so/inspo/studio-one' };
  rows[3] = { n:4, name:'Studio: Hero', source:'details.so clip', url:'https://details.so/inspo/studio-two' };
  assert.equal(checkPool(rows).count, 14);
  rows[1].sitePage = rows[3].sitePage = 'https://details.so/inspo/site/studio';
  rows[3].name = 'New name: Hero';
  assert.equal(checkPool(rows).count, 14);
});
