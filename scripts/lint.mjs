#!/usr/bin/env node
// website-from-references / lint — static scan of source files for the tells this skill bans.
// Catches them before a render, plus the ones a render cannot see (copy habits, motion values).
//
//   node lint.mjs [files or directories ...] [--app] [--json] [--client-copy file.txt]
//
// Only real slop is flagged: emoji as icons, gradient text, gradient blobs, stock phrases (WARN); lorem ipsum
// and placeholder image services (FAIL). Fonts, numbering, labels, borders, shadows are taste, not linted.
// Locked client copy: if <project root>/.site-refs/client-copy.txt exists (or --client-copy FILE is given; one phrase or paragraph per
// line, or plain text), a wording finding (rule ids copy, cta-copy) whose matched text appears in it (case-insensitive, whitespace
// normalised) is skipped and counted: "N finding(s) skipped: client's own copy". Lorem, placeholder and style rules are never skipped.
// Exit code 1 only when lorem / placeholder content is found. Zero dependencies.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname, relative, resolve } from 'node:path';
import { siteRefs, scriptCmd } from './lib/paths.mjs';

const args = process.argv.slice(2);
const asJson = args.includes('--json');
// App screens (references/app-screens.md) keep quiet table and panel lines, faint shadows, data labels
// and their own typefaces; a sheet dealt with draw.mjs --app switches this on by itself.
let appMode = args.includes('--app');
try { if (JSON.parse(readFileSync(siteRefs('direction.json'), 'utf8')).kind === 'app') appMode = true; } catch {}
const APP_LEVEL = {};
const ccI = args.indexOf('--client-copy'); const ccArg = ccI === -1 ? null : args.splice(ccI, 2)[1];
const roots = args.filter((a) => !a.startsWith('--'));
if (!roots.length) roots.push('.');
const EXT = new Set(['.html', '.htm', '.css', '.scss', '.less', '.js', '.jsx', '.ts', '.tsx', '.vue', '.svelte', '.astro', '.mdx']);
const SKIP = new Set(['node_modules', '.git', '.next', '.nuxt', '.svelte-kit', 'dist', 'build', 'out', '.vercel', '.site-refs', 'coverage', '.turbo', 'vendor']);

const files = []; const tooBig = [];
const walk = (p) => {
  let st; try { st = statSync(p); } catch { return; }
  if (st.isDirectory()) { for (const f of readdirSync(p)) if (!SKIP.has(f) && !f.startsWith('.')) walk(join(p, f)); }
  else if (EXT.has(extname(p)) && !/\.min\.|\.d\.ts$|(^|[\\/])(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lockb?|[^\\/]+\.lock)$/.test(p)) { if (st.size < 4000000) files.push(p); else tooBig.push(p); }
};
for (const r of roots) {
  try { statSync(resolve(r)); } catch { console.error(`Not found: ${r}`); process.exit(2); }
  walk(resolve(r));
}
if (!files.length) { console.error(`No source files (${[...EXT].join(' ')}) under: ${roots.join(', ')}`); process.exit(2); }
if (tooBig.length) console.error(`Skipped (over 4 MB, check by hand): ${tooBig.join(', ')}`);

