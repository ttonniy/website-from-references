#!/usr/bin/env node
// website-from-references / inspo — search three trusted inspiration sources for whole-site and per-block references.
//
//   node inspo.mjs sync [--source details,motion,designeer] [--force]
//   node inspo.mjs search [--section hero,pricing] [--industry food,hospitality] [--not-industry food] [--style minimal,editorial]
//                         [--words "warm timetable"] [--source details,motion,designeer] [--free] [--limit 12] [--json]
//   node inspo.mjs sheet <id> [<id> ...] [--out .site-refs/inspo] [--thumb] [--site] [--no-sheet]
//   node inspo.mjs galleries [--all]
//   node inspo.mjs --list sections|industries|styles
//
// SOURCES (public pages and feeds only, polite: own User-Agent, 4 parallel requests at most, a pause between them):
//   details   details.so   real live sites, one short video clip per section or interaction (hero, footer, page transition ...).
//                          Tags come from the clip description. The live site URL is found with `sheet <id> --site`.
//   motion    motionsites.ai   AI-GENERATED website concepts (image + mp4 preview), NOT real sites: study them as images,
//                          never as a live page. Paid prompts/code stay behind their paywall; only previews are used.
//   designeer designeer.xyz   "finds" (UI/motion clips posted on X) and a directory of inspiration galleries (`galleries`).
// Previews are third-party work: use them as visual references, do not re-host or copy code.
//
// sync builds ~/.cache/website-from-references/inspo/index.json (override the folder with INSPO_CACHE_DIR). A source younger than
// 7 days is kept unless --force. Errors on single requests are counted and skipped. search ranks: section match strong, then
// industry, style and word matches on title + description, newer and (motion) more popular slightly higher. --section, --industry
// and --words are filters (an item must match); --style only raises the rank. One line per item:
//   source | id | title | section | industry | date | url | preview
// sheet downloads the preview of each id (details/motion: 3 video frames at 20/50/80% when ffmpeg exists, else the thumbnail;
// designeer: poster) into <out>/<source>-<id>-N.jpg and builds <out>/sheet.jpg with headless Chrome: look at that one image.
// An id can be written source:id when two sources share it. --site (details ids) prints the item's live website URL, ready for study.mjs.
//
// Zero dependencies: Node 22+, a Chrome for the sheet (lib/cdp.mjs); ffmpeg is optional.
import { mkdirSync, writeFileSync, readFileSync, existsSync, statSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { homedir, tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { Browser, sleep } from './lib/cdp.mjs';
import { resolveOut } from './lib/paths.mjs';
import { sectionTags, normSection, normIndustry, expandIndustry, styleTags, STYLES, STYLE_SYN, WORD_SYN } from './lib/inspo-vocab.mjs';

const UA = 'website-from-references (+https://github.com/ttonniy/website-from-references)';
const CACHE_DIR = process.env.INSPO_CACHE_DIR || join(homedir(), '.cache', 'website-from-references', 'inspo');
const INDEX = join(CACHE_DIR, 'index.json');
const WEEK = 7 * 864e5;
const SOURCES = ['details', 'motion', 'designeer'];
const NOTES = { motion: 'AI concept: study as images', details: 'real site: `sheet <id> --site` gives the live URL' };

// ---------- args ----------
const BOOL = new Set(['force', 'free', 'json', 'all', 'site', 'thumb', 'no-sheet', 'help']);
function parseArgs(argv) {
  const a = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i];
    if (t.startsWith('--')) { const k = t.slice(2); if (BOOL.has(k)) a[k] = true; else a[k] = argv[++i]; } else a._.push(t);
  }
  return a;
}
const csv = (s) => (s ? String(s).split(',').map((x) => x.trim().toLowerCase()).filter(Boolean) : []);

