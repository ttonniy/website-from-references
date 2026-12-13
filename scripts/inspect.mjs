#!/usr/bin/env node
// tasteskill / inspect — render the page in a real browser, measure it, and photograph it.
//
//   node inspect.mjs <url | path/to/file.html> [--out DIR] [--widths 1440,768,390] [--allow rule,rule] [--app] [--film] [--ref PATH] [--sheet] [--json]
//
// --sheet judges a kit sheet (.site-refs/kit.html: no hero, no nav): page-level rules (no-title, no-hero, first-action,
// empty-screens, few-pictures, still-page, late-title, reduced-hidden, scenes, every WARN and style note) are skipped; only
// breakage is reported and the screenshots saved. Switched on by itself when the file is named kit.html; default width 1440.
// A sheet run writes to .site-refs/inspect-<file name without extension>/ (kit.html -> .site-refs/inspect-kit/), not .site-refs/inspect/,
// so it never overwrites a page run; only the screenshots of that folder are cleared before a run. --out overrides.
//
// Screenshots: <viewport>-fold.jpg, <viewport>-page-NN.jpg (a screen each) and <viewport>-full.jpg (the whole page, capped
// at 16000px). Before each of them reveal-on-scroll content is forced visible (lib/reveal.mjs: scroll through once, then
// transitions/animations off and [data-reveal], .reveal, [class*="reveal"] & co shown); every measurement is taken before or
// after that, never with it on. Film frames are left as a visitor sees them.
//
// With --ref PATH three reference-workflow WARNs are added: ref-kit-sheet (no .site-refs/kit.html), ref-band-map (no
// data-ref-band on the page), ref-signature (no "Signature" line in .site-refs/brief.md). .site-refs is looked up from the
// project root (cwd, or the parent of the .site-refs folder cwd is inside).
// Style notes (eyebrow, mono, hairline, palette-cream ...) are hidden under --ref only when the reference was given by the
// person: <ref>/origin.json {"by":"person"}. {"by":"self"} (found by the agent) keeps the notes visible; a missing origin.json
// counts as person-given (one line says so). When notes are not hidden, FAIL generic-look fires on a stock palette
// (cream / terracotta) plus at least 3 stock devices (eyebrow, micro-label, mono, hairline, outlined-box, numbering, button-fx, shadow).
//
// --ref PATH (a .site-refs/refs/<name> dir or an image) names the lead reference: the style notes are then
// hidden (the reference decides the devices) and a pointer to compare.mjs is printed instead; PATH is kept in report.json.
//
// --film also photographs the scroll as a visitor sees it (a frame every third of a screen, real wheel
// input) into desktop-film-NN.jpg, so a scroll scene is judged by its in-between states. A direction
// that dealt scroll scenes switches it on by itself.
//
// --app judges an app screen (dashboard, admin, settings) by the rules in references/app-screens.md; a
// direction dealt with draw.mjs --app switches it on by itself.
//
// FAIL = objective breakage only (overflow, clipped/covered text, contrast, unloaded fonts, broken media,
// console errors, no h1, content that never reveals, empty screens, tap targets < 32px on a phone, body < 14px).
// WARN = a short list (margins > 24px apart, line > 95ch, missing alt / focus style / reduced-motion handling).
// Everything about taste is a "style note": printed apart, never counted, never changes the exit code.
// Exit code 0 = no FAIL findings. Exit code 1 = at least one FAIL (the page is not done).
// Zero dependencies: drives an installed Chrome/Edge/Chromium. Node 22+.
// Widths sharing a viewport class receive width-qualified screenshot filenames.
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync, createReadStream, readdirSync, unlinkSync } from 'node:fs';
import { resolve, join, relative, dirname, extname, sep } from 'node:path';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { Browser, sleep } from './lib/cdp.mjs';
import { probe, frame, layout, app, colourShare, health, settleScript } from './lib/probe.mjs';
import { judge, judgeLayout, judgeApp, APP_SKIP, FAIL_IDS, classify, judgeGenericLook } from './lib/rules.mjs';
import { viewportClass as name, screenshotLabel, isInspectionScreenshot } from './lib/inspection-files.mjs';
import { resolveOut, siteRefs, projectRoot, scriptCmd } from './lib/paths.mjs';
import { shotRevealed } from './lib/reveal.mjs';

