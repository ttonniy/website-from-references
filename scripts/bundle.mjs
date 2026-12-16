#!/usr/bin/env node
// website-from-references / bundle — turn a built page into ONE self-contained HTML file.
//
//   node bundle.mjs <path/to/index.html> [--out <dir>/index.bundled.html] [--max-mb 8]
//   node bundle.mjs index.html about.html [...] [--out <dir>] [--max-mb 8]     several pages: each to <dir>/<same name>.html
//                                                                        (default dir .site-refs/dist), links between the pages are rewritten to the bundled names
//
// Inlines local CSS, JS, images (srcset keeps the largest), posters, CSS url() and icons as data URIs;
// fetches Google Fonts / Fontshare CSS and inlines the font files. Videos under 2 MB are inlined, larger
// ones are left and warned about. Remote images stay as they are (listed in a warning). Never edits the
// source. Zero dependencies. Node 18+.
import { existsSync, readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { resolve, dirname, extname, join, basename } from 'node:path';
import { resolveOut } from './lib/paths.mjs';

const args = process.argv.slice(2);
const flag = (name, def) => { const i = args.indexOf('--' + name); if (i === -1) return def; const v = args[i + 1]; args.splice(i, 2); return v; };
const outArg = flag('out');
const maxMb = Number(flag('max-mb', 8)) || 8;
const srcs = args.filter((a) => !a.startsWith('-'));
if (!srcs.length || args.includes('-h') || args.includes('--help')) {
  console.error('usage: node bundle.mjs <path/to/index.html> [--out <dir>/index.bundled.html] [--max-mb 8]\n       node bundle.mjs index.html about.html [...] [--out <dir>] [--max-mb 8]   (several pages: each to <dir>/<same name>.html, default dir .site-refs/dist)');
  process.exit(args.includes('-h') || args.includes('--help') ? 0 : 2);
}
const pages = srcs.map((f) => resolve(f));
for (const p of pages) if (!existsSync(p)) { console.error('No such file: ' + p); process.exit(2); }
const multi = pages.length > 1;
const outFor = new Map(); // source path -> output path
if (multi) {
  const dir = resolveOut(outArg || '.site-refs/dist'); const names = new Set();
  for (const p of pages) { const n = basename(p); if (names.has(n)) { console.error('Two inputs are both called ' + n + '; rename one.'); process.exit(2); } names.add(n); outFor.set(p, join(dir, n)); }
} else outFor.set(pages[0], resolve(outArg || join(dirname(pages[0]), 'index.bundled.html')));
for (const [p, o] of outFor) if (o === p) { console.error('--out must differ from the source file.'); process.exit(2); }

const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf', '.mp4': 'video/mp4', '.webm': 'video/webm', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript' };
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const VIDEO_MAX = 2 * 1024 * 1024;
const warnings = []; const remoteImages = new Set();
const warn = (m) => { if (!warnings.includes(m)) warnings.push(m); };

