// Slice a tall page screenshot (a "page shot") into horizontal section bands. Zero dependencies:
// the pixel work runs in a headless Chrome page (scripts/lib/cdp.mjs), this file holds the browser-side
// functions (self-contained, serialised by page.eval) and a few node helpers.
//
//   import { sliceBandsInPage, cropInPage, bandFiles, pageMap, isPageShot, dataUrlOf } from './lib/bands.mjs';
//   const bands = await page.eval(sliceBandsInPage, srcUrlOrDataUrl);   // { width, height, bands: [...] }
//   const pngs  = await page.eval(cropInPage, { src, rects: [{x,y,w,h}], scale: 1 });  // base64 PNGs
//
// Band = { i (1-based), y, h (px of the original image), tone: 'light'|'dark'|'accent', palette: top 5
// [{hex, share}], meanLightness 0-1, meanSaturation 0-1 }. Boundaries: a background-field change that
// stays changed (rows before vs after differ in lightness/colour) or the middle of a long run of
// near-uniform rows; min band height 0.2 x width; 3-12 bands, else even chunks of ~0.6 x width.

export const isPageShot = (w, h) => w > 0 && h / w > 1.3;
export const dataUrlOf = (buf, mime = 'image/jpeg') => `data:${mime};base64,${Buffer.from(buf).toString('base64')}`;

// "light → dark → light → accent": consecutive equal tones are collapsed.
export const pageMap = (bands) => bands.map((b) => b.tone).filter((t, i, a) => i === 0 || t !== a[i - 1]).join(' → ');
export const bandFiles = (bands) => bands.map((b) => `${String(b.i).padStart(2, '0')}-${b.tone}`);

