#!/usr/bin/env node
// website-from-references / compare — put a built page next to the reference it was mapped from.
//
//   node compare.mjs <page.html|url> --ref <.site-refs/refs/<name> dir | image file> [--width 1440] [--out .site-refs/compare]
//
// Renders the page at --width (full page, fonts and images loaded, scrolled through once, animations and transitions off,
// [data-reveal], .reveal, [class*="reveal"] & co forced visible: lib/reveal.mjs), finds its sections ([data-ref-band] elements; else the top-level
// children of main/body taller than 200px). The reference is a study.mjs --images folder (card.json
// bands) or a plain image (sliced with lib/bands.mjs). Mark which page section copies which reference
// band with data-ref-band="N" (1-based band index from card.json / the bands/ files). Writes to --out:
//   overview.jpg  reference and page full height side by side (~700px each), with titles
//   pair-NN.jpg   reference band N | page section marked data-ref-band="N", equal width
//   seq.jpg       without data-ref-band: reference bands column vs page sections column, in order
//   report.json   everything below, printed as a short summary:
//     palette (top colours, "colour not in the reference", accent share), rhythm (light/dark/accent
//     tone sequence), pictures (mean saturation/lightness of img/video/background areas vs the reference),
//     layout (per pair: 24xN lightness-grid Pearson correlation: >0.85 "very close: re-compose", 0.25-0.85 related, <0.25 re-composed;
//     closeness only detects copying, drift is judged by palette, rhythm, pictures and the signature elements),
//     density (reference band height / width vs page section height / width at --width, nav/footer left out, total page height
//     in widths; per-section table: section id/class + first heading, band, page and band WxH, ratio, "taller by N%" over 30%, also in report.json density.table;
//     sequence: sum of page section heights / width vs the mapped bands / ref width, each band counted per use; plus how many sections are >30% taller than their band; "page is sparser than the reference by N%" uses the larger of that and the per-piece mean (>30%); first-screen picture coverage).
// These are notes for a designer, never a verdict: exit 0 unless the page cannot be rendered.
// Zero dependencies: headless Chrome through lib/cdp.mjs. Node 22+.
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, statSync } from 'node:fs';
import { resolve, join, extname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Browser, sleep } from './lib/cdp.mjs';
import { sliceBandsInPage, dataUrlOf, pageMap } from './lib/bands.mjs';
import { resolveOut, scriptCmd } from './lib/paths.mjs';
import { REVEAL_CSS, INJECT, revealAll } from './lib/reveal.mjs';
import { measureHero, judgeHero } from './lib/firstscreen.mjs';

const args = process.argv.slice(2);
const flag = (name, def) => { const i = args.indexOf('--' + name); if (i === -1) return def; const v = args[i + 1]; args.splice(i, 2); return v; };
const refArg = flag('ref', '');
const width = Math.max(320, Number(flag('width', '1440')) || 1440);
const heroFlag = flag('hero', null);
const outDir = resolveOut(flag('out', '.site-refs/compare'));
const target = args.find((a) => !a.startsWith('--'));
if (!target || !refArg || args.includes('-h')) {
  console.error('usage: node compare.mjs <page.html|url> --ref <.site-refs/refs/<name> dir | image file> [--width 1440] [--out .site-refs/compare]');
  process.exit(2);
}
const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif', '.bmp': 'image/bmp' };
const IMG = new Set(Object.keys(MIME));

// ---- reference ------------------------------------------------------------------------------------
const refPath = resolve(refArg);
if (!existsSync(refPath)) { console.error('reference not found: ' + refPath); process.exit(2); }
let refFile = refPath, cardBands = null;
if (statSync(refPath).isDirectory()) {
  let card = null; try { card = JSON.parse(readFileSync(join(refPath, 'card.json'), 'utf8')); } catch {}
  const im = card && (card.images || []).find((i) => i.bands && i.bands.length) || card && (card.images || []).find((i) => i.height / i.width > 1.3) || card && (card.images || [])[0];
  if (im) { refFile = join(refPath, im.file); if (im.bands && im.bands.length) cardBands = im.bands; }
  else { const f = readdirSync(refPath).filter((x) => IMG.has(extname(x).toLowerCase()) && !/^sheet/.test(x)).sort()[0]; if (!f) { console.error('no image in ' + refPath); process.exit(2); } refFile = join(refPath, f); }
}
if (!existsSync(refFile)) { console.error('reference image not found: ' + refFile); process.exit(2); }
const refSrc = dataUrlOf(readFileSync(refFile), MIME[extname(refFile).toLowerCase()] || 'image/png');

