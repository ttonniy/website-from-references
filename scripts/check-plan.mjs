#!/usr/bin/env node
// Check handoff structure and local evidence. Visual judgement stays with the critic.
import { lstatSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { isAbsolute, join, relative, sep, win32 } from 'node:path';
import {checkTransfer,provisionalPlan,verifyLock} from './lib/art-direction.mjs';
import { decisionRows } from './lib/handoff.mjs';
import { resolveOut } from './lib/paths.mjs';

const args = process.argv.slice(2).filter(x=>x!=='--provisional');
const index = args.indexOf('--lead');
const lead = index < 0 ? null : args.splice(index, 2)[1];
if (args.length > 1 || (index >= 0 && (!lead || /[\\/]/.test(lead) || /^\.+$/.test(lead)))) {
  console.error('Usage: check-plan.mjs [directory] [--lead slug] [--provisional]');
  process.exit(2);
}
const root = resolveOut(args[0] || '.site-refs');
const issues = [];
function localFile(name) {
  if (!name || isAbsolute(name) || win32.isAbsolute(name) || name.split(/[\\/]/).includes('..')) return null;
  const file = realpathSync(join(root, name));
  const rel = relative(realpathSync(root), file);
  if (isAbsolute(rel) || rel.split(sep)[0] === '..' || !statSync(file).isFile()) return null;
  return file;
}
function document(name, optional = false) {
  try {
    if (optional && !lstatSync(join(root, name), { throwIfNoEntry: false })) return '';
    const file = localFile(name);
    if (file) {
      const text = readFileSync(file, 'utf8');
      if (optional || text.trim()) return text;
    }
  } catch {}
  issues.push(name + ': expected a readable nonempty document inside the plan folder.');
  return '';
}
function validSource(source) {
  if (source === 'original' || source === 'client') return true;
  try {
    const file = localFile(source);
    return file && /\.(?:png|jpe?g|webp|gif|avif|svg|bmp|tiff?)$/i.test(file) && statSync(file).size > 0;
  } catch { return false; }
}

if (lead) {
  const ref = name => 'refs/' + lead + '/' + name;
  function json(name) {
    const data = document(ref(name));
    if (!data) return {};
    try {
      const o = JSON.parse(data);
      if (o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).length) return o;
    } catch {}
    issues.push(ref(name) + ': invalid or empty object.');
    return {};
  }
  json('card.json');
  const origin = json('origin.json');
  if (!['person', 'self'].includes(origin.by)) issues.push('Set the current reference origin to person or self.');
  const hero = json('hero.json');
  const pct = x => Number.isFinite(x) && x >= 0 && x <= 100;
  if (!pct(hero.pictureCover) || !pct(hero.headlineWidth) || !Number.isInteger(hero.headlineLines)
      || hero.headlineLines < 0 || typeof hero.objectCut !== 'boolean'
      || !Array.isArray(hero.bleeds) || !hero.bleeds.every(edge => ['top','right','bottom','left'].includes(edge)))
    issues.push('Complete the five first-screen estimates in hero.json (references/kit.md §4a).');
}
document('brief.md');
const content = document('content.md');
const direction = document('direction.md');
const design = document('DESIGN.md');
document('client-copy.txt', true).split(/\r?\n/).forEach((line, i) => {
  if (line.trim() && !content.includes(line.trim())) issues.push('content.md: missing locked copy from line ' + (i + 1) + ' of client-copy.txt.');
});

const ids = new Set(), decisions = new Set();
decisionRows(design).forEach(({ id, source, decision, valid, line }) => {
  if (!valid) {
    issues.push('DESIGN.md line ' + line + ': expected - S1 | source | visible decision | phone adaptation (S1 to S5).');
    return;
  }
  if (ids.has(id)) issues.push('DESIGN.md: duplicate ' + id + '.');
  ids.add(id);
  const key = decision.normalize('NFC').replace(/\s+/g, ' ').toLowerCase();
  if (decisions.has(key)) issues.push('DESIGN.md: repeated visual decision at ' + id + '.');
  decisions.add(key);
  if (!validSource(source)) issues.push('DESIGN.md: ' + id + ' needs a nonempty local image, original or client.');
});
for (const id of ['S1', 'S2', 'S3', 'S4', 'S5']) {
  if (!ids.has(id)) issues.push('DESIGN.md: missing ' + id + '.');
  if (!new RegExp('(?<![\\p{L}\\p{N}_])' + id + '(?![\\p{L}\\p{N}_])', 'u').test(direction))
    issues.push('direction.md: missing reference to ' + id + '.');
}
if(lstatSync(join(root,'style.json'),{throwIfNoEntry:false})||lstatSync(join(root,'style-lock.json'),{throwIfNoEntry:false})){
 try{
  const lock=process.argv.includes('--provisional')?provisionalPlan(root):verifyLock(root);
  if(lead!==lock.lead)throw Error('Use --lead '+lock.lead);
  checkTransfer(root,lock);
 }catch(e){issues.push(e.message)}
}
if (issues.length) {
  console.error(issues.join('\n'));
  process.exitCode = 1;
} else console.log('Plan structure, locked copy and five decision references checked. Visual review still required.');
