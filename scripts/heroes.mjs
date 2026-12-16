#!/usr/bin/env node
// website-from-references / heroes — compare 2-3 alternative first screens (hero variants) on one sheet.
//
//   node heroes.mjs <variant.html> [<variant.html> ...] [--ref <.site-refs/refs/name>] [--out .site-refs/heroes]
//
// Renders every variant at 1440x900 and 390x844 (reveal content forced visible, fonts and images awaited), measures the 1440 fold
// (lib/firstscreen.mjs measureHero: picture cover %, bleeds, headline lines / width %, objectCut) and, if <ref>/hero.json exists,
// judges it against that estimate (judgeHero gaps). Writes to --out:
//   <name>-1440.jpg, <name>-390.jpg   fold screenshots
//   sheet.jpg                          reference fold (band fallback) + each 1440 fold, phone folds in a second row (max 2400px wide)
//   heroes.json                        the table below as data
// Notes for a designer, never a verdict: exit 0 unless a variant cannot be rendered. Zero dependencies: headless Chrome (lib/cdp.mjs). Node 22+.
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { resolve, join, basename, extname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Browser } from './lib/cdp.mjs';
import { resolveOut, scriptCmd } from './lib/paths.mjs';
import { shotRevealed, ensureViewport } from './lib/reveal.mjs';
import { measureHero, judgeHero } from './lib/firstscreen.mjs';

const args = process.argv.slice(2);
const flag = (name, def) => { const i = args.indexOf('--' + name); if (i === -1) return def; const v = args[i + 1]; args.splice(i, 2); return v; };
const refArg = flag('ref', '');
const outDir = resolveOut(flag('out', '.site-refs/heroes'));
const files = args.filter((a) => !a.startsWith('-'));
if (!files.length || args.includes('-h') || args.includes('--help')) {
  console.log(`usage: ${scriptCmd('heroes.mjs')} <variant.html> [<variant.html> ...] [--ref <.site-refs/refs/name>] [--out .site-refs/heroes]`);
  process.exit(files.length ? 0 : 2);
}
const variants = files.map((f) => ({ file: resolve(f), name: basename(f, extname(f)) }));
for (const v of variants) if (!existsSync(v.file)) { console.error('variant not found: ' + v.file); process.exit(2); }
mkdirSync(outDir, { recursive: true });

// reference: desktop fold or first image band + hero.json
const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
let refDir = null, band1 = null, heroEst = null, heroNote = 'no hero.json';
if (refArg) {
  refDir = resolve(refArg);
  if (!existsSync(refDir)) { console.error('reference not found: ' + refDir); process.exit(2); }
  const bd = join(refDir, 'bands');
  if (existsSync(join(refDir, "desktop-fold.jpg"))) band1 = join(refDir, "desktop-fold.jpg");
  else if (existsSync(bd)) { const f = readdirSync(bd).filter((x) => /^01-.*\.(png|jpe?g|webp)$/i.test(x) && !/@2x/.test(x)).sort()[0]; if (f) band1 = join(bd, f); }
  if (!band1) console.error('note: no desktop fold or bands/01-* in ' + refDir + ' (run study.mjs --images); sheet has no reference cell');
  const hp = join(refDir, 'hero.json');
  if (existsSync(hp)) { try { heroEst = JSON.parse(readFileSync(hp, 'utf8')); heroNote = null; } catch (e) { heroNote = 'hero.json unreadable: ' + e.message; } }
}

