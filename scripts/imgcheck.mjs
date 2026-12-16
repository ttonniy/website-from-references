#!/usr/bin/env node
// website-from-references / imgcheck — put a generated picture next to the client's photo so a person can spot invented parts.
//
//   node imgcheck.mjs <picture> --source <client photo> [<picture> --source <photo> ...] [--out .site-refs/imgcheck]
//
// For each pair writes <out>/<picture name>-check.jpg: the client photo (left, "client photo") and the picture as used
// ("on the page", right) at equal height, and below them each image cut into 2x2 quadrants (TL TR BL BR) shown larger, cut from the
// original pixels, so extra, missing or changed details (hands, logos, text, objects, edges) can be compared by eye.
// No AI, no verdict: only the sheet. Each <picture> is followed by its own --source. Zero dependencies: headless Chrome. Node 22+.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve, join, basename, extname } from 'node:path';
import { Browser } from './lib/cdp.mjs';
import { resolveOut, scriptCmd } from './lib/paths.mjs';

const argv = process.argv.slice(2);
const usage = `usage: ${scriptCmd('imgcheck.mjs')} <picture> --source <client photo> [<picture> --source <photo> ...] [--out .site-refs/imgcheck]`;
if (!argv.length || argv.includes('-h') || argv.includes('--help')) { console.log(usage); process.exit(argv.length ? 0 : 2); }
let outArg = '.site-refs/imgcheck'; const pairs = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--out') outArg = argv[++i];
  else if (a === '--source') { const last = pairs[pairs.length - 1]; if (!last || last.source) { console.error('--source must follow a <picture>\n' + usage); process.exit(2); } last.source = argv[++i]; }
  else if (a.startsWith('-')) { console.error('unknown option ' + a + '\n' + usage); process.exit(2); }
  else pairs.push({ picture: a });
}
if (!pairs.length || pairs.some((p) => !p.source)) { console.error('every <picture> needs its --source\n' + usage); process.exit(2); }
for (const p of pairs) for (const f of [p.picture, p.source]) if (!existsSync(resolve(f))) { console.error('not found: ' + resolve(f)); process.exit(2); }
const outDir = resolveOut(outArg); mkdirSync(outDir, { recursive: true });
const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif' };
const b64 = (f) => 'data:' + (MIME[extname(f).toLowerCase()] || 'image/jpeg') + ';base64,' + readFileSync(resolve(f)).toString('base64');

async function sheetInPage(S) {
  const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('cannot decode an image')); i.src = src; });
  const [a, b] = await Promise.all([load(S.a), load(S.b)]);
  const M = 30, G = 30, LAB = 48, Z = 1.5, QG = 8;
  // equal height H for the top row; columns are Z times the scaled width so the quadrant grids are larger than the top images
  let H = 560;
  const widths = (h) => [Math.round(a.width * h / a.height), Math.round(b.width * h / b.height)];
  while (H > 200 && 2 * M + G + Z * (widths(H)[0] + widths(H)[1]) > 2400) H -= 20;
  const [wa, wb] = widths(H), colA = Math.round(Z * wa), colB = Math.round(Z * wb);
  const gridH = Math.round(Z * H);
  const W = 2 * M + G + colA + colB, Ht = M + LAB + H + G + LAB + gridH + M;
  const c = document.createElement('canvas'); c.width = W; c.height = Ht; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, Ht); x.imageSmoothingQuality = 'high';
  const lab = (t, px, py, size = 26) => { x.fillStyle = '#111'; x.font = `600 ${size}px Helvetica, Arial, sans-serif`; x.fillText(t, px, py); };
  const frame = (px, py, w, h) => { x.strokeStyle = '#bbb'; x.lineWidth = 1; x.strokeRect(px + .5, py + .5, w - 1, h - 1); };
  const xa = M, xb = M + colA + G;
  lab(`client photo  (${a.width}x${a.height})`, xa, M + 26); lab(`on the page  (${b.width}x${b.height})`, xb, M + 26);
  x.drawImage(a, xa, M + LAB, wa, H); frame(xa, M + LAB, wa, H);
  x.drawImage(b, xb, M + LAB, wb, H); frame(xb, M + LAB, wb, H);
  const y2 = M + LAB + H + G;
  lab('quadrants, client photo', xa, y2 + 24, 22); lab('quadrants, on the page', xb, y2 + 24, 22);
  const quads = (img, px, colW, who) => {
    const gy = y2 + LAB, cw = Math.floor((colW - QG) / 2), ch = Math.floor((gridH - QG) / 2);
    const names = ['TL', 'TR', 'BL', 'BR'];
    for (let q = 0; q < 4; q++) {
      const qx = q % 2, qy = Math.floor(q / 2), sw = img.width / 2, sh = img.height / 2;
      const dx = px + qx * (cw + QG), dy = gy + qy * (ch + QG);
      x.drawImage(img, qx * sw, qy * sh, sw, sh, dx, dy, cw, ch); frame(dx, dy, cw, ch);
      x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(dx + 4, dy + 4, 34, 22); lab(names[q], dx + 8, dy + 21, 16);
    }
  };
  quads(a, xa, colA, 'a'); quads(b, xb, colB, 'b');
  return c.toDataURL('image/jpeg', 0.9).split(',')[1];
}

const browser = await Browser.launch({ width: 800, height: 600 });
let code = 0;
try {
  const pg = await browser.newPage({ width: 800, height: 600 });
  await pg.goto('about:blank', { settleMs: 50 });
  const done = [];
  for (const p of pairs) {
    try {
      const data = await pg.eval(sheetInPage, { a: b64(p.source), b: b64(p.picture) });
      const out = join(outDir, basename(p.picture, extname(p.picture)) + '-check.jpg');
      writeFileSync(out, Buffer.from(data, 'base64')); done.push(out);
      console.log(`${out}   (client photo: ${resolve(p.source)}; on the page: ${resolve(p.picture)})`);
    } catch (e) { console.error(`failed ${p.picture}: ${e.message}`); code = 1; }
  }
  await pg.close();
} finally { await browser.close(); }
process.exit(code);
