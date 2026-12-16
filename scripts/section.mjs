#!/usr/bin/env node
// website-from-references / section — photograph and measure ONE section of a built page, optionally next to its reference band.
//
//   node section.mjs <page.html> --list
//   node section.mjs <page.html> --section <data-section|id|n> [--ref <.site-refs/refs/name> --band N] [--out .site-refs/sections]
//
// Sections = elements with [data-section]; if there are none, the top-level children of <main>; else body > header/section/footer.
// --section takes the data-section value, the element id, or a 1-based index (see --list). --band defaults to the section's
// data-ref-band. Renders at 1440x900 and 390x844 (reveal forced visible), shoots just that element (full height, capped at 3 screens).
// Writes to --out, with NN = section index and label = data-section / id / "section":
//   NN-label-1440.jpg, NN-label-390.jpg   the section alone
//   NN-label-pair.jpg                     (--ref + band) reference band left, the section at 1440 right, same width, labelled
// Prints height (px, screens), words, pictures (count, % area), heading sizes, distinct font sizes, colours, interactive count,
// and the band's height scaled to 1440 width for comparison. Facts only, no verdict. Zero dependencies: headless Chrome. Node 22+.
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { resolve, join, basename, extname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Browser } from './lib/cdp.mjs';
import { resolveOut, scriptCmd } from './lib/paths.mjs';
import { revealAll, ensureViewport } from './lib/reveal.mjs';

const args = process.argv.slice(2);
const flag = (name, def) => { const i = args.indexOf('--' + name); if (i === -1) return def; const v = args[i + 1]; args.splice(i, 2); return v; };
const bool = (name) => { const i = args.indexOf('--' + name); if (i === -1) return false; args.splice(i, 1); return true; };
const list = bool('list');
const secArg = flag('section', '');
const refArg = flag('ref', '');
let bandArg = flag('band', '');
const outDir = resolveOut(flag('out', '.site-refs/sections'));
const file = args.find((a) => !a.startsWith('-'));
const usage = `usage: ${scriptCmd('section.mjs')} <page.html> --list\n       ${scriptCmd('section.mjs')} <page.html> --section <data-section|id|n> [--ref <.site-refs/refs/name> --band N] [--out .site-refs/sections]`;
if (!file || args.includes('-h') || args.includes('--help') || (!list && !secArg)) { console.log(usage); process.exit(file && (list || secArg) ? 0 : 2); }
const pagePath = resolve(file);
if (!existsSync(pagePath)) { console.error('page not found: ' + pagePath); process.exit(2); }
const url = pathToFileURL(pagePath).href;

// runs in the page: tag sections with data-wfr-sec="i" and return the list
function findSections() {
  let els = [...document.querySelectorAll('[data-section]')];
  if (!els.length) {
    const main = document.querySelector('main');
    els = main ? [...main.children] : [...document.querySelectorAll('body > header, body > section, body > footer, body > main')];
    // header/footer outside <main> belong to the page too
    if (main) { const pre = [...document.querySelectorAll('body > header')], post = [...document.querySelectorAll('body > footer')]; els = [...pre, ...els, ...post]; }
    els = els.filter((e) => !/^(SCRIPT|STYLE|LINK|TEMPLATE|NOSCRIPT)$/.test(e.tagName));
  }
  els = els.filter((e) => { const r = e.getBoundingClientRect(); return r.height > 0 || getComputedStyle(e).display !== 'none'; });
  return els.map((e, k) => {
    e.setAttribute('data-wfr-sec', String(k + 1));
    const r = e.getBoundingClientRect();
    return { i: k + 1, tag: e.tagName.toLowerCase(), id: e.id || '', ds: e.getAttribute('data-section') || '', band: e.getAttribute('data-ref-band') || '', h: Math.round(r.height) };
  });
}
const labelOf = (s) => (s.ds || s.id || s.tag).replace(/[^\w.-]+/g, '-').slice(0, 40);