const shots = [];
const results = [];
const browser = await Browser.launch({ width: 1440, height: 900 });
let failed = false;
try {
  for (const v of variants) {
    const url = pathToFileURL(v.file).href;
    const r = { variant: v.name, file: v.file, shot1440: join(outDir, v.name + '-1440.jpg'), shot390: join(outDir, v.name + '-390.jpg') };
    try {
      const d = await browser.newPage({ width: 1440, height: 900 });
      await d.goto(url, { settleMs: 1200 });
      const m = await d.eval(measureHero);
      const box = m.pic ? m.pic.box : null;
      const cover = box ? Math.round(Math.max(0, Math.min(box[0] + box[2], 1440) - Math.max(box[0], 0)) * Math.max(0, Math.min(box[1] + box[3], 900) - Math.max(box[1], 0)) / (1440 * 900) * 100) : 0;
      await shotRevealed(d, { path: r.shot1440, quality: 85 });
      await d.close();
      const p = await browser.newPage({ width: 390, height: 844, mobile: true });
      await p.goto(url, { settleMs: 1200 });
      if (await ensureViewport(p)) { r.viewportInjected = true; console.error(`note: ${v.name} has no <meta name="viewport">; injected width=device-width, initial-scale=1 for the 390 view (add it to the page)`); }
      await shotRevealed(p, { path: r.shot390, quality: 85 });
      await p.close();
      const j = judgeHero(heroEst, cover, m);
      Object.assign(r, { pictureCover: cover, picture: m.pic, headline: m.head, gaps: heroEst ? j.gaps : null, rows: j.rows });
      shots.push({ name: v.name, d: r.shot1440, p: r.shot390 });
    } catch (e) { failed = true; r.error = e.message; console.error('cannot render ' + v.file + ': ' + e.message); }
    results.push(r);
  }

  // sheet
  if (shots.length) {
    const b64 = (f) => 'data:' + (MIME[extname(f).toLowerCase()] || 'image/jpeg') + ';base64,' + readFileSync(f).toString('base64');
    const spec = { ref: band1 ? b64(band1) : null, shots: shots.map((s) => ({ name: s.name, d: b64(s.d), p: b64(s.p) })) };
    const pg = await browser.newPage({ width: 800, height: 600 });
    await pg.goto('about:blank', { settleMs: 50 });
    const data = await pg.eval(async (S) => {
      const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
      const ref = S.ref ? await load(S.ref) : null;
      const ds = await Promise.all(S.shots.map((s) => load(s.d))), ps = await Promise.all(S.shots.map((s) => load(s.p)));
      const cols = S.shots.length + (ref ? 1 : 0), G = 36, M = 36, LAB = 56;
      const cw = Math.min(1440, Math.floor((2400 - 2 * M - (cols - 1) * G) / cols)), sc = cw / 1440, dh = Math.round(900 * sc);
      const rh = ref ? Math.round(ref.height * cw / ref.width) : 0, row1 = Math.max(dh, rh);
      const pw = Math.min(390, cw), phs = pw / 390, ph = Math.round(844 * phs);
      const W = 2 * M + cols * cw + (cols - 1) * G, H = M + LAB + row1 + G + LAB + ph + M;
      const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H);
      const font = Math.max(22, Math.round(cw / 40));
      const label = (t, px, py) => { x.fillStyle = '#111'; x.font = `600 ${font}px Helvetica, Arial, sans-serif`; x.textBaseline = 'alphabetic'; let s = t; while (x.measureText(s).width > cw && s.length > 4) s = s.slice(0, -2); x.fillText(s === t ? t : s + '…', px, py); };
      const frame = (img, px, py, w, h) => { x.drawImage(img, px, py, w, h); x.strokeStyle = '#bbb'; x.lineWidth = 1; x.strokeRect(px + .5, py + .5, w - 1, h - 1); };
      let col = 0;
      if (ref) { label('reference fold', M, M + font); frame(ref, M, M + LAB, cw, rh); col = 1; }
      S.shots.forEach((s, i) => {
        const px = M + (col + i) * (cw + G);
        label(s.name + '  1440', px, M + font); frame(ds[i], px, M + LAB, cw, dh);
        label(s.name + '  390', px, M + LAB + row1 + G + font); frame(ps[i], px, M + LAB + row1 + G + LAB, pw, ph);
      });
      return c.toDataURL('image/jpeg', 0.88).split(',')[1];
    }, spec);
    writeFileSync(join(outDir, 'sheet.jpg'), Buffer.from(data, 'base64'));
    await pg.close();
  }
} finally { await browser.close(); }

writeFileSync(join(outDir, 'heroes.json'), JSON.stringify({ reference: refDir, heroJson: heroEst ? join(refDir, 'hero.json') : heroNote, sheet: shots.length ? join(outDir, 'sheet.jpg') : null, variants: results }, null, 2));

const pad = (s, n) => String(s).padEnd(n);
console.log(`${pad('variant', 14)}${pad('cover%', 8)}${pad('bleeds', 18)}${pad('h lines', 9)}${pad('h width%', 10)}gaps vs hero.json`);
for (const r of results) {
  if (r.error) { console.log(pad(r.variant, 14) + 'ERROR ' + r.error); continue; }
  const g = r.gaps == null ? heroNote : r.gaps === 0 ? '0 (ok)' : r.gaps + ': ' + r.rows.filter((x) => x.verdict !== 'ok' && x.verdict !== 'no estimate').map((x) => x.field + ' ' + x.verdict).join('; ');
  console.log(pad(r.variant, 14) + pad(r.pictureCover, 8) + pad(r.picture ? r.picture.bleeds.join(',') || '-' : 'no picture', 18) + pad(r.headline ? r.headline.lines : '-', 9) + pad(r.headline ? r.headline.widthPercent : '-', 10) + g);
}
if (shots.length) console.log('sheet: ' + join(outDir, 'sheet.jpg'));
console.log('data:  ' + join(outDir, 'heroes.json') + '; folds: ' + outDir + '/<name>-1440.jpg, <name>-390.jpg');
process.exit(failed ? 1 : 0);