// Each rule: [level, id, regex, message]. Tested per line. `code` lines (inside <pre>/<code>) skip the mono rule.
const R = [
  ['WARN', 'emoji', /\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F/u, 'Emoji used as an icon or bullet. Use a drawn icon, a real image or words.'],
  ['WARN', 'gradient-text', /bg-clip-text|background-clip\s*:\s*text|text-transparent/, 'Gradient-filled text. Use a solid colour.'],
  ['WARN', 'gradient-blob', /radial-gradient\(|conic-gradient\(|\bbg-(radial|conic)-|filter\s*:\s*blur\(\s*([4-9]\d|\d{3,})px|\bblur-(2xl|3xl|\[\d{2,}px\])/, 'Check whether this gradient or blur is a generic backdrop. Keep intentional marks and patterns.'],
  ['FAIL', 'lorem', /lorem ipsum|\bLorem\b|dolor sit amet/i, 'Placeholder copy shipped.'],
  ['FAIL', 'placeholder-image', /placeholder\.com|via\.placeholder|placehold\.(co|it)|dummyimage\.com|placekitten|picsum\.photos/i, 'Placeholder image service shipped. Use a real asset.'],
  ['WARN', 'copy', /\b(unlock|unleash|supercharge|seamless(ly)?|elevate|empower(s|ing)?|revolutioni[sz]e|game[- ]chang(er|ing)|cutting[- ]edge|next[- ]gen(eration)?|world[- ]class|best[- ]in[- ]class|all[- ]in[- ]one|effortless(ly)?|blazing(ly)?[- ]fast|lightning[- ]fast|reimagin(e|ed|ing)|delve|tapestry|leverage|synergy|streamline|robust|holistic|turbocharge|transform the way|take your .{1,30} to the next level|say goodbye to|in today'?s|the future of|built for the modern|not just .{1,40}[,—-] (it'?s|but)|more than (just )?a)\b/i, 'Stock marketing phrase. Say the specific thing the product does.'],
];
if (appMode) {
  for (const r of R) if (r[1] in APP_LEVEL) r[0] = APP_LEVEL[r[1]];
  R.push(['FAIL', 'placeholder-data', /\b(John|Jane) Doe\b|\bAcme( Inc| Corp)?\b|\bexample\.com\b|\bFirstname Lastname\b|\b123 Main St\b/, 'Placeholder data. Use believable names, amounts that add up and real units for this product.']);
}

const norm = (t) => t.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, ' ').trim();
let clientCopy = '', clientCopyFile = null;
try { clientCopyFile = ccArg ? resolve(ccArg) : siteRefs('client-copy.txt'); clientCopy = norm(readFileSync(clientCopyFile, 'utf8')); } catch { if (ccArg) { console.error(`Not found: ${ccArg}`); process.exit(2); } }
const COPY_IDS = new Set(['copy', 'cta-copy']);
let skippedCopy = 0;
const findings = [];
let emDashes = 0;
for (const file of files) {
  const rel = relative(process.cwd(), file).split('\\').join('/');
  const lines = readFileSync(file, 'utf8').split(/\r?\n/);
  let inCode = false; let selector = ''; let pending = '';
  lines.forEach((line, i) => {
    // track the CSS selector we are inside, so rules scoped to [data-ui] (interface fragments) keep their own lines
    if (line.includes('{')) { selector = pending + line.slice(0, line.indexOf('{')); pending = ''; } else if (!line.includes('}')) pending = (pending + ' ' + line).slice(-300);
    const inUi = /data-ui/.test(selector) || /data-ui/.test(line);
    if (line.includes('}') && !line.includes('{')) { selector = ''; pending = ''; }
    if (/<(pre|code)\b/i.test(line)) inCode = true;
    const codeLine = inCode || /<(pre|code|kbd|samp)\b/i.test(line);
    if (/<\/(pre|code)>/i.test(line)) inCode = false;
    if (line.length > 2000) return; // minified or data
    if (/taste-skill-ignore/.test(line)) return;
    if (!/^\s*(\/\/|\/\*|\*|<!--)/.test(line)) emDashes += (line.replace(/\/\/.*$|\/\*.*?\*\/|<!--.*?-->/g, '').match(/—/g) || []).length; // comments are not copy
    for (const [level, id, re, message] of R) {
      if (!level) continue;
      if (id === 'mono' && (codeLine || /(^|[\s,>+~(])(pre|code|kbd|samp)\b|code/i.test(selector))) continue; // real code may be monospace
      if ((id === 'hairline' || id === 'outlined-box') && /(^|[\s,>+~(])(table|thead|tbody|tfoot|tr|td|th|input|textarea|select|fieldset)\b/i.test(selector)) continue; // real tables and form fields keep their lines
      if (inUi && (id === 'hairline' || id === 'outlined-box' || id === 'shadow')) continue;
      if (id === 'hairline' && /sr-only|visually-hidden|clip(-path)?\s*:|outline/i.test(line + selector)) continue; // screen-reader helpers and focus outlines are not rules
      if ((id === 'copy' || id === 'cta-copy' || id === 'emoji') && /^\s*(\/\/|\/\*|\*|import |@import|<!--)/.test(line)) continue;
      const m = line.match(re);
      if (m && clientCopy && COPY_IDS.has(id) && clientCopy.includes(norm(m[0]))) { skippedCopy++; continue; } // the client's own words
      if (m) findings.push({ level, id, file: rel, line: i + 1, match: m[0].trim().slice(0, 70), message });
    }
  });
}
if (emDashes > 4) findings.push({ level: 'WARN', id: 'em-dash', file: '(all files)', line: 0, match: `${emDashes} em dashes`, message: 'Em-dash habit. Use a full stop or a comma; keep at most one or two on a page.' });

if (asJson) { console.log(JSON.stringify({ files: files.length, findings, skippedClientCopy: skippedCopy }, null, 1)); process.exit(findings.some((f) => f.level === 'FAIL') ? 1 : 0); }

const byId = new Map();
for (const f of findings) { const k = f.level + ' ' + f.id; if (!byId.has(k)) byId.set(k, []); byId.get(k).push(f); }
console.log(`WEBSITE FROM REFERENCES 2.2.1 · LINT   ${files.length} file(s)`);
if (!findings.length) console.log('\nNo banned patterns in source. Now run ' + scriptCmd('inspect.mjs') + ' on the rendered page.');
for (const lvl of ['FAIL', 'WARN']) {
  const keys = [...byId.keys()].filter((k) => k.startsWith(lvl));
  if (!keys.length) continue;
  console.log(`\n${lvl}`);
  for (const k of keys) {
    const list = byId.get(k);
    console.log(`  [${list[0].id}] ${list[0].message}  (${list.length}×)`);
    for (const f of list.slice(0, 6)) console.log(`      ${f.file}:${f.line}  ${f.match}`);
    if (list.length > 6) console.log(`      … ${list.length - 6} more`);
  }
}
if (skippedCopy) console.log(`\n${skippedCopy} finding(s) skipped: client's own copy (${/^\.\./.test(relative(process.cwd(), clientCopyFile)) ? clientCopyFile : relative(process.cwd(), clientCopyFile)})`);
const fails = findings.filter((f) => f.level === 'FAIL').length;
console.log(`\nRESULT: ${fails} FAIL, ${findings.length - fails} WARN${fails ? ' — fix the FAILs before rendering.' : ''}`);
console.log('Interface fragments marked data-ui keep their own borders and shadows. Any other line that must keep a flagged pattern for a real reason can carry the comment taste-skill-ignore.');
process.exit(fails ? 1 : 0);
