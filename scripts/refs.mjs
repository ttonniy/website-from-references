#!/usr/bin/env node
// website-from-references / refs — search the bundled library of studied sites.
//
//   node refs.mjs [--sector s,s] [--not-sector s,s] [--mood w,w] [--search "text"] [--tier A,C] [--min-score 7.5] [--all] [--limit 8]
//   node refs.mjs --list moods | sectors
//
// Rank: sector match +3, each mood overlap +2 (mood word found inside idea/type/colour text +0.5),
// each search word hit +2, then the local library score (not a verified jury result).
// Tier: A = Awwwards Site of the Day (curated), C = One Page Love (open gallery). Defaults: tier A, score >= 7.5.
// --tier A,C widens the tiers, --min-score N sets the floor, --all = --tier A,C --min-score 0.
// --not-sector drops sites of those kinds (keep the client's own niche out of the look references). Zero dependencies. Node 18+.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const flag = (name, def) => { const i = args.indexOf('--' + name); if (i === -1) return def; const v = args[i + 1]; args.splice(i, 2); return v; };
if (args.includes('-h') || args.includes('--help')) {
  console.error('usage: node refs.mjs [--sector s,s] [--mood w,w] [--search "text"] [--not-sector s,s] [--tier A,C] [--min-score 7.5] [--all] [--limit 8] | --list moods|sectors');
  process.exit(0);
}
const list = flag('list');
const all = args.includes('--all'); if (all) args.splice(args.indexOf('--all'), 1);
const sectors = (flag('sector', '') || '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean);
const moods = (flag('mood', '') || '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean);
const search = (flag('search', '') || '').toLowerCase().split(/\s+/).filter(Boolean);
const notSectors = (flag('not-sector', '') || '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean);
const tiers = (all ? 'A,C' : flag('tier', 'A') || 'A').toUpperCase().split(',').map((s) => s.trim()).filter(Boolean);
if (all) flag('tier');
const minScoreArg = flag('min-score', null);
const minScore = all ? 0 : minScoreArg === null ? 7.5 : Number(minScoreArg) || 0;
const tierOf = (s) => (/^awwwards/i.test(s.source || '') ? 'A' : 'C');
const limit = Number(flag('limit', 8)) || 8;

const file = join(dirname(fileURLToPath(import.meta.url)), '..', 'library', 'sites.json');
let sites;
try { sites = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { console.error('Cannot read ' + file + ': ' + e.message); process.exit(2); }

if (list) {
  const counts = new Map();
  for (const s of sites) {
    const keys = list === 'moods' ? (s.mood || []).map((m) => String(m).toLowerCase()) : [s.kind || 'other'];
    for (const k of keys) counts.set(k, (counts.get(k) || 0) + 1);
  }
  if (list !== 'moods' && list !== 'sectors') { console.error('--list takes moods or sectors'); process.exit(2); }
  const rows = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  console.log(rows.map(([k, n]) => `${k} (${n})`).join('\n'));
  process.exit(0);
}

const cut = (t, n = 240) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
const ranked = sites.filter((s) => (s.score || 0) >= minScore && tiers.includes(tierOf(s)) && !notSectors.includes(String(s.kind).toLowerCase())).map((s) => {
  let rank = 0;
  if (sectors.includes(String(s.kind).toLowerCase())) rank += 3;
  const own = (s.mood || []).map((m) => String(m).toLowerCase());
  const text = [s.idea, s.type, s.colour].join(' ').toLowerCase();
  for (const m of moods) {
    if (own.some((o) => o === m || o.includes(m))) rank += 2;
    else if (text.includes(m)) rank += 0.5;
  }
  const hay = [s.name, s.idea, s.hero, s.type, s.colour, s.layout, s.steal, s.archetype, s.motion, s.kind, ...own].join(' ').toLowerCase();
  for (const w of search) if (hay.includes(w)) rank += 2;
  return { s, rank };
}).filter((x) => (!sectors.length && !moods.length && !search.length) || x.rank > 0)
  .sort((a, b) => (b.rank + (b.s.score || 0) / 100) - (a.rank + (a.s.score || 0) / 100) || (b.s.score || 0) - (a.s.score || 0));

if (!ranked.length) { console.log('No matches.'); process.exit(0); }
for (const { s, rank } of ranked.slice(0, limit)) {
  console.log(`${s.id} | ${s.name} | ${s.url} | tier ${tierOf(s)} | library score ${s.score} | ${s.kind} | ${(s.mood || []).join(', ')} | match ${rank}`);
  for (const k of ['idea', 'type', 'colour', 'steal']) console.log(`  ${k}: ${cut(s[k])}`);
  console.log('');
}
console.log(`${Math.min(limit, ranked.length)} of ${ranked.length} matches`);
if (ranked.slice(0, limit).some(({ s }) => tierOf(s) === 'C')) console.log('Tier C (open gallery): support only, never the lead.');