// ---- browser-side functions (self-contained, serialised by page.eval) ------------------------------

// In the rendered page: wait for pictures, find sections and picture areas (document coordinates).
async function inspectPage() {
  for (const i of document.images) { if (i.loading === 'lazy') i.loading = 'eager'; }
  const step = Math.max(400, innerHeight * 0.8), total = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
  for (let y = 0; y < total; y += step) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
  scrollTo(0, 0);
  await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
  try { await document.fonts.ready; } catch {}
  await new Promise((r) => setTimeout(r, 400));
  const doc = (el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.left + scrollX), y: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height) }; };
  const vis = (el) => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
  const name = (el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : '');
  const head = (el) => { const t = el.querySelector('h1,h2,h3,h4'); return t ? t.textContent.replace(/\s+/g, ' ').trim().slice(0, 30) : ''; };
  const skip = /^(SCRIPT|STYLE|LINK|NOSCRIPT|TEMPLATE)$/;
  let parent = document.querySelector('main') || document.body;
  let kids = [...parent.children].filter((e) => !skip.test(e.tagName) && vis(e));
  if (kids.length < 2 && kids.length === 1) { const k2 = [...kids[0].children].filter((e) => !skip.test(e.tagName) && vis(e)); if (k2.length >= 2) kids = k2; }
  if (kids.length < 2 && parent !== document.body) kids = [...document.body.children].filter((e) => !skip.test(e.tagName) && vis(e));
  const sections = kids.map((e) => ({ ...doc(e), name: name(e), head: head(e), band: e.getAttribute('data-ref-band') })).filter((s) => s.h > 200);
  const annotated = [...document.querySelectorAll('[data-ref-band]')].filter(vis).map((e) => ({ ...doc(e), name: name(e), head: head(e), band: e.getAttribute('data-ref-band') }));
  // picture areas: img, video, canvas, element backgrounds with url()
  const pics = [];
  for (const e of document.querySelectorAll('img, video, picture, canvas, svg image, *')) {
    if (skip.test(e.tagName)) continue;
    const isPic = /^(IMG|VIDEO|CANVAS)$/.test(e.tagName) || (e.tagName !== 'BODY' && e.tagName !== 'HTML' && /url\(/.test(getComputedStyle(e).backgroundImage) && !/gradient/.test(getComputedStyle(e).backgroundImage.replace(/url\([^)]*\)/g, '')));
    if (!isPic || !vis(e)) continue;
    const r = doc(e); if (r.w * r.h < 40 * 40) continue; pics.push(r);
  }
  const foldH = 900, cell = 10, cw = Math.ceil(innerWidth / cell), ch = Math.ceil(foldH / cell), grid = new Uint8Array(cw * ch);
  for (const r of pics) { const x0 = Math.max(0, Math.floor(r.x / cell)), x1 = Math.min(cw, Math.ceil((r.x + r.w) / cell)), y0 = Math.max(0, Math.floor(r.y / cell)), y1 = Math.min(ch, Math.ceil((r.y + r.h) / cell)); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) grid[y * cw + x] = 1; }
  const foldCover = Math.round(grid.reduce((a, b) => a + b, 0) / grid.length * 100);
  return { foldCover, docH: Math.max(document.documentElement.scrollHeight, document.body.scrollHeight), sections, annotated, pics, title: document.title };
}

// Registers an image in the helper page; returns a blob URL that later calls can use as src.
async function registerImage(dataUrl) { return URL.createObjectURL(await (await fetch(dataUrl)).blob()); }