// Runs in the page. src: URL or data: URL of the image. Returns { width, height, bands }.
// Pass { src, ranges: [{y, h}] } instead to skip boundary detection and measure given ranges (original px).
export async function sliceBandsInPage(arg) {
  const src = typeof arg === 'string' ? arg : arg.src, given = typeof arg === 'string' ? null : arg.ranges;
  const img = new Image(); img.src = src; await img.decode();
  const W0 = img.naturalWidth, H0 = img.naturalHeight;
  const w = Math.min(200, W0), sc = w / W0, h = Math.max(1, Math.round(H0 * sc));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); cx.imageSmoothingQuality = 'high'; cx.drawImage(img, 0, 0, w, h);
  const d = cx.getImageData(0, 0, w, h).data;
  const lumOf = (r, g, b) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  const hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let s = 0; if (mx !== mn) { const dd = mx - mn; s = l > 0.5 ? dd / (2 - mx - mn) : dd / (mx + mn); } return { s, l }; };
  // per row: mean colour, lightness, variance of lightness
  const R = [];
  for (let y = 0; y < h; y++) {
    let r = 0, g = 0, b = 0, L = 0, L2 = 0;
    for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; r += d[i]; g += d[i + 1]; b += d[i + 2]; const l = lumOf(d[i], d[i + 1], d[i + 2]); L += l; L2 += l * l; }
    const m = L / w; R.push({ r: r / w, g: g / w, b: b / w, l: m, v: Math.max(0, L2 / w - m * m) });
  }
  const sc2 = (v) => Math.max(0, Math.min(h, Math.round(v * sc)));
  const segs = [];
  const minH = Math.max(8, Math.round(0.2 * w)), K = Math.max(3, Math.round(0.03 * w));
  const avg = (a, b) => { const o = { r: 0, g: 0, b: 0, l: 0 }; const n = Math.max(1, b - a); for (let y = a; y < b; y++) { o.r += R[y].r; o.g += R[y].g; o.b += R[y].b; o.l += R[y].l; } for (const k in o) o[k] /= n; return o; };
  // score at y: rows [y-K,y) vs [y,y+K) differ; "stays changed": also rows [y-3K,y) vs [y,y+3K) must differ
  const score = (y, k) => { if (y - k < 0 || y + k > h) return 0; const A = avg(y - k, y), B = avg(y, y + k); return Math.abs(A.l - B.l) + Math.hypot(A.r - B.r, A.g - B.g, A.b - B.b) / 441 * 0.6; };
  const cand = []; // { y, s }
  for (let y = K; y <= h - K; y++) {
    const s1 = score(y, K), s2 = score(y, Math.min(3 * K, y, h - y));
    const s = Math.min(s1, s2 * 1.4);
    if (s1 > 0.12 && s > 0.1) cand.push({ y, s: s1 });
  }
  // non-maximum suppression in a window of minH / 2
  const peaks = [];
  for (const c of cand.sort((a, b) => b.s - a.s)) if (!peaks.some((p) => Math.abs(p.y - c.y) < minH / 2)) peaks.push(c);
  // gaps: long runs of near-uniform rows (same colour, tiny variance), the boundary goes in the middle
  const gapMin = Math.max(minH / 2, Math.round(0.12 * w));
  for (let y = 0; y < h;) {
    if (R[y].v > 0.0008) { y++; continue; }
    let e = y; while (e + 1 < h && R[e + 1].v <= 0.0008 && Math.abs(R[e + 1].l - R[y].l) < 0.04) e++;
    if (e - y + 1 >= gapMin && y > 0 && e < h - 1) { const m = Math.round((y + e) / 2); if (!peaks.some((p) => Math.abs(p.y - m) < minH)) peaks.push({ y: m, s: 0.05 }); }
    y = e + 1;
  }
  // enforce min band height: drop the weakest boundary that makes a band too small, until stable
  if (given) { /* measuring given ranges: no detection needed */ } else {
  let bounds = peaks.sort((a, b) => a.y - b.y).filter((p) => p.y >= minH && p.y <= h - minH);
  for (;;) {
    const ys = [0, ...bounds.map((b) => b.y), h]; let bad = -1, bs = 1e9;
    for (let i = 1; i < ys.length - 1; i++) if ((ys[i] - ys[i - 1] < minH || ys[i + 1] - ys[i] < minH) && bounds[i - 1].s < bs) { bs = bounds[i - 1].s; bad = i - 1; }
    if (bad < 0) break; bounds.splice(bad, 1);
  }
  while (bounds.length > 11) { let k = 0; for (let i = 1; i < bounds.length; i++) if (bounds[i].s < bounds[k].s) k = i; bounds.splice(k, 1); }
  let ys = [0, ...bounds.map((b) => b.y), h], method = 'edges';
  if (ys.length - 1 < 3) { // fallback: even chunks of about 0.6 x width
    const n = Math.max(h < 0.8 * w ? 1 : 3, Math.min(12, Math.round(h / (0.6 * w)))); ys = Array.from({ length: n + 1 }, (_, i) => Math.round(i * h / n)); method = 'even';
  }
  for (let b = 0; b < ys.length - 1; b++) segs.push({ a: ys[b], e: ys[b + 1], y0: Math.round(ys[b] / sc), y1: b === ys.length - 2 ? H0 : Math.round(ys[b + 1] / sc) });
  segs.method = method;
  }
  if (given) for (const g of given) { const a = Math.min(h - 1, sc2(g.y)); segs.push({ a, e: Math.max(a + 1, sc2(g.y + g.h)), y0: Math.round(g.y), y1: Math.round(g.y + g.h) }); }
  // per band stats
  const bands = [];
  for (let b = 0; b < segs.length; b++) {
    const { a, e, y0, y1 } = segs[b]; const buckets = new Map(); let n = 0, L = 0, S = 0, sn = 0, sat = 0;
    for (let y = a; y < e; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, r = d[i], g = d[i + 1], bl = d[i + 2]; n++;
      const k = ((r >> 4) << 8) | ((g >> 4) << 4) | (bl >> 4); const o = buckets.get(k) || { c: 0, r: 0, g: 0, b: 0 }; o.c++; o.r += r; o.g += g; o.b += bl; buckets.set(k, o);
      const q = hsl(r, g, bl); L += q.l; if (q.l > 0.08 && q.l < 0.94) { S += q.s; sn++; if (q.s > 0.45 && q.l > 0.2 && q.l < 0.85) sat++; }
    }
    const list = [...buckets.values()].map((o) => ({ r: o.r / o.c, g: o.g / o.c, b: o.b / o.c, c: o.c })).sort((p, q) => q.c - p.c);
    const merged = [];
    for (const o of list) { const hit = merged.find((m) => Math.hypot(m.r - o.r, m.g - o.g, m.b - o.b) < 34); if (hit) { const t = hit.c + o.c; hit.r = (hit.r * hit.c + o.r * o.c) / t; hit.g = (hit.g * hit.c + o.g * o.c) / t; hit.b = (hit.b * hit.c + o.b * o.c) / t; hit.c = t; } else merged.push({ ...o }); }
    merged.sort((p, q) => q.c - p.c);
    const palette = merged.slice(0, 5).map((m) => ({ hex: '#' + [m.r, m.g, m.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''), share: +(m.c / n * 100).toFixed(1) }));
    const meanLightness = +(L / n).toFixed(3), meanSaturation = sn ? +(S / sn).toFixed(3) : 0;
    const tone = sat / n > 0.25 ? 'accent' : meanLightness < 0.42 ? 'dark' : 'light';
    bands.push({ i: b + 1, y: y0, h: y1 - y0, tone, palette, meanLightness, meanSaturation });
  }
  return { width: W0, height: H0, method: given ? 'given' : segs.method, bands };
}

// Runs in the page. Crops rects {x,y,w,h} from src at `scale` (>=1 upscales with smoothing); returns base64 PNGs.
export async function cropInPage({ src, rects, scale = 1 }) {
  const img = new Image(); img.src = src; await img.decode();
  const out = [];
  for (const r of rects) {
    const x = Math.max(0, Math.round(r.x)), y = Math.max(0, Math.round(r.y));
    const w = Math.max(1, Math.min(img.naturalWidth - x, Math.round(r.w))), h = Math.max(1, Math.min(img.naturalHeight - y, Math.round(r.h)));
    const cv = document.createElement('canvas'); cv.width = Math.round(w * scale); cv.height = Math.round(h * scale);
    const cx = cv.getContext('2d'); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
    cx.drawImage(img, x, y, w, h, 0, 0, cv.width, cv.height);
    out.push(cv.toDataURL('image/png').split(',')[1]);
  }
  return out;
}
