#!/usr/bin/env node
// website-from-references / inspo — search three trusted inspiration sources for whole-site and per-block references.
//
//   node inspo.mjs sync [--source details,motion,designeer] [--force]
//   node inspo.mjs search [--section hero,pricing] [--industry food,hospitality] [--not-industry food] [--style minimal,editorial]
//                         [--words "warm timetable"] [--must "hard filter words"] [--source details,motion,designeer] [--free] [--limit 12] [--json]
//   node inspo.mjs sites [--industry fashion,architecture] [--not-industry x] [--style minimal] [--words "..."] [--min-clips 3] [--limit 12] [--json]
//   node inspo.mjs pool [--hunt] <id|site-slug|library-id|https-url> ... [--out .site-refs/pool] [--proof "<url>=<proof text>" ...]
//   node inspo.mjs check-pool [--out .site-refs/pool] [--exclude 2,7]
//   node inspo.mjs resolve <gallery url>   details.so / awwwards / motionsites page -> live site URL + tier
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
// industry, style and word matches on title + description, newer and (motion) more popular slightly higher. --section (with synonyms:
// pricing~plans/products, steps~process/timeline, menu~products/list/rows, about~story/team, contact~form/booking, hero~header/landing),
// --industry and --must are filters; --words and --style only raise the rank. A query with 0 results is loosened automatically
// (section first, then must/industry/source) and says what it dropped.
// `sites` groups details clips into one candidate per real site (min 3 clips) plus motionsites "landing" concepts (AI, not real sites).
// `pool` builds ONE contact sheet <out>/pool.jpg + pool.json from mixed ids (details site/clip, motion id, library id aww-*/opl-*, or URL;
// live sites are opened at 1440x900 with cookie banners hidden) so the agent can pick references by eye. One line per item:
//   source | id | title | section | industry | date | url | preview
// sheet downloads the preview of each id (details/motion: 3 video frames at 20/50/80% when ffmpeg exists, else the thumbnail;
// designeer: poster) into <out>/<source>-<id>-N.jpg and builds <out>/sheet.jpg with headless Chrome: look at that one image.
// An id can be written source:id when two sources share it. --site (details ids) prints the item's live website URL, ready for study.mjs.
//
// Zero dependencies: Node 22+, a Chrome for the sheet (lib/cdp.mjs); ffmpeg is optional.
import { checkPool } from './lib/pool-quality.mjs';
import { mkdirSync, writeFileSync, readFileSync, existsSync, statSync, mkdtempSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir, tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { Browser, sleep } from './lib/cdp.mjs';
import {refill,imported} from './lib/refill.mjs';
import {discover} from './lib/art-direction.mjs';
import { resolveOut, siteRefs } from './lib/paths.mjs';
import { sectionTags, normSection, expandSection, normIndustry, expandIndustry, styleTags, STYLES, STYLE_SYN, WORD_SYN } from './lib/inspo-vocab.mjs';

const UA = 'website-from-references (+https://github.com/ttonniy/website-from-references)';
const CACHE_DIR = process.env.INSPO_CACHE_DIR || join(homedir(), '.cache', 'website-from-references', 'inspo');
const INDEX = join(CACHE_DIR, 'index.json');
const WEEK = 7 * 864e5;
const SOURCES = ['details', 'motion', 'designeer'];
const NOTES = { motion: 'AI concept: study as images', details: 'real site: `sheet <id> --site` gives the live URL' };

// ---------- args ----------
const BOOL = new Set(['append','hunt', 'force', 'free', 'json', 'all', 'site', 'thumb', 'no-sheet', 'help']);
function parseArgs(argv) {
  const a = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i];
    if (t.startsWith('--')) { const k = t.slice(2); if (BOOL.has(k)) a[k] = true; else if (k === 'proof') (a.proofs ||= []).push(argv[++i]); else a[k] = argv[++i]; } else a._.push(t);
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
const wordsOf = (v) => String(v || '').toLowerCase().split(/\s+/).filter(Boolean);
// 0 = no hit, 1 = hit in text or section tags, 2 = also in the title
function wordHit(it, h, w) {
  const alts = [w, ...(WORD_SYN[w] || [])];
  if (!alts.some((x) => h.includes(x) || (it.section || []).includes(x.replace(/ /g, '-')))) return 0;
  const t = (it.title || '').toLowerCase();
  return alts.some((x) => t.includes(x)) ? 2 : 1;
}
// Search hints limit first-pass discovery. A human must still review every preview.
const profiles = {
 swiss:/\b(swiss|grid|grotesk|typeface|typography|typographic|foundry|specimen|modernist|modular|typesetting)\b/i,
 editorial:/\b(editorial|magazine|photography|photographer|lookbook|fashion|photo essay|art direction|publication)\b/i,
 business:/\b(consulting|services|consultancy|corporate|enterprise|industrial|manufacturing|law firm|insurance|business)\b/i,
 product:/\b(saas|software|dashboard|workflow|productivity|analytics|platform|interface|developer tools|time tracking|tracker|billing|crm|workspace)\b/i,
 expressive:/\b(experimental|expressive|kinetic|brutalist|playful|bold|illustration|unconventional|brutalism)\b/i,
 immersive:/\b(immersive|cinematic|webgl|3d|parallax|scroll-driven|scrollytelling|interactive experience|realtime)\b/i
};
function rank(items, a) {
  const secs = csv(a.section).map(expandSection), inds = csv(a.industry).map(expandIndustry), nots = csv(a['not-industry']).map(expandIndustry);
  const styles = csv(a.style).map((s) => STYLE_SYN[s] || s), words = wordsOf(a.words), must = wordsOf(a.must);
  const src = a.source ? csv(a.source) : SOURCES, now = Date.now(), out = [];
  for (const it of items) {
    if (!src.includes(it.source) || it.kind === 'gallery') continue;
    if (a.free && it.source === 'motion' && !it.free) continue;
    const ind = new Set([...(it.industry || [])]), h = hay(it), sec = it.section || [];
    if (a.profile && !profiles[a.profile].test(h)) continue;
    if (nots.some((g) => [...g].some((x) => ind.has(x)))) continue;
    let score = 0;
    if (secs.length) {
      let m = 0, first = false;
      for (const { exact, syn } of secs) {
        const e = sec.filter((x) => exact.has(x)).length, y = sec.filter((x) => syn.has(x)).length;
        if (e) { m += 10 * e; if (exact.has(sec[0])) first = true; } else if (y) m += 6;
      }
      if (!m) continue; score += m + (first ? 2 : 0) - 0.3 * Math.max(0, sec.length - 1);
    }
    if (inds.length) { if (!inds.some((g) => [...g].some((x) => ind.has(x)))) continue; score += 4; }
    if (must.length) { if (!must.every((w) => wordHit(it, h, w))) continue; }
    for (const w of [...words, ...must]) { const r = wordHit(it, h, w); if (r) score += 2 + (r === 2 ? 1 : 0); }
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
// Command line that reproduces the filters of `a` (used in fallback hints).
function cmdLine(name, a, drop = []) {
  const parts = [`node ${process.argv[1]} ${name}`];
  for (const k of ['profile', 'section', 'industry', 'not-industry', 'style', 'words', 'must', 'source']) if (a[k] && !drop.includes(k)) parts.push(`--${k} "${a[k]}"`);
  return parts.join(' ');
}
// When a query finds nothing, loosen it step by step. Returns { dropped: [...], res } for the first step with results, or null.
function fallbackLadder(a, runner) {
  const steps = [['section'], ['section', 'industry'], ['section', 'industry', 'must'], ['section', 'must', 'industry', 'not-industry', 'source']];
  let last = [];
  for (const drop of steps) {
    const have = drop.filter((k) => a[k]);
    if (!have.length || have.join() === last.join()) continue;
    last = have;
    const b = { ...a }; for (const k of drop) delete b[k];
    if (drop.includes('must') && a.must) b.words = [a.words, a.must].filter(Boolean).join(' '); // a dropped hard filter stays as a rank boost
    const res = runner(b);
    if (res.length) return { dropped: have, res, b, drop };
  }
  return null;
}
function printItem(it) {
  const prev = it.thumb || it.poster || it.video || '-';
  const extra = it.source === 'motion' ? ` | ${it.free ? 'free' : 'paid prompt'} | ${NOTES.motion}` : it.source === 'details' ? ` | ${it.site_page ? 'site page ' + it.site_page + ' | ' : ''}${NOTES.details}` : '';
  console.log([it.source, it.id, clip(it.title, 70), (it.section || []).join('+') || '-', (it.industry || []).join('+') || '-', it.date || '-', it.url, prev].join(' | ') + extra);
}
function cmdSearch(a) {
  const ix = needIndex(), limit = Math.max(1, parseInt(a.limit, 10) || 12);
  let res = rank(ix.items, a), note = '';
  if (!res.length) {
    const fb = fallbackLadder(a, (b) => rank(ix.items, b));
    if (fb) {
      res = fb.res;
      note = fb.dropped.length === 1 && fb.dropped[0] === 'section'
        ? `# 0 matches with --section ${a.section}; retried without --section (showing items from all sections). Narrow with --words instead.`
        : `# 0 matches for the full query; nearest query with results: ${cmdLine('search', fb.b)}  (${res.length} matches, dropped --${fb.dropped.join(' --')}). Showing it.`;
    }
  }
  const shown = res.slice(0, limit);
  if (a.json) { console.log(JSON.stringify(shown, null, 2)); if (note) console.error(note); return; }
  if (note) console.log(note);
  console.log(`# ${res.length} match${res.length === 1 ? '' : 'es'}, showing ${shown.length}. Columns: source | id | title | section | industry | date | url | preview`);
  for (const it of shown) printItem(it);
  if (!shown.length) console.log(`# nothing matched even with filters dropped (is the cache empty? run sync). Try: ${cmdLine('search', { words: a.words || a.must || '' }, [])}`);
}

// ---------- sites: details clips grouped into real sites ----------
const slugify = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function groupSites(ix) {
  const by = new Map();
  for (const it of ix.items) {
    if (it.source !== 'details') continue;
    const slug = it.site_page ? it.site_page.split('/').pop() : 'n-' + slugify(it.site || it.id);
    let g = by.get(slug);
    if (!g) by.set(slug, g = { slug, name: it.site || slug, site_page: it.site_page || null, clips: [] });
    g.clips.push(it);
  }
  return [...by.values()].map((g) => {
    const sections = {}, industries = new Set(); let newest = null;
    for (const c of g.clips) {
      for (const s of c.section || []) sections[s] = (sections[s] || 0) + 1;
      for (const i of c.industry || []) industries.add(i);
      if (c.date && (!newest || c.date > newest)) newest = c.date;
    }
    const hero = g.clips.find((c) => (c.section || []).includes('hero') && c.thumb) || g.clips.find((c) => c.thumb) || g.clips[0];
    return { source: 'details', kind: 'site', id: g.slug, slug: g.slug, name: g.name, site_page: g.site_page, industry: [...industries], sections,
      section: Object.keys(sections), clips: g.clips.length, date: newest, hero_clip: hero.id, thumb: hero.thumb || null,
      title: g.name, description: [...new Set(g.clips.map((c) => c.description).filter(Boolean))].join(' '), clip_ids: g.clips.map((c) => c.id) };
  });
}
function cmdSites(a) {
  const ix = needIndex(), limit = Math.max(1, parseInt(a.limit, 10) || 12), minClips = a['min-clips'] !== undefined ? parseInt(a['min-clips'], 10) || 0 : 3;
  const inds = csv(a.industry).map(expandIndustry), nots = csv(a['not-industry']).map(expandIndustry);
  const styles = csv(a.style).map((s) => STYLE_SYN[s] || s), words = wordsOf(a.words), now = Date.now();
  const cands = groupSites(ix).filter((g) => g.clips >= minClips);
  for (const it of ix.items) { // AI concept sites from motionsites
    if (it.source === 'motion' && it.page_type === 'landing') cands.push({ ...it, kind: 'concept', name: it.title, clips: 1, sections: { landing: 1 }, hero_clip: it.id, concept: true });
  }
  const pick = (hard) => {
    const res = [];
    for (const g of cands) {
      const ind = new Set(g.industry || []); // for a details site: the union of the industries of all its clips
      if (nots.some((x) => [...x].some((t) => ind.has(t)))) continue;
      let match = 0;
      if (inds.length) { const hit = inds.some((x) => [...x].some((t) => ind.has(t))); if (hard && !hit) continue; if (hit) match += 4; }
      const h = [g.name, g.description, g.category_raw, (g.section || []).join(' ')].filter(Boolean).join(' ').toLowerCase();
      if (a.profile && !profiles[a.profile].test(h)) continue;
      if (styles.length) { const st = styleTags(h); match += 2 * styles.filter((s) => st.includes(s) || h.includes(s)).length; }
      for (const w of words) match += wordHit(g, h, w) ? 2 : 0;
      res.push({ g, match });
    }
    return res;
  };
  let out = pick(true), softNote = '';
  if (inds.length && !out.length) { out = pick(false); softNote = `# 0 sites with --industry ${a.industry} (hard filter on the industries of all clips); industry now only raises the rank, so results may be off-industry.`; }
  out.sort((x, y) => y.match - x.match || y.g.clips - x.g.clips || String(y.g.date || '').localeCompare(String(x.g.date || '')));
  const shown = out.slice(0, limit).map((x) => x.g);
  const tierOf = (g) => ('B');
  const tierTxt = (g) => `tier ${tierOf(g)} (${g.concept ? 'motionsites AI concept' : 'details.so'}, ${g.clips} clip${g.clips === 1 ? '' : 's'})`;
  if (a.json) { console.log(JSON.stringify(shown.map(({ description, ...r }) => ({ ...r, tier: tierOf(r), tier_hint: tierTxt(r) })), null, 2)); if (softNote) console.error(softNote); return; }
  if (softNote) console.log(softNote);
  console.log(`# ${out.length} candidate site${out.length === 1 ? '' : 's'} (min ${minClips} clips), showing ${shown.length}. Columns: details-site|concept | slug-or-id | name | industries | sections(counts) | clips | newest | site page/url | hero clip | thumb | tier`);
  for (const g of shown) {
    const secs = Object.entries(g.sections).sort((x, y) => y[1] - x[1]).slice(0, 8).map(([k, n]) => `${k}:${n}`).join('+');
    console.log([g.concept ? 'concept' : 'details-site', g.concept ? g.id : g.slug, clip(g.name, 50), (g.industry || []).join('+') || '-', secs || '-', g.clips + ' clip' + (g.clips === 1 ? '' : 's'),
      g.date || '-', g.concept ? g.url : g.site_page || '-', g.hero_clip, g.thumb || '-'].join(' | ') + (g.concept ? ' | AI concept: study as images' : ' | real site') + ' | ' + tierTxt(g));
  }
  if (!shown.length) {
    if(a.profile){console.log('# No matching sites in profile '+a.profile+'. Try adjacent industries or another approved gallery within this profile.');return;}
    const drops = [['min-clips'], ['min-clips', 'style'], ['min-clips', 'style', 'words'], ['min-clips', 'style', 'words', 'industry']];
    for (const d of drops) {
      if (!d.some((k) => a[k] !== undefined) && d[0] !== 'min-clips') continue;
      const b = { ...a }; for (const k of d) delete b[k];
      const n = groupSites(ix).filter((g) => g.clips >= (d.includes('min-clips') ? 1 : minClips) && (!b.industry || csv(b.industry).map(expandIndustry).some((x) => [...x].some((t) => g.industry.includes(t))))).length;
      if (n) { console.log(`# 0 candidates. Nearest query with results (${n}): ${cmdLine('sites', b)}${d.includes('min-clips') ? ' --min-clips 1' : ''}`); return; }
    }
    console.log('# 0 candidates and nothing nearby: drop --industry, or run sync.');
  }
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

// ---------- pool: one contact sheet of mixed candidates ----------
const HERE = dirname(fileURLToPath(import.meta.url));
const LIB_SITES = join(HERE, '..', 'library', 'sites.json');
// Reuse study.mjs's hideOverlays() (it is not exported and study.mjs runs on import): cut its source out; fall back to simple selectors.
function overlayFn() {
  try {
    const src = readFileSync(join(HERE, 'study.mjs'), 'utf8'), i = src.indexOf('function hideOverlays()'), j = src.indexOf('\n}\n', i);
    if (i >= 0 && j > i) return src.slice(i, j + 2);
  } catch {}
  return `function hideOverlays() { let n = 0; for (const el of document.querySelectorAll('#onetrust-consent-sdk,#CybotCookiebotDialog,#usercentrics-root,#didomi-host,.cc-window,.cc-banner,.cookie-banner,.cookie-notice,[class*="cookie" i],[id*="cookie" i],[aria-label*="cookie" i],[aria-label*="consent" i]')) { if (!el.contains(document.querySelector('h1'))) { el.style.setProperty('display','none','important'); n++; } } return n; }`;
}
const WALL = /performing security verification|just a moment|verifying you are human|checking your (browser|connection)|attention required|are you a robot|verify you are human/i;
// Fraction of the image taken by its dominant (quantised) colour; computed in a page via canvas. 1 = one flat colour.
const FLAT = (src) => `new Promise((res) => { const i = new Image(); i.onload = () => { const w = 160, h = Math.max(1, Math.round(160 * i.naturalHeight / i.naturalWidth)), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, m = new Map(); for (let p = 0; p < d.length; p += 4) { const k = ((d[p] >> 4) << 8) | ((d[p + 1] >> 4) << 4) | (d[p + 2] >> 4); m.set(k, (m.get(k) || 0) + 1); } let t = 0; for (const v of m.values()) if (v > t) t = v; res(t / (w * h)); }; i.onerror = () => res(0); i.src = ${JSON.stringify(src)}; })`;
const FLAT_LIMIT = 0.985; // one colour covers 98.5% of the frame: preloader or empty hero
async function isFlat(page, b64, mime = 'image/jpeg') { try { return (await page.eval(FLAT(`data:${mime};base64,${b64}`))) >= FLAT_LIMIT; } catch { return false; } }
// Opens the page, photographs it; a near-uniform frame or a bot wall is retried (wait 3s, scroll 40% and back, ...) within ~12s.
// Returns 'ok' | 'BLOCKED' | 'preloader only'.
async function liveShot(page, url, file, hide) {
  await page.goto(url, { timeoutMs: 25000, settleMs: 1200 });
  const t0 = Date.now();
  const wait = (fn) => Promise.race([page.eval(fn).catch(() => true), sleep(Math.max(0, 8000 - (Date.now() - t0))).then(() => 'timeout')]);
  await wait('document.fonts.ready.then(() => true)');
  await wait('Promise.all([...document.images].filter((i) => i.getBoundingClientRect().top < innerHeight).map((i) => i.complete ? 1 : new Promise((r) => { i.onload = i.onerror = r; }))).then(() => true)');
  const t1 = Date.now();
  let data, state = 'ok';
  for (let k = 0; k <= 3; k++) {
    for (let j = 0; j < 2; j++) { try { await page.eval(`(${hide})()`); } catch {} await sleep(300); }
    data = await page.screenshot({ quality: 80 });
    const wall = await page.eval(`(document.title + ' ' + (document.body ? document.body.innerText : '').slice(0, 1500))`).then((t) => WALL.test(t)).catch(() => false);
    const flat = wall ? false : await isFlat(page, data);
    state = wall ? 'BLOCKED' : flat ? 'preloader only' : 'ok';
    if (state === 'ok' || k === 3 || Date.now() - t1 > 12000) break;
    if (k === 1) { await page.eval('window.scrollBy(0, innerHeight * 0.4)').catch(() => {}); await sleep(1200); await page.eval('window.scrollTo(0, 0)').catch(() => {}); await sleep(1000); }
    else await sleep(3000);
  }
  writeFileSync(file, Buffer.from(data, 'base64'));
  return state;
}
// A frame from a video at the given fractions (first non-flat one wins); ffmpeg when present, else headless Chrome (<video>, seek, screenshot).
async function videoFrame(ff, page, videoUrl, file, fractions) {
  let last = null;
  if (ff) {
    const tmp = mkdtempSync(join(tmpdir(), 'inspo-')), vf = join(tmp, 'v.mp4');
    try {
      writeFileSync(vf, await get(videoUrl, { type: 'buffer', timeout: 60000, tries: 2 }));
      const info = spawnSync(ff, ['-hide_banner', '-i', vf], { encoding: 'utf8' }).stderr || '';
      const d = info.match(/Duration: (\d+):(\d+):([\d.]+)/), dur = d ? +d[1] * 3600 + +d[2] * 60 + +d[3] : 0;
      for (const p of fractions) {
        const r = spawnSync(ff, ['-hide_banner', '-loglevel', 'error', '-y', '-ss', (dur * p || 1).toFixed(2), '-i', vf, '-frames:v', '1', '-vf', 'scale=1280:-2', '-q:v', '3', file]);
        if (r.status !== 0 || !existsSync(file)) continue;
        last = { how: `ffmpeg ${Math.round(p * 100)}%` };
        if (!(await isFlat(page, readFileSync(file).toString('base64')))) return last;
      }
      return last;
    } finally { rmSync(tmp, { recursive: true, force: true }); }
  }
  await page.eval('document.open(); document.write("<body style=\'margin:0;background:#000\'></body>"); document.close(); true');
  for (const p of fractions.length ? [null, ...fractions.slice(1)] : [null]) {
    const ok = await page.eval(`new Promise((res) => { const v = document.createElement('video'); v.muted = true; v.crossOrigin = 'anonymous'; v.preload = 'auto'; v.style.cssText = 'width:100vw;height:100vh;object-fit:cover;display:block'; document.body.replaceChildren(v); const fail = setTimeout(() => res(false), 20000); v.onerror = () => { clearTimeout(fail); res(false); }; v.onloadedmetadata = () => { const f = ${JSON.stringify(p)}; v.currentTime = f === null ? Math.min(1, (v.duration || 2) / 2) : (v.duration || 2) * f; }; v.onseeked = () => { clearTimeout(fail); setTimeout(() => res(true), 300); }; v.src = ${JSON.stringify(videoUrl)}; })`).catch(() => false);
    if (!ok) continue;
    const data = await page.screenshot({ quality: 82 }); writeFileSync(file, Buffer.from(data, 'base64'));
    last = { how: 'chrome video seek' };
    if (!(await isFlat(page, data))) return last;
  }
  return last;
}
let PROOFS = [];
function proofFor(raw) { for (const p of PROOFS) { for (const u of [raw, raw.replace(/\/$/, ''), raw.replace(/\/?$/, '/')]) if (p.startsWith(u + '=')) return p.slice(u.length + 1).trim() || 'live URL — proof needed'; } return 'live URL — proof needed'; }
function resolvePoolId(raw, ix, lib, groups) {
  let s = null, id = raw;
  if (/^(details|motion):/.test(raw)) [s, id] = raw.split(/:(.*)/s);
  if (/^https?:\/\//i.test(raw)) return { kind: 'url', url: raw, name: new URL(raw).hostname.replace(/^www\./, ''), proof: proofFor(raw) };
  const lc = lib.find((x) => x.id === raw);
  if(lc?.proof&&raw.startsWith('ext-'))return {kind:'live',name:lc.name,url:lc.url,proof:lc.source+' '+lc.proof};
  if (lc) return { kind: 'live', url: lc.url, name: lc.name, proof: `${/Awwwards/i.test(lc.source) ? 'Awwwards SOTD' : lc.source}${lc.score ? ' · library rank ' + Number(lc.score).toFixed(1) : ''} (verify award)` };
  const g = (!s || s === 'details') && groups.find((x) => x.slug === id);
  if (g) { const hc = ix.items.find((x) => x.id === g.hero_clip); return { kind: 'thumb', thumb: g.thumb, video: hc?.video, name: g.name, proof: `details.so site, ${g.clips} clips`, url: g.site_page || hc?.url, preview: hc?.section?.includes('hero') ? 'gallery hero' : 'section only' }; }
  const c = ix.items.find((x) => (!s || x.source === s) && x.id === id && x.kind !== 'gallery');
  if (c?.source === 'details') return { kind: 'thumb', thumb: c.thumb, video: c.video, name: c.title, siteName: c.site, sitePage: c.site_page, proof: 'details.so clip', url: c.url, preview: c.section?.includes('hero') ? 'gallery hero' : 'section only' };
  if (c?.source === 'motion') return { kind: 'thumb', thumb: c.thumb, video: c.video, motion: true, name: c.title, proof: c.page_type === 'landing' ? 'motionsites AI concept (landing)' : 'motionsites AI concept', url: c.url };
  if (c?.thumb || c?.poster) return { kind: 'thumb', thumb: c.thumb || c.poster, name: c.title, proof: c.source, url: c.url };
  return null;
}
async function cmdPool(a) {
  const ids = a._.slice(1);
  if (!ids.length) { console.error('usage: inspo.mjs pool <details-site-slug|clip-id|motion-id|aww-*/opl-*|https-url> ... [--out .site-refs/pool]'); process.exit(2); }
  // Paginate the contact sheets while preserving a single numbered selection.
  const ix = loadIndex() || {items:[]}, out = resolveOut(a.out || '.site-refs/pool'); mkdirSync(out, { recursive: true });
  let lib = []; try { lib = JSON.parse(readFileSync(LIB_SITES, 'utf8')); } catch {}
  if(ids.some(id=>id.startsWith('ext-')))lib.push(...imported(JSON.parse(readFileSync(siteRefs('style.json'),'utf8')).style));
  PROOFS = a.proofs || [];
  const ff = process.env.INSPO_NO_FFMPEG ? null : ffmpegPath();
  const groups = groupSites(ix), hide = overlayFn(), items = [], failures = [];
  if(a.append){
    const previous=JSON.parse(readFileSync(join(out,'pool.json'),'utf8'));
    for(const [i,x] of previous.items.entries()){
      if(x.n!==i+1||dirname(x.image)!==out||!existsSync(x.image))throw Error('Append needs original numbered pool and images in this project');
      items.push(x);
    }
    failures.push(...(previous.failures||[]));
  }
  const br = await Browser.launch(); let page, sheet;
  try {
    page = await br.newPage({ width: 1440, height: 900, dsf: 1 });
    for (const raw of ids) {
      const r = resolvePoolId(raw, ix, lib, groups);
      if (!r) { failures.push({ input: raw, error: 'unknown id (not a details site/clip, motion id, library id or URL)' }); continue; }
      if(a.append&&items.some(x=>x.input===raw&&!/preloader only|proof needed|blocked/i.test(x.source)))continue;
      const n = items.length + 1, file = join(out, `${String(n).padStart(2, '0')}-${slugify(r.name).slice(0, 40) || 'item'}.jpg`);
      try {
        let note = '';
        if (r.kind === 'thumb') {
          const isDetails = !r.motion && r.video;
          let done = false;
          if (isDetails && ff) { // details.so: a frame from the middle of the clip shows the real page, the thumb is often a preloader
            const vf = await videoFrame(ff, page, r.video, file, [0.5, 0.3, 0.7]).catch(() => null);
            if (vf) { done = true; if (await isFlat(page, readFileSync(file).toString('base64'))) note = ' — preloader only'; }
          }
          if (!done && !r.thumb && r.video) { // motion item without image: frame from the preview video
            const vf = await videoFrame(ff, page, r.video, file, [0.5, 0.3, 0.7]);
            if (!vf) throw new Error('no preview image and video frame failed');
            done = true; if (await isFlat(page, readFileSync(file).toString('base64'))) note = ' — preloader only';
          }
          if (!done) {
            if (!r.thumb) throw new Error('no preview image');
            const buf = await get(r.thumb, { type: 'buffer', timeout: 30000 });
            await page.eval('document.open(); document.write("<body></body>"); document.close(); true');
            const d = await page.eval(`new Promise((res) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); res(c.toDataURL('image/jpeg', 0.88)); }; i.onerror = () => res(null); i.src = ${JSON.stringify(`data:${mimeOf(buf, r.thumb)};base64,${buf.toString('base64')}`)}; })`);
            if (!d) throw new Error('preview image not decodable');
            writeFileSync(file, Buffer.from(d.split(',')[1], 'base64'));
            if (await isFlat(page, d.split(',')[1])) { // thumb is flat: try video frames at 30% / 70% (50% when ffmpeg did not run)
              if (r.video) { const alt = file.replace(/\.jpg$/, '-alt.jpg'); const vf = await videoFrame(ff, page, r.video, alt, [0.3, 0.7, 0.5]).catch(() => null);
                if (vf && !(await isFlat(page, readFileSync(alt).toString('base64')))) { writeFileSync(file, readFileSync(alt)); } else note = ' — preloader only'; rmSync(alt, { force: true }); }
              else note = ' — preloader only';
            }
          }
        } else {
          const st = await liveShot(page, r.url, file, hide);
          if (st === 'BLOCKED') { failures.push({ input: raw, name: r.name, error: 'BLOCKED (Cloudflare / bot wall); left off the sheet' }); rmSync(file, { force: true }); continue; }
          if (st === 'preloader only') note = ' — preloader only';
        }
        r.proof += note;
        items.push({ n, input: raw, name: r.name, siteName: r.siteName, sitePage: r.sitePage, source: r.proof, preview: r.preview || (r.motion ? 'concept' : r.kind === 'thumb' ? 'section only' : 'live fold'), url: r.url || null, image: file });
      } catch (e) { failures.push({ input: raw, name: r.name, error: e.message }); }
    }
    if (!items.length) { console.error('no image could be prepared'); for (const f of failures) console.error(`FAILED ${f.input}: ${f.error}`); process.exit(1); }
    const sheets = [];
    for (let offset=0;offset<items.length;offset+=24) {
    const batch = items.slice(offset,offset+24);
    const W = 2000, gap = 12, cols = 4, cw = Math.floor((W - gap * (cols + 1)) / cols), ch = Math.round(cw * 0.625), lh = 46, rows = Math.ceil(batch.length / cols);
    const html = `<body style="margin:0;background:#161616;width:${W}px;font:15px/1.25 system-ui,sans-serif;color:#ddd"><div style="display:grid;grid-template-columns:repeat(${cols},${cw}px);gap:${gap}px;padding:${gap}px">` +
      batch.map((x) => `<div style="height:${ch + lh}px"><div style="height:${ch}px;background:#2a2a2a"><img src="data:image/jpeg;base64,${readFileSync(x.image).toString('base64')}" style="width:100%;height:100%;object-fit:contain;display:block"></div>` +
        `<div style="height:${lh}px;padding-top:5px;overflow:hidden"><b style="color:#ffd166">${x.n}</b> <b>${esc(clip(x.name, 38))}</b><br><span style="color:#8ab4ff">${esc(clip(x.source, 52))}</span></div></div>`).join('') + '</div></body>';
    const H = rows * (ch + lh + gap) + gap;
    sheet = await br.newPage({ width: W, height: H, dsf: 1 });
    await sheet.eval(`document.open(); document.write(${JSON.stringify(html)}); document.close(); true`);
    await sheet.eval('Promise.all([...document.images].map((i) => i.decode().catch(() => {}))).then(() => true)');
    await sleep(200);
    const dest = join(out,offset ? 'pool-'+(1+offset/24)+'.jpg' : 'pool.jpg');
    await sheet.screenshot({path:dest,quality:84});
    sheets.push(dest);
    await sheet.close(); sheet=null;
    }
    const file=sheets[0];
    if(sheets.length>1)console.log('Review all sheets:',sheets.join(', '));
    const quality = checkPool(items);
    writeFileSync(join(out, 'pool.json'), JSON.stringify({ sheet: file, sheets, items, failures, quality }, null, 2));
    if (a.hunt) reportPool(quality);
    for (const x of items) console.log(`${x.n} | ${x.input} | ${x.name} | ${x.source}${x.url ? ' | ' + x.url : ''}`);
    for (const f of failures) console.log(`FAILED | ${f.input} | ${f.error}`);
    console.log(`pool: ${file}  (${items.length} item(s)${failures.length ? `, ${failures.length} failed` : ''}); details in pool.json`);
  } finally { if (sheet) await sheet.close().catch(() => {}); if (page) await page.close().catch(() => {}); await br.close(); }
}

// ---------- resolve: gallery page -> live site URL ----------
async function cmdResolve(a) {
  const raw = a._[1];
  if (!raw) { console.error('usage: inspo.mjs resolve <gallery url>'); process.exit(2); }
  let u; try { u = new URL(/^https?:/i.test(raw) ? raw : 'https://' + raw); } catch { console.log('unknown gallery, open it and read the visit link'); return; }
  const host = u.hostname.replace(/^www\./, ''), parts = u.pathname.split('/').filter(Boolean);
  if (host === 'details.so' && parts[0] === 'inspo' && parts[1]) {
    const ix = loadIndex();
    let slug, clips = [], it = null;
    if (parts[1] === 'site' && parts[2]) {
      slug = parts[2];
      if (ix) clips = ix.items.filter((i) => i.source === 'details' && i.site_page && i.site_page.split('/').pop() === slug);
      it = clips[0] || null;
    } else {
      const id = parts[1].replace(/\.md$/, '');
      if (ix) it = ix.items.find((i) => i.source === 'details' && String(i.id) === id) || null;
      if (it?.site_page) { slug = it.site_page.split('/').pop(); clips = ix.items.filter((i) => i.source === 'details' && i.site_page === it.site_page); }
      else if (it) clips = [it];
    }
    let r;
    if (it) r = await liveUrl(it);
    else if (slug) r = await liveUrl({ site_page: 'https://www.details.so/inspo/site/' + slug });
    else { console.log('unknown gallery, open it and read the visit link'); return; }
    if (!r.live) { console.log(`live: none found  tier: B (details, ${clips.length} clips)`); return; }
    console.log(`live: ${r.live}  tier: B (details, ${clips.length} clips)`);
  } else if (host === 'awwwards.com' && parts[0] === 'sites' && parts[1]) {
    const h = await get(u.href, { timeout: 25000 });
    const m = h.match(/<a\b[^]*?href="(https?:\/\/[^"]+)"[^]{0,500}?Visit Site/i);
    if (!m) { console.log('live: none found  tier: B (awwwards, 0 clips)'); return; }
    let live = unxml(m[1]); try { live = new URL(live).href; } catch {}
    const title = h.match(/<title[^>]*>([^<]*)/i)?.[1] || '';
    const aw = /\bSOTD\b/i.test(title) ? 'Site of the Day'
      : /\bSOTM\b/i.test(title) ? 'Site of the Month'
      : /\bSOTY\b/i.test(title) ? 'Site of the Year'
      : /Honorable Mention|\bHM\b/i.test(title) ? 'Honorable Mention'
      : 'verify award manually';
    const sc = h.match(/c-heading-score__note">[^0-9]*([0-9.]+)/);
    const tier = /Site of the/i.test(aw) || (/Honorable/i.test(aw) && sc) ? 'A' : 'B';
    console.log(`live: ${live}  tier: ${tier} (awwwards ${aw}${sc ? ' ' + sc[1] : ''}, 0 clips)`);
  } else if (/motionsites\.ai$/.test(host)) {
    console.log('concept only, no live site');
  } else console.log('unknown gallery, open it and read the visit link');
}

function reportPool(q) {
  console.log(`Hunt: ${q.count}/15 distinct previews, ${q.sources.length}/3 sources (${q.sources.join(', ')}). Visual review still required.`);
  for (const x of q.excluded) console.log(`Excluded #${x.n}: ${x.reason}`);
  if (!q.ok) { console.error('Incomplete hunt. Replace missing previews or sources before scoring.'); process.exitCode = 1; }
}

// Re-check the saved sheet after visual exclusions, without network access.
// ---------- main ----------
const a = parseArgs(process.argv.slice(2)), cmd = a._[0];
if(['sites','search','discover','refill'].includes(cmd)){
  const file=siteRefs('style.json');
  const current=existsSync(file)?JSON.parse(readFileSync(file,'utf8')).style:null;
  if(current && a.profile && current!==a.profile)throw Error('Search must match the project style');
  a.profile=current||a.profile;
  if(a.profile&&!Object.hasOwn(profiles,a.profile))throw Error('Resolve one of '+Object.keys(profiles).join(', '));
}
if (a.list) cmdList(a.list, a);
else if(cmd==='refill'){
 const meta=JSON.parse(readFileSync(siteRefs('style.json'),'utf8'));
 const items=JSON.parse(readFileSync(siteRefs('pool/pool.json'),'utf8')).items;
 const rejected=existsSync(siteRefs('shortlist.json'))?JSON.parse(readFileSync(siteRefs('shortlist.json'),'utf8')).exclude:[];
 const quality=checkPool(items,[...rejected.map(String),...csv(a.exclude)]);
 console.log(JSON.stringify(refill(meta.style,a.industry||meta.sector,quality),null,2));
}
else if(cmd==='discover'){
 const meta=existsSync(siteRefs('style.json'))?JSON.parse(readFileSync(siteRefs('style.json'),'utf8')):{};
 const hits=discover([...imported(a.profile),...JSON.parse(readFileSync(LIB_SITES,'utf8'))],a.profile,a.industry||meta.sector,+a.limit||18);
 console.log(a.json?JSON.stringify(hits,null,2):hits.map(x=>[x.id,x.source,x.sector,x.composition,x.name,x.url].join(' | ')).join('\n'));
}
else if (cmd === 'sync') await cmdSync(a);
else if (cmd === 'search') cmdSearch(a);
else if (cmd === 'sites') cmdSites(a);
else if (cmd === 'check-pool') {
  const d = JSON.parse(readFileSync(join(resolveOut(a.out || '.site-refs/pool'), 'pool.json'), 'utf8'));
  const excluded = csv(a.exclude);
  if (excluded.some(n => !d.items.some(x => String(x.n) === n))) {
    console.error('Unknown row in --exclude. Use the current sheet numbers.'); process.exitCode = 2;
  } else reportPool(checkPool(d.items, excluded));
}
else if (cmd === 'pool') await cmdPool(a);
else if (cmd === 'sheet') await cmdSheet(a);
else if (cmd === 'galleries') cmdGalleries(a);
else if (cmd === 'resolve') await cmdResolve(a);
else { console.error(readFileSync(new URL(import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('//')).slice(1, 13).map((l) => l.slice(3)).join('\n')); process.exit(cmd ? 2 : 0); }