// runs in the page: measurements of the tagged element
function measure(i) {
  const el = document.querySelector(`[data-wfr-sec="${i}"]`);
  const R = el.getBoundingClientRect(), A = R.width * R.height || 1;
  const vis = (e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
  const hex = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); if (p.length > 3 && p[3] === 0) return null; return '#' + p.slice(0, 3).map((n) => Math.round(n).toString(16).padStart(2, '0')).join(''); };
  const words = (el.innerText || '').trim().split(/\s+/).filter(Boolean).length;
  // pictures: img / video / picture / svg with size > 40px, and elements with a background image; area clipped to the section
  const pics = []; const seen = new Set();
  for (const e of el.querySelectorAll('img, video, picture, canvas, svg, *')) {
    const s = getComputedStyle(e); const isMedia = /^(IMG|VIDEO|CANVAS|SVG)$/i.test(e.tagName); const bg = s.backgroundImage && s.backgroundImage !== 'none' && /url\(/.test(s.backgroundImage);
    if (!isMedia && !bg) continue; if (!vis(e)) continue;
    const r = e.getBoundingClientRect(); if (r.width < 40 || r.height < 40) continue;
    if (e.tagName.toLowerCase() === 'svg' && e.closest('button, a') && r.width < 120) continue;
    const k = Math.round(r.left) + ',' + Math.round(r.top) + ',' + Math.round(r.width) + ',' + Math.round(r.height); if (seen.has(k)) continue; seen.add(k);
    const w = Math.max(0, Math.min(r.right, R.right) - Math.max(r.left, R.left)), h = Math.max(0, Math.min(r.bottom, R.bottom) - Math.max(r.top, R.top));
    pics.push(w * h);
  }
  const picPct = Math.min(100, Math.round(pics.reduce((a, b) => a + b, 0) / A * 100));
  const heads = [...el.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(vis).map((h) => `${h.tagName.toLowerCase()} ${parseFloat(getComputedStyle(h).fontSize).toFixed(0)}px`);
  const sizes = new Map(), cols = new Map();
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n; (n = walker.nextNode());) {
    if (!n.nodeValue.trim()) continue; const p = n.parentElement; if (!p || !vis(p)) continue;
    const s = getComputedStyle(p); const fs = Math.round(parseFloat(s.fontSize) * 10) / 10; sizes.set(fs, (sizes.get(fs) || 0) + n.nodeValue.trim().length);
    const c = hex(s.color); if (c) cols.set('text ' + c, (cols.get('text ' + c) || 0) + n.nodeValue.trim().length);
  }
  for (const e of [el, ...el.querySelectorAll('*')]) { const b = hex(getComputedStyle(e).backgroundColor); if (b && vis(e)) { const r = e.getBoundingClientRect(); cols.set('bg ' + b, (cols.get('bg ' + b) || 0) + r.width * r.height / 100); } }
  const top = (m, n) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
  const inter = [...el.querySelectorAll('a[href], button, input, select, textarea, summary, [role=button], [tabindex="0"]')].filter(vis).length;
  return { height: Math.round(R.height), width: Math.round(R.width), words, pictures: pics.length, picPct, heads, fontSizes: [...sizes.keys()].sort((a, b) => b - a), colours: top(cols, 10).map((x) => x[0]), interactive: inter };
}

function imgSize(f) { // PNG / JPEG header
  const b = readFileSync(f);
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  if (b[0] === 0xff && b[1] === 0xd8) { let p = 2; while (p < b.length) { if (b[p] !== 0xff) { p++; continue; } const m = b[p + 1], len = b.readUInt16BE(p + 2); if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: b.readUInt16BE(p + 5), w: b.readUInt16BE(p + 7) }; p += 2 + len; } }
  return null;
}