// ---------- net ----------
async function get(url, { type = 'text', timeout = 25000, tries = 3 } = {}) {
  let err;
  for (let n = 0; n < tries; n++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: '*/*' }, signal: AbortSignal.timeout(timeout), redirect: 'follow' });
      if (r.status === 429 || r.status >= 500) throw new Error('HTTP ' + r.status);
      if (!r.ok) { const e = new Error('HTTP ' + r.status); e.final = true; throw e; }
      return type === 'buffer' ? Buffer.from(await r.arrayBuffer()) : type === 'json' ? await r.json() : await r.text();
    } catch (e) { err = e; if (e.final) break; await sleep(600 * (n + 1)); }
  }
  throw err;
}
async function mapLimit(items, n, fn, delay = 80) {
  const out = new Array(items.length); let next = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (next < items.length) { const k = next++; out[k] = await fn(items[k], k); await sleep(delay); }
  }));
  return out;
}
const unxml = (s) => String(s || '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&apos;|&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
const tag = (block, name) => { const m = block.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`)); return m ? unxml(m[1]) : ''; };
const ymd = (s) => (String(s || '').match(/\d{4}-\d{2}-\d{2}/) || [null])[0];

// ---------- cache ----------
function loadIndex() { try { return JSON.parse(readFileSync(INDEX, 'utf8')); } catch { return null; } }
function needIndex() {
  const ix = loadIndex();
  if (!ix || !ix.items?.length) { console.error(`No inspiration cache yet. Run first:  node ${process.argv[1]} sync`); process.exit(2); }
  const old = SOURCES.filter((s) => !ix.sources?.[s] || Date.now() - Date.parse(ix.sources[s].at) > WEEK);
  if (old.length) console.error(`(cache for ${old.join(', ')} is missing or older than 7 days: run sync)`);
  return ix;
}

// ---------- sync: details ----------
async function syncDetails() {
  const xml = await get('https://www.details.so/video-sitemap.xml', { timeout: 60000 });
  let sites = [];
  try { sites = [...(await get('https://www.details.so/sitemap-0.xml', { timeout: 60000 })).matchAll(/inspo\/site\/([a-z0-9-]+)/g)].map((m) => m[1]); } catch {}
  const siteSet = new Set(sites);
  const items = [];
  for (const m of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const b = m[1], url = tag(b, 'loc'), id = url.split('/inspo/')[1];
    if (!id || id.includes('/')) continue;
    const site = tag(b, 'video:title'), desc = tag(b, 'video:description');
    const i = desc.indexOf(' on '), phrase = i > 0 ? desc.slice(0, i) : '';
    const section = sectionTags(phrase);
    const ind = desc.match(/(?:'s|') (.{2,40}?) website\./);
    const industry = ind ? [ind[1].toLowerCase().replace(/\s+/g, '-')] : [];
    const base = id.replace(/-[0-9a-f]{6}$/, '');
    let siteSlug = siteSet.has(base) ? base : null;
    if (!siteSlug) { const c = sites.filter((s) => s.startsWith(base + '-')); if (c.length === 1) siteSlug = c[0]; }
    items.push({
      source: 'details', id, url, site, title: `${site}: ${phrase || 'section'}`, description: ind ? desc.slice(desc.indexOf('website.') + 8).trim() : desc,
      phrase, section, industry, thumb: tag(b, 'video:thumbnail_loc') || null, video: tag(b, 'video:content_loc') || null, date: ymd(tag(b, 'video:publication_date')),
      site_page: siteSlug ? `https://www.details.so/inspo/site/${siteSlug}` : null,
    });
  }
  return { items, errors: 0 };
}

// ---------- sync: motion ----------
async function syncMotion() {
  const j = await get('https://motionsites.ai/api/home-catalog', { type: 'json', timeout: 60000 });
  const likes = new Map((j.likeStats || []).map((x) => [String(x.prompt_id), x]));
  const trend = new Map((j.trending || []).map((x) => [String(x.prompt_id), x.score]));
  const picks = new Map((j.popularPicks || []).map((x) => [String(x.prompt_id), x.rank]));
  const maxLikes = Math.max(1, ...[...likes.values()].map((x) => x.total_likes || 0)), maxTrend = Math.max(1, ...trend.values(), 1), nPick = Math.max(1, picks.size);
  const items = (j.prompts || []).map((p) => {
    const id = String(p.id), l = likes.get(id), t = trend.get(id), r = picks.get(id);
    const pop = 0.4 * (l ? Math.log1p(l.total_likes || 0) / Math.log1p(maxLikes) : 0) + 0.3 * (t ? t / maxTrend : 0) + 0.3 * (r ? 1 - (r - 1) / nPick : 0);
    const kinds = Array.isArray(p.types) && p.types.length ? p.types : [p.type];
    return {
      source: 'motion', id, url: `https://motionsites.ai/design/${id}`, title: p.title, section: [...new Set(kinds.filter(Boolean).map(normSection))],
      industry: normIndustry(p.category, p.title), category_raw: p.category || null, free: !!p.is_free, thumb: p.image_preview_url || null, video: p.video_preview_url || null,
      date: ymd(p.created_at), popularity: +pop.toFixed(3), page_type: p.page_type || null,
    };
  });
  return { items, errors: 0 };
}

