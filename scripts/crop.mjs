#!/usr/bin/env node
// website-from-references / crop — zoom into a component of a reference image (a button, a card corner).
//
//   node crop.mjs <image> <x,y,w,h> [--scale 2] [--out file.png]
//
// x,y,w,h are pixels of the original image, or fractions 0-1 of its size (all four <= 1 and not all
// integers, e.g. 0.05,0.4,0.3,0.1). --scale upscales with smoothing (default 2; small text becomes
// readable). Default output: <image dir>/<name>-crop-<x>-<y>.png. Prints the output path.
// Zero dependencies: the pixels go through headless Chrome (lib/cdp.mjs). Node 22+.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, extname, dirname, join, basename } from 'node:path';
import { Browser } from './lib/cdp.mjs';
import { cropInPage, dataUrlOf } from './lib/bands.mjs';

const args = process.argv.slice(2);
const flag = (name, def) => { const i = args.indexOf('--' + name); if (i === -1) return def; const v = args[i + 1]; args.splice(i, 2); return v; };
const scale = Math.max(0.1, Math.min(8, Number(flag('scale', '2')) || 2));
const outArg = flag('out', '');
const [file, box] = args;
const nums = (box || '').split(/[,\s]+/).filter(Boolean).map(Number);
if (!file || nums.length !== 4 || nums.some((n) => !Number.isFinite(n)) || args.includes('-h')) {
  console.error('usage: node crop.mjs <image> <x,y,w,h> [--scale 2] [--out file.png]   (x,y,w,h in pixels or 0-1 fractions)');
  process.exit(2);
}
const p = resolve(file);
if (!existsSync(p)) { console.error('not found: ' + p); process.exit(2); }
const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif', '.bmp': 'image/bmp', '.svg': 'image/svg+xml' };
const src = dataUrlOf(readFileSync(p), MIME[extname(p).toLowerCase()] || 'image/png');
const frac = nums.every((n) => n >= 0 && n <= 1) && !nums.every(Number.isInteger);
const br = await Browser.launch();
try {
  const page = await br.newPage({ width: 800, height: 600 });
  await page.goto('about:blank', { settleMs: 0 });
  const dim = await page.eval(async (s) => { const i = new Image(); i.src = s; await i.decode(); return { w: i.naturalWidth, h: i.naturalHeight }; }, src);
  const [x, y, w, h] = frac ? [nums[0] * dim.w, nums[1] * dim.h, nums[2] * dim.w, nums[3] * dim.h] : nums;
  const [png] = await page.eval(cropInPage, { src, rects: [{ x, y, w, h }], scale });
  const out = resolve(outArg || join(dirname(p), `${basename(p).replace(/\.[^.]+$/, '')}-crop-${Math.round(x)}-${Math.round(y)}.png`));
  writeFileSync(out, Buffer.from(png, 'base64'));
  console.log(`${out}  (${Math.round(w)}x${Math.round(h)} at ${Math.round(x)},${Math.round(y)} of ${dim.w}x${dim.h}, scale ${scale})`);
  await page.close();
} finally { await br.close(); }