// Palette, accent, picture stats and lightness grids. All inputs are blob URLs + document rects.
async function measureImages(o) {
  const load = async (s) => { const i = new Image(); i.src = s; await i.decode(); return i; };
  const hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let s = 0, h = 0; if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return { h, s, l }; };
  const pixels = (img, x, y, w, h, outW) => { const ow = Math.max(1, Math.min(outW, Math.round(w))), oh = Math.max(1, Math.round(h * ow / w)); const cv = document.createElement('canvas'); cv.width = ow; cv.height = oh; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.fillStyle = '#fff'; cx.fillRect(0, 0, ow, oh); cx.imageSmoothingQuality = 'high'; cx.drawImage(img, x, y, w, h, 0, 0, ow, oh); return { d: cx.getImageData(0, 0, ow, oh).data, w: ow, h: oh }; };
  const palette = (d) => {
    const m = new Map(); const n = d.length / 4;
    for (let i = 0; i < d.length; i += 4) { const k = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4); const o = m.get(k) || { c: 0, r: 0, g: 0, b: 0 }; o.c++; o.r += d[i]; o.g += d[i + 1]; o.b += d[i + 2]; m.set(k, o); }
    const list = [...m.values()].map((o) => ({ r: o.r / o.c, g: o.g / o.c, b: o.b / o.c, c: o.c })).sort((a, b) => b.c - a.c); const out = [];
    for (const o of list) { const hit = out.find((q) => Math.hypot(q.r - o.r, q.g - o.g, q.b - o.b) < 40); if (hit) { const t = hit.c + o.c; hit.r = (hit.r * hit.c + o.r * o.c) / t; hit.g = (hit.g * hit.c + o.g * o.c) / t; hit.b = (hit.b * hit.c + o.b * o.c) / t; hit.c = t; } else out.push({ ...o }); }
    return out.sort((a, b) => b.c - a.c).map((q) => { const k = hsl(q.r, q.g, q.b); return { hex: '#' + [q.r, q.g, q.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''), share: +(q.c / n * 100).toFixed(1), h: Math.round(k.h), s: +k.s.toFixed(2), l: +k.l.toFixed(2) }; });
  };
  const stats = (d) => { let L = 0, S = 0, sn = 0, acc = 0, n = d.length / 4; for (let i = 0; i < d.length; i += 4) { const q = hsl(d[i], d[i + 1], d[i + 2]); L += q.l; if (q.l > 0.08 && q.l < 0.94) { S += q.s; sn++; if (q.s > 0.45 && q.l > 0.2 && q.l < 0.85) acc++; } } return { lightness: +(L / n).toFixed(3), saturation: sn ? +(S / sn).toFixed(3) : 0, accent: +(acc / n * 100).toFixed(1) }; };
  const ref = await load(o.ref), pg = await load(o.page);
  const rp = pixels(ref, 0, 0, ref.naturalWidth, ref.naturalHeight, 240), pp = pixels(pg, 0, 0, pg.naturalWidth, pg.naturalHeight, 240);
  const res = { ref: { palette: palette(rp.d).slice(0, 8), ...stats(rp.d) }, page: { palette: palette(pp.d).slice(0, 8), ...stats(pp.d) } };
  // picture areas of the page: area-weighted mean saturation / lightness (same filter as the reference stats)
  let A = 0, S = 0, L = 0;
  for (const r of o.pics) { const y = Math.max(0, r.y), h = Math.min(pg.naturalHeight, r.y + r.h) - y, x = Math.max(0, r.x), w = Math.min(pg.naturalWidth, r.x + r.w) - x; if (h < 4 || w < 4) continue; const q = pixels(pg, x, y, w, h, 120), s = stats(q.d); const a = w * h; A += a; S += s.saturation * a; L += s.lightness * a; }
  res.pictures = { count: o.pics.length, area: A, saturation: A ? +(S / A).toFixed(3) : null, lightness: A ? +(L / A).toFixed(3) : null, pageShare: +(A / (pg.naturalWidth * pg.naturalHeight) * 100).toFixed(1) };
  // layout pairs: lightness grid 24 x N, Pearson correlation
  res.pairs = [];
  for (const p of o.pairs) {
    const ra = p.ref.h / ref.naturalWidth, pa = p.page.h / pg.naturalWidth, N = Math.max(4, Math.min(60, Math.round(24 * (ra + pa) / 2)));
    const grid = (img, r) => { const q = pixels(img, 0, r.y, img.naturalWidth, Math.min(r.h, img.naturalHeight - r.y), 24); const cv = document.createElement('canvas'); cv.width = 24; cv.height = N; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.imageSmoothingQuality = 'high'; const t = document.createElement('canvas'); t.width = q.w; t.height = q.h; t.getContext('2d').putImageData(new ImageData(q.d, q.w, q.h), 0, 0); cx.drawImage(t, 0, 0, 24, N); const d = cx.getImageData(0, 0, 24, N).data; const out = []; for (let i = 0; i < d.length; i += 4) out.push(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]); return out; };
    const a = grid(ref, p.ref), b = grid(pg, p.page); const ma = a.reduce((x, y) => x + y, 0) / a.length, mb = b.reduce((x, y) => x + y, 0) / b.length;
    let sab = 0, saa = 0, sbb = 0; for (let i = 0; i < a.length; i++) { sab += (a[i] - ma) * (b[i] - mb); saa += (a[i] - ma) ** 2; sbb += (b[i] - mb) ** 2; }
    res.pairs.push({ id: p.id, r: saa < 1 || sbb < 1 ? null : +(sab / Math.sqrt(saa * sbb)).toFixed(3) });
  }
  return res;
}