// ---------- sync: designeer ----------
function parseMd(md) {
  const fields = {}, links = {};
  for (const line of md.split('\n')) {
    const m = line.match(/^\|\s*([^|]+?)\s*\|\s*(.+?)\s*\|\s*$/); if (!m || m[1] === 'Field' || /^-+$/.test(m[1])) continue;
    const link = m[2].match(/\[([^\]]*)\]\(([^)]+)\)/);
    fields[m[1]] = link ? link[1] : m[2]; if (link) links[m[1]] = link[2];
  }
  return { fields, links, h1: (md.match(/^# (.+)$/m) || [])[1] || '', quote: (md.match(/^> (.+)$/m) || [])[1] || '' };
}
async function syncDesigneer() {
  const xml = await get('https://designeer.xyz/sitemap.xml', { timeout: 40000 });
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => unxml(m[1])).filter((u) => /\/(finds|inspiration)\/[^/]+$/.test(u));
  let errors = 0;
  const got = await mapLimit(urls, 4, async (u) => {
    try {
      const { fields: f, links: l, h1, quote } = parseMd(await get(u + '.md', { timeout: 20000, tries: 4 }));
      const id = u.split('/').pop(), colours = (f.Colours || '').split(/[,\s]+/).filter((c) => /^#/.test(c));
      if (u.includes('/finds/')) {
        const types = (f.Types || '').split(',').map((x) => x.trim()).filter(Boolean);
        return { source: 'designeer', kind: 'find', id, url: u, title: quote || h1, creator: f.Creator || null, types, section: types.map((t) => t.toLowerCase().replace(/\s+/g, '-')),
          industry: [], media: f.Media || null, poster: `https://cdn.designeer.xyz/finds/${id}/1-poster.webp`, colours, date: ymd(f.Posted || f.Added), original_post: l['Original post'] || null };
      }
      return { source: 'designeer', kind: 'gallery', id, url: u, name: h1, title: h1, description: quote, website: l.Website || f.Website || null, category: f.Category || null,
        section: [], industry: [], colours, date: ymd(f.Added) };
    } catch { errors++; return null; }
  }, 150);
  return { items: got.filter(Boolean), errors };
}

async function cmdSync(a) {
  const want = a.source ? csv(a.source) : SOURCES;
  for (const s of want) if (!SOURCES.includes(s)) { console.error('unknown source: ' + s); process.exit(2); }
  mkdirSync(CACHE_DIR, { recursive: true });
  const ix = loadIndex() || { v: 1, sources: {}, items: [] };
  const fns = { details: syncDetails, motion: syncMotion, designeer: syncDesigneer };
  for (const s of want) {
    const at = ix.sources[s]?.at;
    if (!a.force && at && Date.now() - Date.parse(at) < WEEK && ix.items.some((x) => x.source === s)) { console.log(`${s}: cache is ${Math.round((Date.now() - Date.parse(at)) / 864e5)} day(s) old, kept (${ix.sources[s].count} items; --force to refresh)`); continue; }
    const t0 = Date.now();
    try {
      const { items, errors } = await fns[s]();
      if (!items.length) throw new Error('no items parsed');
      ix.items = ix.items.filter((x) => x.source !== s).concat(items);
      ix.sources[s] = { at: new Date().toISOString(), count: items.length, errors };
      const extra = s === 'designeer' ? ` (${items.filter((x) => x.kind === 'find').length} finds, ${items.filter((x) => x.kind === 'gallery').length} galleries)` : '';
      console.log(`${s}: ${items.length} items${extra}, ${errors} errors, ${((Date.now() - t0) / 1000).toFixed(1)}s`);
    } catch (e) { console.log(`${s}: FAILED (${e.message}); old data kept`); }
  }
  ix.builtAt = new Date().toISOString();
  writeFileSync(INDEX, JSON.stringify(ix));
  console.log('cache: ' + INDEX);
}

// ---------- search ----------
const hay = (it) => [it.title, it.description, it.category_raw, it.phrase, it.creator, (it.types || []).join(' ')].filter(Boolean).join(' ').toLowerCase();
function rank(items, a) {
  const secs = csv(a.section).map(normSection), inds = csv(a.industry).map(expandIndustry), nots = csv(a['not-industry']).map(expandIndustry);
  const styles = csv(a.style).map((s) => STYLE_SYN[s] || s), words = String(a.words || '').toLowerCase().split(/\s+/).filter(Boolean);
  const src = a.source ? csv(a.source) : SOURCES, now = Date.now(), out = [];
  for (const it of items) {
    if (!src.includes(it.source) || it.kind === 'gallery') continue;
    if (a.free && it.source === 'motion' && !it.free) continue;
    const ind = new Set([...(it.industry || [])]), h = hay(it);
    if (nots.some((g) => [...g].some((x) => ind.has(x)))) continue;
    let score = 0;
    if (secs.length) { const m = secs.filter((s) => (it.section || []).includes(s)).length; if (!m) continue; score += 10 * m + (it.section[0] === secs[0] ? 2 : 0) - 0.3 * Math.max(0, it.section.length - 1); }
    if (inds.length) { if (!inds.some((g) => [...g].some((x) => ind.has(x)))) continue; score += 4; }
    if (words.length) {
      let m = 0; const t = (it.title || '').toLowerCase();
      for (const w of words) { const alts = [w, ...(WORD_SYN[w] || [])]; if (alts.some((x) => h.includes(x) || (it.section || []).includes(x.replace(/ /g, '-')))) { m++; if (alts.some((x) => t.includes(x))) score += 1; } }
      if (!m) continue; score += 2 * m;
    }
    if (styles.length) { const st = styleTags(h); score += 2 * styles.filter((s) => st.includes(s) || h.includes(s)).length; }
    const age = it.date ? (now - Date.parse(it.date)) / 864e5 : 365; score += 1.5 * Math.exp(-Math.max(0, age) / 180);
    if (it.popularity) score += 1.2 * it.popularity;
    out.push({ it, score });
  }
  out.sort((x, y) => y.score - x.score);
  // Sources are mixed in turn (best of each first) so one big source cannot fill the whole list.
  const by = {}; for (const x of out) (by[x.it.source] ||= []).push(x.it);
  const lists = Object.values(by), mixed = [];
  for (let i = 0; lists.some((l) => i < l.length); i++) for (const l of lists) if (i < l.length) mixed.push(l[i]);
  return mixed;
}
const clip = (s, n) => (String(s).length > n ? String(s).slice(0, n - 1) + '…' : String(s));
function cmdSearch(a) {
  const ix = needIndex(), limit = Math.max(1, parseInt(a.limit, 10) || 12);
  const res = rank(ix.items, a), shown = res.slice(0, limit);
  if (a.json) { console.log(JSON.stringify(shown, null, 2)); return; }
  console.log(`# ${res.length} match${res.length === 1 ? '' : 'es'}, showing ${shown.length}. Columns: source | id | title | section | industry | date | url | preview`);
  for (const it of shown) {
    const prev = it.thumb || it.poster || it.video || '-';
    const extra = it.source === 'motion' ? ` | ${it.free ? 'free' : 'paid prompt'} | ${NOTES.motion}` : it.source === 'details' ? ` | ${it.site_page ? 'site page ' + it.site_page + ' | ' : ''}${NOTES.details}` : '';
    console.log([it.source, it.id, clip(it.title, 70), (it.section || []).join('+') || '-', (it.industry || []).join('+') || '-', it.date || '-', it.url, prev].join(' | ') + extra);
  }
  if (!shown.length) console.log('(nothing matched: loosen --section/--industry/--words, or drop a filter)');
}

// ---------- list / galleries ----------
function cmdList(kind, a) {
  const ix = needIndex(), c = new Map(); const items = ix.items.filter((x) => x.kind !== 'gallery');
  for (const it of items) {
    const vals = kind === 'sections' ? it.section : kind === 'industries' ? it.industry : styleTags(hay(it));
    for (const v of vals || []) c.set(v, (c.get(v) || 0) + 1);
  }
  if (!['sections', 'industries', 'styles'].includes(kind)) { console.error('--list sections|industries|styles'); process.exit(2); }
  console.log(`# ${kind} (count of items)`);
  for (const [k, n] of [...c].sort((x, y) => y[1] - x[1])) console.log(`${String(n).padStart(5)}  ${k}`);
  if (kind === 'styles') console.log('# styles are guessed from words in titles/descriptions; --style only raises the rank');
}
function cmdGalleries(a) {
  const ix = needIndex(), g = ix.items.filter((x) => x.kind === 'gallery' && (a.all || /galler/i.test(x.category || ''))).sort((x, y) => x.name.localeCompare(y.name));
  console.log(`# ${g.length} ${a.all ? 'entries' : 'galleries'} from designeer.xyz: name | website | category | what it is`);
  for (const x of g) console.log([x.name, x.website || '-', x.category || '-', clip(x.description || '', 90)].join(' | '));
}

// ---------- sheet ----------
const HOSTS_SKIP = /(^|\.)(details\.so|b-cdn\.net|google\.[a-z.]+|linkedin\.com|x\.com|twitter\.com|instagram\.com|youtube\.com|youtu\.be|facebook\.com|tiktok\.com|framer\.(com|website)|gstatic\.com|googleapis\.com|w3\.org|schema\.org|cloudflare\.com|vercel\.com|stripe\.com)$/i;
async function liveUrl(it) {
  let page = it.site_page;
  if (!page) {
    const h = await get(it.url, { timeout: 25000 });
    const m = h.match(/href="(\/inspo\/site\/[a-z0-9-]+)"/); if (!m) return { site_page: null, live: null };
    page = 'https://www.details.so' + m[1];
  }
  const h = await get(page, { timeout: 25000 });
  for (const m of h.matchAll(/href="(https?:\/\/[^"#]+)"/g)) {
    let u; try { u = new URL(unxml(m[1])); } catch { continue; }
    if (HOSTS_SKIP.test(u.hostname)) continue;
    return { site_page: page, live: u.origin + '/', seen: u.href };
  }
  return { site_page: page, live: null };
}
function ffmpegPath() { for (const c of [process.env.FFMPEG_PATH, 'ffmpeg', '/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg'].filter(Boolean)) { if (spawnSync(c, ['-version'], { stdio: 'ignore' }).status === 0) return c; } return null; }
async function frames(ff, it, dir, base) {
  const tmp = mkdtempSync(join(tmpdir(), 'inspo-')), vf = join(tmp, 'v.mp4');
  try {
    writeFileSync(vf, await get(it.video, { type: 'buffer', timeout: 60000, tries: 2 }));
    const info = spawnSync(ff, ['-hide_banner', '-i', vf], { encoding: 'utf8' }).stderr || '';
    const d = info.match(/Duration: (\d+):(\d+):([\d.]+)/); const dur = d ? +d[1] * 3600 + +d[2] * 60 + +d[3] : 0;
    if (!dur) return [];
    const out = [];
    [0.2, 0.5, 0.8].forEach((p, i) => {
      const f = join(dir, `${base}-${i + 1}.jpg`);
      const r = spawnSync(ff, ['-hide_banner', '-loglevel', 'error', '-y', '-ss', (dur * p).toFixed(2), '-i', vf, '-frames:v', '1', '-vf', 'scale=1280:-2', '-q:v', '3', f]);
      if (r.status === 0 && existsSync(f)) out.push(f);
    });
    return out;
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}
const mimeOf = (buf, url) => (buf.slice(0, 4).toString() === 'RIFF' ? 'image/webp' : buf[0] === 0xff ? 'image/jpeg' : buf[0] === 0x89 ? 'image/png' : /\.png/.test(url) ? 'image/png' : /\.jpe?g/.test(url) ? 'image/jpeg' : 'image/webp');
const esc = (t) => String(t || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function cmdSheet(a) {
  const ids = a._.slice(1);
  if (!ids.length) { console.error('usage: inspo.mjs sheet <id> [<id> ...] [--out dir] [--thumb] [--site]'); process.exit(2); }
  const ix = needIndex(), out = resolveOut(a.out || '.site-refs/inspo'); mkdirSync(out, { recursive: true });
  const ff = a.thumb ? null : ffmpegPath();
  if (!a.thumb && !ff) console.error('(ffmpeg not found: using thumbnails instead of video frames)');
  const cells = []; let failed = 0;
  for (const raw of ids) {
    const [s, id] = raw.includes(':') ? raw.split(/:(.*)/s) : [null, raw];
    const it = ix.items.find((x) => (!s || x.source === s) && x.id === id && x.kind !== 'gallery');
    if (!it) { console.error(`not in cache: ${raw}`); failed++; continue; }
    const base = `${it.source}-${it.id}`.replace(/[^a-zA-Z0-9._-]/g, '_');
    if (a.site) {
      if (it.source !== 'details') console.log(`${raw}: --site only works for details items (${it.source} has no outbound live site${it.source === 'motion' ? ': AI concept' : ''})`);
      else { try { const r = await liveUrl(it); console.log(`${it.id}: site page ${r.site_page || '-'}  LIVE ${r.live || 'not found'}${r.seen && r.seen !== r.live ? '  (seen ' + r.seen + ')' : ''}`); } catch (e) { console.log(`${it.id}: site lookup failed (${e.message})`); } }
    }
    if (a['no-sheet']) continue;
    let files = []; const imgs = [];
    try {
      if (ff && it.video && it.source !== 'designeer') { try { files = await frames(ff, it, out, base); } catch (e) { console.error(`${raw}: video frames failed (${e.message}), using thumbnail`); } }
      if (!files.length) {
        const u = it.thumb || it.poster; if (!u) throw new Error('no preview url');
        const buf = await get(u, { type: 'buffer', timeout: 30000 });
        imgs.push({ buf, mime: mimeOf(buf, u), file: join(out, `${base}-1.jpg`) });
      }
    } catch (e) { console.error(`${raw}: ${e.message}`); failed++; continue; }
    cells.push({ it, files, imgs });
  }
  if (!cells.length) { if (!a['no-sheet']) process.exit(1); return; }
  const br = await Browser.launch(); let page;
  try {
    page = await br.newPage({ width: 1600, height: 900, dsf: 1 });
    await page.eval('document.open(); document.write("<body></body>"); document.close(); true');
    for (const c of cells) { // thumbnails (often webp) become jpg files; frames are already jpg
      for (const im of c.imgs) {
        const d = await page.eval(`new Promise((res) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); res(c.toDataURL('image/jpeg', 0.88)); }; i.onerror = () => res(null); i.src = ${JSON.stringify(`data:${im.mime};base64,${im.buf.toString('base64')}`)}; })`);
        if (d) { writeFileSync(im.file, Buffer.from(d.split(',')[1], 'base64')); c.files.push(im.file); }
      }
    }
    const rows = cells.filter((c) => c.files.length), cols = Math.max(...rows.map((c) => c.files.length), 1);
    if (!rows.length) { console.error('no image could be prepared'); process.exit(1); }
    const W = 1600, gap = 10, cw = Math.floor((W - gap * (cols + 1)) / cols), ch = Math.round(cw * 0.6);
    const html = `<body style="margin:0;background:#161616;width:${W}px;font:14px/1.3 system-ui,sans-serif;color:#ddd">` + rows.map((c) =>
      `<div style="padding:${gap}px ${gap}px 0"><div style="padding:4px 2px 6px;font-weight:600"><span style="color:#8ab4ff">${esc(c.it.source)}</span> · ${esc(c.it.id)} · ${esc(clip(c.it.title, 90))}</div>` +
      `<div style="display:grid;grid-template-columns:repeat(${cols},${cw}px);gap:${gap}px">` +
      c.files.map((f) => `<div style="height:${ch}px;background:#2a2a2a"><img src="data:image/jpeg;base64,${readFileSync(f).toString('base64')}" style="width:100%;height:100%;object-fit:contain;display:block"></div>`).join('') + '</div></div>').join('') + `<div style="height:${gap}px"></div></body>`;
    await page.setViewport({ width: W, height: rows.length * (ch + 40 + gap) + gap, dsf: 1 });
    await page.eval(`document.open(); document.write(${JSON.stringify(html)}); document.close(); true`);
    await page.eval('Promise.all([...document.images].map((i) => i.decode().catch(() => {}))).then(() => true)');
    const h = await page.eval('Math.ceil(document.documentElement.scrollHeight)');
    await page.setViewport({ width: W, height: Math.min(h, 12000), dsf: 1 }); await sleep(200);
    const file = join(out, 'sheet.jpg'); await page.screenshot({ path: file, quality: 82 });
    for (const c of rows) console.log(`${c.it.source}:${c.it.id}  ${c.files.length} image(s)  ${c.it.title}${c.it.source === 'motion' ? '  [AI concept: study as images]' : ''}`);
    console.log(`sheet: ${file}${failed ? `  (${failed} id(s) skipped)` : ''}`);
  } finally { if (page) await page.close().catch(() => {}); await br.close(); }
}

// ---------- main ----------
const a = parseArgs(process.argv.slice(2)), cmd = a._[0];
if (a.list) cmdList(a.list, a);
else if (cmd === 'sync') await cmdSync(a);
else if (cmd === 'search') cmdSearch(a);
else if (cmd === 'sheet') await cmdSheet(a);
else if (cmd === 'galleries') cmdGalleries(a);
else { console.error(readFileSync(new URL(import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('//')).slice(1, 9).map((l) => l.slice(3)).join('\n')); process.exit(cmd ? 2 : 0); }
