#!/usr/bin/env node
import {referenceGrid} from './lib/reference-grid.mjs';
// website-from-references / study — measure a reference the way a designer would read it.
//
//   node study.mjs <url> [<url> ...] [--out .site-refs/refs] [--timeout 300] [--resume] [--json] [--by person|self]
//   node study.mjs --images <file|dir|url> [...] [--name senva] [--out .site-refs/refs] [--by person|self]
//
// --by writes <ref>/origin.json {by, source, date}: person = the person gave this reference (default), self = you found it.
// inspect.mjs hides style notes only for person references.
//
// SITE MODE. For each URL: opens it in a real browser at 1440x900 and 390x844, hides cookie banners
// (never clicks), takes the fold at scrollY 0 (verified, before the page is scrolled), scrolls it with
// real wheel input, photographs the scroll, and writes card.json with fonts, type scale, colours,
// sections, frame, components, media, motion and tech, plus a short summary. --timeout <s> caps each
// site (default 300; macOS has no `timeout` command). A site that times out is reported and skipped.
//
// IMAGE MODE (--images). For concept shots from Behance / Dribbble / Pinterest. Those sites block
// headless browsers (BLOCKED), so open the project in a real browser (the built-in browser or Chrome),
// collect the image URLs with a one-line script in its console, then pass them here:
//   [...document.images].map(i=>i.currentSrc).filter(s=>/mir-s3-cdn|cdn.dribbble/.test(s))
// Accepts local image files, folders of images, or direct image URLs (fetched with a browser
// User-Agent). Copies them to <out>/<name>/img-NN.<ext>, builds a contact sheet (sheet.jpg, 1600px
// wide; sheet-2.jpg ... when taller than 4000px) and writes card.json: per image and overall, a
// dominant palette (6 colours with share), average lightness (dark / light), saturation level and
// aspect ratio. Look at the sheet, not at every file.
// PAGE SHOTS: an image taller than 1.3 x its width is sliced into section bands (lib/bands.mjs): full-
// resolution <out>/<name>/bands/NN-<tone>.png (+ NN-<tone>@2x.png when narrower than 1000px, so small
// text reads), and card.json gets `bands` (y, h, tone light|dark|accent, palette, meanLightness,
// meanSaturation, file) and `pageMap` ("light → dark → accent"). With several page shots the bands go to
// bands/<img-NN>/. A i.pinimg.com URL with a size segment (/236x/ /474x/ /736x/) is tried as /originals/ first.
// Zoom into a component of a reference with crop.mjs; compare a built page with it using compare.mjs.
// LIVE MODE also writes card.json `kit`: buttons, cards, panels, labels, lines, printed as a KIT block.
//
// Exit code 0 = at least one URL / image studied. Zero dependencies: drives an installed Chrome. Node 22+.
import { captureQuality, chooseCapture } from './lib/capture-quality.mjs';
import { renameSync, mkdirSync, writeFileSync, readdirSync, unlinkSync, readFileSync, statSync, existsSync, copyFileSync, rmSync } from 'node:fs';
import { resolve, join, extname, basename } from 'node:path';
import { createServer } from 'node:http';
import { Browser, sleep } from './lib/cdp.mjs';
import { resolveOut } from './lib/paths.mjs';
import { sliceBandsInPage, cropInPage, bandFiles, pageMap, isPageShot } from './lib/bands.mjs';

const args = process.argv.slice(2);
const flag = (name, def) => { const i = args.indexOf('--' + name); if (i === -1) return def; const v = args[i + 1]; args.splice(i, 2); return v; };
const has = (name) => { const i = args.indexOf('--' + name); if (i === -1) return false; args.splice(i, 1); return true; };
const outRoot = resolveOut(flag('out', '.site-refs/refs'));
const resume=has('resume');
const asJson = has('json');
const timeoutS = Math.max(5, Number(flag('timeout', '300')) || 300);
const imageName = flag('name', '');
const byArg = flag('by', null);
if (byArg && byArg !== 'person' && byArg !== 'self') { console.error('--by takes person or self'); process.exit(2); }
const refBy = byArg || 'person';
const writeOrigin = (dir, source) => {
  writeFileSync(join(dir, 'origin.json'), JSON.stringify({ by: refBy, source, date: new Date().toISOString().slice(0, 10) }, null, 2));
  if (!byArg) (asJson ? console.error : console.log)('origin: person (pass --by self for a reference you found yourself)');
};
let imageInputs = null; // --images takes every argument up to the next --flag
{ const i = args.indexOf('--images'); if (i !== -1) { let j = i + 1; while (j < args.length && !args[j].startsWith('--')) j++; imageInputs = args.slice(i + 1, j); args.splice(i, j - i); } }
const urls = imageInputs ? [] : args.filter((a) => !a.startsWith('--')).map((u) => (/^https?:\/\//i.test(u) ? u : 'https://' + u));
if ((!urls.length && !(imageInputs && imageInputs.length)) || args.includes('-h')) {
  console.error('usage: node study.mjs <url> [<url> ...] [--out .site-refs/refs] [--timeout 300] [--resume] [--json]\n       node study.mjs --images <file|dir|url> [...] [--name senva] [--out .site-refs/refs]');
  process.exit(2);
}

const slugOf = (u) => {
  const x = new URL(u);
  const host = x.hostname.replace(/^www\./, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();
  const path = x.pathname.split('/').filter(Boolean).slice(0, 2).join('-').replace(/[^a-z0-9-]+/gi, '').toLowerCase();
  return path ? `${host}-${path}` : host;
};

// ---- runs inside the page -------------------------------------------------------------------------

// Hide cookie / consent overlays. Never clicks anything. Returns how many it hid.
function hideOverlays() {
  let n = 0;
  const RE = /cookie|consent|gdpr|privacy|accept/i;
  const VA = innerWidth * innerHeight;
  // known consent widgets: hidden whatever their position
  for (const el of document.querySelectorAll('#onetrust-consent-sdk, #CybotCookiebotDialog, #usercentrics-root, #didomi-host, #truste-consent-track, .cc-window, .cc-banner, .osano-cm-window, #iubenda-cs-banner, .klaro, .qc-cmp2-container, #cookie-law-info-bar, #cookie-notice, .cookie-banner, .cookie-notice, .cookie-consent, [id^="cookie-banner"], [class*="CookieConsent"], [aria-label*="cookie" i], [aria-label*="consent" i]')) {
    if (el.matches('html, body, main, header, nav') || el.contains(document.querySelector('h1'))) continue;
    if (el.style.display !== 'none') { el.style.setProperty('display', 'none', 'important'); n++; }
  }
  for (const el of document.body.querySelectorAll('*')) {
    if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE') continue;
    const cs = getComputedStyle(el);
    const zAbs = parseInt(cs.zIndex, 10);
    if (cs.position !== 'fixed' && cs.position !== 'sticky' && !(cs.position === 'absolute' && Number.isFinite(zAbs) && zAbs >= 1000)) continue;
    if (cs.display === 'none') continue;
    if (el.matches('header, nav') || el.querySelector('header, nav, main, h1')) continue;
    const text = (el.innerText || '').slice(0, 1500);
    const r = el.getBoundingClientRect();
    const cover = (Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0))) / VA;
    // a dimming backdrop: fixed, nearly the whole viewport, hardly any text, semi-transparent or faded
    if (cover > 0.8 && text.trim().length < 40 && !el.querySelector('img, video, canvas, picture')) {
      const m = cs.backgroundColor.match(/rgba?\(([^)]+)\)/);
      const alpha = m ? (m[1].split(/[ ,\/]+/).filter(Boolean).length > 3 ? parseFloat(m[1].split(/[ ,\/]+/).filter(Boolean)[3]) : 1) : 0;
      if ((alpha >= 0.1 && alpha <= 0.95) || (+cs.opacity < 1 && +cs.opacity > 0 && alpha > 0)) { el.style.setProperty('display', 'none', 'important'); n++; continue; }
    }
    if (!text || text.length > 1200 || !RE.test(text)) continue;
    const z = parseInt(cs.zIndex, 10);
    if (cover > 0.15 || (Number.isFinite(z) && z >= 1000)) { el.style.setProperty('display', 'none', 'important'); n++; }
  }
  if (n) for (const e of [document.documentElement, document.body]) {
    e.classList.remove('modal-open', 'no-scroll', 'noscroll', 'overflow-hidden', 'scroll-lock', 'is-locked', 'lock-scroll');
    for (const p of ['overflow', 'overflow-y']) if (getComputedStyle(e).getPropertyValue(p) === 'hidden') e.style.setProperty(p, 'auto', 'important');
  }
  return n;
}

// Turns smooth scrolling off for good: CSS, Lenis, Locomotive. Safe to call again.
function unsmooth() {
  let st = document.getElementById('__wfr_nosmooth');
  if (!st) { st = document.createElement('style'); st.id = '__wfr_nosmooth'; st.textContent = 'html,body,*{scroll-behavior:auto!important}'; document.head.appendChild(st); }
  const out = [];
  try { if (window.lenis) { window.lenis.destroy?.(); out.push('lenis'); } } catch {}
  try { for (const k of ['locomotive', 'locomotiveScroll', 'scroll']) { const o = window[k]; if (o && typeof o.destroy === 'function' && o !== window) { o.destroy(); out.push(k); } } } catch {}
  for (const e of [document.documentElement, document.body]) e.classList.remove('lenis', 'lenis-smooth', 'lenis-stopped', 'lenis-scrolling', 'has-scroll-smooth', 'has-scroll-init');
  return out;
}

// Section tops in document coordinates (page at the top): the same wrapper-opening as measure(), but over the
// whole body so header / main children / footer all count. Returns { docH, tops }.
function sectionBounds() {
  const vh = innerHeight || 900;
  const visible = (c) => !/^(SCRIPT|STYLE|NOSCRIPT|LINK|TEMPLATE)$/.test(c.tagName) && getComputedStyle(c).display !== 'none' && !/^(fixed|absolute)$/.test(getComputedStyle(c).position) && c.getBoundingClientRect().height > 0;
  const kidsOf = (n) => [...n.children].filter(visible);
  let node = document.body;
  for (let i = 0; i < 14; i++) {
    const H = node.getBoundingClientRect().height; const big = kidsOf(node).filter((c) => c.getBoundingClientRect().height > H * 0.9);
    if (big.length === 1 && H > 0) node = big[0]; else break;
  }
  const expand = (els, depth) => els.flatMap((c) => {
    const h = c.getBoundingClientRect().height;
    if (depth > 0 && h > vh * 2.2) {
      const inner = kidsOf(c).filter((k) => k.getBoundingClientRect().height >= 120);
      const covered = inner.reduce((a, k) => a + k.getBoundingClientRect().height, 0);
      if (inner.length >= 2 && covered > h * 0.7) return expand(inner, depth - 1);
      if (inner.length === 1 && inner[0].getBoundingClientRect().height > h * 0.9) return expand(inner, depth);
    }
    return [c];
  });
  const els = expand(kidsOf(node), 4);
  const docH = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
  return { docH, tops: els.map((e) => Math.round(e.getBoundingClientRect().top + scrollY)).filter((t) => t >= 0 && t < docH).sort((a, b) => a - b) };
}