// Draws a side-by-side / column image from crops; returns a base64 JPEG. items: [{src, x,y,w,h, col, title}]
async function compose(o) {
  const load = async (s) => { const i = new Image(); i.src = s; await i.decode(); return i; };
  const imgs = {}; for (const k of Object.keys(o.srcs)) imgs[k] = await load(o.srcs[k]);
  const T = 26, G = 12, CW = o.colWidth; const cols = o.cols.length; let colH = o.cols.map(() => T);
  const placed = [];
  o.items.forEach((it) => { const sc = CW / it.w; const h = Math.max(1, Math.round(it.h * sc)); const c = it.col; placed.push({ ...it, sc, dh: h, dx: c * (CW + G) + G, dy: colH[c] + (it.gap ? G : 0) }); colH[c] += h + (it.gap ? G : 0) + (it.label ? 0 : 0); });
  const H = Math.max(...colH) + G, W = cols * (CW + G) + G;
  let fit = 1; const maxPix = 1.2e8; if (W * H > maxPix) fit = Math.sqrt(maxPix / (W * H));
  const cv = document.createElement('canvas'); cv.width = Math.round(W * fit); cv.height = Math.round(H * fit); const cx = cv.getContext('2d'); cx.scale(fit, fit);
  cx.fillStyle = '#222'; cx.fillRect(0, 0, W, H); cx.imageSmoothingQuality = 'high';
  cx.fillStyle = '#fff'; cx.font = '600 14px system-ui, sans-serif'; cx.textBaseline = 'middle';
  o.cols.forEach((t, c) => cx.fillText(t, c * (CW + G) + G, T / 2 + 2));
  for (const p of placed) {
    cx.drawImage(imgs[p.src], p.x, p.y, p.w, Math.min(p.h, imgs[p.src].naturalHeight - p.y), p.dx, p.dy, CW, p.dh);
    if (p.label) { cx.font = '600 12px system-ui, sans-serif'; const tw = cx.measureText(p.label).width + 12; cx.fillStyle = '#000c'; cx.fillRect(p.dx + 4, p.dy + 4, tw, 20); cx.fillStyle = '#fff'; cx.textBaseline = 'middle'; cx.fillText(p.label, p.dx + 10, p.dy + 14); }
  }
  return cv.toDataURL('image/jpeg', 0.85).split(',')[1];
}

// ---- run --------------------------------------------------------------------------------------------
const isUrl = /^https?:\/\//i.test(target) || /^file:\/\//i.test(target);
const pageUrl = isUrl ? target : (existsSync(resolve(target)) ? pathToFileURL(resolve(target)).href : null);
if (!pageUrl) { console.error('page not found: ' + target); process.exit(2); }
mkdirSync(outDir, { recursive: true });
const br = await Browser.launch({ width });
let rendered, shot, heroM = null;
try {
  const pg = await br.newPage({ width, height: 900, dsf: 1 });
  try { await pg.goto(pageUrl, { timeoutMs: 30000, settleMs: 800 }); } catch (e) { console.error('cannot render page: ' + e.message); await br.close(); process.exit(1); }
  await pg.eval(INJECT);
  rendered = await pg.eval(inspectPage);
  try { heroM = await pg.eval(measureHero); } catch { heroM = { pic: null, head: null }; }
  await revealAll(pg, { scroll: false }); // pictures and fonts in, reveal hooks shown, then photograph
  shot = await pg.screenshot({ format: 'jpeg', quality: 88, fullPage: true });
  await pg.close();
} catch (e) { console.error('cannot render page: ' + String(e.message || e)); await br.close().catch(() => {}); process.exit(1); }