const browser = await Browser.launch({ width: 1440, height: 900 });
let code = 0;
try {
  const d = await browser.newPage({ width: 1440, height: 900 });
  await d.goto(url, { settleMs: 1200 });
  const secs = await d.eval(findSections);
  if (!secs.length) { console.error('no sections found (add data-section attributes or put sections inside <main>)'); process.exit(1); }
  if (list) {
    console.log('idx  tag      id / data-section            data-ref-band  height');
    for (const s of secs) console.log(String(s.i).padEnd(5) + s.tag.padEnd(9) + (s.ds ? 'ds:' + s.ds : s.id ? '#' + s.id : '-').padEnd(29) + (s.band || '-').padEnd(15) + s.h + 'px');
    process.exit(0);
  }
  const sel = secs.find((s) => s.ds === secArg) || secs.find((s) => s.id === secArg) || (/^\d+$/.test(secArg) ? secs[Number(secArg) - 1] : null);
  if (!sel) { console.error(`no section "${secArg}". Use --list. Sections: ` + secs.map((s) => `${s.i}:${s.ds || s.id || s.tag}`).join(', ')); process.exit(2); }
  if (!bandArg && sel.band) bandArg = sel.band;
  mkdirSync(outDir, { recursive: true });
  const name = String(sel.i).padStart(2, '0') + '-' + labelOf(sel);
  const shoot = async (pg, vw, vh, path) => {
    const r = await pg.eval((i) => { const e = document.querySelector(`[data-wfr-sec="${i}"]`); e.scrollIntoView({ block: 'start' }); const b = e.getBoundingClientRect(); return { x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height }; }, sel.i);
    const h = Math.min(Math.ceil(r.h), vh * 3);
    const { data } = await pg.send('Page.captureScreenshot', { format: 'jpeg', quality: 85, captureBeyondViewport: true, clip: { x: Math.max(0, r.x), y: r.y, width: Math.min(Math.ceil(r.w), vw), height: h, scale: 1 } }, 45000);
    writeFileSync(path, Buffer.from(data, 'base64'));
    return { h: Math.ceil(r.h), capped: Math.ceil(r.h) > h };
  };
  await revealAll(d);
  await d.eval(`window.scrollTo(0,0)`);
  const m1440 = await d.eval(measure, sel.i);
  const s1440 = await shoot(d, 1440, 900, join(outDir, name + '-1440.jpg'));
  await d.close();
  const p = await browser.newPage({ width: 390, height: 844, mobile: true });
  await p.goto(url, { settleMs: 1200 });
  if (await ensureViewport(p)) console.error('note: page has no <meta name="viewport">; injected width=device-width, initial-scale=1 for the 390 view (add it to the page)');
  await p.eval(findSections);
  await revealAll(p);
  const m390 = await p.eval(measure, sel.i);
  const s390 = await shoot(p, 390, 844, join(outDir, name + '-390.jpg'));
  await p.close();

  // reference band
  let bandFile = null, bandDims = null;
  if (refArg) {
    const refDir = resolve(refArg), bd = join(refDir, 'bands');
    if (!bandArg) console.error('note: --ref given without --band and the section has no data-ref-band; no pair sheet');
    else if (!existsSync(bd)) console.error('note: no bands/ in ' + refDir + ' (run study.mjs --images)');
    else {
      const nn = String(Number(bandArg)).padStart(2, '0');
      const f = readdirSync(bd).filter((x) => x.startsWith(nn + '-') && /\.(png|jpe?g|webp)$/i.test(x) && !/@2x/.test(x)).sort()[0];
      if (!f) console.error(`note: no band ${nn} in ${bd}`); else { bandFile = join(bd, f); bandDims = imgSize(bandFile); }
    }
  }
  let pair = null;
  if (bandFile) {
    const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
    const b64 = (f) => 'data:' + (MIME[extname(f).toLowerCase()] || 'image/jpeg') + ';base64,' + readFileSync(f).toString('base64');
    const pg = await browser.newPage({ width: 800, height: 600 });
    await pg.goto('about:blank', { settleMs: 50 });
    const data = await pg.eval(async (S) => {
      const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
      const a = await load(S.ref), b = await load(S.sec);
      const cw = 1000, M = 30, G = 30, LAB = 54, font = 26;
      const ha = Math.round(a.height * cw / a.width), hb = Math.round(b.height * cw / b.width), H = M + LAB + Math.max(ha, hb) + M, W = 2 * M + G + 2 * cw;
      const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = 'high';
      x.fillStyle = '#111'; x.font = `600 ${font}px Helvetica, Arial, sans-serif`;
      x.fillText(`reference band ${S.band}  (${a.width}x${a.height}, shown ${ha}px)`, M, M + font); x.fillText(`this section at 1440  (${S.h}px tall, shown ${hb}px)`, M + cw + G, M + font);
      x.drawImage(a, M, M + LAB, cw, ha); x.drawImage(b, M + cw + G, M + LAB, cw, hb);
      x.strokeStyle = '#bbb'; x.strokeRect(M + .5, M + LAB + .5, cw - 1, ha - 1); x.strokeRect(M + cw + G + .5, M + LAB + .5, cw - 1, hb - 1);
      return c.toDataURL('image/jpeg', 0.88).split(',')[1];
    }, { ref: b64(bandFile), sec: b64(join(outDir, name + '-1440.jpg')), band: bandArg, h: s1440.h });
    pair = join(outDir, name + '-pair.jpg');
    writeFileSync(pair, Buffer.from(data, 'base64'));
    await pg.close();
  }

  const scr = (h, vh) => (h / vh).toFixed(2);
  console.log(`section ${sel.i}: ${sel.ds ? 'data-section=' + sel.ds : sel.id ? '#' + sel.id : '<' + sel.tag + '>'}${bandArg ? '  band ' + bandArg : ''}`);
  console.log(`height   1440: ${s1440.h}px = ${scr(s1440.h, 900)} screens${s1440.capped ? ' (shot capped at 3 screens)' : ''}   390: ${s390.h}px = ${scr(s390.h, 844)} screens${s390.capped ? ' (shot capped)' : ''}`);
  console.log(`words    ${m1440.words} (390: ${m390.words})`);
  console.log(`pictures ${m1440.pictures}, ${m1440.picPct}% of section area (390: ${m390.pictures}, ${m390.picPct}%)`);
  console.log(`headings ${m1440.heads.join(', ') || 'none'}`);
  console.log(`font sizes ${m1440.fontSizes.join(', ')} px  (${m1440.fontSizes.length} distinct)`);
  console.log(`colours  ${m1440.colours.join(', ')}`);
  console.log(`interactive elements ${m1440.interactive}`);
  if (bandDims) {
    const sc = 1440 / bandDims.w, bh = Math.round(bandDims.h * sc);
    console.log(`ref band ${bandArg}: ${bandDims.w}x${bandDims.h} -> ${bh}px tall at 1440 width (${scr(bh, 900)} screens); this section is ${s1440.h}px (${Math.round(s1440.h / bh * 100)}% of the band)`);
  }
  console.log('files: ' + [join(outDir, name + '-1440.jpg'), join(outDir, name + '-390.jpg'), pair].filter(Boolean).join('\n       '));
} catch (e) { console.error('section: ' + e.message); code = 1; } finally { await browser.close(); }
process.exit(code);
