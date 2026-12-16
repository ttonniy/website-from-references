#!/usr/bin/env node
// Check handoff structure and local evidence. Visual judgement stays with the critic.
import { lstatSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { isAbsolute, join, relative, sep, win32 } from 'node:path';
import { resolveOut } from './lib/paths.mjs';

const root = resolveOut(process.argv[2] || '.site-refs');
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

document('brief.md');
const content = document('content.md');
const direction = document('direction.md');
const design = document('DESIGN.md');
document('client-copy.txt', true).split(/\r?\n/).forEach((line, i) => {
  if (line.trim() && !content.includes(line.trim())) issues.push('content.md: missing locked copy from line ' + (i + 1) + ' of client-copy.txt.');
});

const ids = new Set(), decisions = new Set();
design.split(/\r?\n/).forEach((line, i) => {
  if (!/^\s*-\s+S\d+\b/.test(line)) return;
  const [id, source, decision, phone, ...extra] = line.trim().slice(1).split('|').map(s => s.trim());
  if (!/^S[1-5]$/.test(id) || !source || !decision || !phone || extra.length) {
    issues.push('DESIGN.md line ' + (i + 1) + ': expected - S1 | source | visible decision | phone adaptation (S1 to S5).');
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
if (issues.length) {
  console.error(issues.join('\n'));
  process.exitCode = 1;
} else console.log('Plan structure, locked copy and five decision references checked. Visual review still required.');