const args = process.argv.slice(2);
const flag = (name, def) => { const i = args.indexOf('--' + name); if (i === -1) return def; const v = args[i + 1]; args.splice(i, 2); return v; };
const has = (name) => { const i = args.indexOf('--' + name); if (i === -1) return false; args.splice(i, 1); return true; };
const outFlag = flag('out', null);
const sheetFlag = has('sheet');
const widthsArg = flag('widths', null);
let allow = flag('allow', '').split(',').filter(Boolean);
const refPath = flag('ref', null);
let refBy = 'person', refNoOrigin = false;
if (refPath) {
  try { refBy = JSON.parse(readFileSync(join(resolve(refPath), 'origin.json'), 'utf8')).by === 'self' ? 'self' : 'person'; } catch { refNoOrigin = true; }
}
const notesHidden = !!refPath && refBy === 'person';
const asJson = has('json');
let appMode = has('app');
let film = has('film');
let refBands = 0; // elements with data-ref-band on the first width
let dealtFonts = []; // the faces the saved sheet dealt, to catch a build that quietly fell back to a default
const target = args[0];
const sheetMode = sheetFlag || /(^|[\\/])kit\.html?([?#].*)?$/i.test(target || ''); // a kit sheet: no hero, no nav, judged for breakage only
// a sheet run writes beside, not over, a page run: .site-refs/inspect-<file name without extension>/ (kit.html -> inspect-kit)
const sheetName = (String(target || '').replace(/[?#].*$/, '').split(/[\\/]/).pop() || 'sheet').replace(/\.[a-z0-9]+$/i, '').replace(/[^\w.-]+/g, '-') || 'sheet';
const outDir = resolveOut(outFlag ?? (sheetMode ? `.site-refs/inspect-${sheetName}` : '.site-refs/inspect'));
const widths = (widthsArg ?? (sheetMode ? '1440' : '1440,768,390')).split(',').map(Number).filter(Boolean);
const SHEET_SKIP = new Set(['no-title', 'empty-screens', 'reduced-hidden', 'late-title', 'still-page']);
if (!target || target === '-h' || target.startsWith('--')) {
  console.error('usage: node inspect.mjs <url | file.html> [--out DIR] [--widths 1440,768,390] [--allow rule,rule] [--app] [--film] [--ref PATH] [--sheet] [--json]');
  process.exit(2);
}
// Allowances granted by the drawn direction (written by draw.mjs) apply automatically.
for (const p of [siteRefs('direction.json'), join(outDir, '..', 'direction.json')]) {
  if (existsSync(p)) { try { const d = JSON.parse(readFileSync(p, 'utf8')); allow = [...new Set([...allow, ...(d.allow || [])])]; if (d.kind === 'app') appMode = true; if (Array.isArray(d.scenes) && d.scenes.length) film = true; dealtFonts = (d.input?.keep || []).includes('type') ? [] : d.kind === 'app' ? [d.style?.tokens?.font?.family].filter(Boolean) : [d.type?.display?.family, d.type?.text?.family].filter(Boolean); } catch {} break; }
}
// A local file is served over http from a throwaway server on 127.0.0.1, so the browser never has to
// open a file path (some sandboxes show Node and the browser different views of the disk) and relative
// assets, fetch() and module scripts behave as they will when the page is hosted.
let url = target; let server = null;
if (!/^https?:\/\//.test(target)) {
  const file = resolve(target);
  if (!existsSync(file)) { console.error('No such file: ' + file); process.exit(2); }
  const cwd = resolve('.');
  const root = file.startsWith(cwd + sep) ? cwd : dirname(file);
  const MIME = { '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf', '.mp4': 'video/mp4', '.webm': 'video/webm', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json' };
  server = createServer((req, res) => {
    try {
      let f = resolve(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
      if (f !== root && !f.startsWith(root + sep)) { res.writeHead(403); return res.end(); }
      if (statSync(f).isDirectory()) f = join(f, 'index.html');
      res.writeHead(200, { 'content-type': MIME[extname(f).toLowerCase()] || 'application/octet-stream', 'content-length': statSync(f).size, 'cache-control': 'no-store' });
      createReadStream(f).pipe(res);
    } catch { res.writeHead(404); res.end('not found'); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  url = `http://127.0.0.1:${server.address().port}/${relative(root, file).split(sep).map(encodeURIComponent).join('/')}`;
}
const HEIGHT = { 1440: 900, 1280: 800, 1024: 768, 768: 1024, 390: 844, 375: 812 };

mkdirSync(outDir, { recursive: true });
// Screenshots from an earlier run would sit beside the new ones when the page got shorter.
for (const f of readdirSync(outDir)) if (isInspectionScreenshot(f)) unlinkSync(join(outDir, f));
const browser = await Browser.launch();
const helper = await browser.newPage({ width: 1600, height: 1000 });
const report = { url: server ? target : url, at: new Date().toISOString(), allow, viewports: [], findings: [], images: [] };

const MOTION_MIN = 8, MOTION_GOOD = 16; // distinct moving elements over load + one scroll through the page
// Runs in the page before any of its own scripts: counts the distinct elements that actually move while
// the page loads and is scrolled (CSS animations, CSS transitions, Web Animations, and script-driven
// transform/opacity changes such as GSAP), so a page that never moves can be told from one that does.
const MOTION_RECORDER = `(() => {
  const seen = new WeakSet(); const c = { elements: 0, css: 0, transitions: 0, scripted: 0 };
  const note = (t, k) => { if (!(t instanceof Element) || seen.has(t)) return; seen.add(t); c.elements++; c[k]++; };
  addEventListener('animationstart', (e) => note(e.target, 'css'), true);
  addEventListener('transitionrun', (e) => note(e.target, 'transitions'), true);
  const watch = () => new MutationObserver((list) => { for (const m of list) { const s = m.target.getAttribute && m.target.getAttribute('style') || ''; if (/transform|translate|opacity|scale|rotate|clip-path/.test(s)) note(m.target, 'scripted'); } })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['style'], subtree: true });
  if (document.documentElement) watch(); else addEventListener('DOMContentLoaded', watch);
  window.__motionSample = () => { for (const a of document.getAnimations ? document.getAnimations() : []) { const t = a.effect && a.effect.target; if (t) note(t, a.constructor && a.constructor.name === 'CSSTransition' ? 'transitions' : 'css'); } };
  window.__motion = () => { window.__motionSample(); const v = [...document.querySelectorAll('video')]; return { ...c, videos: v.length, playingVideos: v.filter((x) => x.autoplay || !x.paused).length }; };
})();`;

// Is the page's title on screen and readable: in the viewport, not faded, not masked away?
const TITLE_SEEN = `(() => {
  const h = document.querySelector('h1'); if (!h) return { found: false };
  const r = h.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return { found: true, visible: false, why: 'it has no size yet' };
  if (r.bottom < 0 || r.top > innerHeight) return { found: false }; // a title below the first screen is the no-title check's business
  let o = 1; for (let p = h; p && p !== document.documentElement; p = p.parentElement) { const cs = getComputedStyle(p); if (cs.visibility === 'hidden' || cs.display === 'none') return { found: true, visible: false, why: 'it is hidden' }; o *= +cs.opacity; }
  if (o < 0.5) return { found: true, visible: false, why: 'it is at ' + Math.round(o * 100) + '% opacity' };
  // text moved out of its own masked line, or a cover lying over it, shows up as nothing at its centre
  const range = document.createRange(); range.selectNodeContents(h); const rr = range.getBoundingClientRect();
  const x = Math.min(innerWidth - 1, Math.max(0, rr.left + rr.width / 2)), y = Math.min(innerHeight - 1, Math.max(0, rr.top + Math.min(rr.height, 80) / 2));
  const hit = document.elementFromPoint(x, y);
  if (hit && !h.contains(hit) && !hit.contains(h)) { const cs = getComputedStyle(hit); if (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || /^(IMG|VIDEO|CANVAS)$/.test(hit.tagName)) return { found: true, visible: false, why: 'something lies over it' }; }
  return { found: true, visible: true };
})()`;

async function sheet(frames, cols, cellW, cellH, path) {
  const rows = Math.ceil(frames.length / cols);
  await helper.setViewport({ width: cols * cellW, height: rows * cellH, dsf: 1 });
  await helper.eval((a) => {
    document.body.style.cssText = `margin:0;background:#888;display:grid;grid-template-columns:repeat(${a.cols},${a.cellW}px)`;
    document.body.innerHTML = a.frames.map((s) => `<img src="data:image/jpeg;base64,${s}" style="width:${a.cellW}px;height:${a.cellH}px;display:block;outline:1px solid #888">`).join('');
    return Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
  }, { frames, cols, cellW, cellH });
  await helper.screenshot({ path, quality: 76 });
}

try {
  for (const w of widths) {
    const h = HEIGHT[w] || Math.round(w * 0.625);
    const label = name(w);
    const imageLabel = screenshotLabel(w, widths);
    const page = await browser.newPage({ width: w, height: h, dsf: 1, mobile: w < 600 });
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: MOTION_RECORDER }).catch(() => {});
    const how = await page.goto(url, { timeoutMs: 30000, settleMs: 600 });
    await sleep(600); // about 1.2s after the load event: is the title there to read yet?
    const early = await page.eval(TITLE_SEEN).catch(() => null);
    // a dev server is not what ships: bundlers and minifiers change the CSS a visitor receives
    const devServer = await page.eval(`(() => { const s = [...document.scripts].map((x) => x.src || '').join(' '); if (/@vite\\/client|webpack-dev-server|\\/_next\\/static\\/development\\/|react-refresh|webpack-hmr/.test(s)) return true; try { return !!(window.__NEXT_DATA__ && window.__NEXT_DATA__.buildId === 'development'); } catch { return false; } })()`).catch(() => false);
    await page.eval('document.fonts.ready.then(() => true)').catch(() => {});
    await sleep(800); // let the load choreography finish before judging the first screen
    await page.eval(settleScript(1200)).catch(() => {}); // reveal animations in the viewport stop moving
    const fold = join(outDir, `${imageLabel}-fold.jpg`);
    await shotRevealed(page, { path: fold, quality: 82 });
    const metrics = await page.eval(probe);

    // walk the page one screen at a time so scroll reveals fire, photographing each screen
    const frames = [readFileSync(fold).toString('base64')];
    const frameChecks = [await page.eval(frame).catch(() => null)];
    const healthChecks = [await page.eval(health).catch(() => null)];
    const screens = Math.min(11, Math.max(0, Math.ceil(metrics.page.height / h) - 1));
    for (let i = 1; i <= screens; i++) {
      await page.eval(`window.scrollTo({ top: ${i * h}, behavior: 'instant' })`).catch(() => {});
      await page.wheel(2);
      await sleep(450);
      await page.eval(settleScript(1200)).catch(() => {}); // wait for the reveal to finish before photographing
      await sleep(150);
      frames.push(await shotRevealed(page, { quality: 78 }));
      frameChecks.push(await page.eval(frame).catch(() => null));
      healthChecks.push(await page.eval(health).catch(() => null));
      await page.eval('window.__motionSample && window.__motionSample()').catch(() => {});
    }
    const motion = await page.eval('window.__motion ? window.__motion() : null').catch(() => null);
    // re-measure after everything has revealed (catches content that only exists post-reveal)
    await page.eval(`window.scrollTo({ top: 0, behavior: 'instant' })`).catch(() => {});
    await sleep(350);
    const after = await page.eval(probe).catch(() => metrics);
    const m = after.headings.length >= metrics.headings.length ? after : metrics;
    const lay = await page.eval(layout).catch(() => null);
    const appM = appMode ? await page.eval(app).catch(() => null) : null;
    // the whole page in one picture (all measurements above are done; reveal is forced only for the photograph)
    const full = join(outDir, `${imageLabel}-full.jpg`);
    await page.eval(`window.scrollTo({ top: 0, behavior: 'instant' })`).catch(() => {});
    await shotRevealed(page, { path: full, quality: 80, fullPage: true }, { scroll: true });
    await page.eval(`window.scrollTo({ top: 0, behavior: 'instant' })`).catch(() => {});
    if (w === widths[0]) refBands = await page.eval(`document.querySelectorAll('[data-ref-band]').length`).catch(() => 0);
    if (appM) appM.colourShare = await helper.eval(colourShare, 'data:image/jpeg;base64,' + frames[0]).catch(() => null);

    // scroll scenes (assets/scenes): each must have started, run live on desktop, and leave the page room
    const sceneState = w >= 1100 && !appMode ? await page.eval(`[...document.querySelectorAll('section.scene, .scene[data-scene]')].map((s) => ({ id: s.dataset.scene || s.id || 'scene', live: s.classList.contains('is-live'), rest: s.classList.contains('is-rest'), h: Math.round(s.getBoundingClientRect().height) }))`).catch(() => []) : [];
    const sceneFindings = [];
    if (sceneState.length) {
      const idle = sceneState.filter((s) => !s.live && !s.rest);
      if (idle.length && !allow.includes('scene-not-started')) sceneFindings.push({ level: 'FAIL', id: 'scene-not-started', width: w, message: `${idle.length} scene(s) never started: ${idle.map((s) => s.id).join(', ')}.`, fix: 'Load assets/scenes/stage.js and the scene file for each data-scene, then call Stage.smooth(); Stage.init(); at the end of <body> (references/scenes.md, "Putting a scene on a page").' });
      const atRest = sceneState.filter((s) => s.rest);
      if (atRest.length && !allow.includes('scene-not-live')) sceneFindings.push({ level: 'FAIL', id: 'scene-not-live', width: w, message: `${atRest.length} scene(s) show their finished composition on desktop instead of running: ${atRest.map((s) => s.id).join(', ')}.`, fix: 'GSAP or ScrollTrigger did not load (check the pinned CDN lines and the console), or the scene threw while building. The scene must run where motion is allowed.' });
      if (sceneState.length > 4 && !allow.includes('many-scenes')) sceneFindings.push({ level: 'WARN', id: 'many-scenes', width: w, message: `${sceneState.length} scroll scenes on one page.`, fix: 'Two or three scenes, with quiet sections between them, so each one lands. Cut the weakest.' });
      const held = sceneState.reduce((a, s) => a + Math.max(0, s.h - h), 0);
      if (held > (metrics.page.height || 1) * 0.6 && !allow.includes('scene-heavy')) sceneFindings.push({ level: 'WARN', id: 'scene-heavy', width: w, message: `Scenes hold ${Math.round(held / h)} of the page's ${Math.round((metrics.page.height || 0) / h)} screens.`, fix: 'Shorten the holds (one screen per beat) or cut a scene; the reading sections need room between them.' });
    }

    // --film: the scroll as a visitor sees it. Real wheel input and a frame every third of a screen, so a
    // scroll scene shows its in-between states, not only where each screen lands.
    const filmSheets = [];
    if (film && w >= 1100) {
      await page.eval(`window.scrollTo({ top: 0, behavior: 'instant' })`).catch(() => {});
      await sleep(700);
      const shots = []; let lastY = -1, still = 0;
      for (let i = 0; i < 96; i++) {
        shots.push(await page.screenshot({ quality: 70 }));
        await page.wheel(Math.round(h / 3), { step: 100, pauseMs: 16 });
        await sleep(420);
        const y = await page.eval('Math.round(scrollY || document.scrollingElement.scrollTop || 0)').catch(() => -1);
        if (y === lastY) { if (++still >= 2) break; } else still = 0;
        lastY = y;
      }
      for (let i = 0; i < shots.length; i += 24) {
        const p = join(outDir, `${imageLabel}-film-${String(i / 24 + 1).padStart(2, '0')}.jpg`);
        await sheet(shots.slice(i, i + 24), 6, 320, 200, p);
        filmSheets.push(p);
      }
    }

    const cols = w >= 1100 ? 2 : w >= 600 ? 3 : 4;
    const cellW = w >= 1100 ? 800 : w >= 600 ? 512 : 390;
    const cellH = Math.round((cellW * h) / w);
    const perSheet = w >= 1100 ? 4 : w >= 600 ? 6 : 8;
    const sheets = [];
    for (let i = 0; i < frames.length; i += perSheet) {
      const p = join(outDir, `${imageLabel}-page-${String(i / perSheet + 1).padStart(2, '0')}.jpg`);
      await sheet(frames.slice(i, i + perSheet), cols, cellW, cellH, p);
      sheets.push(p);
    }
    let findings = [...judge(m, { width: w, allow }), ...sceneFindings];
    if (devServer && !allow.includes('dev-server')) findings.push({ level: 'WARN', id: 'dev-server', width: w, message: 'This page is served by a development server (Vite, webpack or Next in dev mode).', fix: 'Run the last gate on the production build too (vite build && vite preview, next build && next start, or the built index.html): minifiers and bundlers change the CSS a visitor receives.' });
    if (dealtFonts.length && w >= 1100 && !allow.includes('font-not-dealt')) {
      const norm = (f) => String(f).toLowerCase().replace(/["']/g, '').replace(/\s+variable$/, '').trim();
      const used = m.type.families.filter((f) => f.share >= 0.1).map((f) => norm(f.family));
      const missing = dealtFonts.filter((f) => !used.some((u) => u === norm(f) || u.startsWith(norm(f))));
      if (missing.length === dealtFonts.length) findings.push({ level: appMode ? 'FAIL' : 'WARN', id: 'font-not-dealt', width: w, message: `The sheet dealt ${dealtFonts.join(' and ')}, but the page renders ${m.type.families.slice(0, 2).map((f) => f.family).join(', ')}.`, fix: 'Load the dealt face (the link on the sheet) and put it first in font-family. A build that falls back to a default face lands on the default look.' });
    }
    // a third of the studied award pages were still unreadable 4.5s after load; the house sequence is over by 1.2s
    if (!appMode && early && early.found && !early.visible && !allow.includes('late-title')) findings.push({ level: 'FAIL', id: 'late-title', width: w, message: `The title is not readable 1.2s after the page loaded (${early.why}).`, fix: 'Put the headline in the HTML, painted on the first frame; the load sequence only adds arrival and is settled by 1.2s (references/motion.md, "Load sequence in 1.2 seconds"). No preloader, no gate, no waiting for the load event.' });
    if (lay) findings.push(...judgeLayout(lay, { width: w, allow }));
    if (appMode) {
      findings = findings.filter((f) => !APP_SKIP.has(f.id) && f.id !== 'no-title' && f.id !== 'small-title');
      if (appM) findings.push(...judgeApp(appM, m, { width: w, allow }));
    }
    // what only shows up while scrolling: text hidden under something, and screens with almost nothing on them
    const coveredText = [...new Map(frameChecks.filter(Boolean).flatMap((f, i) => f.covered.map((c) => [c.text, { ...c, screen: i + 1 }]))).values()];
    if (coveredText.length && !allow.includes('covered-text')) findings.push({ level: 'FAIL', id: 'covered-text', width: w, message: `Large text lies under another element at some scroll position: ` + coveredText.slice(0, 4).map((c) => `${c.loc || `"${c.text}"`} (screen ${c.screen}, ${Math.round(c.share * 100)}% hidden)`).join('; '), fix: 'Nothing may sit on top of a headline or statement. Move the picture, shorten the pinned run, or raise the text above it (z-index) and give it a ground.' });
    const clippedText = [...new Map(frameChecks.filter(Boolean).flatMap((f, i) => (f.clipped || []).map((c) => [c.text, { ...c, screen: i + 1 }]))).values()];
    if (clippedText.length && !allow.includes('clipped-text')) findings.push({ level: 'FAIL', id: 'clipped-text', width: w, message: 'Large text is cut off along its top by the box that holds it: ' + clippedText.slice(0, 3).map((c) => `${c.loc || `"${c.text}"`} (screen ${c.screen})`).join('; '), fix: 'Jurors read a wordmark sliced at the top as broken. Give the box room for the ascenders (line-height and padding), or crop at the bottom or a side edge on purpose.' });
    const overPictures = [...new Map(frameChecks.filter(Boolean).flatMap((f, i) => (f.pinnedOver || []).map((c) => [c.text, { ...c, screen: i + 1 }]))).values()];
    if (overPictures.length && !allow.includes('pinned-over-picture')) findings.push({ level: 'WARN', id: 'pinned-over-picture', width: w, message: 'Pinned large text slides across pictures while the page scrolls: ' + overPictures.slice(0, 3).map((c) => `${c.loc || `"${c.text}"`} (screen ${c.screen}, ${Math.round(c.share * 100)}% over a picture)`).join('; '), fix: 'Jurors read a pinned title crossing drawings or photographs as a collision. Keep the pictures in the column the title does not occupy, or unpin it.' });
    // objective health: console errors, broken video, invisible content, tap targets, alt text, focus, reduced motion
    const H0 = healthChecks[0] || {};
    const hiddenAll = [...new Set(healthChecks.filter(Boolean).flatMap((x) => x.hidden || []))];
    if (hiddenAll.length >= 3 && !allow.includes('hidden-content')) findings.push({ level: 'FAIL', id: 'hidden-content', width: w, message: `${hiddenAll.length} text block(s) stay invisible in the viewport after scrolling and waiting: ` + hiddenAll.slice(0, 4).map((t) => `"${t}"`).join(', '), fix: 'The reveal never fired (a start state of opacity 0 with no trigger, or a script that failed). Fix the trigger or show the content.' });
    const errs = [...new Set([...page.consoleErrors, ...page.logErrors])];
    if (errs.length && !allow.includes('console-error')) findings.push({ level: 'FAIL', id: 'console-error', width: w, message: `${errs.length} console error(s) or uncaught exception(s): ` + errs.slice(0, 3).map((e) => e.replace(/\s+/g, ' ').slice(0, 140)).join(' | '), fix: 'Open the console, fix the failing script or the missing file.' });
    if (H0.brokenVideos?.length && !allow.includes('broken-video')) findings.push({ level: 'FAIL', id: 'broken-video', width: w, message: `Broken video(s): ${H0.brokenVideos.join(', ')}`, fix: 'Fix the URL or the codec, or replace the clip.' });
    if (H0.taps?.length && !allow.includes('tap-target')) findings.push({ level: 'FAIL', id: 'tap-target', width: w, message: `${H0.taps.length} tap target(s) under 32px on the phone width: ` + H0.taps.slice(0, 5).map((t) => t.loc || `"${t.text}" ${t.w}×${t.h}`).join('; '), fix: 'Give links and buttons a hit area of at least 32px (padding, not just the glyph box); 44px is better.' });
    if (H0.noAlt?.length && !allow.includes('missing-alt')) findings.push({ level: 'WARN', id: 'missing-alt', width: w, message: `${H0.noAlt.length} image(s) without an alt attribute: ${H0.noAlt.slice(0, 4).join(', ')}`, fix: 'alt="description" for content images, alt="" for decoration.' });
    if (w >= 1100 && (!allow.includes('no-focus-style') || !allow.includes('no-reduced-motion'))) {
      const src = await page.eval(`(async () => {
        let css = '', js = '';
        for (const st of document.querySelectorAll('style')) css += st.textContent + '\\n';
        for (const sc of document.querySelectorAll('script:not([src])')) js += sc.textContent + '\\n';
        const get = async (u) => { try { const x = new URL(u, location.href); if (x.origin !== location.origin) return ''; return await (await fetch(x)).text(); } catch { return ''; } };
        for (const l of document.querySelectorAll('link[rel="stylesheet"]')) css += await get(l.href) + '\\n';
        for (const sc of document.querySelectorAll('script[src]')) js += await get(sc.src) + '\\n';
        return { css, js };
      })()`).catch(() => null);
      if (src) {
        const removed = /outline\s*:\s*(none|0)\b|outline-style\s*:\s*none/.test(src.css);
        const given = /:focus(-visible|-within)?[^{}]*\{[^}]*(outline(-color|-width)?\s*:\s*(?!none|0\b)|box-shadow|border(-color)?\s*:|background|text-decoration)/.test(src.css);
        if (removed && !given && !allow.includes('no-focus-style')) findings.push({ level: 'WARN', id: 'no-focus-style', width: w, message: 'The outline is removed and no :focus-visible style replaces it.', fix: 'Add a visible :focus-visible style (outline or ring) for links and buttons.' });
        const moving = motion ? motion.elements : 0;
        if (moving > 0 && !/prefers-reduced-motion/.test(src.css + src.js) && !allow.includes('no-reduced-motion')) findings.push({ level: 'WARN', id: 'no-reduced-motion', width: w, message: `${moving} element(s) animate and nothing handles prefers-reduced-motion.`, fix: 'Wrap the motion in @media (prefers-reduced-motion: no-preference) or check matchMedia in the script.' });
      }
    }
    const empty = frameChecks.map((f, i) => ({ f, i })).filter(({ f }) => f && f.filled < 0.2);
    // the same large statement on screen for three screens or more in a row
    const runs = new Map();
    frameChecks.forEach((f, i) => { for (const t of f?.big || []) { const r = runs.get(t) || { start: i, last: i - 1, best: 0 }; if (r.last === i - 1) r.last = i; else { r.start = i; r.last = i; } r.best = Math.max(r.best, r.last - r.start + 1); runs.set(t, r); } });
    const longPins = [...runs.entries()].filter(([, r]) => r.best >= 3);
    if (w >= 1100 && longPins.length && !allow.includes('long-pin')) findings.push({ level: 'WARN', id: 'long-pin', width: w, message: `The same large text stays on screen for ${Math.max(...longPins.map(([, r]) => r.best))} screens in a row: ` + longPins.slice(0, 2).map(([t]) => `"${t}"`).join('; '), fix: 'A pinned element earns two screens, and something must change at each. Shorten the run or give every screen its own content.' });
    // a page that barely moves: counted from what really animated while it loaded and was scrolled
    if (w >= 1100 && motion && !allow.includes('still-page')) {
      const moving = motion.elements + motion.playingVideos * 4;
      if (moving < MOTION_MIN) findings.push({ level: 'FAIL', id: 'still-page', width: w, message: `Only ${motion.elements} element(s) moved while the page loaded and scrolled${motion.playingVideos ? ` (plus ${motion.playingVideos} playing video)` : ''}.`, fix: 'Build the motion layer (SKILL.md step 9, references/motion.md): the signature move, an entrance for the parts of every section, feedback on every control, and one moving picture. Transform and opacity only, with a reduced-motion fallback.' });
      else if (moving < MOTION_GOOD) findings.push({ level: 'WARN', id: 'still-page', width: w, message: `Little motion: ${motion.elements} element(s) moved while the page loaded and scrolled.`, fix: 'Give every section an entrance for its parts (not one fade of the whole block) and add one moving picture: a looping clip or a slow move on a photograph.' });
    }
    if (w >= 1100 && empty.length >= 2 && !allow.includes('empty-screens')) findings.push({ level: 'FAIL', id: 'empty-screens', width: w, message: `${empty.length} of ${frameChecks.length} desktop screens are almost empty ground (under 20% of the screen holds text, a picture or a colour field): screens ${empty.map(({ i }) => i + 1).join(', ')}.`, fix: 'An empty screen is a rest only once per page. Elsewhere it means the section is underbuilt: set its content larger, give it the full information, put it on a colour field, or cut it.' });
    report.viewports.push({ width: w, height: h, load: how, screens: frames.length, filled: frameChecks.map((f) => f?.filled ?? null), motion, metrics: m, layout: lay, app: appM, consoleErrors: page.consoleErrors.slice(0, 5) });
    if (sheetMode) findings = findings.filter((f) => FAIL_IDS.has(f.id) && !SHEET_SKIP.has(f.id));
    report.findings.push(...(appMode ? findings.filter((f) => !APP_SKIP.has(f.id)) : findings));
    report.images.push({ viewport: label, width: w, fold, pages: sheets, full, film: filmSheets });
    await page.close();
  }
  // Under prefers-reduced-motion the page is the finished page: nothing may stay hidden waiting for an
  // animation that will not run. Two in three studied award pages had no reduced-motion rules at all.
  if (!appMode && !sheetMode && widths.some((x) => x >= 1100) && !allow.includes('reduced-hidden')) {
    const rp = await browser.newPage({ width: 1440, height: 900, dsf: 1, reducedMotion: true });
    try {
      await rp.goto(url, { timeoutMs: 30000, settleMs: 1500 });
      const hidden = await rp.eval(`(() => {
        const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const rg = document.createRange();
        for (let n = w.nextNode(); n; n = w.nextNode()) {
          const t = n.nodeValue.trim(); const el = n.parentElement; if (t.length < 3 || !el || el.closest('script, style, noscript, [aria-hidden="true"]')) continue;
          rg.selectNodeContents(n); const r = rg.getBoundingClientRect(); if (r.width < 2 || r.top > innerHeight || r.bottom < 0) continue;
          let o = 1, gone = false; for (let p = el; p && p !== document.documentElement; p = p.parentElement) { const cs = getComputedStyle(p); if (cs.visibility === 'hidden') { gone = true; break; } o *= +cs.opacity; }
          if (gone || o < 0.1) out.push(t.slice(0, 40));
        }
        return out;
      })()`).catch(() => []);
      if (hidden.length >= 2) report.findings.push({ level: 'FAIL', id: 'reduced-hidden', width: 1440, message: `With reduced motion requested, ${hidden.length} text block(s) on the first screen stay invisible: ` + hidden.slice(0, 4).map((t) => `"${t}"`).join(', '), fix: 'Put every hidden starting state inside @media (prefers-reduced-motion: no-preference); the reduced page is the finished page (references/motion.md §8).' });
    } finally { await rp.close(); }
  }
} finally {
  await browser.close();
  if (server) server.close();
}

// reference workflow checklist (with --ref): the kit sheet, the band map, the signature line in the brief
if (refPath && !sheetMode) {
  const w0 = widths[0], root = projectRoot();
  const add = (id, message, fix) => { if (!allow.includes(id)) report.findings.push({ level: 'WARN', id, width: w0, message, fix }); };
  if (!existsSync(join(root, '.site-refs', 'kit.html'))) add('ref-kit-sheet', `No kit sheet at ${join(root, '.site-refs', 'kit.html')}.`, 'Build the kit sheet of the reference (type, palette, spacing, components) before the page: references/kit.md §3.');
  if (!refBands) add('ref-band-map', 'No element on the page has data-ref-band.', 'Mark every section with the reference band it answers, data-ref-band="N" (1-based), so compare.mjs can pair them: references/wireframe.md §2.');
  let brief = ''; try { brief = readFileSync(join(root, '.site-refs', 'brief.md'), 'utf8'); } catch {}
  if (!/signature/i.test(brief)) add('ref-signature', `${join(root, '.site-refs', 'brief.md')} ${brief ? 'has no line naming the Signature' : 'does not exist'}.`, 'Write one "Signature:" line (the one move that makes this page recognisable) in the brief: references/kit.md §5.');
}
if (!notesHidden && !appMode && !sheetMode) { const g = judgeGenericLook(report.findings, { width: widths[0], allow }); if (g) report.findings.push(g); }
// de-duplicate findings that repeat across viewports (keep the widest occurrence, note the others)
const merged = [];
for (const f of report.findings.map(classify)) {
  const same = merged.find((x) => x.id === f.id && x.level === f.level);
  if (same && f.id !== 'headline-lines' && f.id !== 'overflow') { same.alsoAt = [...(same.alsoAt || []), f.width]; continue; }
  merged.push(f);
}
report.findings = merged;
if (refPath) report.ref = resolve(refPath);
writeFileSync(join(outDir, 'report.json'), JSON.stringify(report, null, 1));

if (asJson) { console.log(JSON.stringify(report, null, 1)); process.exit(merged.some((f) => f.level === 'FAIL') ? 1 : 0); }

const d = report.viewports[0].metrics;
const line = (s = '') => console.log(s);
line(`TASTESKILL · INSPECT   ${report.url}`);
if (refNoOrigin) line(`No origin.json in ${refPath}: treated as person-given.`);
line('');
line('MEASURED (first viewport listed)');
if (d.hero) line(`  hero headline   "${d.hero.text.slice(0, 70)}"  ${d.hero.words} words · ${d.hero.lines} line(s) · ${d.hero.size}px (${d.hero.vw}vw) · ${d.hero.font} ${d.hero.weight} · tracking ${d.hero.tracking}em · leading ${d.hero.leading}`);
for (const v of report.viewports.slice(1)) if (v.metrics.hero) line(`  @${v.width}px          ${v.metrics.hero.lines} line(s) · ${v.metrics.hero.size}px`);
line(`  typefaces       ${d.type.families.filter((f) => f.share >= 0.02).map((f) => `${f.family} ${Math.round(f.share * 100)}%`).join(', ')}`);
line(`  sizes in use    ${d.type.sizes.join(' / ')} px${d.type.body ? `   body ${d.type.body.size}px / ${d.type.body.leading}` : ''}`);
line(`  colour          page ${d.color.bodyBg}${d.color.sectionBgs.length ? ' · sections ' + d.color.sectionBgs.map((s) => s.color).slice(0, 6).join(' ') : ''}${d.color.button ? ' · button ' + d.color.button.bg : ''}`);
line(`  page            ${d.page.screens} screens · ${d.page.words} words · ${d.page.img} images · hero media ${d.heroMedia[0] ? Math.round(d.heroMedia[0].ratio * 100) + '% ' + d.heroMedia[0].type : 'none'}`);
line(`  headings        ${d.headingSummary.count} · longest ${d.headingSummary.maxLines} line(s) · median ${d.headingSummary.medianWords ?? '-'} words`);
line('');
const fails = merged.filter((f) => f.level === 'FAIL'), warns = merged.filter((f) => f.level === 'WARN'), notes = merged.filter((f) => f.level === 'NOTE');
if (!fails.length && !warns.length) line('FINDINGS  no breakage. Now judge the pictures.');
for (const [title, list] of [['FAIL — the page is broken, fix every one of these', fails], ['WARN — fix, or be able to defend', warns]]) {
  if (!list.length) continue;
  line(title);
  for (const f of list) {
    line(`  [${f.id}] @${f.width}px${f.alsoAt ? ' (+' + f.alsoAt.join(', ') + ')' : ''}  ${f.message}`);
    line(`      → ${f.fix}`);
  }
  line('');
}
if (notesHidden && notes.length) {
  line(`Style notes hidden: the lead reference decides the devices. Compare with: ${scriptCmd('compare.mjs')} <page> --ref ${refPath}`);
  line('');
} else if (notes.length) {
  line('Style notes — ignore if the references or the design system use this on purpose (not counted, never fails)');
  for (const f of notes) line(`  [${f.id}] @${f.width}px${f.alsoAt ? ' (+' + f.alsoAt.join(', ') + ')' : ''}  ${f.message}`);
  line('');
}
line('LOOK AT THE RENDER — open these with your image viewer / Read tool before saying anything about quality:');
const rel = (p) => relative(process.cwd(), p).split('\\').join('/');
for (const im of report.images) { line(`  ${(im.viewport + ' ' + im.width + 'px').padEnd(15)} ${rel(im.fold)}`); line(`  ${'full page'.padEnd(15)} ${rel(im.full)}`); for (const p of im.pages) line(`  ${''.padEnd(15)} ${rel(p)}`); for (const p of im.film || []) line(`  ${'scroll film'.padEnd(15)} ${rel(p)}  (6 frames a row, a third of a screen apart)`); }
line('');
line(`report: ${rel(join(outDir, 'report.json'))}`);
line(`RESULT: ${fails.length} FAIL, ${warns.length} WARN, ${notes.length} style notes` + (fails.length ? ' — not done.' : ' — the page is not broken. Passing is the floor: look at the screenshots.'));
process.exit(fails.length ? 1 : 0);