// Runs in the helper page: stitch PNG chunks into one canvas, then cut / contact-sheet it.
function stitchInit(a) { const cv = document.createElement('canvas'); cv.width = a.w; cv.height = a.h; window.__cv = cv; document.body.style.margin = '0'; return true; }
async function stitchDraw(a) { const img = new Image(); img.src = 'data:image/png;base64,' + a.b64; await img.decode(); const cx = window.__cv.getContext('2d'); cx.drawImage(img, 0, a.y); return img.naturalHeight; }
async function stitchOut(q) {
  const cv = window.__cv;
  const blob = await new Promise((r) => cv.toBlob(r, 'image/png'));
  window.__png = URL.createObjectURL(blob);
  const jpg = cv.toDataURL('image/jpeg', q).split(',')[1];
  return { png: window.__png, jpg };
}
// Helper page: which ranges of the stitched canvas are near-uniform (almost no pixel differs from the dominant colour)?
function blankRanges(rects) {
  const cx = window.__cv.getContext('2d', { willReadFrequently: true });
  return rects.map((r) => {
    const w = window.__cv.width, h = Math.max(1, Math.min(r.h, window.__cv.height - r.y)); if (h < 1) return false;
    const d = cx.getImageData(0, r.y, w, h).data, cnt = new Map(); let n = 0;
    for (let y = 0; y < h; y += 3) for (let x = 0; x < w; x += 3) { const i = (y * w + x) * 4, k = ((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3); cnt.set(k, (cnt.get(k) || 0) + 1); n++; }
    let top = 0; for (const v of cnt.values()) if (v > top) top = v;
    return top / n >= 0.995;
  });
}
async function drawTiles(a) {
  const cx = window.__cv.getContext('2d');
  for (const t of a.tiles) { const img = new Image(); img.src = 'data:image/png;base64,' + t.b64; await img.decode(); cx.save(); cx.beginPath(); cx.rect(0, a.y, a.w, a.h); cx.clip(); cx.drawImage(img, 0, a.y + t.y); cx.restore(); }
  return true;
}
async function bandSheet(a) {
  const img = new Image(); img.src = a.src; await img.decode();
  const TW = 300, TH = 240, G = 8, cols = Math.min(5, a.bands.length), rows = Math.ceil(a.bands.length / cols);
  const cv = document.createElement('canvas'); cv.width = cols * (TW + G) + G; cv.height = rows * (TH + G) + G;
  const cx = cv.getContext('2d'); cx.fillStyle = '#1b1b1b'; cx.fillRect(0, 0, cv.width, cv.height);
  a.bands.forEach((b, k) => {
    const x = G + (k % cols) * (TW + G), y = G + Math.floor(k / cols) * (TH + G);
    const sc = Math.min(TW / img.naturalWidth, TH / b.h), w = img.naturalWidth * sc, h = b.h * sc;
    cx.fillStyle = '#fff'; cx.fillRect(x, y, w, h); cx.drawImage(img, 0, b.y, img.naturalWidth, b.h, x, y, w, h);
    cx.fillStyle = '#000c'; cx.fillRect(x, y, 26, 18); cx.fillStyle = '#fff'; cx.font = '600 12px system-ui,sans-serif'; cx.fillText(String(b.i).padStart(2, '0'), x + 5, y + 13);
  });
  return cv.toDataURL('image/jpeg', 0.85).split(',')[1];
}

function pageState() {
  return { y: Math.round(scrollY), h: Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0), vh: innerHeight };
}

function blockCheck() {
  const title = document.title || '';
  const text = (document.body ? document.body.innerText : '') || '';
  const RE = /captcha|just a moment|access denied|attention required|verify you are human|403 forbidden/i;
  if (RE.test(title)) return 'title says "' + title.slice(0, 60) + '"';
  const m = text.slice(0, 600).match(RE);
  if (m && text.length < 1500) return 'page text says "' + m[0] + '"';
  if (text.trim().length < 80) return 'page has almost no text (' + text.trim().length + ' chars)';
  return null;
}