try {
  const h = await br.newPage({ width: 800, height: 600 });
  await h.goto('about:blank', { settleMs: 0 });
  const refUrl = await h.eval(registerImage, refSrc), pageImg = await h.eval(registerImage, 'data:image/jpeg;base64,' + shot);
  // reference bands
  const refSlice = await h.eval(sliceBandsInPage, refUrl);
  const refW = refSlice.width, refH = refSlice.height;
  const refBands = cardBands && cardBands.length ? cardBands.map((b) => ({ i: b.i, y: b.y, h: b.h, tone: b.tone, palette: b.palette, meanLightness: b.meanLightness, meanSaturation: b.meanSaturation })) : refSlice.bands;
  // page sections (limited to what the screenshot holds)
  const maxY = (await h.eval(async (u) => { const i = new Image(); i.src = u; await i.decode(); return i.naturalHeight; }, pageImg));
  const secs = rendered.sections.filter((s) => s.y < maxY).map((s) => ({ ...s, h: Math.min(s.h, maxY - s.y) }));
  const ann = rendered.annotated.filter((s) => s.y < maxY && /^\d+$/.test(s.band || '')).map((s) => ({ ...s, h: Math.min(s.h, maxY - s.y), x: 0, w: width }));
  const rhythmSecs = secs.length ? secs : ann;
  const pageSl = rhythmSecs.length ? await h.eval(sliceBandsInPage, { src: pageImg, ranges: rhythmSecs.map((s) => ({ y: s.y, h: s.h })) }) : { bands: [] };
  const pageBands = pageSl.bands.map((b, k) => ({ ...b, name: rhythmSecs[k].name }));
  // pairs
  const pairs = [];
  for (const a of ann) { const b = refBands.find((x) => x.i === Number(a.band)); if (b) pairs.push({ id: String(a.band).padStart(2, '0'), ref: { y: b.y, h: b.h }, page: { y: a.y, h: a.h }, refBand: b, sec: a }); else console.log(`note: data-ref-band="${a.band}" on ${a.name} has no such reference band (1-${refBands.length})`); }
  const dup = {}; for (const p of pairs) { dup[p.id] = (dup[p.id] || 0) + 1; if (dup[p.id] > 1) p.id += String.fromCharCode(96 + dup[p.id]); }
  const m = await h.eval(measureImages, { ref: refUrl, page: pageImg, pics: rendered.pics, pairs: pairs.map((p) => ({ id: p.id, ref: p.ref, page: p.page })) });
  // images
  const srcs = { r: refUrl, p: pageImg };
  const CW = 700;
  const write = (f, b64) => { writeFileSync(join(outDir, f), Buffer.from(b64, 'base64')); return join(outDir, f); };
  const files = [];
  files.push(write('overview.jpg', await h.eval(compose, { srcs, colWidth: CW, cols: [`reference ${refW}x${refH}`, `page ${width}x${maxY}${rendered.docH > maxY ? ' (cut at ' + maxY + ')' : ''}`], items: [{ src: 'r', x: 0, y: 0, w: refW, h: refH, col: 0 }, { src: 'p', x: 0, y: 0, w: width, h: maxY, col: 1 }] })));
  for (const p of pairs) files.push(write(`pair-${p.id}.jpg`, await h.eval(compose, { srcs, colWidth: CW, cols: [`reference band ${p.refBand.i} (${p.refBand.tone})`, `page ${p.sec.name} y${p.sec.y} h${p.sec.h}`], items: [{ src: 'r', x: 0, y: p.ref.y, w: refW, h: p.ref.h, col: 0 }, { src: 'p', x: 0, y: p.page.y, w: width, h: p.page.h, col: 1 }] })));
  let seqNote = '';
  if (!pairs.length) {
    const items = [...refBands.map((b) => ({ src: 'r', x: 0, y: b.y, w: refW, h: b.h, col: 0, gap: 1, label: `R${b.i} ${b.tone}` })), ...rhythmSecs.map((s, k) => ({ src: 'p', x: 0, y: s.y, w: width, h: s.h, col: 1, gap: 1, label: `P${k + 1} ${pageBands[k].tone} ${s.name}` }))];
    files.push(write('seq.jpg', await h.eval(compose, { srcs, colWidth: 420, cols: ['reference bands', 'page sections'], items })));
    seqNote = 'no data-ref-band attributes on the page: add data-ref-band="N" (1-based reference band, see seq.jpg) to the section mapped to that band to get pair-NN.jpg and layout correlations.';
  }
  // ---- analysis -----------------------------------------------------------------------------------
  const far = (a, b) => Math.abs(a.l - b.l) > 0.2 || Math.abs(a.s - b.s) > 0.35 || (a.s > 0.2 && b.s > 0.2 && Math.min(Math.abs(a.h - b.h), 360 - Math.abs(a.h - b.h)) > 35);
  const refKeep = m.ref.palette.filter((c) => c.share > 2);
  const notIn = m.page.palette.filter((c) => c.share > 3 && !refKeep.some((r) => !far(c, r)));
  const pic = m.pictures;
  const picFlag = pic.saturation != null && m.ref.saturation < 0.12 && pic.saturation > Math.max(0.25, m.ref.saturation + 0.15);
  const rhythm = { ref: refBands.map((b) => b.tone), page: pageBands.map((b) => b.tone) };
  const label = (r) => r == null ? 'n/a (flat image)' : r > 0.85 ? 'very close: re-compose (inspiration.md §1a)' : r < 0.25 ? 're-composed' : 'related';
  // density: how much room a section takes relative to its width, reference vs page (nav/footer left out; only the compared pairs when there are any)
  const chrome = (n) => /^(nav|footer)\b/.test(n || '');
  const dRef = (pairs.length ? pairs.map((p) => p.refBand) : refBands).filter((b) => !chrome(b.name)), dPage = (pairs.length ? pairs.map((p) => p.sec) : rhythmSecs).filter((s) => !chrome(s.name));
  const avg = (a, f) => a.reduce((t, x) => t + f(x), 0) / (a.length || 1);
  const refSec = dRef.length ? avg(dRef, (b) => b.h) / refW : null, pageSec = dPage.length ? avg(dPage, (b) => b.h) / width : null;
  const meanSparser = refSec && pageSec ? Math.round((pageSec / refSec - 1) * 100) : null;
  // whole sequence: every page section against its mapped band, a band counted once per use (a repeated build is not sparseness)
  const seqPage = dPage.length ? dPage.reduce((t, s) => t + s.h, 0) / width : null, seqRef = dRef.length ? dRef.reduce((t, b) => t + b.h, 0) / refW : null;
  const seqSparser = seqRef && seqPage ? Math.round((seqPage / seqRef - 1) * 100) : null;
  const sparser = meanSparser == null && seqSparser == null ? null : Math.max(meanSparser ?? -Infinity, seqSparser ?? -Infinity);
  const table = (pairs.length ? pairs.filter((p) => !chrome(p.sec.name)).map((p) => ({ section: p.sec.name + (p.sec.head ? ` "${p.sec.head}"` : ''), band: p.refBand.i, pageW: p.sec.w, pageH: p.sec.h, refW, refH: p.refBand.h })) : rhythmSecs.map((s, k) => ({ s, k })).filter((x) => !chrome(x.s.name)).map(({ s, k }) => ({ section: s.name + (s.head ? ` "${s.head}"` : ''), band: refBands[k] ? refBands[k].i : null, pageW: s.w, pageH: s.h, refW, refH: refBands[k] ? refBands[k].h : null })))
    .map((r) => { const pr = r.pageH / width, rr = r.refH == null ? null : r.refH / refW, ratio = rr ? +(pr / rr).toFixed(2) : null; return { ...r, pageHeightPerWidth: +pr.toFixed(3), refHeightPerWidth: rr == null ? null : +rr.toFixed(3), ratio, tallerPercent: ratio == null ? null : Math.round((ratio - 1) * 100), taller: ratio != null && ratio > 1.3 }; });
  const density = { basis: pairs.length ? 'paired sections' : 'all sections (matched by order)', referenceBandHeightPerWidth: refSec == null ? null : +refSec.toFixed(3), pageSectionHeightPerWidth: pageSec == null ? null : +pageSec.toFixed(3), meanSparserPercent: meanSparser, sequence: { pageHeightPerWidth: seqPage == null ? null : +seqPage.toFixed(3), referenceHeightPerWidth: seqRef == null ? null : +seqRef.toFixed(3), sparserPercent: seqSparser }, referenceBands: dRef.length, pageSections: dPage.length, referencePageHeightInWidths: +(refH / refW).toFixed(2), pageHeightInWidths: +(rendered.docH / width).toFixed(2), sparserPercent: sparser, sparser: sparser != null && sparser > 30, table, firstScreenPictureCoverage: rendered.foldCover };
  // first screen: agent's fold estimate (hero.json in the reference dir, or --hero) against the page
  const heroPath = heroFlag ? resolve(heroFlag) : (statSync(refPath).isDirectory() ? join(refPath, 'hero.json') : null);
  let heroEst = null, heroErr = null;
  if (heroPath && existsSync(heroPath)) { try { heroEst = JSON.parse(readFileSync(heroPath, 'utf8')); } catch (e) { heroErr = 'cannot read ' + heroPath + ': ' + e.message; } }
  const hj = judgeHero(heroEst, rendered.foldCover, heroM || { pic: null, head: null });
  const firstScreen = { estimateFile: heroEst ? heroPath : null, picture: heroM && heroM.pic, headline: heroM && heroM.head, rows: hj.rows, gaps: heroEst ? hj.gaps : null };
  const layout = m.pairs.map((q) => ({ pair: q.id, correlation: q.r, note: label(q.r) }));
  const report = { page: pageUrl, reference: refFile, width, pageHeight: rendered.docH, files, palette: { reference: m.ref.palette, page: m.page.palette, notInReference: notIn, accentShare: { reference: m.ref.accent, page: m.page.accent } }, rhythm: { reference: rhythm.ref, page: rhythm.page, pageSections: pageBands.map((b) => ({ name: b.name, tone: b.tone, y: b.y, h: b.h })) }, pictures: { ...pic, referenceSaturation: m.ref.saturation, referenceLightness: m.ref.lightness, moreColourfulThanReference: picFlag }, layout, density, firstScreen, notes: [seqNote].filter(Boolean) };
  writeFileSync(join(outDir, 'report.json'), JSON.stringify(report, null, 2));
  const P = (l) => l.slice(0, 6).map((c) => `${c.hex} ${c.share}%`).join(' ');
  const L = [];
  L.push(`== compare ${target}  vs  ${refFile}  (${width}px, page ${rendered.docH}px, ${pageBands.length} sections / ${refBands.length} reference bands)`);
  L.push(`PALETTE  ref: ${P(m.ref.palette)}`, `         page: ${P(m.page.palette)}`);
  L.push(`         accent share (saturated colour): ref ${m.ref.accent}% page ${m.page.accent}%`);
  L.push(notIn.length ? `         colour not in the reference: ${notIn.map((c) => `${c.hex} ${c.share}%`).join(', ')}` : '         every large page colour has a counterpart in the reference');
  L.push(`RHYTHM   ref:  ${pageMap(refBands)}  (${rhythm.ref.join(' ')})`, `         page: ${pageMap(pageBands)}  (${rhythm.page.join(' ')})`);
  L.push(`PICTURES page ${pic.count} picture areas (${pic.pageShare}% of page): saturation ${pic.saturation ?? '-'} lightness ${pic.lightness ?? '-'}; reference overall saturation ${m.ref.saturation} lightness ${m.ref.lightness}${picFlag ? '\n         note: pictures more colourful than the reference' : ''}`);
  L.push(`DENSITY  section height / width: ref ${density.referenceBandHeightPerWidth ?? '-'} (${density.referenceBands} bands) page ${density.pageSectionHeightPerWidth ?? '-'} (${density.pageSections} sections), ${density.basis}, nav/footer left out; whole page ${density.pageHeightInWidths} widths tall, reference ${density.referencePageHeightInWidths}`);
  L.push(`         whole sequence: page ${density.sequence.pageHeightPerWidth ?? '-'} vs reference ${density.sequence.referenceHeightPerWidth ?? '-'} widths (sparser ${density.sequence.sparserPercent ?? '-'}%), mean per piece ${density.meanSparserPercent ?? '-'}%`);
  if (table.length) { L.push('         section                               band  page WxH      ref WxH       h/w page  h/w ref  ratio'); for (const r of table) L.push(`         ${r.section.slice(0, 38).padEnd(38)} ${String(r.band ?? '-').padStart(3)}  ${(r.pageW + 'x' + r.pageH).padEnd(12)}  ${(r.refW + 'x' + (r.refH ?? '-')).padEnd(12)}  ${String(r.pageHeightPerWidth).padStart(8)}  ${String(r.refHeightPerWidth ?? '-').padStart(7)}  ${r.ratio ?? '-'}${r.taller ? `  taller by ${r.tallerPercent}%` : ''}`); }
  { const tall = table.filter((r) => r.taller).length; density.tallSections = tall; density.sections = table.length; if (table.length) L.push(`         ${tall} of ${table.length} section(s) more than 30% taller than their band` + (tall * 2 > table.length ? ': most of the page is looser than the reference' : '')); }
  if (density.sparser) L.push(`         page is sparser than the reference by ${sparser}% (larger of sequence and mean): tighten section padding and gaps to the reference's spacing`);
  L.push(`         first screen (${width}x900): pictures cover ${density.firstScreenPictureCoverage}% of it; reference hero: look at desktop-fold.jpg or the first image band`);
  { const fp = heroM && heroM.pic, fh = heroM && heroM.head;
    L.push('FIRST SCREEN  (' + width + 'x900)' + (heroEst ? '  estimate: ' + heroPath : ''));
    L.push(`         main picture: ${fp ? `${fp.element} ${fp.box.join(',')} (x,y,w,h)` : 'none found'}; headline: ${fh ? `${fh.element} ${fh.fontSize}px "${fh.text}"` : 'none found'}`);
    if (heroEst) { L.push('         field          reference   page        verdict'); for (const r of hj.rows) L.push(`         ${r.field.padEnd(14)} ${String(Array.isArray(r.reference) ? r.reference.join(',') || '-' : r.reference ?? '-').padEnd(11)} ${String(Array.isArray(r.page) ? r.page.join(',') || '-' : r.page ?? '-').padEnd(11)} ${r.verdict}`); L.push(hj.gaps ? `         first screen: ${hj.gaps} gap(s) — kit.md §4a` : '         first screen: matches'); }
    else { if (heroErr) L.push('         ' + heroErr); L.push(`         no hero.json in ${statSync(refPath).isDirectory() ? refPath : (heroFlag || 'the reference dir')}: write the fold estimate (kit.md §4a) to check the first screen`); L.push(`         page: pictureCover ${rendered.foldCover}, bleeds ${fp ? fp.bleeds.join(',') || '-' : '-'}, headlineLines ${fh ? fh.lines : '-'}, headlineWidth ${fh ? fh.widthPercent : '-'}, objectCut ${fp ? fp.objectCut : '-'}`); } }
  L.push(layout.length ? 'LAYOUT   ' + layout.map((q) => `pair ${q.pair}: ${q.correlation ?? '-'} ${q.note}`).join('\n         ') : 'LAYOUT   no pairs');
  if (layout.length) L.push('         Closeness only detects copying. Drift is measured by palette, rhythm, pictures and the signature elements, not by this number.');
  if (seqNote) L.push('NOTE     ' + seqNote);
  L.push('files:   ' + files.join('\n         '), 'report:  ' + join(outDir, 'report.json'));
  console.log(L.join('\n'));
  await h.close();
} catch (e) { console.error('compare failed: ' + String(e.stack || e).slice(0, 500)); await br.close().catch(() => {}); process.exit(1); }
await br.close();