const isRemote = (u) => /^(https?:)?\/\//i.test(u);
const isData = (u) => /^(data:|#|about:|blob:|mailto:|tel:|javascript:)/i.test(u);
const abs = (u) => (u.startsWith('//') ? 'https:' + u : u);
const clean = (u) => decodeURIComponent(u.split('#')[0].split('?')[0]);
const mimeOf = (p) => MIME[extname(p).toLowerCase()] || 'application/octet-stream';

function dataUri(file) {
  return `data:${mimeOf(file)};base64,${readFileSync(file).toString('base64')}`;
}
// Returns a data URI for a local asset reference, or null (left untouched) when it cannot be inlined.
function inlineLocal(ref, baseDir, { kind = 'asset' } = {}) {
  ref = ref.trim();
  if (!ref || isData(ref)) return null;
  if (isRemote(ref)) { if (kind === 'image') remoteImages.add(ref); return null; }
  const file = resolve(baseDir, clean(ref));
  if (!existsSync(file) || !statSync(file).isFile()) { warn(`missing file, left as is: ${ref}`); return null; }
  const ext = extname(file).toLowerCase();
  if ((ext === '.mp4' || ext === '.webm') && statSync(file).size >= VIDEO_MAX) { warn(`video over 2 MB left as a path: ${ref} (${(statSync(file).size / 1048576).toFixed(1)} MB)`); return null; }
  return dataUri(file);
}

// url(...) inside CSS text; baseDir resolves relative paths, baseUrl (remote CSS) resolves against a URL.
async function inlineCssUrls(css, { baseDir, baseUrl } = {}) {
  const re = /url\(\s*(['"]?)([^'")]+?)\1\s*\)/g;
  const found = [...css.matchAll(re)];
  const map = new Map();
  for (const m of found) {
    const ref = m[2].trim();
    if (map.has(ref) || isData(ref)) continue;
    let val = null;
    try {
      if (baseUrl) {
        const u = new URL(ref, baseUrl).href;
        const r = await fetch(u, { headers: { 'user-agent': UA } });
        if (r.ok) val = `data:${(r.headers.get('content-type') || mimeOf(u)).split(';')[0]};base64,${Buffer.from(await r.arrayBuffer()).toString('base64')}`;
        else warn(`could not fetch ${u} (${r.status})`);
      } else if (isRemote(ref)) {
        if (/\.(png|jpe?g|webp|avif|gif|svg)(\?|$)/i.test(ref)) remoteImages.add(ref);
      } else val = inlineLocal(ref, baseDir, { kind: 'image' });
    } catch (e) { warn(`could not inline ${ref}: ${e.message}`); }
    map.set(ref, val);
  }
  return css.replace(re, (all, q, ref) => { const v = map.get(ref.trim()); return v ? `url("${v}")` : all; });
}

async function remoteFontCss(href) {
  const u = abs(href);
  const r = await fetch(u, { headers: { 'user-agent': UA } });
  if (!r.ok) throw new Error(`${u} answered ${r.status}`);
  return inlineCssUrls(await r.text(), { baseUrl: u });
}

const isFontHost = (h) => /(^|\/\/)(fonts\.googleapis\.com|api\.fontshare\.com)\b/i.test(h);
const attr = (tag, name) => { const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i')); return m ? (m[2] ?? m[3] ?? m[4]) : null; };
const setAttr = (tag, name, value) => {
  const re = new RegExp(`(\\s${name}\\s*=\\s*)("[^"]*"|'[^']*'|[^\\s>]+)`, 'i');
  const q = `"${String(value).replace(/"/g, '&quot;')}"`;
  return re.test(tag) ? tag.replace(re, (a, p) => p + q) : tag.replace(/\/?>$/, (e) => ` ${name}=${q}${e}`);
};
const dropAttr = (tag, name) => tag.replace(new RegExp(`\\s${name}\\s*=\\s*("[^"]*"|'[^']*'|[^\\s>]+)`, 'i'), '');
async function replaceAsync(str, re, fn) {
  const parts = []; let last = 0;
  for (const m of str.matchAll(re)) { parts.push(str.slice(last, m.index), fn(m)); last = m.index + m[0].length; }
  parts.push(str.slice(last));
  return (await Promise.all(parts)).join('');
}

async function bundlePage(htmlPath, out) {
  warnings.length = 0; remoteImages.clear();
  const baseDir = dirname(htmlPath);
  let html = readFileSync(htmlPath, 'utf8');
  const sourceSize = Buffer.byteLength(html);

  // preconnects / dns-prefetch for font hosts
  html = html.replace(/<link\b[^>]*>/gi, (tag) => (/rel\s*=\s*["']?(preconnect|dns-prefetch)/i.test(tag) && /fonts\.(googleapis|gstatic)\.com|fontshare\.com/i.test(tag) ? '' : tag));

  // stylesheet links
  html = await replaceAsync(html, /<link\b[^>]*>/gi, async (m) => {
    const tag = m[0];
    const rel = (attr(tag, 'rel') || '').toLowerCase(); const href = attr(tag, 'href');
    if (!href) return tag;
    if (rel.includes('stylesheet')) {
      try {
        if (isFontHost(href)) return `<style data-inlined-from="${href.split('?')[0]}">\n${await remoteFontCss(href)}\n</style>`;
        if (isRemote(href)) { warn(`remote stylesheet left as a link: ${href}`); return tag; }
        const file = resolve(baseDir, clean(href));
        if (!existsSync(file)) { warn(`missing stylesheet: ${href}`); return tag; }
        const css = await inlineCssUrls(readFileSync(file, 'utf8'), { baseDir: dirname(file) });
        return `<style data-inlined-from="${href}">\n${css.replace(/<\/style/gi, '<\\/style')}\n</style>`;
      } catch (e) { warn(`stylesheet ${href} not inlined: ${e.message}`); return tag; }
    }
    if (/\bicon\b/.test(rel) || rel.includes('apple-touch-icon')) {
      const v = inlineLocal(href, baseDir, { kind: 'image' });
      return v ? setAttr(tag, 'href', v) : tag;
    }
    return tag;
  });

  // scripts
  html = await replaceAsync(html, /<script\b[^>]*\bsrc\s*=[^>]*>\s*<\/script>/gi, (m) => {
    const tag = m[0]; const s = attr(tag, 'src');
    if (!s || isData(s)) return tag;
    if (isRemote(s)) { warn(`remote script left as is: ${s}`); return tag; }
    const file = resolve(baseDir, clean(s));
    if (!existsSync(file)) { warn(`missing script: ${s}`); return tag; }
    const open = tag.match(/^<script\b[^>]*>/i)[0];
    const body = readFileSync(file, 'utf8').replace(/<\/script/gi, '<\\/script');
    return dropAttr(open, 'src') + '\n' + body + '\n</script>';
  });

  // <img>, <source>, <video poster>, <video src>
  html = await replaceAsync(html, /<(img|source|video|input)\b[^>]*>/gi, (m) => {
    let tag = m[0]; const name = m[1].toLowerCase();
    const srcset = attr(tag, 'srcset');
    if (srcset && (name === 'img' || name === 'source')) {
      const cands = srcset.split(',').map((c) => c.trim().split(/\s+/)).filter((c) => c[0]).map((c) => ({ url: c[0], w: parseFloat(c[1]) || (c[1] && c[1].endsWith('x') ? parseFloat(c[1]) : 1) }));
      if (cands.length) {
        const best = cands.sort((a, b) => b.w - a.w)[0];
        const v = inlineLocal(best.url, baseDir, { kind: 'image' });
        tag = dropAttr(tag, 'srcset'); tag = dropAttr(tag, 'sizes');
        if (name === 'img') tag = setAttr(tag, 'src', v || best.url);
        else tag = setAttr(tag, 'src', v || best.url);
      }
    }
    const s = attr(tag, 'src');
    if (s && name !== 'input') {
      const isVid = /\.(mp4|webm)(\?|#|$)/i.test(s) || name === 'video';
      const v = inlineLocal(s, baseDir, { kind: isVid ? 'asset' : 'image' });
      if (v) tag = setAttr(tag, 'src', v);
    }
    const poster = attr(tag, 'poster');
    if (poster) { const v = inlineLocal(poster, baseDir, { kind: 'image' }); if (v) tag = setAttr(tag, 'poster', v); }
    return tag;
  });

  // inline <style> blocks and style="" attributes
  html = await replaceAsync(html, /<style\b[^>]*>[\s\S]*?<\/style>/gi, async (m) => {
    const open = m[0].match(/^<style\b[^>]*>/i)[0];
    if (/data-inlined-from/.test(open)) return m[0];
    const body = m[0].slice(open.length, -8);
    return open + (await inlineCssUrls(body, { baseDir })) + '</style>';
  });
  html = await replaceAsync(html, /\sstyle\s*=\s*("([^"]*)"|'([^']*)')/gi, async (m) => {
    const q = m[2] !== undefined ? '"' : "'"; const body = m[2] ?? m[3];
    if (!/url\(/i.test(body)) return m[0];
    const next = await inlineCssUrls(body.replace(/&quot;/g, '"'), { baseDir });
    return ` style=${q}${q === '"' ? next.replace(/"/g, "'") : next}${q}`;
  });

  // remote <img> noted for the warning
  for (const m of html.matchAll(/<(?:img|source)\b[^>]*\ssrc\s*=\s*["']?(https?:\/\/[^"'\s>]+)/gi)) remoteImages.add(m[1]);

  if (multi) { // links between the bundled pages keep working: point them at the bundled names
    html = html.replace(/<a\b[^>]*>/gi, (tag) => {
      const href = attr(tag, 'href'); if (!href || isRemote(href) || isData(href)) return tag;
      const target = resolve(baseDir, clean(href));
      if (!outFor.has(target)) return tag;
      return setAttr(tag, 'href', basename(target) + (href.includes('?') || href.includes('#') ? href.slice(href.search(/[?#]/)) : ''));
    });
  }
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
  const mb = Buffer.byteLength(html) / 1048576;
  console.log(`wrote ${out}`);
  console.log(`size ${mb.toFixed(2)} MB (source html ${(sourceSize / 1024).toFixed(1)} KB)`);
  if (mb > maxMb) console.log(`WARNING: over ${maxMb} MB; shrink the images (webp, smaller dimensions) before publishing.`);
  for (const w of warnings) console.log('WARNING: ' + w);
  if (remoteImages.size) console.log(`WARNING: ${remoteImages.size} remote image(s) left as links; they may be blocked in sandboxed artifact viewers:\n  ${[...remoteImages].slice(0, 15).join('\n  ')}`);
}

for (const p of pages) await bundlePage(p, outFor.get(p));