// The big measurement. Self-contained: it is serialised and run in the page.
function measure(opt) {
  const VW = innerWidth, VH = innerHeight;
  const docH = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
  const SX = scrollX, SY = scrollY;
  const round = (n, d = 2) => +n.toFixed(d);
  const median = (a) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const cache = new Map();
  const parse = (c) => {
    if (!c) return null;
    if (cache.has(c)) return cache.get(c);
    let out = null;
    const m = c.match(/^rgba?\(([^)]+)\)$/);
    if (m) { const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); out = { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; }
    else if (c !== 'transparent') {
      try { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; out = { r: d[0], g: d[1], b: d[2], a: d[3] / 255 }; } catch {}
    } else out = { r: 0, g: 0, b: 0, a: 0 };
    cache.set(c, out); return out;
  };
  const hex = (k) => '#' + [k.r, k.g, k.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
  const chroma = (k) => Math.max(k.r, k.g, k.b) - Math.min(k.r, k.g, k.b);
  const dist = (a, b) => Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);
  const cluster = (items) => {
    const byKey = new Map();
    for (const it of items) { const key = it.c.r + ',' + it.c.g + ',' + it.c.b; const e = byKey.get(key); if (e) e.w += it.w; else byKey.set(key, { c: it.c, w: it.w }); }
    const cl = [];
    for (const it of [...byKey.values()].sort((a, b) => b.w - a.w)) {
      const hit = cl.find((k) => dist(k.c, it.c) < 18);
      if (hit) hit.w += it.w; else cl.push({ c: { r: it.c.r, g: it.c.g, b: it.c.b }, w: it.w });
    }
    const tot = cl.reduce((a, k) => a + k.w, 0) || 1;
    return cl.sort((a, b) => b.w - a.w).map((k) => ({ hex: hex(k.c), share: round((k.w / tot) * 100, 1), _c: k.c }));
  };
  const strip = (l) => l.map(({ hex, share }) => ({ hex, share }));
  const clipArea = (r) => Math.max(0, Math.min(r.right, VW) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, docH) - Math.max(r.top, 0));
  const docRect = (r) => ({ left: r.left + SX, right: r.right + SX, top: r.top + SY, bottom: r.bottom + SY, width: r.width, height: r.height });
  const px = (v) => parseFloat(v) || 0;

  const els = [];
  for (const el of [...document.body.querySelectorAll('*')].slice(0, 16000)) {
    if (el instanceof SVGElement && el.tagName.toLowerCase() !== 'svg') continue;
    if (/^(SCRIPT|STYLE|NOSCRIPT|LINK|META|TEMPLATE|HEAD|TITLE)$/.test(el.tagName)) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none') continue;
    const r = docRect(el.getBoundingClientRect());
    els.push({ el, cs, r, vis: cs.visibility !== 'hidden' && +cs.opacity > 0.02 });
  }
  const tag = (e) => e.el.tagName;

  // text entries: elements with direct non-whitespace text; area from the real text rectangles
  const T = [];
  const range = document.createRange();
  for (const e of els) {
    if (!e.vis) continue;
    let chars = 0, area = 0, l = 1e9, rr = -1e9, t = 1e9, b = -1e9, txt = '';
    for (const n of e.el.childNodes) {
      if (n.nodeType !== 3 || !n.nodeValue.trim()) continue;
      range.selectNodeContents(n);
      for (const q of range.getClientRects()) {
        if (q.width < 1 || q.height < 1) continue;
        const d = docRect(q); const a = clipArea(d);
        if (!a) continue;
        area += a; l = Math.min(l, d.left); rr = Math.max(rr, d.right); t = Math.min(t, d.top); b = Math.max(b, d.bottom);
      }
      chars += n.nodeValue.trim().length; txt += n.nodeValue.trim() + ' ';
    }
    if (!chars || !area || l >= VW || rr <= 0) continue;
    const cs = e.cs; const fs = px(cs.fontSize);
    let lh = px(cs.lineHeight); if (cs.lineHeight === 'normal' || !lh) lh = fs * 1.2;
    const ls = cs.letterSpacing === 'normal' ? 0 : px(cs.letterSpacing);
    T.push({ e, el: e.el, tag: tag(e), text: txt.trim().replace(/\s+/g, ' '), chars, area, fs, lh, ls, fw: cs.fontWeight, tt: cs.textTransform, ta: cs.textAlign, color: parse(cs.color), ff: cs.fontFamily, left: l, right: rr, top: t, bottom: b, boxW: e.r.width });
  }
  const textArea = T.reduce((a, t) => a + t.area, 0) || 1;
  const firstFam = (ff) => (ff.split(',')[0] || '').trim().replace(/^["']|["']$/g, '');

  // fonts
  const famMap = new Map();
  for (const t of T) {
    const f = firstFam(t.ff); const m = famMap.get(f) || { family: f, area: 0, count: 0, weights: new Set(), sizes: new Set() };
    m.area += t.area; m.count++; m.weights.add(t.fw); m.sizes.add(Math.round(t.fs)); famMap.set(f, m);
  }
  const byFamily = [...famMap.values()].sort((a, b) => b.area - a.area).slice(0, 8).map((m) => ({ family: m.family, share: round((m.area / textArea) * 100, 1), count: m.count, weights: [...m.weights].sort(), sizes: [...m.sizes].sort((a, b) => a - b).slice(-12) }));
  const loaded = new Set();
  try { document.fonts.forEach((f) => { if (f.status === 'loaded') loaded.add(f.family.replace(/^["']|["']$/g, '')); }); } catch {}

  // type scale
  const sizeMap = new Map();
  for (const t of T) { const k = Math.round(t.fs); sizeMap.set(k, (sizeMap.get(k) || 0) + t.area); }
  const sizes = [...sizeMap].sort((a, b) => b[1] - a[1]).slice(0, 10).sort((a, b) => b[0] - a[0]).map(([p, a]) => ({ px: p, share: round((a / textArea) * 100, 1) }));
  const dsp = [...T].sort((a, b) => b.fs - a.fs || b.area - a.area)[0];
  const display = dsp ? { px: Math.round(dsp.fs), vw: round((dsp.fs / VW) * 100), weight: dsp.fw, lineHeight: round(dsp.lh / dsp.fs), letterSpacingEm: round(dsp.ls / dsp.fs, 3), textTransform: dsp.tt, text: dsp.text.slice(0, 80) } : null;
  const blocks0 = T.filter((t) => t.chars >= 40);
  const blocks = blocks0.some((t) => t.fs >= 12 && t.fs <= 24) ? blocks0.filter((t) => t.fs >= 12 && t.fs <= 24) : blocks0;
  const bMap = new Map();
  for (const t of (blocks.length ? blocks : T)) { const k = Math.round(t.fs); bMap.set(k, (bMap.get(k) || 0) + t.area); }
  const bodyPx = [...bMap].sort((a, b) => b[1] - a[1])[0];
  const bodySet = bodyPx ? (blocks.length ? blocks : T).filter((t) => Math.round(t.fs) === bodyPx[0]) : [];
  const body = bodyPx ? { px: bodyPx[0], lineHeight: round(median(bodySet.map((t) => t.lh / t.fs))), measure: Math.round(median(bodySet.map((t) => t.boxW / (t.fs * 0.5)))) } : null;
  const ratio = display && body ? round(display.px / body.px, 1) : null;

  // headings
  const headings = [...document.querySelectorAll('h1,h2,h3')].filter((h) => { const r = h.getBoundingClientRect(); return r.height > 0 && getComputedStyle(h).display !== 'none'; }).slice(0, 15).map((h) => {
    const cs = getComputedStyle(h); const txt = h.innerText.trim().replace(/\s+/g, ' ');
    let lh = px(cs.lineHeight); if (!lh) lh = px(cs.fontSize) * 1.2;
    return { tag: h.tagName.toLowerCase(), text: txt.slice(0, 100), words: txt.split(' ').filter(Boolean).length, chars: txt.length, lines: Math.max(1, Math.round(h.getBoundingClientRect().height / lh)) };
  });

  // colours
  const bgItems = []; const fillItems = [];
  for (const e of els) {
    if (!e.vis) continue;
    const c = parse(e.cs.backgroundColor);
    if (!c || c.a <= 0.05) continue;
    const a = clipArea(e.r); if (!a) continue;
    bgItems.push({ c, w: a });
    if ((tag(e) === 'A' || tag(e) === 'BUTTON') && e.r.width < 700) fillItems.push({ c, w: a });
  }
  const htmlC = parse(getComputedStyle(document.documentElement).backgroundColor), bodyC = parse(getComputedStyle(document.body).backgroundColor);
  if ((!htmlC || htmlC.a <= 0.05) && (!bodyC || bodyC.a <= 0.05)) bgItems.push({ c: { r: 255, g: 255, b: 255, a: 1 }, w: VW * docH });
  const bgCl = cluster(bgItems), txCl = cluster(T.map((t) => ({ c: t.color, w: t.area }))), flCl = cluster(fillItems);
  const ground = bgCl[0]?.hex || '#ffffff';
  const gC = bgCl[0]?._c || { r: 255, g: 255, b: 255 };
  // Inverse sections can make the most frequent text colour identical to the page ground.
  const textCandidate = txCl.find(t => dist(t._c, gC) >= 40);
  const ink = textCandidate?.hex || null, iC = textCandidate?._c || gC;
  const accent = []; const seen = [];
  for (const k of [...flCl, ...txCl, ...bgCl]) {
    if (chroma(k._c) < 40 || dist(k._c, gC) < 40 || dist(k._c, iC) < 40 || seen.some((s) => dist(s, k._c) < 40)) continue;
    seen.push(k._c); accent.push(k.hex); if (accent.length >= 5) break;
  }
  const colours = { backgrounds: strip(bgCl.slice(0, 8)), text: strip(txCl.slice(0, 8)), fills: strip(flCl.slice(0, 8)), ground, ink, accentCandidates: accent };

  // sections
  const kidsOf = (n) => [...n.children].filter((c) => !/^(SCRIPT|STYLE|NOSCRIPT|LINK|TEMPLATE)$/.test(c.tagName) && getComputedStyle(c).display !== 'none' && getComputedStyle(c).position !== 'fixed' && c.getBoundingClientRect().height > 0);
  const findSections = (start) => {
    let node = start;
    for (let i = 0; i < 14; i++) {
      const H = node.getBoundingClientRect().height; const big = kidsOf(node).filter((c) => c.getBoundingClientRect().height > H * 0.9);
      if (big.length === 1 && H > 0) node = big[0]; else break;
    }
    // A block taller than ~2 screens that is itself a stack of tall children is a wrapper, not a
    // section: open it (a few levels deep) so a page built as main > div > sections is still read.
    const vh = innerHeight || 900;
    const expand = (els, depth) => els.flatMap((c) => {
      const h = c.getBoundingClientRect().height;
      if (depth > 0 && h > vh * 2.2) {
        const inner = kidsOf(c).filter((k) => k.getBoundingClientRect().height >= 160);
        const covered = inner.reduce((a, k) => a + k.getBoundingClientRect().height, 0);
        if (inner.length >= 2 && covered > h * 0.7) return expand(inner, depth - 1);
        if (inner.length === 1 && inner[0].getBoundingClientRect().height > h * 0.9) return expand(inner, depth);
      }
      return [c];
    });
    return expand(kidsOf(node).filter((c) => c.getBoundingClientRect().height >= 160), 4);
  };
  let secEls = findSections(document.querySelector('main') || document.body);
  if (secEls.length < 2 && document.querySelector('main')) { const alt = findSections(document.body); if (alt.length > secEls.length) secEls = alt; }
  const bgOf = (el) => { for (let p = el; p; p = p.parentElement) { const c = parse(getComputedStyle(p).backgroundColor); if (c && c.a > 0.05) return hex(c); } return ground; };
  const visibleRect = (el) => { const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(el).visibility !== 'hidden'; };
  const sections = secEls.slice(0, 40).map((s, i) => {
    const r = docRect(s.getBoundingClientRect());
    const tx = T.filter((t) => s.contains(t.el));
    const lefts = tx.filter((t) => t.chars >= 3).map((t) => t.left).sort((a, b) => a - b);
    const cl = []; for (const x of lefts) { const k = cl[cl.length - 1]; if (k && x - k.x <= 24) k.n++; else cl.push({ x, n: 1 }); }
    const columns = Math.max(1, cl.filter((k) => k.n >= 2).length);
    const centers = tx.filter((t) => t.ta === 'center').length;
    const h = [...s.querySelectorAll('h1,h2,h3,h4')].find((x) => visibleRect(x) && x.innerText.trim());
    const big = [...tx].sort((a, b) => b.fs - a.fs)[0];
    // repeated cards
    let repeated = false;
    for (const p of [s, ...s.querySelectorAll('*')].slice(0, 500)) {
      const ch = [...p.children].filter((c) => { const q = c.getBoundingClientRect(); return q.width > 60 && q.height > 40 && q.width < VW * 0.9 && (c.innerText || '').trim().length > 0; });
      if (ch.length < 3 || ch.length > 60) continue;
      const rs = ch.map((c) => c.getBoundingClientRect());
      if (rs.some((a) => rs.filter((b) => Math.abs(b.width - a.width) <= a.width * 0.1 && Math.abs(b.height - a.height) <= a.height * 0.1).length >= 3)) { repeated = true; break; }
    }
    const media = [...s.querySelectorAll('img,video')];
    return {
      index: i, topPx: Math.round(r.top), heightScreens: round(r.height / 900), bg: bgOf(s),
      heading: ((h && h.innerText) || (big && big.text) || '').trim().replace(/\s+/g, ' ').slice(0, 70),
      img: s.querySelectorAll('img').length, video: s.querySelectorAll('video').length, canvas: s.querySelectorAll('canvas').length, svg: s.querySelectorAll('svg').length,
      columns, align: centers > tx.length / 2 ? 'center' : 'left', repeatedCards: repeated,
      fullBleedMedia: media.some((m) => { const q = m.getBoundingClientRect(); return q.width >= VW * 0.9 && q.height > 40; }),
    };
  });

  // frame
  const textsInSections = T.filter((t) => secEls.some((s) => s.contains(t.el)));
  const inView = (list) => list.filter((t) => t.left >= 0 && t.right <= VW);
  const FT = inView(textsInSections).length ? inView(textsInSections) : inView(T).length ? inView(T) : T;
  const marginL = FT.length ? Math.round(Math.min(...FT.map((t) => t.left))) : 0;
  const marginR = FT.length ? Math.round(VW - Math.max(...FT.map((t) => t.right))) : 0;
  const gaps = []; for (let i = 1; i < sections.length; i++) gaps.push(sections[i].topPx - (sections[i - 1].topPx + sections[i - 1].heightScreens * 900));
  const frame = { contentMaxWidth: Math.max(0, VW - marginL - marginR), marginLeft: marginL, marginRight: marginR, medianSectionGap: Math.round(median(gaps)) };

  // components
  const styles = new Map();
  for (const e of els) {
    if (!e.vis || !(tag(e) === 'A' || tag(e) === 'BUTTON' || e.el.getAttribute('role') === 'button')) continue;
    const r = e.r; if (r.width < 24 || r.height < 20 || r.height > 120 || r.width > 600) continue;
    const bg = parse(e.cs.backgroundColor); const hasBg = bg && bg.a > 0.05;
    const bw = px(e.cs.borderTopWidth) || px(e.cs.borderBottomWidth); const hasBorder = bw > 0 && e.cs.borderTopStyle !== 'none';
    const text = (e.el.innerText || '').trim().replace(/\s+/g, ' ');
    if (!(hasBg || hasBorder) || !text) continue;
    const st = { radius: e.cs.borderTopLeftRadius === '0px' ? '0' : e.cs.borderTopLeftRadius, paddingY: Math.round(px(e.cs.paddingTop)), paddingX: Math.round(px(e.cs.paddingLeft)), bg: hasBg ? hex(bg) : 'none', color: hex(parse(e.cs.color) || { r: 0, g: 0, b: 0 }), border: hasBorder ? `${bw}px ${hex(parse(e.cs.borderTopColor) || { r: 0, g: 0, b: 0 })}` : 'none', fontSize: Math.round(px(e.cs.fontSize)), fontWeight: e.cs.fontWeight, letterSpacing: e.cs.letterSpacing === 'normal' ? 0 : +(px(e.cs.letterSpacing) / (px(e.cs.fontSize) || 16)).toFixed(3), textTransform: e.cs.textTransform, height: Math.round(r.height), icon: !!e.el.querySelector('svg, img') || /[→↗↘➜➔›»]/.test(text), text: text.slice(0, 30) };
    const key = [st.radius, st.paddingY, st.paddingX, st.bg, st.color, st.border, st.fontSize].join('|');
    const o = styles.get(key); if (o) o.count++; else styles.set(key, { ...st, count: 1 });
  }
  const buttons = [...styles.values()].sort((a, b) => b.count - a.count).slice(0, 6);
  const navEl = [...document.querySelectorAll('nav, header')].find((n) => n.querySelectorAll('a').length >= 2 && n.getBoundingClientRect().height > 0);
  let navPos = 'static';
  for (let p = navEl; p; p = p.parentElement) { const ps = getComputedStyle(p).position; if (ps === 'fixed' || ps === 'sticky') { navPos = ps; break; } }
  const nav = navEl ? { linkCount: [...navEl.querySelectorAll('a')].filter((a) => a.getBoundingClientRect().width > 0).length, position: navPos } : null;

  let hairlines = 0, shadows = 0, gradients = 0, backdrop = 0, upperLabels = 0, monoArea = 0, transitions = 0, stickyFixed = 0;
  const radii = new Map();
  for (const e of els) {
    const cs = e.cs; const vis = e.vis && e.r.width > 1 && e.r.height > 1;
    if (!vis && !(cs.boxShadow !== 'none')) continue;
    if (vis) {
      for (const s of ['Top', 'Right', 'Bottom', 'Left']) { const w = px(cs['border' + s + 'Width']); if (w > 0 && w <= 1.01 && cs['border' + s + 'Style'] !== 'none') { const c = parse(cs['border' + s + 'Color']); if (!c || c.a > 0.02) { hairlines++; break; } } }
      if (tag(e) === 'HR') hairlines++;
      if (cs.boxShadow !== 'none') shadows++;
      if (/gradient/.test(cs.backgroundImage)) gradients++;
      if ((cs.backdropFilter && cs.backdropFilter !== 'none') || (cs.webkitBackdropFilter && cs.webkitBackdropFilter !== 'none')) backdrop++;
      const bgc = parse(cs.backgroundColor); const isCard = tag(e) !== 'IMG' && ((bgc && bgc.a > 0.05) || cs.boxShadow !== 'none' || px(cs.borderTopWidth) > 0) && e.r.width >= 120 && e.r.height >= 80 && e.r.width < VW * 0.95 && tag(e) !== 'BODY' && tag(e) !== 'HTML';
      if (tag(e) === 'IMG' || isCard) { const rv = px(cs.borderTopLeftRadius); const k = rv === 0 ? '0' : rv >= Math.min(e.r.width, e.r.height) / 2 - 1 ? 'pill' : Math.round(rv) + 'px'; radii.set(k, (radii.get(k) || 0) + 1); }
      if (px(cs.transitionDuration.split(',')[0]) > 0 || cs.transitionDuration.split(',').some((d) => px(d) > 0)) { if (cs.transitionProperty !== 'none') transitions++; }
      if ((cs.position === 'fixed' || cs.position === 'sticky') && e.r.width > 0) stickyFixed++;
    }
  }
  for (const t of T) {
    if (t.tt === 'uppercase' && t.fs <= 14 && t.ls / t.fs > 0.05) upperLabels++;
    if (/mono|courier|consolas|menlo|typewriter|code/i.test(t.ff) || /(^|,)\s*monospace\s*$/i.test(t.ff)) monoArea += t.area;
  }
  const components = { buttons, nav, hairlines, boxShadows: shadows, gradients, backdropFilters: backdrop, radii: [...radii].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([r, n]) => ({ radius: r, count: n })), uppercaseLabels: upperLabels, monospaceShare: round((monoArea / textArea) * 100, 1) };


  // kit: the building blocks a designer would copy (buttons reuse the measurement above)
  const kitRad = (c) => { const v = px(c.borderTopLeftRadius); return v === 0 ? '0' : v >= 999 ? 'pill' : Math.round(v) + 'px'; };
  const kitPad = (c) => [c.paddingTop, c.paddingRight, c.paddingBottom, c.paddingLeft].map((v) => Math.round(px(v))).join(' ');
  const kitBg = (c) => { const k = parse(c.backgroundColor); return k && k.a > 0.05 ? hex(k) : 'none'; };
  const kitBorder = (c) => { const w = px(c.borderTopWidth); return w > 0 && c.borderTopStyle !== 'none' ? `${Math.round(w * 10) / 10}px ${hex(parse(c.borderTopColor) || { r: 0, g: 0, b: 0 })}` : 'none'; };
  const kitButtons = buttons.slice(0, 3).map(({ bg, color, border, radius, paddingY, paddingX, height, fontSize, fontWeight, letterSpacing, textTransform, icon, text, count }) => ({ bg, color, border, radius, padding: `${paddingY} ${paddingX}`, height, fontSize, fontWeight, letterSpacing, textTransform, icon, text, count }));
  // cards: >=3 siblings with the same className and similar size
  const cardMembers = new Set(); const groups = [];
  const byParent = new Map();
  for (const e of els) { if (!e.vis || e.r.width < 100 || e.r.height < 70 || e.r.width > VW * 0.7 || !e.el.parentElement || !(typeof e.el.className === 'string' && e.el.className.trim())) continue; const a = byParent.get(e.el.parentElement) || []; a.push(e); byParent.set(e.el.parentElement, a); }
  const summ = (root) => {
    const out = []; const walk = (n, depth) => {
      for (const c of n.children) {
        const t = c.tagName.toLowerCase(); const cs2 = getComputedStyle(c); if (cs2.display === 'none') continue;
        if (/^(img|picture|video|svg|canvas|h[1-6]|p|a|button|ul|ol|hr|input|figure)$/.test(t)) { const lab = t === 'picture' ? 'img' : t; if (out[out.length - 1] !== lab) out.push(lab); if (t === 'a' || t === 'button' || t === 'figure') continue; if (/^(h[1-6]|p)$/.test(t)) continue; }
        else if (!c.children.length && (c.textContent || '').trim()) { if (out[out.length - 1] !== 'text') out.push('text'); }
        else if (depth < 4) walk(c, depth + 1);
      }
    };
    walk(root, 0); return out.slice(0, 8).join(' → ');
  };
  for (const list of byParent.values()) {
    const by = new Map(); for (const e of list) { const k = e.el.className.trim().replace(/\s+/g, '.'); (by.get(k) || by.set(k, []).get(k)).push(e); }
    for (const g of by.values()) {
      const w0 = g[0].r.width, h0 = g[0].r.height; const sim = g.filter((e) => Math.abs(e.r.width / w0 - 1) < 0.15 && Math.abs(e.r.height / h0 - 1) < 0.25);
      if (sim.length < 3 || !(sim[0].el.textContent || '').trim() && !sim[0].el.querySelector('img, svg, video')) continue;
      groups.push({ n: sim.length, e: sim[0], area: sim.length * w0 * h0 }); for (const e of sim) cardMembers.add(e.el);
    }
  }
  const cards = groups.sort((a, b) => b.area - a.area).slice(0, 3).map(({ n, e }) => ({ count: n, radius: kitRad(e.cs), bg: kitBg(e.cs), border: kitBorder(e.cs), padding: kitPad(e.cs), width: Math.round(e.r.width), height: Math.round(e.r.height), shadow: e.cs.boxShadow !== 'none', children: summ(e.el) }));
  // panels: opaque blocks whose background differs from the page ground, narrower than the viewport or rounded
  const pgBg = [document.body, document.documentElement].map((x) => parse(getComputedStyle(x).backgroundColor)).find((k) => k && k.a > 0.5) || { r: 255, g: 255, b: 255, a: 1 };
  const pan = new Map();
  for (const e of els) {
    if (!e.vis || cardMembers.has(e.el) || /^(BODY|HTML|IMG|VIDEO|CANVAS|PICTURE|A|BUTTON|INPUT)$/.test(e.el.tagName) || e.r.width < 200 || e.r.height < 120) continue;
    const bg = parse(e.cs.backgroundColor); if (!bg || bg.a < 0.5 || dist(bg, pgBg) < 30) continue;
    const rad = px(e.cs.borderTopLeftRadius); if (!(e.r.width < VW * 0.98 || rad > 0)) continue;
    const k = hex(bg) + '|' + kitRad(e.cs); const o = pan.get(k);
    if (o) { o.count++; o.area += e.r.width * e.r.height; } else pan.set(k, { bg: hex(bg), radius: kitRad(e.cs), padding: kitPad(e.cs), widthShare: Math.round((e.r.width / VW) * 100), count: 1, area: e.r.width * e.r.height });
  }
  const panels = [...pan.values()].sort((a, b) => b.area - a.area).slice(0, 4).map(({ area, ...r }) => r);
  // labels: small caps / tracked text, often numbered
  const labSeen = new Set(); const labels = [];
  for (const t of T) {
    if (t.fs > 14 || t.fs < 8 || t.text.length > 40 || !(t.tt === 'uppercase' || t.ls / t.fs > 0.05)) continue;
    const k = [Math.round(t.fs), t.ls.toFixed(1), t.color ? hex(t.color) : '', t.tt].join('|'); if (labSeen.has(k)) continue; labSeen.add(k);
    labels.push({ text: t.text.slice(0, 28), size: Math.round(t.fs * 10) / 10, tracking: +(t.ls / t.fs).toFixed(2), color: t.color ? hex(t.color) : '', caps: t.tt === 'uppercase', numbered: /\d/.test(t.text), mono: /mono|courier|consolas|menlo/i.test(t.ff) });
  }
  const numberedLabels = T.filter((t) => t.fs <= 14 && t.text.length <= 20 && /^[\(\/\[]?\s*\d{1,3}\s*[\)\]]?(\s*[\/—-]\s*\d{1,3})?$/.test(t.text)).length;
  // lines: 1px borders, hr and 1px-high filled dividers
  const lineCol = new Map(); let lineN = 0;
  for (const e of els) {
    if (!e.vis) continue;
    if (e.el.tagName === 'HR' || (e.r.height <= 1.5 && e.r.width >= 40 && kitBg(e.cs) !== 'none')) { lineN++; const c = e.el.tagName === 'HR' ? kitBorder(e.cs).split(' ')[1] || kitBg(e.cs) : kitBg(e.cs); lineCol.set(c, (lineCol.get(c) || 0) + 1); continue; }
    for (const sd of ['Top', 'Right', 'Bottom', 'Left']) { const w = px(e.cs['border' + sd + 'Width']); if (w > 0 && w <= 1.01 && e.cs['border' + sd + 'Style'] !== 'none') { const c = parse(e.cs['border' + sd + 'Color']); if (!c || c.a > 0.02) { lineN++; const k = c ? hex(c) : '?'; lineCol.set(k, (lineCol.get(k) || 0) + 1); break; } } }
  }
  const kit = { buttons: kitButtons, cards, panels, labels: labels.slice(0, 5), numberedLabels, lines: { count: lineN, colors: [...lineCol].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([c, n]) => ({ color: c, count: n })) } };

  // media
  const mediaEls = els.filter((e) => e.vis && (/^(IMG|VIDEO|PICTURE)$/.test(tag(e))) && e.r.width > 2 && e.r.height > 2);
  const bgImgEls = els.filter((e) => e.vis && /url\(/.test(e.cs.backgroundImage) && e.r.width > 40 && e.r.height > 40);
  const canv = els.filter((e) => e.vis && tag(e) === 'CANVAS' && e.r.width > 2);
  const cover = (list, y0, h) => {
    const cell = 20, cols = Math.ceil(VW / cell), rows = Math.ceil(h / cell); const g = new Uint8Array(cols * rows);
    for (const e of list) { const x0 = Math.max(0, Math.floor(e.r.left / cell)), x1 = Math.min(cols, Math.ceil(e.r.right / cell)), r0 = Math.max(0, Math.floor((e.r.top - y0) / cell)), r1 = Math.min(rows, Math.ceil((e.r.bottom - y0) / cell)); for (let y = r0; y < r1; y++) for (let x = x0; x < x1; x++) g[y * cols + x] = 1; }
    let n = 0; for (const v of g) n += v; return round((n / (cols * rows)) * 100, 1);
  };
  const media = {
    imgCount: document.images.length, videoCount: document.querySelectorAll('video').length, canvasCount: document.querySelectorAll('canvas').length, inlineSvg: document.querySelectorAll('svg').length, cssBackgroundImages: bgImgEls.length,
    pageCoverage: cover([...mediaEls, ...bgImgEls], 0, Math.min(docH, 30000)),
    heroCoverage: cover([...mediaEls, ...bgImgEls, ...canv], 0, Math.min(900, docH)),
  };

  // motion & tech
  const html = document.documentElement;
  const srcs = [...document.scripts].map((s) => s.src).filter(Boolean);
  const linkHrefs = [...document.querySelectorAll('link[href]')].map((l) => l.href);
  const joined = srcs.join(' ') + ' ' + linkHrefs.join(' ');
  const gen = (document.querySelector('meta[name=generator]') || {}).content || '';
  const tech = [];
  const add = (name, ok) => { if (ok && !tech.includes(name)) tech.push(name); };
  add('GSAP', !!window.gsap || /gsap/i.test(joined)); add('ScrollTrigger', !!window.ScrollTrigger || /scrolltrigger/i.test(joined));
  add('Lenis', !!window.lenis || html.classList.contains('lenis') || /lenis/i.test(joined));
  add('LocomotiveScroll', !!document.querySelector('.has-scroll-smooth, [data-scroll-container]') || html.classList.contains('has-scroll-smooth'));
  add('Swiper', !!window.Swiper || !!document.querySelector('.swiper') || /swiper/i.test(joined));
  add('Three.js', !!window.THREE || /three(\.min|\.module)?\.js|three@/i.test(joined));
  add('Barba', !!window.barba || !!document.querySelector('[data-barba]')); add('Swup', !!window.swup || !!document.querySelector('#swup, [data-swup]'));
  add('Framer', !!document.querySelector('[data-framer-name]') || /framer/i.test(gen) || /framerusercontent/.test(joined));
  add('Webflow', html.hasAttribute('data-wf-page') || /webflow/i.test(gen));
  add('Next.js', !!document.getElementById('__next') || !!window.__NEXT_DATA__); add('Nuxt', !!window.__NUXT__ || !!document.getElementById('__nuxt'));
  add('Astro', !!document.querySelector('astro-island') || /astro/i.test(gen)); add('WordPress', /wp-content|wp-includes/.test(joined) || /wordpress/i.test(gen));
  add('Shopify', !!window.Shopify || /cdn\.shopify\.com/.test(joined)); add('Tilda', !!window.tilda || /tilda/i.test(joined) || !!document.querySelector('.t-records'));
  add('Lottie', !!window.lottie || /lottie/i.test(joined)); add('React', !!document.querySelector('[data-reactroot]') || !!window.__REACT_DEVTOOLS_GLOBAL_HOOK__ && false);
  const cursorNone = getComputedStyle(document.body).cursor === 'none' || getComputedStyle(html).cursor === 'none';
  const cursorEl = els.some((e) => e.cs.position === 'fixed' && e.r.width <= 60 && e.r.height <= 60 && e.r.width > 2 && e.cs.pointerEvents === 'none' && e.vis);
  const meta = {
    url: location.href, title: document.title, description: (document.querySelector('meta[name=description], meta[property="og:description"]') || {}).content || '',
    lang: html.lang || '', generator: gen,
  };
  return {
    meta, fonts: { byFamily, loaded: [...loaded].slice(0, 20) }, typeScale: { sizes, display, body, ratio }, headings, colours, sections, frame, components, kit, media,
    tech: { detected: tech, scripts: [...new Set(srcs.map((s) => { try { return new URL(s).pathname.split('/').pop() || new URL(s).hostname; } catch { return s; } }))].slice(0, 25), animations: (document.getAnimations ? document.getAnimations().length : 0), transitions, customCursor: !!(cursorNone || cursorEl), stickyFixed },
    page: { heightPx: docH, heightScreens: round(docH / VH), sectionCount: sections.length },
  };
}

function hamburger() {
  const hdr = [...document.querySelectorAll('header, nav, [role=banner]')];
  const cands = hdr.flatMap((h) => [...h.querySelectorAll('button, [role=button], a, div, span')]);
  return cands.some((b) => {
    const r = b.getBoundingClientRect(); if (r.width < 14 || r.height < 14 || r.width > 120 || r.height > 90 || r.top > 140 || getComputedStyle(b).visibility === 'hidden' || getComputedStyle(b).display === 'none') return false;
    const label = (b.getAttribute('aria-label') || '') + ' ' + (b.className && b.className.baseVal === undefined ? b.className : '') + ' ' + (b.id || '');
    const txt = (b.innerText || '').trim();
    const looksButton = b.tagName === 'BUTTON' || b.getAttribute('role') === 'button';
    return /menu|burger|nav-toggle|navicon|toggle/i.test(label) || /^(menu|меню)$/i.test(txt) || (looksButton && !txt && r.left > innerWidth * 0.5);
  });
}

// ---- Node side ------------------------------------------------------------------------------------

async function prescroll(page, cap, stuck, label) {
  let still = 0, last = -1, moved = false;
  const deadline=Date.now()+15000;
  for (let i = 0; i < Math.ceil(cap / 900); i++) {
    if(Date.now()>deadline){stuck.push(label+': warmup capped at 15s');break}
    const s = await page.eval(pageState);
    if (s.y + s.vh >= s.h - 2 || s.y >= cap) break;
    await page.wheel(900, { step: 450, pauseMs: 30 });
    await sleep(160);
    let n = await page.eval(pageState);
    if (n.y === s.y && n.y + n.vh < n.h - 2) { // wheel did nothing: instant window.scrollTo
      await page.eval(`window.scrollTo({ top: ${s.y + 900}, left: 0, behavior: 'instant' })`).catch(() => {}); await sleep(200); n = await page.eval(pageState);
    }
    if (n.y !== s.y) moved = true;
    if (n.y === last) { if (++still >= 3) { if (!moved && stuck) stuck.push(`${label}: page never scrolled during the pre-scroll (wheel and scrollTo)`); break; } } else still = 0;
    last = n.y;
  }
  await toTop(page);
  await sleep(500);
  await toTop(page);
}

// Puts the page at scrollY 0 and proves it: retries window.scrollTo, lenis.scrollTo(0, { immediate }) and the
// scrolling element, waits, and re-reads scrollY (a smooth-scroll library can swallow one attempt).
async function toTop(page) {
  for (let i = 0; i < 6; i++) {
    await page.eval(`(() => { try { if (window.lenis) { window.lenis.scrollTo(0, { immediate: true, force: true }); } } catch {} window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); const se = document.scrollingElement; if (se) se.scrollTop = 0; document.documentElement.scrollTop = 0; document.body.scrollTop = 0; })()`).catch(() => {});
    await sleep(350 + i * 150);
    const y = await page.eval('Math.round(window.scrollY || document.scrollingElement?.scrollTop || 0)').catch(() => 0);
    if (y <= 1) return true;
  }
  return false;
}

// Scrolls the largest inner scroller (own scroll systems) when the window itself does not move.
function scrollInner(dy) {
  let best = null, area = 0;
  for (const el of document.querySelectorAll('*')) {
    if (el.scrollHeight <= el.clientHeight + 50) continue;
    const o = getComputedStyle(el).overflowY; if (o !== 'auto' && o !== 'scroll') continue;
    const a = el.clientWidth * el.clientHeight; if (a > area) { area = a; best = el; }
  }
  if (!best) return false;
  const y = best.scrollTop; best.scrollBy({ top: dy, behavior: 'instant' }); return best.scrollTop !== y;
}

// One frame per viewport height, moved by real wheel input. If the window does not move, scrolls the
// biggest inner scroller. Photographs every step; stops when a frame equals the previous one.
async function film(page, dir, prefix, max, vh, firstShot, stuck) {
  const files = []; let prev = firstShot;
  for (let i = 1; i <= max; i++) {
    const before = await page.eval(pageState);
    await page.wheel(vh, { step: 360, pauseMs: 30 });
    await sleep(700);
    let after = await page.eval(pageState);
    let how = 'wheel';
    const atEnd = before.y + before.vh >= before.h - 5;
    if (Math.abs(after.y - before.y) < 5 && !atEnd) {
      // 1) instant window.scrollTo  2) the biggest inner scroller
      await page.eval(`window.scrollTo({ top: ${Math.round(before.y + vh)}, left: 0, behavior: 'instant' })`).catch(() => {});
      await sleep(400); after = await page.eval(pageState); how = 'scrollTo';
      if (Math.abs(after.y - before.y) < 5) { const mv = await page.eval(scrollInner, vh).catch(() => false); await sleep(500); if (mv) how = 'inner scroller'; }
      if (how === 'scrollTo' && Math.abs(after.y - before.y) < 5) {
        // 3) nothing moves: photograph the rest with a tall viewport instead
        stuck.push(`${prefix}: scroll stuck at y${before.y} of ${before.h} (wheel, scrollTo and inner scroller did nothing); captured with a tall viewport`);
        const vp = page.viewport, H = Math.min(before.h, 12000);
        await page.setViewport({ width: vp.width, height: H, dsf: vp.dsf, mobile: vp.mobile }); await sleep(900);
        await page.eval(hideOverlays).catch(() => {});
        const tall = join(dir, `${prefix}-tall.jpg`);
        await page.screenshot({ path: tall, quality: 70 }); files.push(tall);
        await page.setViewport({ width: vp.width, height: vp.height, dsf: vp.dsf, mobile: vp.mobile }); await sleep(300);
        break;
      }
      // A successful scrollTo is a recovery, not a stuck frame.
    }
    await page.eval(hideOverlays).catch(() => {});
    const data = await page.screenshot({ quality: 70 });
    if (data === prev) break;
    prev = data;
    const f = join(dir, `${prefix}-${String(i).padStart(2, '0')}.jpg`);
    writeFileSync(f, Buffer.from(data, 'base64'));
    files.push(f);
  }
  return files;
}


// Own-scroll sites (Lenis / Locomotive / body locked to the viewport): the document is one screen tall while an inner
// wrapper holds the real content, so a full-page capture gives ONE band. Detect it; forceNative() undoes the lock.
function ownScrollProbe() {
  const vh = innerHeight || 900, se = document.scrollingElement || document.documentElement;
  let best = null, bh = 0;
  for (const el of document.querySelectorAll('body *')) { const h = el.scrollHeight; if (h > bh) { bh = h; best = el; } }
  const cls = (document.documentElement.className + ' ' + (document.body ? document.body.className : '')).toLowerCase();
  const lib = /lenis|locomotive|has-scroll|smooth-scroll/.test(cls) || !!(window.lenis || window.__lenis || window.locomotive || window.locomotiveScroll);
  const docH = Math.max(se.scrollHeight, document.body ? document.body.scrollHeight : 0);
  const tall = Math.max(bh, docH);
  return { vh, docH, innerMax: bh, tag: best ? best.tagName.toLowerCase() + (best.id ? '#' + best.id : '') : '', lib, tall, own: (docH <= vh * 1.2 && bh > vh * 2) || (lib && docH <= vh * 1.2 && bh > vh * 1.2) };
}
function forceNative() {
  const out = [];
  for (const k of ['lenis', '__lenis', 'locomotive', 'locomotiveScroll']) { try { const o = window[k]; if (o && typeof o.destroy === 'function') { o.destroy(); out.push(k); } } catch {} }
  for (const e of [document.documentElement, document.body]) for (const c of [...e.classList]) if (/lenis|locomotive|has-scroll|smooth-scroll/i.test(c)) e.classList.remove(c);
  let st = document.getElementById('__wfr_native');
  if (!st) { st = document.createElement('style'); st.id = '__wfr_native'; document.head.appendChild(st); }
  st.textContent = 'html,body{height:auto!important;min-height:0!important;overflow:visible!important;overflow-y:visible!important;position:static!important}';
  return Math.max(document.scrollingElement.scrollHeight, document.body.scrollHeight);
}
// Finds what really scrolls: the window if scrollTo moves it, else the element with the biggest scrollable range.
function scrollerInfo() {
  const se = document.scrollingElement || document.documentElement;
  if (se.scrollHeight > innerHeight + 50) return { win: true, max: se.scrollHeight };
  let best = null, r = 0;
  for (const el of document.querySelectorAll('body *')) { const d = el.scrollHeight - el.clientHeight; if (d > r && el.clientHeight > innerHeight * 0.5) { r = d; best = el; } }
  if (!best) return { win: true, max: se.scrollHeight };
  window.__wfrScroller = best; return { win: false, max: best.scrollHeight, tag: best.tagName.toLowerCase() };
}
function scrollerTo(y) {
  const el = window.__wfrScroller; const before = el ? el.scrollTop : scrollY;
  if (el) el.scrollTop = y; else window.scrollTo({ top: y, left: 0, behavior: 'instant' });
  return { y: Math.round(el ? el.scrollTop : scrollY), before: Math.round(before) };
}

// Cuts the page into section bands from the DOM (no overlap), writes bands/NN-<tone>.png (+ page.jpg, bands-sheet.jpg)
// the way --images mode does, and returns the card entry. Page must be at scrollY 0 with overlays hidden.
async function captureBands(browser, page, dir, vw, forceSteps = false) {
  const vh = 900, CAP = 24000, CH = 6000;
  // own-scroll detection: force native scroll, else fall back to scroll steps
  let own = null, steps = null;
  const probe = await page.eval(ownScrollProbe).catch(() => null);
  if (probe && (probe.own || forceSteps)) {
    own = { detected: `doc ${probe.docH}px vs inner ${probe.innerMax}px (${probe.tag})${probe.lib ? ', smooth-scroll lib' : ''}`, mode: 'native' };
    const useSteps = forceSteps || !!process.env.WFR_FORCE_STEPS;
    if (!useSteps) await page.eval(forceNative).catch(() => 0);
    await sleep(600);
    const after = await page.eval(ownScrollProbe).catch(() => null);
    if (useSteps || !(after && after.docH > Math.max(probe.vh * 1.5, probe.docH * 1.5))) {
      own.mode = 'steps';
      const info = await page.eval(scrollerInfo).catch(() => null);
      const total = Math.min(Math.max(info ? info.max : 0, probe.innerMax), CAP);
      own.scrollHeight = info?.max || probe.innerMax;
      const stride = Math.round(probe.vh * 0.85), tiles = [];
      for (let y = 0, k = 0; k < 40; k++) {
        const r = await page.eval(scrollerTo, y).catch(() => ({ y, before: y }));
        await sleep(800);
        await page.eval(hideOverlays).catch(() => {});
        const { data } = await page.send('Page.captureScreenshot', { format: 'png' }, 45000);
        if (k > 0 && r.y === r.before) break;
        tiles.push(data);
        if (y + probe.vh >= total - 2 || tiles.length >= Math.floor(CAP / vh)) break;
        y += stride;
      }
      await page.eval(scrollerTo, 0).catch(() => {});
      steps = tiles;
    } else own.grown = after.docH;
  }
  const sb = steps ? { docH: steps.length * vh, tops: [] } : await page.eval(sectionBounds);
  const docH = Math.min(sb.docH, CAP), truncated = sb.docH > CAP;
  let tops = [...new Set([0, ...sb.tops.filter((t) => t < docH)])].sort((a, b) => a - b);
  if (steps) tops = steps.map((_, k) => k * vh);
  let rs = tops.map((t, k) => ({ y: t, e: k + 1 < tops.length ? tops[k + 1] : docH }));
  // merge: bands under 0.35 screen join the next one (the last joins the previous)
  for (let k = 0; k < rs.length && !steps;) {
    if (rs[k].e - rs[k].y < 0.35 * vh && rs.length > 1) { if (k + 1 < rs.length) { rs[k + 1].y = rs[k].y; rs.splice(k, 1); } else { rs[k - 1].e = rs[k].e; rs.splice(k, 1); k--; } } else k++;
  }
  // split: bands over 1.6 screens become equal pieces of at most 1.6 screens
  const ranges = [];
  for (const r of rs) { const h = r.e - r.y, n = h > 1.6 * vh ? Math.ceil(h / (1.6 * vh)) : 1; for (let j = 0; j < n; j++) ranges.push({ y: Math.round(r.y + h * j / n), h: Math.round(h * (j + 1) / n) - Math.round(h * j / n) }); }
  const hp = await browser.newPage({ width: 1000, height: 700, dsf: 1 });
  try {
    await hp.goto('about:blank', { settleMs: 50 });
    await hp.eval(stitchInit, { w: vw, h: docH });
    if (steps) for (let k = 0; k < steps.length; k++) await hp.eval(stitchDraw, { b64: steps[k], y: k * vh });
    else for (let y = 0; y < docH; y += CH) {
      const { data } = await page.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y, width: vw, height: Math.min(CH, docH - y), scale: 1 } }, 45000);
      await hp.eval(stitchDraw, { b64: data, y });
    }
    // pinned / scroll-revealed content renders blank in a static full-page capture: take those bands from the real scroll position
    const fromScroll = [];
    try {
      const blank = steps ? [] : await hp.eval(blankRanges, ranges);
      for (let k = 0; k < ranges.length && fromScroll.length < 14; k++) {
        if (!blank[k] || ranges[k].h < 60) continue;
        const r = ranges[k], tiles = [];
        for (let o = 0; o < r.h; o += vh) {
          await page.eval(`window.scrollTo({ top: ${r.y + o}, left: 0, behavior: 'instant' })`).catch(() => {});
          await sleep(800);
          await page.eval(hideOverlays).catch(() => {});
          const st = await page.eval(pageState);
          const { data } = await page.send('Page.captureScreenshot', { format: 'png' }, 45000);
          tiles.push({ b64: data, y: st.y - r.y });
        }
        await hp.eval(drawTiles, { tiles, y: r.y, h: r.h, w: vw });
        fromScroll.push(r.y);
      }
      await page.eval("window.scrollTo({ top: 0, left: 0, behavior: 'instant' })").catch(() => {});
    } catch {}
    const out = await hp.eval(stitchOut, 0.88);
    const jpg = out.jpg;
    const sl = await hp.eval(sliceBandsInPage, { src: out.png, ranges });
    // scroll-pinned pages (GSAP pin spacers) leave empty stretches that are one flat colour: dropped, the scroll frames show them
    for (const b of sl.bands) if (fromScroll.some((y) => y >= b.y && y < b.y + b.h)) b.fromScroll = true;
    const before = sl.bands.length; sl.bands = sl.bands.filter((b) => !(!b.fromScroll && b.palette[0] && b.palette[0].share >= 98 && b.h > 200));
    sl.bands.forEach((b, k) => { b.i = k + 1; });
    const droppedBlank = before - sl.bands.length;
    const names = bandFiles(sl.bands);
    const pngs = await hp.eval(cropInPage, { src: out.png, rects: sl.bands.map((b) => ({ x: 0, y: b.y, w: vw, h: b.h })), scale: 1 });
    const sheet = sl.bands.length ? await hp.eval(bandSheet, { src: out.png, bands: sl.bands }) : null;
    // Keep metadata and images together until the better capture has been selected.
    const save = () => {
      if (!sheet) throw new Error('No usable bands; inspect scroll frames before choosing this reference');
      writeFileSync(join(dir, 'page.jpg'), Buffer.from(jpg, 'base64'));
      rmSync(join(dir, 'bands'), { recursive: true, force: true });
      mkdirSync(join(dir, 'bands'), { recursive: true });
      sl.bands.forEach((b, k) => {
        b.file = `bands/${names[k]}.png`;
        writeFileSync(join(dir, b.file), Buffer.from(pngs[k], 'base64'));
      });
      writeFileSync(join(dir, 'bands-sheet.jpg'), Buffer.from(sheet, 'base64'));
    };
    const img = { file: 'page.jpg', width: vw, height: docH, aspect: +(vw / docH).toFixed(4), bands: sl.bands, bandMethod: 'dom', droppedBlank, scrollBands: sl.bands.filter((b) => b.fromScroll).map((b) => `band ${String(b.i).padStart(2, '0')} from scroll frame (pinned content)`), pageMap: pageMap(sl.bands), truncated };
    if (own) img.ownScroll = { ...own, steps: steps?.length || 0, ...captureQuality(img) };
    if (sl.bands.length < 3 && Math.max(docH, probe ? probe.tall : 0) > 2 * vh) img.warning = `only ${sl.bands.length} band(s) from a page ~${Math.max(docH, probe ? probe.tall : 0)}px tall (own-scroll or pinned layout?): check page.jpg and the desktop-NN frames`;
    return { img, save };
  } finally { await hp.close(); }
}

async function study(browser, url, signal) {
  const slug = slugOf(url);
  const dir = join(outRoot, slug);
  mkdirSync(dir, { recursive: true });
  const progress=join(dir,'study-progress.json');
  const old=resume&&existsSync(progress)?JSON.parse(readFileSync(progress,'utf8')):null;
  if(old&&(old.url!==url||old.by!==refBy))throw Error('Different URL or origin. Start fresh without --resume');
  const usable=f=>/^(desktop|mobile)-[a-z0-9-]+[.]jpg$/.test(f)&&statSync(join(dir,f),{throwIfNoEntry:false})?.size>0;
  const valid=old&&Date.now()-old.started<86400000&&old.shots.every(usable)&&
    (!old.bandsImg||['page.jpg','bands-sheet.jpg',...old.bandsImg.bands.map(b=>b.file)].every(f=>statSync(join(dir,f),{throwIfNoEntry:false})?.size>0));
  const saved=valid&&old.stage!=='complete'?old:null;
  const started=saved?.started||Date.now();
  const shots=(saved?.shots||[]).map(f=>join(dir,f)),stuck=saved?.stuck||[];
  let page,mp,card=saved?.card,bandsImg=saved?.bandsImg||null;
  const checkpoint=stage=>{
    signal.throwIfAborted();
    writeFileSync(progress+'.tmp',JSON.stringify({stage,url,by:refBy,started,shots:shots.map(f=>f.split('/').pop()),stuck,card,bandsImg}));
    renameSync(progress+'.tmp',progress);
  };
  if(!saved)checkpoint('start');
  try {
   if(saved?.stage!=='desktop'){
    page = await browser.newPage({ width: 1440, height: 900, dsf: 1 });
    await page.goto(url, { timeoutMs: 35000, settleMs: 2500 });
    await page.eval(unsmooth).catch(() => {});
    await page.eval(hideOverlays).catch(() => {});
    await page.eval('Promise.race([document.fonts.ready.then(()=>true),new Promise(r=>setTimeout(()=>r(false),5000))])').catch(() => {});
    let blocked = await page.eval(blockCheck).catch(() => null);
    if (blocked && /almost no text/.test(blocked)) { await sleep(2500); blocked = await page.eval(blockCheck).catch(() => blocked); }
    if (blocked) return { blocked, slug };
    // the fold comes first, at a verified scrollY 0, before anything scrolls the page
    const fold = join(dir, 'desktop-fold.jpg');
    const top0 = await toTop(page);
    await page.eval(hideOverlays).catch(() => {});
    if(!saved?.shots.includes('desktop-fold.jpg')) {
      await page.screenshot({ path: fold, quality: 82 });
      shots.push(fold);checkpoint('fold');
    }
    const reuseBands=!!bandsImg&&!!card;
    if(!reuseBands){
    await prescroll(page, saved?9000:30000, stuck, 'desktop');
    await page.eval(unsmooth).catch(() => {});
    await page.eval(hideOverlays).catch(() => {});
    await sleep(300);
    // after the scroll lazy pictures have loaded: retake the fold, but only from a verified top
    if (await toTop(page)) await page.screenshot({ path: fold, quality: 82 }); else if (!top0) console.error(`warning: ${url} desktop fold could not be proven at scrollY 0`);
    card = await page.eval(measure);
    card.gridEvidence = {desktop:await page.eval(referenceGrid).catch(()=>null)};
    checkpoint('measure');
    try {
      await toTop(page);
      await page.eval(hideOverlays).catch(() => {});
      let best = await captureBands(browser, page, dir, 1440);
      const native = best.img.ownScroll;
      if (native?.mode === 'native' && native.retry) {
        try {
          await toTop(page);
          const retry = await captureBands(browser, page, dir, 1440, true);
          best = chooseCapture(best, retry);
          best.img.ownScroll.reason = `native capture had ${native.flat}/${native.total} near-flat bands; kept ${best.img.ownScroll.mode}`;
        } catch (e) { stuck.push('kept native bands: ' + String(e.message || e).slice(0, 100)); }
      }
      signal.throwIfAborted();
      best.save();
      bandsImg = best.img;
      if (bandsImg.ownScroll?.retry) bandsImg.warning = 'Many flat bands remain; verify desktop frames before using this reference';
    }
    catch (e) { stuck.push('bands: ' + String(e.message || e).slice(0, 100)); }
    checkpoint('bands');
    }
    await toTop(page);
    const foldShot = await page.screenshot({quality:70});
    shots.push(...await film(page, dir, 'desktop', 12, 900, foldShot, stuck));
    checkpoint('desktop');
    await page.close(); page = null;
   }
    signal.throwIfAborted();
    mp = await browser.newPage({ width: 390, height: 844, dsf: 2, mobile: true });
    await mp.goto(url, { timeoutMs: 35000, settleMs: 2500 });
    await mp.eval(unsmooth).catch(() => {});
    await mp.eval(hideOverlays).catch(() => {});
    await mp.eval('Promise.race([document.fonts.ready.then(()=>true),new Promise(r=>setTimeout(()=>r(false),5000))])').catch(() => {});
    const mf = join(dir, 'mobile-fold.jpg');
    const mtop0 = await toTop(mp);
    await mp.eval(hideOverlays).catch(() => {});
    await mp.screenshot({ path: mf, quality: 78 });
    await prescroll(mp, 15000, stuck, 'mobile');
    await mp.eval(unsmooth).catch(() => {});
    await mp.eval(hideOverlays).catch(() => {});
    await sleep(300);
    if (await toTop(mp)) await mp.screenshot({ path: mf, quality: 78 }); else if (!mtop0) console.error(`warning: ${url} mobile fold could not be proven at scrollY 0`);
    shots.push(mf);
    const mFoldShot = await mp.screenshot({ quality: 70 });
    card.gridEvidence.mobile = await mp.eval(referenceGrid).catch(()=>null);
    const mm = await mp.eval(measure).catch(() => null);
    const mobileProbe = await mp.eval(ownScrollProbe).catch(() => null);
    if (mm && mobileProbe?.own) mm.page.heightPx = mobileProbe.innerMax;
    const burger = await mp.eval(hamburger).catch(() => false);
    shots.push(...await film(mp, dir, 'mobile', 6, 844, mFoldShot, stuck));
    card.mobile = mm ? { display: mm.typeScale.display ? { px: mm.typeScale.display.px, vw: +(mm.typeScale.display.px / 390 * 100).toFixed(2) } : null, bodyPx: mm.typeScale.body ? mm.typeScale.body.px : null, hamburger: burger, heightScreens: mm.page.heightPx ? +(mm.page.heightPx / 844).toFixed(1) : null, sectionCount: mm.page.sectionCount } : { hamburger: burger };
    if (mobileProbe?.own) card.mobile.heightEstimatedFromInnerScroll = true;
    if (card.components.nav) card.components.nav.hasHamburgerOnMobile = burger;
    card.meta.requestedUrl = url; card.meta.finalUrl = card.meta.url; card.meta.url = url;
    card.screenshots = shots.map((s) => s.replace(outRoot + '/', ''));
    if (bandsImg) { card.images = [bandsImg]; card.bands = bandsImg.bands; card.pageMap = bandsImg.pageMap; card.bandSheet = 'bands-sheet.jpg'; }
    card.capture = { stuck };
    if (bandsImg?.ownScroll) {
      card.capture.ownScroll = bandsImg.ownScroll;
      const height = bandsImg.ownScroll.grown || (bandsImg.ownScroll.mode === 'steps' && bandsImg.ownScroll.scrollHeight);
      if (height > card.page.heightPx) {
        card.page.initialHeightPx = card.page.heightPx;
        card.page.heightPx = height;
        card.page.heightScreens = +(height / 900).toFixed(1);
      }
    }
    if (bandsImg?.warning) card.capture.warning = bandsImg.warning;
    signal.throwIfAborted();
    writeFileSync(join(dir, 'card.json'), JSON.stringify(card, null, 2));
    writeOrigin(dir, url);
    checkpoint('complete');
    return { card, dir, slug, shots, stuck, bandsImg };
  } finally {
    if (page) await page.close();
    if (mp) await mp.close();
  }
}

function summary(r) {
  const c = r.card; const L = [];
  const f = c.fonts.byFamily.map((x) => `${x.family} ${x.share}% (w${x.weights.join('/')})`).join(', ');
  L.push(`== ${c.meta.requestedUrl}  "${c.meta.title.slice(0, 60)}"  lang=${c.meta.lang || '?'}`);
  L.push(`fonts: ${f}`);
  const d = c.typeScale.display, b = c.typeScale.body;
  L.push(`scale: ${c.typeScale.sizes.map((s) => `${s.px}px ${s.share}%`).join(', ')}`);
  if (d) L.push(`display: ${d.px}px (${d.vw}vw) w${d.weight} lh${d.lineHeight} ls${d.letterSpacingEm}em ${d.textTransform} "${d.text.slice(0, 40)}"`);
  if (b) L.push(`body: ${b.px}px lh${b.lineHeight} measure~${b.measure}ch  display/body ratio ${c.typeScale.ratio}`);
  L.push(`ground ${c.colours.ground} ink ${c.colours.ink || 'unknown (verify visually)'} accent ${c.colours.accentCandidates.join(' ') || '-'}`);
  if (c.colours.text[0]?.hex !== c.colours.ink) L.push('Check ink against the section: dominant text may belong to an inverse panel.');
  L.push(`bg: ${c.colours.backgrounds.slice(0, 5).map((x) => `${x.hex} ${x.share}%`).join(', ')}`);
  L.push(`text: ${c.colours.text.slice(0, 4).map((x) => `${x.hex} ${x.share}%`).join(', ')}`);
  L.push(`sections (${c.page.heightScreens} screens):`);
  for (const s of c.sections.slice(0, 14)) L.push(`  ${s.index} ${s.heightScreens}scr ${s.bg} ${s.columns}col ${s.align}${s.repeatedCards ? ' cards' : ''}${s.fullBleedMedia ? ' bleed' : ''} img${s.img} vid${s.video} cv${s.canvas} svg${s.svg} "${s.heading.slice(0, 40)}"`);
  if (c.sections.length > 14) L.push(`  ... ${c.sections.length - 14} more`);
  L.push(`frame: content ${c.frame.contentMaxWidth}px, margins L${c.frame.marginLeft} R${c.frame.marginRight}, section gap ${c.frame.medianSectionGap}px`);
  const k = c.components;
  L.push(`components: ${k.buttons.length} button styles${k.buttons[0] ? ` (top: r${k.buttons[0].radius} ${k.buttons[0].bg}/${k.buttons[0].color} pad ${k.buttons[0].paddingY}x${k.buttons[0].paddingX})` : ''}, nav ${k.nav ? k.nav.linkCount + ' links ' + k.nav.position : 'none'}, hairlines ${k.hairlines}, shadows ${k.boxShadows}, gradients ${k.gradients}, backdrop ${k.backdropFilters}, caps labels ${k.uppercaseLabels}, mono ${k.monospaceShare}%`);
  if (c.kit) {
    const kt = c.kit;
    L.push('KIT');
    for (const b of kt.buttons) L.push(`  button ${b.bg}/${b.color} border ${b.border} r${b.radius} pad ${b.padding} h${b.height} ${b.fontSize}px w${b.fontWeight} ls${b.letterSpacing}${b.textTransform !== 'none' ? ' ' + b.textTransform : ''}${b.icon ? ' +icon' : ''} "${b.text}" x${b.count}`);
    for (const x of kt.cards) L.push(`  cards x${x.count} ${x.width}x${x.height} r${x.radius} bg ${x.bg} border ${x.border} pad ${x.padding}${x.shadow ? ' shadow' : ''}: ${x.children}`);
    for (const x of kt.panels) L.push(`  panel ${x.bg} r${x.radius} pad ${x.padding} ${x.widthShare}%w x${x.count}`);
    L.push(`  labels: ${kt.labels.map((x) => `"${x.text}" ${x.size}px ls${x.tracking} ${x.color}${x.numbered ? ' #' : ''}`).join(' | ') || '-'}${kt.numberedLabels ? `  (${kt.numberedLabels} numbered like "/ 02")` : ''}`);
    L.push(`  lines: ${kt.lines.count} (${kt.lines.colors.map((x) => `${x.color} x${x.count}`).join(', ') || '-'})`);
  }
  L.push(`radii: ${k.radii.map((x) => `${x.radius}x${x.count}`).join(' ') || '-'}`);
  L.push(`media: ${c.media.imgCount} img, ${c.media.videoCount} video, ${c.media.canvasCount} canvas, ${c.media.inlineSvg} svg; page ${c.media.pageCoverage}% hero ${c.media.heroCoverage}%`);
  L.push(`tech: ${c.tech.detected.join(', ') || 'none detected'}; anim ${c.tech.animations}, transitions ${c.tech.transitions}, cursor ${c.tech.customCursor ? 'custom' : 'default'}, sticky/fixed ${c.tech.stickyFixed}`);
  L.push(`mobile: display ${c.mobile.display ? c.mobile.display.px + 'px/' + c.mobile.display.vw + 'vw' : '?'}, hamburger ${c.mobile.hamburger}, ${c.mobile.heightEstimatedFromInnerScroll ? '~' : ''}${c.mobile.heightScreens} screens, ${c.mobile.sectionCount} sections`);
  L.push(`card: ${join(r.dir, 'card.json')}`);
  if (r.bandsImg) L.push(`bands: ${r.bandsImg.bands.length} (dom${r.bandsImg.truncated ? ', page cut at 24000px' : ''}${r.bandsImg.droppedBlank ? ', ' + r.bandsImg.droppedBlank + ' flat-colour pin-spacer stretches dropped' : ''}): ${r.bandsImg.pageMap}  -> ${join(r.dir, 'bands')}/  sheet ${join(r.dir, 'bands-sheet.jpg')}  full ${join(r.dir, 'page.jpg')}`);
  else L.push('bands: NOT written (see capture notes)');
  if (r.bandsImg?.ownScroll) { const o = r.bandsImg.ownScroll; if (o.reason) L.push(o.reason); L.push(o.mode === 'steps' ? `own-scroll site: bands from ${o.steps} scroll steps (${o.detected})` : `own-scroll site: forced native scroll (${o.detected}) -> doc ${o.grown}px`); }
  if (r.bandsImg?.warning) L.push('WARNING: ' + r.bandsImg.warning);
  for (const n of r.bandsImg?.scrollBands || []) L.push('  ' + n);
  for (const m of r.stuck || []) L.push(`CAPTURE STUCK: ${m}`);
  L.push(`shots: ${r.shots.length} in ${r.dir}/ (${r.shots.map((s) => s.split('/').pop()).join(' ')})`);
  return L.join('\n');
}

// ---- image references (--images) ------------------------------------------------------------------

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
const IMG_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif', '.svg', '.bmp']);
const EXT_OF = { 'image/jpeg': '.jpg', 'image/jpg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'image/avif': '.avif', 'image/svg+xml': '.svg', 'image/bmp': '.bmp' };

// Runs in the page: loads each image, reads pixels from a downscaled canvas, and returns palette,
// lightness, saturation and aspect per image and overall. Median-cut start, three k-means passes.
async function analyseImages(list) {
  const K = 6;
  const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
  const hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let s = 0; if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); } return { s, l }; };
  const lum = (r, g, b) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  function palette(px) { // px: array of [r,g,b]
    if (!px.length) return [];
    let boxes = [px];
    while (boxes.length < K) {
      let bi = -1, bs = 0, ch = 0;
      boxes.forEach((b, i) => { if (b.length < 2) return; for (let c = 0; c < 3; c++) { let mn = 255, mx = 0; for (const p of b) { if (p[c] < mn) mn = p[c]; if (p[c] > mx) mx = p[c]; } const sc = (mx - mn) * Math.sqrt(b.length); if (sc > bs) { bs = sc; bi = i; ch = c; } } });
      if (bi < 0) break;
      const b = boxes[bi].slice().sort((a, c2) => a[ch] - c2[ch]); const mid = b.length >> 1;
      boxes.splice(bi, 1, b.slice(0, mid), b.slice(mid));
    }
    let cs = boxes.map((b) => [0, 1, 2].map((c) => b.reduce((a, p) => a + p[c], 0) / b.length));
    for (let it = 0; it < 3; it++) {
      const sum = cs.map(() => [0, 0, 0, 0]);
      for (const p of px) { let bi = 0, bd = 1e9; cs.forEach((c, i) => { const d = (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2 + (c[2] - p[2]) ** 2; if (d < bd) { bd = d; bi = i; } }); const s = sum[bi]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++; }
      cs = cs.map((c, i) => sum[i][3] ? [sum[i][0] / sum[i][3], sum[i][1] / sum[i][3], sum[i][2] / sum[i][3]] : c);
    }
    const cnt = cs.map(() => 0);
    for (const p of px) { let bi = 0, bd = 1e9; cs.forEach((c, i) => { const d = (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2 + (c[2] - p[2]) ** 2; if (d < bd) { bd = d; bi = i; } }); cnt[bi]++; }
    return cs.map((c, i) => ({ hex: hex(c), share: +(cnt[i] / px.length * 100).toFixed(1) })).filter((x) => x.share > 0).sort((a, b) => b.share - a.share);
  }
  const stats = (px) => {
    let L = 0, S = 0, sn = 0;
    for (const [r, g, b] of px) { L += lum(r, g, b); const h = hsl(r, g, b); if (h.l > 0.08 && h.l < 0.94) { S += h.s; sn++; } }
    const lightness = +(L / px.length).toFixed(3), sat = sn ? +(S / sn).toFixed(3) : 0;
    return { lightness, tone: lightness < 0.33 ? 'dark' : lightness > 0.66 ? 'light' : 'mid', saturation: sat, saturationLevel: sat < 0.12 ? 'neutral / monochrome' : sat < 0.3 ? 'muted' : sat < 0.55 ? 'moderate' : 'vivid' };
  };
  const common = [[1, 1, '1:1'], [4, 3, '4:3'], [3, 2, '3:2'], [16, 9, '16:9'], [16, 10, '16:10'], [5, 4, '5:4'], [2, 1, '2:1'], [21, 9, '21:9'], [3, 4, '3:4'], [2, 3, '2:3'], [9, 16, '9:16'], [4, 5, '4:5']];
  const near = (a) => { let best = null, bd = 0.04; for (const [w, h, n] of common) { const d = Math.abs(a / (w / h) - 1); if (d < bd) { bd = d; best = n; } } return best; };
  const all = []; const images = [];
  for (const it of list) {
    const img = new Image(); img.src = it.src;
    try { await img.decode(); } catch { images.push({ file: it.file, error: 'could not be decoded' }); continue; }
    const w = img.naturalWidth, h = img.naturalHeight; if (!w || !h) { images.push({ file: it.file, error: 'zero size' }); continue; }
    const sc = Math.min(1, 96 / Math.max(w, h)), cw = Math.max(1, Math.round(w * sc)), ch = Math.max(1, Math.round(h * sc));
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.fillStyle = '#fff'; cx.fillRect(0, 0, cw, ch); cx.drawImage(img, 0, 0, cw, ch);
    const d = cx.getImageData(0, 0, cw, ch).data; const px = [];
    for (let i = 0; i < d.length; i += 4) px.push([d[i], d[i + 1], d[i + 2]]);
    const a = w / h;
    images.push({ file: it.file, width: w, height: h, aspect: +a.toFixed(3), ratio: near(a), orientation: a > 1.05 ? 'landscape' : a < 0.95 ? 'portrait' : 'square', palette: palette(px), ...stats(px) });
    // equal weight per image in the overall mix: at most 1500 pixels from each
    const step = Math.max(1, Math.floor(px.length / 1500)); for (let i = 0; i < px.length; i += step) all.push(px[i]);
  }
  const ok = images.filter((i) => !i.error);
  const asp = ok.map((i) => i.aspect).sort((a, b) => a - b);
  const overall = all.length ? { palette: palette(all), ...stats(all), count: ok.length, landscape: ok.filter((i) => i.orientation === 'landscape').length, portrait: ok.filter((i) => i.orientation === 'portrait').length, square: ok.filter((i) => i.orientation === 'square').length, medianAspect: asp[asp.length >> 1], medianRatio: near(asp[asp.length >> 1]) } : null;
  return { images, overall };
}

// Runs in the page: a justified gallery, 1600px wide, every picture numbered like its file. Returns row tops.
async function buildSheet(list) {
  document.body.style.cssText = 'margin:0;background:#1b1b1b;width:1600px;font:600 15px/1 system-ui,sans-serif';
  const T = 280, G = 6;
  const ul = document.createElement('div'); ul.style.cssText = `display:flex;flex-wrap:wrap;gap:${G}px;padding:${G}px;width:${1600 - 2 * G}px`;
  for (const it of list) {
    const d = document.createElement('div'); d.style.cssText = `position:relative;flex-grow:${it.aspect * 100};width:${it.aspect * T}px;overflow:hidden`;
    d.innerHTML = `<img src="${it.src}" style="display:block;width:100%;height:auto"><span style="position:absolute;left:6px;top:6px;background:#000c;color:#fff;padding:4px 7px;border-radius:4px">${it.n}</span>`;
    ul.append(d);
  }
  const tail = document.createElement('div'); tail.style.cssText = 'flex-grow:1000000;height:0'; ul.append(tail);
  document.body.replaceChildren(ul);
  await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
  await new Promise((r) => setTimeout(r, 150));
  const cells = [...ul.children].filter((c) => c !== tail).map((c) => { const r = c.getBoundingClientRect(); return { top: Math.round(r.top + scrollY), bottom: Math.round(r.bottom + scrollY) }; });
  return { cells, height: Math.ceil(document.documentElement.scrollHeight) };
}

const dirOf = (f) => f.replace(/\/[^/]*$/, '');

async function runImages() {
  const name = (imageName || (imageInputs.length === 1 && !/^https?:/i.test(imageInputs[0]) ? basename(resolve(imageInputs[0])).replace(/\.[a-z0-9]+$/i, '') : 'images')).replace(/[^a-z0-9._-]+/gi, '-').toLowerCase() || 'images';
  const dir = join(outRoot, name);
  mkdirSync(dir, { recursive: true });
  for (const f of readdirSync(dir)) if (/^(img-\d+\..*|sheet(-\d+)?\.jpg)$/.test(f)) unlinkSync(join(dir, f));
  rmSync(join(dir, 'bands'), { recursive: true, force: true });
  const items = []; // { file, source }
  const add = (buf, ext, source) => { const file = `img-${String(items.length + 1).padStart(2, '0')}${ext}`; writeFileSync(join(dir, file), buf); items.push({ file, source }); };
  const skipped = [];
  for (const inp of imageInputs) {
    if (/^https?:\/\//i.test(inp)) {
      const tries = [inp];
      try { const u = new URL(inp); if (u.hostname === 'i.pinimg.com' && /^\/\d+x\//.test(u.pathname)) { u.pathname = u.pathname.replace(/^\/\d+x\//, '/originals/'); tries.unshift(u.href); } } catch {}
      let got = null, why = '';
      for (const url of tries) {
        try {
          let res;
          for (let attempt = 0; attempt < 3; attempt++) { // a CDN may answer 429 for a moment: wait and retry
            res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'image/avif,image/webp,image/*,*/*;q=0.8', Referer: new URL(url).origin + '/' }, redirect: 'follow', signal: AbortSignal.timeout(30000) });
            if (res.status !== 429 && res.status !== 503) break;
            await sleep(Math.min(8000, (Number(res.headers.get('retry-after')) || 2 + attempt * 2) * 1000));
          }
          const type = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
          if (!res.ok) { why = `HTTP ${res.status}`; continue; }
          const buf = Buffer.from(await res.arrayBuffer());
          if (!type.startsWith('image/')) { why = `not an image: ${type || 'no content-type'}`; continue; }
          got = { url, buf, ext: EXT_OF[type] || (IMG_EXT.has(extname(new URL(url).pathname).toLowerCase()) ? extname(new URL(url).pathname).toLowerCase() : '.jpg') }; break;
        } catch (e) { why = String(e.message || e).slice(0, 60); }
      }
      if (!got) { skipped.push(`${inp} (${why})`); continue; }
      if (tries.length > 1) console.log(`pinimg: ${got.url === inp ? 'originals not available, using the given size' : 'using /originals/'} for ${inp}`);
      add(got.buf, got.ext, got.url);
      continue;
    }
    const p = resolve(inp);
    if (!existsSync(p)) { skipped.push(`${inp} (not found)`); continue; }
    if (statSync(p).isDirectory()) {
      for (const f of readdirSync(p).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))) if (!f.startsWith('.') && IMG_EXT.has(extname(f).toLowerCase())) add(readFileSync(join(p, f)), extname(f).toLowerCase().replace('.jpeg', '.jpg'), join(p, f));
    } else if (IMG_EXT.has(extname(p).toLowerCase())) add(readFileSync(p), extname(p).toLowerCase().replace('.jpeg', '.jpg'), p);
    else skipped.push(`${inp} (not an image file)`);
  }
  if (!items.length) { console.log('No images collected.' + (skipped.length ? ' Skipped: ' + skipped.join('; ') : '')); return 1; }

  // a throwaway local server, so the browser reads the files over http and the canvas stays untainted
  const MIME = { '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif', '.svg': 'image/svg+xml', '.bmp': 'image/bmp' };
  const server = createServer((req, res) => {
    const f = decodeURIComponent(new URL(req.url, 'http://x').pathname).slice(1);
    if (f === '' ) { res.writeHead(200, { 'content-type': 'text/html' }); return res.end('<!doctype html><body></body>'); }
    try { if (!/^img-\d+\.[a-z0-9]+$/.test(f)) throw 0; const b = readFileSync(join(dir, f)); res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(b); } catch { res.writeHead(404); res.end(); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const br = await Browser.launch(); let page; const sheets = []; let analysis;
  try {
    page = await br.newPage({ width: 1600, height: 1000, dsf: 1 });
    await page.goto(base, { timeoutMs: 15000, settleMs: 100 });
    const list = items.map((it, i) => ({ file: it.file, src: base + it.file, n: String(i + 1).padStart(2, '0') }));
    analysis = await page.eval(analyseImages, list);
    // page shots: slice into section bands, write full-resolution band files
    const tall = analysis.images.filter((im) => !im.error && isPageShot(im.width, im.height));
    for (const im of tall) {
      try {
        const src = base + im.file, sl = await page.eval(sliceBandsInPage, src);
        const sub = tall.length > 1 ? `bands/${im.file.replace(/\.[^.]+$/, '')}` : 'bands';
        mkdirSync(join(dir, sub), { recursive: true });
        const names = bandFiles(sl.bands), two = im.width < 1000;
        const rects = sl.bands.map((b) => ({ x: 0, y: b.y, w: im.width, h: b.h }));
        const p1 = await page.eval(cropInPage, { src, rects, scale: 1 }), p2 = two ? await page.eval(cropInPage, { src, rects, scale: 2 }) : [];
        sl.bands.forEach((b, k) => { writeFileSync(join(dir, sub, names[k] + '.png'), Buffer.from(p1[k], 'base64')); b.file = `${sub}/${names[k]}.png`; if (two) { writeFileSync(join(dir, sub, names[k] + '@2x.png'), Buffer.from(p2[k], 'base64')); b.file2x = `${sub}/${names[k]}@2x.png`; } });
        im.bands = sl.bands; im.bandMethod = sl.method; im.pageMap = pageMap(sl.bands);
      } catch (e) { im.bandsError = String(e.message || e).slice(0, 80); }
    }
    const good = new Set(analysis.images.filter((i) => !i.error).map((i) => i.file));
    const asp = Object.fromEntries(analysis.images.filter((i) => !i.error).map((i) => [i.file, i.aspect]));
    const shown = list.filter((l) => good.has(l.file)).map((l) => ({ ...l, aspect: asp[l.file] }));
    if (shown.length) {
      const lay = await page.eval(buildSheet, shown);
      await page.setViewport({ width: 1600, height: Math.min(lay.height, 16000), dsf: 1 });
      await sleep(200);
      // pack whole rows into sheets of at most 4000px
      const rows = []; for (const c of lay.cells) { const r = rows[rows.length - 1]; if (r && Math.abs(r.top - c.top) < 3) r.bottom = Math.max(r.bottom, c.bottom); else rows.push({ top: c.top, bottom: c.bottom }); }
      const groups = []; let g = null;
      for (const r of rows) { if (!g || r.bottom - g.top > 4000) { if (g) groups.push(g); g = { top: Math.max(0, g ? r.top - 3 : 0), bottom: r.bottom + 6 }; } else g.bottom = r.bottom + 6; }
      if (g) groups.push(g);
      for (let i = 0; i < groups.length; i++) {
        const f = join(dir, i === 0 ? 'sheet.jpg' : `sheet-${i + 1}.jpg`);
        const gt = groups[i].top, gb = Math.min(groups[i].bottom, lay.height);
        await page.screenshot({ path: f, quality: 82, clip: { x: 0, y: gt, width: 1600, height: Math.max(10, gb - gt) } });
        sheets.push(f);
      }
    }
  } finally { if (page) await page.close(); await br.close(); server.close(); }

  const card = { mode: 'images', name, createdAt: new Date().toISOString(), count: items.length, sheets: sheets.map((s) => s.replace(outRoot + '/', '')), skipped, overall: analysis.overall, images: analysis.images.map((im) => ({ ...im, source: items.find((x) => x.file === im.file)?.source })) };
  writeFileSync(join(dir, 'card.json'), JSON.stringify(card, null, 2));
  writeOrigin(dir, items.map((x) => x.source).join(' '));
  if (asJson) { console.log(JSON.stringify(card, null, 2)); return 0; }
  const o = analysis.overall;
  console.log(`== ${items.length} image reference(s) "${name}" in ${dir}/`);
  if (o) {
    console.log(`overall: ${o.tone} (lightness ${o.lightness}), saturation ${o.saturationLevel} (${o.saturation}), ${o.landscape} landscape / ${o.portrait} portrait / ${o.square} square, median ratio ${o.medianRatio || o.medianAspect}`);
    console.log(`palette: ${o.palette.map((c) => `${c.hex} ${c.share}%`).join(', ')}`);
  }
  for (const im of analysis.images) {
    console.log(im.error ? `  ${im.file}: ${im.error}` : `  ${im.file} ${im.width}x${im.height} ${im.ratio || im.aspect} ${im.tone} ${im.saturationLevel}  ${im.palette.slice(0, 3).map((c) => c.hex).join(' ')}`);
    if (im.bands) {
      console.log(`    page shot, ${im.bands.length} bands (${im.bandMethod}): ${im.pageMap}  -> ${join(dir, dirOf(im.bands[0].file))}/`);
      for (const b of im.bands) console.log(`      ${String(b.i).padStart(2, '0')} y${b.y} h${b.h} ${b.tone} L${b.meanLightness} S${b.meanSaturation}  ${b.palette.slice(0, 3).map((c) => `${c.hex} ${c.share}%`).join(' ')}  ${b.file.split('/').pop()}${b.file2x ? ' (+@2x)' : ''}`);
    } else if (im.bandsError) console.log(`    bands failed: ${im.bandsError}`);
  }
  if (skipped.length) console.log('skipped: ' + skipped.join('; '));
  for (const f of sheets) console.log('sheet: ' + f);
  console.log('card: ' + join(dir, 'card.json'));
  return analysis.overall ? 0 : 1;
}

mkdirSync(outRoot, { recursive: true });
if (imageInputs) process.exit(await runImages());
const browser = await Browser.launch();
const openPages = new Set(); // pages of the site being studied, closed when it times out
{ const orig = browser.newPage.bind(browser); browser.newPage = async (...a) => { const p = await orig(...a); openPages.add(p); const c = p.close.bind(p); p.close = async () => { openPages.delete(p); return c(); }; return p; }; }
let ok = 0; const cards = [];
try {
  for (const url of urls) {
    try {
      const controller=new AbortController(); const job = study(browser, url,controller.signal); job.catch(() => {});
      let timer; const r = await Promise.race([job, new Promise((_, rej) => { timer = setTimeout(() => { controller.abort(); rej(new Error(`timed out after ${timeoutS}s. Retry same URL and --by with --resume`)) }, timeoutS * 1000); })]).finally(() => clearTimeout(timer));
      if (r.blocked) { console.log(`BLOCKED ${url}: ${r.blocked}`); continue; }
      ok++; cards.push(r.card);
      if (!asJson) console.log(summary(r) + '\n');
    } catch (e) {
      console.log(`FAILED ${url}: ${String(e.message || e).slice(0, 200)}`);
      for (const pg of openPages) await pg.close().catch(() => {}); openPages.clear();
    }
  }
  if (asJson) console.log(JSON.stringify(cards.length === 1 ? cards[0] : cards, null, 2));
} finally {
  await browser.close();
}
process.exit(ok ? 0 : 1);
