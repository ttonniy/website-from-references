#!/usr/bin/env node
// website-from-references / states — do the interactive parts of a built page actually respond? (hover, focus, press, phone menu, forms)
//
//   node states.mjs <page.html> [--out .site-refs/states] [--max 24] [--valid]
//   --valid: also fills every form with plausible valid values (by type / name / placeholder), presses submit with navigation prevented and saves
//   form-success.jpg (form-success-2.jpg ...: the viewport with the form centred) so the success state can be judged; fields that stay invalid are listed.
//
// At 1440x900: collects visible interactive elements (a[href], button, input, select, textarea, summary, [role=button], [tabindex="0"]),
// dedupes by tag + class + computed style, keeps up to --max, and photographs each (element + 12px) in 4 states: default, hover (real CDP
// mouse move), focus-visible (Tab key event, then focus(), :focus-visible verified), active (mouse pressed, released elsewhere so nothing
// is clicked). Crops are compared pixel by pixel in the browser. 250 ms wait after every state; prefers-reduced-motion is not emulated.
// Reveal CSS is on (lib/reveal: transitions off, hidden reveals shown), so a state is read at its end value.
// At 390x844: tap targets (>=44x44 ok; >=24 with no other target within a 24px circle ok; inline links in text exempt), the nav toggle
// (aria-expanded / aria-controls / menu|burger|nav-toggle) is clicked and the viewport saved; something must become visible.
// Forms: inputs without label / aria-label (placeholder alone does not count), required fields, then the empty form is submitted
// (navigation blocked) and the form photographed. A browser's native validation bubble is NOT drawn in headless screenshots; it is detected
// through the 'invalid' event and reported as "native".
// Writes to --out: sheet.jpg (rows = elements, cols = states), menu-390.jpg, form-empty.jpg (form-empty-2.jpg ...), states.json.
// Prints FAIL / WARN lines. FAIL: no focus indicator on any element, nav toggle does nothing, unlabeled inputs.
// WARN: some elements without focus indicator, no hover change on links/buttons, small tap targets, no error state on empty submit.
// Exit 1 if any FAIL. Zero dependencies: headless Chrome (lib/cdp.mjs). Node 22+.
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Browser, sleep } from './lib/cdp.mjs';
import { resolveOut, scriptCmd } from './lib/paths.mjs';
import { revealAll } from './lib/reveal.mjs';

const args = process.argv.slice(2);
const flag = (name, def) => { const i = args.indexOf('--' + name); if (i === -1) return def; const v = args[i + 1]; args.splice(i, 2); return v; };
const outDir = resolveOut(flag('out', '.site-refs/states'));
const validStep = (() => { const i = args.indexOf('--valid'); if (i === -1) return false; args.splice(i, 1); return true; })();
const max = Math.max(1, Number(flag('max', 24)) || 24);
const file = args.find((a) => !a.startsWith('-'));
if (!file || args.includes('-h') || args.includes('--help')) {
  console.log(`usage: ${scriptCmd('states.mjs')} <page.html> [--out .site-refs/states] [--max 24] [--valid]`);
  process.exit(file ? 0 : 2);
}
const pagePath = resolve(file);
if (!existsSync(pagePath)) { console.error('page not found: ' + pagePath); process.exit(2); }
const url = pathToFileURL(pagePath).href;
mkdirSync(outDir, { recursive: true });

// helpers injected in front of every in-page function
const HELP = `
const SEL = 'a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [tabindex="0"]';
const urect = (f) => { let r = f.getBoundingClientRect(); if (r.width > 0 && r.height > 0) return r; let l = 1e9, t = 1e9, rt = -1e9, b = -1e9; for (const e of f.elements) { if (!vis(e)) continue; const q = e.getBoundingClientRect(); l = Math.min(l, q.left); t = Math.min(t, q.top); rt = Math.max(rt, q.right); b = Math.max(b, q.bottom); } return { left: l, top: t, width: rt - l, height: b - t }; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const vis = (e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); if(r.width<=2&&r.height<=2&&['absolute','fixed'].includes(s.position)&&s.overflow==='hidden'&&(s.clip!=='auto'||s.clipPath!=='none'))return false; return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.01 && r.width > 0 && r.height > 0; };
const text = (e) => ((e.getAttribute('aria-label') || e.innerText || e.value || e.getAttribute('placeholder') || e.getAttribute('title') || e.getAttribute('name') || '').replace(/\\s+/g, ' ').trim().slice(0, 40));
const desc = (e) => ({ tag: e.tagName.toLowerCase(), label: text(e), cls: (typeof e.className === 'string' ? e.className : '').trim().split(/\\s+/).filter(Boolean).slice(0, 3).join('.'), type: e.getAttribute('type') || '' });
const hit = (e) => { const r = e.getBoundingClientRect(); const x = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2)); const t = document.elementFromPoint(x, y); return !!t && (e.contains(t) || (t.closest('label') && t.closest('label').control === e)); };
const selOf = (t) => { if (!t) return 'nothing'; let s = t.tagName.toLowerCase(); if (t.id) s += '#' + t.id; const c = (typeof t.className === 'string' ? t.className : '').trim().split(/\\s+/).filter(Boolean).slice(0, 2).join('.'); if (c) s += '.' + c; return s; };
const inView = (e) => { const r = e.getBoundingClientRect(); return r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight && vis(e) && hit(e); };
`;
const NOSMOOTH = `(() => { const s = document.createElement('style'); s.textContent = '*{scroll-behavior:auto!important}'; (document.head || document.documentElement).appendChild(s); try { window.lenis?.destroy?.(); } catch {} return true; })()`;
const ev = (pg, fn, arg) => pg.eval(`(async function(){ ${HELP}\n return await (${fn.toString()})(${arg === undefined ? '' : JSON.stringify(arg)}); })()`);

// ---- in-page functions
function collect({ max }) {
  const seen = new Map(), out = [];
  const keyOf = (e) => { const s = getComputedStyle(e); return [e.tagName, e.getAttribute('type') || '', typeof e.className === 'string' ? e.className : '', s.color, s.backgroundColor, s.borderTopColor, s.borderTopWidth, s.borderRadius, s.fontSize, s.fontWeight, s.padding, s.textTransform, s.textDecorationLine].join('|'); };
  for (const e of document.querySelectorAll(SEL)) {
    if (e.disabled || !vis(e)) continue;
    const r = e.getBoundingClientRect(); if (r.right + scrollX <= 0 || r.bottom + scrollY <= 0) continue; // skip links parked off-canvas
    const k = keyOf(e);
    if (seen.has(k)) { seen.get(k).dupes++; continue; }
    const o = { ...desc(e), dupes: 0 }; seen.set(k, o); out.push({ e, o });
  }
  const kept = out.slice(0, max);
  kept.forEach(({ e, o }, i) => { e.setAttribute('data-wfr-st', String(i)); o.k = i; });
  return { items: kept.map((x) => x.o), unique: out.length, total: document.querySelectorAll(SEL).length };
}
async function prep(k) {
  const e = document.querySelector(`[data-wfr-st="${k}"]`);
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  e.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }); await frames(); await sleep(60);
  let r = e.getBoundingClientRect();
  if (Math.abs(r.top + r.height / 2 - innerHeight / 2) > 3 && r.bottom > 0 && r.top < innerHeight) { await frames(); r = e.getBoundingClientRect(); } // still settling (page end or late layout)
  // the point to hover: the centre, clamped into the viewport, verified with elementFromPoint (the element or a descendant must be hit)
  const cx = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), cy = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2));
  const t = document.elementFromPoint(cx, cy);
  const canHit = !!t && (e.contains(t) || (t.closest('label') && t.closest('label').control === e));
  let neutral = { x: 2, y: 2 };
  outer: for (let yy = 0.5; yy < 1; yy += 0.1) for (const xx of [0.99, 0.01, 0.5, 0.2, 0.8]) {
    const x = Math.round(innerWidth * xx), y = Math.round(innerHeight * yy), tt = document.elementFromPoint(x, y);
    if (tt && !tt.closest(SEL) && !(x > r.left - 40 && x < r.right + 40 && y > r.top - 40 && y < r.bottom + 40)) { neutral = { x, y }; break outer; }
  }
  return { cx, cy, docX: r.left + scrollX, docY: r.top + scrollY, w: r.width, h: r.height, canHit, coveredBy: canHit ? '' : selOf(t), neutral };
}
function focusIt(k) { const e = document.querySelector(`[data-wfr-st="${k}"]`); e.focus({ preventScroll: true }); return { focused: document.activeElement === e, fv: e.matches(':focus-visible'), outline: getComputedStyle(e).outlineStyle + ' ' + getComputedStyle(e).outlineWidth }; }
function blurAll() { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); return true; }
function guard() { // links and forms must not navigate while we press things
  if (window.__wfrGuard) return true; window.__wfrGuard = true;
  document.addEventListener('click', (ev) => { const a = ev.target.closest && ev.target.closest('a[href]'); if (a && !(a.getAttribute('href') || '').startsWith('#')) ev.preventDefault(); }, true);
  document.addEventListener('submit', (ev) => ev.preventDefault(), true);
  return true;
}

function tapAudit() {
  const els = [...document.querySelectorAll(SEL)].filter((e) => !e.disabled && inView0(e));
  function inView0(e) { const r = e.getBoundingClientRect(); return vis(e) && r.right > 0 && r.left < innerWidth; }
  const rects = els.map((e) => e.getBoundingClientRect());
  const res = [];
  els.forEach((e, i) => {
    const r = rects[i], s = getComputedStyle(e); const w = Math.round(r.width), h = Math.round(r.height);
    let status = 'ok';
    if (e.tagName === 'A' && s.display === 'inline') { const p = e.parentElement; const own = (e.innerText || '').length; if (p && (p.innerText || '').length > own + 12) status = 'exempt'; }
    if (status === 'ok' && (w < 44 || h < 44)) {
      if (w >= 24 && h >= 24) {
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2; let clash = false;
        rects.forEach((o, j) => { if (j === i || els[j].contains(e) || e.contains(els[j])) return; const dx = Math.max(o.left - cx, 0, cx - o.right), dy = Math.max(o.top - cy, 0, cy - o.bottom); if (Math.hypot(dx, dy) < 12) clash = true; });
        status = clash ? 'small' : 'spaced';
      } else status = 'small';
    }
    res.push({ ...desc(e), w, h, status });
  });
  return res;
}
function findToggle() {
  // Expanded accordions and schedule tabs are not navigation menus.
  const re = /menu|menü|меню|burger|nav(?:bar)?[-_]?toggle|toggle[-_]?nav/i;
  const cands = [...document.querySelectorAll('button, [role=button], a, summary, label, input[type=checkbox]')].filter(inView);
  const score = (e) => {
    const target = document.getElementById(e.getAttribute('aria-controls') || '');
    const nav = target?.matches('nav,[role=navigation],[role=menu]') || target?.querySelector('nav,[role=navigation]');
    const explicit = e.hasAttribute('data-menu') || e.getAttribute('aria-haspopup') === 'menu';
    const name = [e.className, e.id, e.getAttribute('aria-label'), e.getAttribute('name'), (e.innerText || '').slice(0,40)].join(' ');
    if (e.tagName === 'A' && e.getAttribute('href') && !e.getAttribute('href').startsWith('#') && !nav) return 0;
    if (!explicit && !nav && !re.test(name)) return 0;
    return 2 + (nav ? 4 : 0) + (explicit ? 2 : 0) + (e.hasAttribute('aria-expanded') ? 1 : 0);
  };
  const best = cands.map((e) => ({ e, s: score(e) })).filter((x) => x.s >= 2).sort((a, b) => b.s - a.s)[0];
  if (!best) { const nav = [...document.querySelectorAll('nav a, header a')].filter((a) => inView0(a)); function inView0(e) { return vis(e) && e.getBoundingClientRect().right > 0 && e.getBoundingClientRect().left < innerWidth; } return { found: false, navLinksVisible: nav.length }; }
  best.e.setAttribute('data-wfr-toggle', '1'); best.e.scrollIntoView({ block: 'nearest' });
  const r = best.e.getBoundingClientRect();
  return { found: true, ...desc(best.e), cx: r.left + r.width / 2, cy: r.top + r.height / 2, expanded: best.e.getAttribute('aria-expanded') };
}
function snapVisible() {
  const t = document.querySelector('[data-wfr-toggle]');
  const els = [...document.querySelectorAll('a[href], button, input:not([type=hidden]), summary, [role=button], [role=menuitem], nav li, nav a')];
  const ids = [];
  els.forEach((e, i) => { if (e === t || (t && t.contains(e))) return; if (inView(e)) ids.push(i); });
  const names = ids.map((i) => text(els[i])).filter(Boolean);
  return { ids, names, expanded: t ? t.getAttribute('aria-expanded') : null, bodyOverflow: getComputedStyle(document.body).overflow, htmlOverflow: getComputedStyle(document.documentElement).overflow, bodyClass: document.body.className, docH: document.documentElement.scrollHeight };
}
function formAudit() {
  const NOT = /^(hidden|submit|button|image|reset)$/i;
  const fields = [...document.querySelectorAll('input, select, textarea')].filter((e) => !NOT.test(e.type) && !e.disabled && vis(e) || (e.type === 'checkbox' || e.type === 'radio') && e.labels && e.labels.length && !e.disabled);
  const named = (e) => {
    if (e.labels && [...e.labels].some((l) => (l.innerText || l.textContent || '').trim())) return 'label';
    if ((e.getAttribute('aria-label') || '').trim()) return 'aria-label';
    const lb = e.getAttribute('aria-labelledby'); if (lb && lb.split(/\s+/).some((id) => (document.getElementById(id)?.textContent || '').trim())) return 'aria-labelledby';
    if ((e.getAttribute('title') || '').trim()) return 'title';
    return e.getAttribute('placeholder') ? 'placeholder only' : 'none';
  };
  const rows = fields.map((e) => { const n = named(e); return { ...desc(e), form: e.form ? [...document.forms].indexOf(e.form) : -1, named: n, labelled: n !== 'none' && n !== 'placeholder only', required: e.required || e.getAttribute('aria-required') === 'true' }; });
  const forms = [...document.forms].map((f, i) => ({ idx: i, id: f.id || '', action: f.getAttribute('action') || '', novalidate: f.noValidate, fields: rows.filter((r) => r.form === i).length, required: rows.filter((r) => r.form === i && r.required).length, visible: vis(f) }));
  return { rows, forms };
}
function formPrep(i) {
  const f = document.forms[i]; const fe = [...f.elements].find((e) => vis(e)) || f; fe.scrollIntoView({ block: 'center' });
  const errSel = '[aria-invalid="true"], [role=alert], [class*="error" i], [class*="invalid" i], [class*="danger" i]';
  const snap = () => ({ text: (f.innerText || '').replace(/\s+/g, ' '), err: [...f.querySelectorAll(errSel)].filter(vis).length, styles: [...f.querySelectorAll('input, select, textarea')].map((e) => { const s = getComputedStyle(e); return s.borderTopColor + s.backgroundColor + s.color; }).join('|') });
  window.__wfrBefore = snap(); window.__wfrInvalid = 0; window.__wfrSubmit = 0;
  f.addEventListener('invalid', () => { window.__wfrInvalid++; }, true);
  f.addEventListener('submit', () => { window.__wfrSubmit++; }, true);
  const btn = f.querySelector('button[type=submit], input[type=submit], button:not([type])') || null;
  let c = null; if (btn && vis(btn)) { btn.scrollIntoView({ block: 'center' }); const r = btn.getBoundingClientRect(); c = { x: r.left + r.width / 2, y: r.top + r.height / 2, label: text(btn) }; }
  const r = urect(f);
  return { btn: c, rect: { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height } };
}
function formAfter(i) {
  const f = document.forms[i]; const b = window.__wfrBefore;
  const errSel = '[aria-invalid="true"], [role=alert], [class*="error" i], [class*="invalid" i], [class*="danger" i]';
  const a = { text: (f.innerText || '').replace(/\s+/g, ' '), err: [...f.querySelectorAll(errSel)].filter(vis).length, styles: [...f.querySelectorAll('input, select, textarea')].map((e) => { const s = getComputedStyle(e); return s.borderTopColor + s.backgroundColor + s.color; }).join('|') };
  const r = urect(f);
  return { native: window.__wfrInvalid > 0 || (window.__wfrSubmit === 0 && !f.noValidate && !f.checkValidity()), nativeCount: window.__wfrInvalid, submitFired: window.__wfrSubmit > 0, textChanged: a.text !== b.text, newErrorEls: Math.max(0, a.err - b.err), styleChanged: a.styles !== b.styles, newText: a.text.length > b.text.length ? a.text.replace(b.text, '').slice(0, 120) : '', rect: { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height } };
}

// Fills a form with plausible valid values. Returns what it did and which fields are still invalid.
function fillValid(i) {
  const f = document.forms[i]; const filled = [], skipped = [];
  const setv = (e, v) => { const proto = e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : e.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype; const d = Object.getOwnPropertyDescriptor(proto, 'value'); d && d.set ? d.set.call(e, v) : (e.value = v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
  const iso = (n) => { const d = new Date(Date.now() + n * 864e5); return d.toISOString().slice(0, 10); };
  const radios = new Set();
  for (const e of f.elements) {
    if (e.disabled || e.readOnly || /^(hidden|submit|button|image|reset|file)$/i.test(e.type) || e.tagName === 'FIELDSET' || e.tagName === 'BUTTON' || e.tagName === 'OBJECT') continue;
    const hint = ((e.name || '') + ' ' + (e.id || '') + ' ' + (e.getAttribute('placeholder') || '') + ' ' + (e.getAttribute('aria-label') || '') + ' ' + ((e.labels && e.labels[0] && e.labels[0].innerText) || '')).toLowerCase();
    const t = (e.type || '').toLowerCase(); let v = null;
    if (e.tagName === 'SELECT') { const o = [...e.options].find((x) => x.value && !x.disabled && !/^(выбер|select|choose|--)/i.test(x.text.trim())) || [...e.options].find((x) => x.value && !x.disabled); if (o) { setv(e, o.value); filled.push(`select ${e.name || e.id}: ${o.text.trim().slice(0, 30)}`); } else skipped.push('select ' + (e.name || e.id)); continue; }
    if (t === 'checkbox') { if (!e.checked && (e.required || /agree|consent|соглас|privacy|политик/.test(hint))) { e.click(); filled.push('checkbox ' + (e.name || e.id)); } continue; }
    if (t === 'radio') { if (!radios.has(e.name)) { radios.add(e.name); const g = [...f.querySelectorAll(`input[type=radio][name="${e.name}"]`)]; if (!g.some((x) => x.checked)) { g[0].click(); filled.push('radio ' + e.name); } } continue; }
    if (t === 'email' || /e-?mail|почт/.test(hint)) v = 'anna.test@example.com';
    else if (t === 'tel' || /phone|tel\b|телефон|whatsapp/.test(hint)) v = '+7 900 123-45-67';
    else if (t === 'url') v = 'https://example.com';
    else if (t === 'number' || t === 'range') { const mn = e.min !== '' ? +e.min : null, mx = e.max !== '' ? +e.max : null; v = String(mn !== null ? Math.max(mn, Math.min(mx ?? mn + 2, mn + 1)) : (mx !== null ? Math.min(mx, 2) : 2)); }
    else if (t === 'date') v = iso(14);
    else if (t === 'datetime-local') v = iso(14) + 'T10:00';
    else if (t === 'time') v = '10:00';
    else if (t === 'month') v = iso(40).slice(0, 7);
    else if (t === 'week') v = '2030-W10';
    else if (t === 'password') v = 'Test-pass-12345';
    else if (/date|дата|когда|день|\d{1,2}[./]\d{1,2}/.test(hint)) v = e.pattern ? iso(14).split('-').reverse().slice(0, 2).join('.') : (/\d{1,2}\.\d{1,2}/.test(hint) ? '20.12' : iso(14));
    else if (/name|имя|фио|как вас/.test(hint)) v = 'Анна';
    else if (/zip|index|индекс/.test(hint)) v = '123456';
    else if (e.tagName === 'TEXTAREA') v = 'Тестовое сообщение, пожалуйста, не обращайте внимания.';
    else v = 'Тест';
    if (e.maxLength > 0 && v.length > e.maxLength) v = v.slice(0, e.maxLength);
    if (e.minLength > 0 && v.length < e.minLength) v = v.padEnd(e.minLength, 'x');
    setv(e, v); filled.push(`${t || e.tagName.toLowerCase()} ${e.name || e.id || ''}: ${v.slice(0, 24)}`);
  }
  const bad = [...f.elements].filter((e) => e.willValidate && !e.checkValidity()).map((e) => `${e.tagName.toLowerCase()}${e.type ? '[' + e.type + ']' : ''} ${e.name || e.id || ''} (${e.validationMessage.slice(0, 50)})${e.pattern ? ' pattern=' + e.pattern : ''}`);
  const btn = f.querySelector('button[type=submit], input[type=submit], button:not([type])') || null;
  let c = null; if (btn && vis(btn)) { btn.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = btn.getBoundingClientRect(); c = { x: r.left + r.width / 2, y: r.top + r.height / 2, label: text(btn) }; } else f.scrollIntoView({ block: 'center', behavior: 'instant' });
  window.__wfrSubmits = 0; f.addEventListener('submit', () => { window.__wfrSubmits++; }, true);
  return { filled, skipped, stillInvalid: bad, btn: c };
}

// ---- diff + sheet (runs in a blank page)
async function sheetInPage(S) {
  const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const px = (img) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); return x.getImageData(0, 0, img.width, img.height).data; };
  // Screenshots are lossless PNGs. Also notice low-contrast changes covering a whole control.
  const diff = (a,b) => {
    let n=0, subtle=0;
    for(let i=0;i<a.length;i+=4){
      const delta=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));
      if(delta>12)n++;
      if(delta>=5)subtle++;
    }
    return subtle>=Math.max(32,a.length/40)?subtle:n;
  };
  const rows = [];
  for (const r of S.rows) {
    const imgs = await Promise.all(r.shots.map(load)); const d = imgs.map(px);
    const area = imgs[0].width * imgs[0].height;
    rows.push({ imgs, diffs: { hover: diff(d[0], d[1]), focus: diff(d[0], d[2]), active: diff(d[1], d[3]) }, area });
  }
  const LABW = 330, CW = 400, CH = 170, PAD = 20, ROWH = CH + 46, HEAD = 60;
  const W = LABW + 4 * CW + 5 * PAD, H = HEAD + S.rows.length * ROWH + PAD;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.textBaseline = 'alphabetic';
  const names = ['default', 'hover', 'focus-visible', 'active (pressed)'];
  x.fillStyle = '#111'; x.font = '600 24px Helvetica, Arial, sans-serif';
  names.forEach((n, i) => x.fillText(n, LABW + PAD + i * (CW + PAD), 38));
  const trunc = (t, w) => { let s = t; while (x.measureText(s).width > w && s.length > 3) s = s.slice(0, -2); return s === t ? t : s + '...'; };
  S.rows.forEach((r, ri) => {
    const y0 = HEAD + ri * ROWH, R = rows[ri];
    x.fillStyle = '#f4f4f4'; if (ri % 2 === 0) x.fillRect(0, y0 - 6, W, ROWH);
    x.fillStyle = '#111'; x.font = '600 20px Helvetica, Arial, sans-serif'; x.fillText(trunc(`${ri + 1}  ${r.tag}${r.type ? '[' + r.type + ']' : ''}${r.dupes ? '  x' + (r.dupes + 1) : ''}`, LABW - 10), PAD, y0 + 26);
    x.font = '17px Helvetica, Arial, sans-serif'; x.fillStyle = '#333'; x.fillText(trunc('"' + r.label + '"', LABW - 10), PAD, y0 + 52); x.fillStyle = '#777'; x.fillText(trunc('.' + r.cls, LABW - 10), PAD, y0 + 76);
    if (r.covered) { x.fillStyle = '#b00'; x.fillText(trunc('covered by ' + (r.coveredBy || '?') + ': not tested', LABW - 10), PAD, y0 + 100); }
    const img0 = R.imgs[0], sc = Math.min(2, (CW - 8) / img0.width, (CH - 8) / img0.height);
    const cvr = r.covered ? 'covered by ' + (r.coveredBy || '?') : null;
    const info = r.covered ? [`${img0.width}x${img0.height}`, cvr, 'not tested', cvr] : [`${img0.width}x${img0.height}`, R.diffs.hover >= 3 ? `changed ${R.diffs.hover}px` : 'NO CHANGE', R.diffs.focus >= 3 ? `changed ${R.diffs.focus}px` : 'NO CHANGE', R.diffs.active >= 3 ? `changed ${R.diffs.active}px` : 'NO CHANGE'];
    R.imgs.forEach((img, i) => {
      const cx = LABW + PAD + i * (CW + PAD), w = img.width * sc, h = img.height * sc;
      x.imageSmoothingEnabled = sc < 1; x.drawImage(img, cx + 4, y0 + 4, w, h);
      x.strokeStyle = '#ccc'; x.lineWidth = 1; x.strokeRect(cx + 3.5, y0 + 3.5, w + 1, h + 1);
      x.font = '16px Helvetica, Arial, sans-serif'; x.fillStyle = info[i] === 'NO CHANGE' || r.covered ? '#b00' : '#060'; x.fillText(info[i], cx + 4, y0 + CH + 22);
    });
  });
  return { diffs: rows.map((r) => ({ ...r.diffs, area: r.area })), sheet: c.toDataURL('image/jpeg', 0.88).split(',')[1] };
}

// ---- run
const findings = []; const add = (level, msg) => findings.push({ level, msg });
const report = { page: pagePath, viewport: { desktop: '1440x900', phone: '390x844' } };
const browser = await Browser.launch({ width: 1440, height: 900 });
let code = 0;
try {
  const ms = (pg) => pg.send('Emulation.setFocusEmulationEnabled', { enabled: true }).catch(() => {});
  const mouse = (pg, type, x, y, extra = {}) => pg.send('Input.dispatchMouseEvent', { type, x: Math.round(x), y: Math.round(y), ...extra });
  // A beyond-viewport capture can move the scroll position and drop :hover on tall pages (seen from ~5000px down), so a clip that fits in the
  // current viewport is captured without it; only a clip that does not fit (forms, tall elements) uses captureBeyondViewport.
  const shot = async (pg, clip, format = 'png') => {
    const vp = pg.viewport || { height: 900 }; const sy = await pg.eval('window.scrollY').catch(() => 0);
    const fits = clip.y >= sy && clip.y + clip.height <= sy + vp.height;
    return (await pg.send('Page.captureScreenshot', { format, ...(format === 'jpeg' ? { quality: 85 } : {}), captureBeyondViewport: !fits, clip: { ...clip, scale: 1 } }, 45000)).data;
  };

  // 1. desktop states
  const d = await browser.newPage({ width: 1440, height: 900 });
  await ms(d); await d.goto(url, { settleMs: 1200 });
  await d.eval(NOSMOOTH).catch(() => {}); await revealAll(d); await ev(d, guard);
  const desktopNav = await ev(d, () => [...document.querySelectorAll('header a[href], nav a[href], [role=navigation] a[href]')].filter(vis).length);
  const c = await ev(d, collect, { max });
  report.found = { total: c.total, unique: c.unique, kept: c.items.length };
  const rows = [];
  for (const it of c.items) {
    const p = await ev(d, prep, it.k);
    const clip = { x: Math.max(0, p.docX - 12), y: Math.max(0, p.docY - 12), width: Math.min(1440, Math.ceil(p.w + 24)), height: Math.min(700, Math.ceil(p.h + 24)) };
    const shots = [];
    await mouse(d, 'mouseMoved', p.neutral.x, p.neutral.y); await sleep(250); shots.push(await shot(d, clip));
    let fv = { focused: false, fv: false, outline: '' };
    if (p.canHit) { const q = await ev(d, prep, it.k); await mouse(d, 'mouseMoved', q.cx, q.cy); await sleep(250); shots.push(await shot(d, clip)); await mouse(d, 'mouseMoved', p.neutral.x, p.neutral.y); await sleep(120); } else shots.push(shots[0]);
    await d.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9 });
    await d.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9 });
    fv = await ev(d, focusIt, it.k); await sleep(250); shots.push(await shot(d, clip)); await ev(d, blurAll); await sleep(120);
    if (p.canHit) {
      const q2 = await ev(d, prep, it.k); // the page can move under a screenshot or a Tab press: re-centre, re-aim
      await mouse(d, 'mouseMoved', q2.cx, q2.cy); await sleep(120);
      await mouse(d, 'mousePressed', q2.cx, q2.cy, { button: 'left', buttons: 1, clickCount: 1 }); await sleep(250); shots.push(await shot(d, clip));
      await mouse(d, 'mouseMoved', p.neutral.x, p.neutral.y, { buttons: 1 }); await mouse(d, 'mouseReleased', p.neutral.x, p.neutral.y, { button: 'left', buttons: 0, clickCount: 1 }); await sleep(120);
    } else shots.push(shots[1]);
    // a pressed <select> / date input opens a native popup that swallows later mouse events: close it
    await d.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 }).catch(() => {});
    await d.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 }).catch(() => {});
    await ev(d, blurAll);
    rows.push({ ...it, covered: !p.canHit, coveredBy: p.coveredBy, w: Math.round(p.w), h: Math.round(p.h), focusVisibleMatches: fv.fv, outline: fv.outline, shots: shots.map((s) => 'data:image/png;base64,' + s) });
  }
  await d.close();

  const sp = await browser.newPage({ width: 800, height: 600 });
  await sp.goto('about:blank', { settleMs: 50 });
  const sh = await sp.eval(sheetInPage, { rows: rows.map((r) => ({ tag: r.tag, type: r.type, label: r.label, cls: r.cls, dupes: r.dupes, covered: r.covered, coveredBy: r.coveredBy, shots: r.shots })) });
  await sp.close();
  writeFileSync(join(outDir, 'sheet.jpg'), Buffer.from(sh.sheet, 'base64'));
  const T = 3;
  const els = rows.map((r, i) => ({ n: i + 1, tag: r.tag, type: r.type, label: r.label, cls: r.cls, dupes: r.dupes, size: r.w + 'x' + r.h, covered: r.covered, coveredBy: r.coveredBy, hoverChanges: !r.covered && sh.diffs[i].hover >= T, focusVisible: sh.diffs[i].focus >= T, focusVisibleMatches: r.focusVisibleMatches, activeChanges: !r.covered && sh.diffs[i].active >= T, diffPx: { hover: sh.diffs[i].hover, focus: sh.diffs[i].focus, active: sh.diffs[i].active } }));
  report.elements = els;
  const name = (e) => `${e.tag}${e.type ? '[' + e.type + ']' : ''} "${e.label}"`;
  const linkBtn = els.filter((e) => /^(a|button|summary)$/.test(e.tag) && !e.covered);
  const noFocus = els.filter((e) => !e.focusVisible);
  if (els.length && noFocus.length === els.length) add('FAIL', `no focus indicator on any of ${els.length} elements (add a :focus-visible style)`);
  else if (noFocus.length) add('WARN', `${noFocus.length}/${els.length} elements show no focus indicator: ${noFocus.slice(0, 6).map(name).join('; ')}`);
  const noHover = linkBtn.filter((e) => !e.hoverChanges);
  if (noHover.length) add('WARN', `no hover change on ${noHover.length}/${linkBtn.length} links/buttons: ${noHover.slice(0, 6).map(name).join('; ')}`);
  const noActive = linkBtn.filter((e) => /^button$/.test(e.tag) && !e.activeChanges);
  if (noActive.length) report.noActiveChange = noActive.map(name);
  const cov = els.filter((e) => e.covered); if (cov.length) add('WARN', `${cov.length} elements are covered by something else at their centre (hover and press not tested): ${cov.slice(0, 4).map((e) => name(e) + ' covered by ' + e.coveredBy).join('; ')}`);

  // 2. forms (fresh page, desktop)
  const f = await browser.newPage({ width: 1440, height: 900 });
  await ms(f); await f.goto(url, { settleMs: 1200 });
  await f.eval(NOSMOOTH).catch(() => {}); await revealAll(f); await ev(f, guard);
  const fa = await ev(f, formAudit);
  const unl = fa.rows.filter((r) => !r.labelled);
  report.inputs = { total: fa.rows.length, unlabelled: unl.map((r) => ({ tag: r.tag, type: r.type, label: r.label, named: r.named })), required: fa.rows.filter((r) => r.required).length };
  if (unl.length) add('FAIL', `${unl.length}/${fa.rows.length} inputs have no label or aria-label: ${unl.slice(0, 6).map((r) => `${r.tag}${r.type ? '[' + r.type + ']' : ''} "${r.label}"${r.named === 'placeholder only' ? ' (placeholder only)' : ''}`).join('; ')}`);
  report.forms = [];
  const testable = fa.forms.filter((x) => x.fields > 0).slice(0, 3);
  for (let n = 0; n < testable.length; n++) {
    const fm = testable[n], fp = await f.eval(`(async function(){ ${HELP}\n return (${formPrep.toString()})(${fm.idx}); })()`);
    if (fp.btn) { await mouse(f, 'mouseMoved', fp.btn.x, fp.btn.y); await mouse(f, 'mousePressed', fp.btn.x, fp.btn.y, { button: 'left', buttons: 1, clickCount: 1 }); await mouse(f, 'mouseReleased', fp.btn.x, fp.btn.y, { button: 'left', buttons: 0, clickCount: 1 }); }
    else await f.eval(`document.forms[${fm.idx}].requestSubmit ? document.forms[${fm.idx}].requestSubmit() : 0`).catch(() => {});
    await sleep(500);
    const after = await f.eval(`(async function(){ ${HELP}\n return (${formAfter.toString()})(${fm.idx}); })()`);
    const r = after.rect, clip = { x: Math.max(0, r.x - 16), y: Math.max(0, r.y - 16), width: Math.min(1440, Math.ceil(r.w + 32)), height: Math.min(1400, Math.ceil(r.h + 32)) };
    const fname = n === 0 ? 'form-empty.jpg' : `form-empty-${n + 1}.jpg`;
    writeFileSync(join(outDir, fname), Buffer.from(await shot(f, clip, 'jpeg'), 'base64'));
    const custom = after.textChanged || after.newErrorEls > 0 || after.styleChanged;
    const errorState = after.native || custom;
    report.forms.push({ ...fm, submitButton: fp.btn ? fp.btn.label : null, native: after.native, submitFired: after.submitFired, customError: custom, newText: after.newText, screenshot: join(outDir, fname) });
    const id = fm.id ? '#' + fm.id : 'form ' + (fm.idx + 1);
    if (!errorState) add('WARN', `${id}: empty submit shows no error state (no validation event, no new text, no style change)${after.submitFired ? '; the submit went through empty' : ''}`);
    else if (after.native && !custom) report.forms[report.forms.length - 1].note = 'native browser validation only (bubble not drawn in headless)';
  }
  await f.close();

  // 2b. --valid: valid values, submit, success state
  if (validStep) for (let n = 0; n < testable.length; n++) {
    const fm = testable[n]; const v = await browser.newPage({ width: 1440, height: 900 });
    try {
      await ms(v); await v.goto(url, { settleMs: 1200 }); await v.eval(NOSMOOTH).catch(() => {}); await revealAll(v); await ev(v, guard);
      const fr = await ev(v, fillValid, fm.idx); await sleep(300);
      if (fr.btn) { await mouse(v, 'mouseMoved', fr.btn.x, fr.btn.y); await mouse(v, 'mousePressed', fr.btn.x, fr.btn.y, { button: 'left', buttons: 1, clickCount: 1 }); await mouse(v, 'mouseReleased', fr.btn.x, fr.btn.y, { button: 'left', buttons: 0, clickCount: 1 }); }
      else await v.eval(`document.forms[${fm.idx}].requestSubmit ? document.forms[${fm.idx}].requestSubmit() : 0`).catch(() => {});
      await sleep(1000);
      const info = await v.eval(`(() => ({ submits: window.__wfrSubmits || 0, scrollY: Math.round(scrollY) }))()`).catch(() => ({}));
      const fname = n === 0 ? 'form-success.jpg' : `form-success-${n + 1}.jpg`;
      await v.eval(`(() => { const f = document.forms[${fm.idx}]; const r = f.getBoundingClientRect(); if (r.height > 0 && (r.bottom < 0 || r.top > innerHeight)) f.scrollIntoView({ block: 'center', behavior: 'instant' }); return true; })()`).catch(() => {});
      writeFileSync(join(outDir, fname), Buffer.from((await v.send('Page.captureScreenshot', { format: 'jpeg', quality: 85 }, 45000)).data, 'base64'));
      const rec = { filled: fr.filled.length, stillInvalid: fr.stillInvalid, submitFired: info.submits > 0, screenshot: join(outDir, fname) };
      const rf = report.forms.find((x) => x.idx === fm.idx); if (rf) rf.valid = rec; else report.forms.push({ ...fm, valid: rec });
      const id = fm.id ? '#' + fm.id : 'form ' + (fm.idx + 1);
      if (fr.stillInvalid.length) add('WARN', `${id}: after filling, ${fr.stillInvalid.length} field(s) still invalid: ${fr.stillInvalid.slice(0, 4).join('; ')} (fill by hand to judge the success state)`);
      else if (!rec.submitFired) add('WARN', `${id}: valid form, but no submit event fired on pressing the button (${fr.btn ? 'button "' + fr.btn.label + '"' : 'no visible submit button'}); ${fname} shows what happened`);
      console.log(`valid ${id}: ${fr.filled.length} fields filled, submit ${rec.submitFired ? 'fired' : 'NOT fired'}, ${fr.stillInvalid.length} invalid left -> ${fname}`);
    } catch (e) { add('WARN', `form ${fm.idx + 1}: --valid step failed: ${String(e.message || e).slice(0, 100)}`); }
    finally { await v.close(); }
  }

  // 3. phone
  const p = await browser.newPage({ width: 390, height: 844, mobile: true });
  await ms(p); await p.goto(url, { settleMs: 1200 });
  await p.eval(NOSMOOTH).catch(() => {}); await revealAll(p); await ev(p, guard);
  const tap = await ev(p, tapAudit);
  const small = tap.filter((t) => t.status === 'small');
  const groups = new Map();
  for (const t of small) { const k = `${t.tag}${t.type ? '[' + t.type + ']' : ''}.${t.cls}`; const g = groups.get(k) || { k, n: 0, w: t.w, h: t.h, label: t.label }; g.n++; groups.set(k, g); }
  report.tapTargets = { checked: tap.length, ok: tap.filter((t) => t.status === 'ok').length, spaced24: tap.filter((t) => t.status === 'spaced').length, exemptInline: tap.filter((t) => t.status === 'exempt').length, small: small.length, smallGroups: [...groups.values()] };
  if (small.length) add('WARN', `${small.length}/${tap.length} tap targets under 44px (and under 24px or crowded) at 390: ${[...groups.values()].slice(0, 5).map((g) => `${g.k} ${g.w}x${g.h} x${g.n} "${g.label}"`).join('; ')}`);
  await p.eval('window.scrollTo(0,0)');
  const tg = await ev(p, findToggle);
  report.navToggle = { ...tg };
  if (!tg.found) {
    if (tg.navLinksVisible > 0) report.navToggle.note = `no toggle found; ${tg.navLinksVisible} nav links are visible at 390`;
    else if (desktopNav > 0) add('FAIL', 'desktop navigation is missing at 390 and no menu toggle is visible');
    else report.navToggle.note = 'no navigation links on either layout; verify the primary task directly';
  } else {
    const before = await ev(p, snapVisible);
    await mouse(p, 'mouseMoved', tg.cx, tg.cy); await mouse(p, 'mousePressed', tg.cx, tg.cy, { button: 'left', buttons: 1, clickCount: 1 }); await mouse(p, 'mouseReleased', tg.cx, tg.cy, { button: 'left', buttons: 0, clickCount: 1 });
    await sleep(600);
    const after = await ev(p, snapVisible);
    const sy = Math.round(await p.eval('window.scrollY'));
    writeFileSync(join(outDir, 'menu-390.jpg'), Buffer.from(await shot(p, { x: 0, y: sy, width: 390, height: 844 }, 'jpeg'), 'base64'));
    const newly = after.ids.filter((i) => !before.ids.includes(i)).length, lost = before.ids.filter((i) => !after.ids.includes(i)).length;
    const changed = newly > 0 || after.expanded !== before.expanded;
    report.navToggle = { ...report.navToggle, before: before.ids.length, after: after.ids.length, newlyVisible: newly, hidden: lost, expandedBefore: before.expanded, expandedAfter: after.expanded, shown: after.names.slice(0, 10), screenshot: join(outDir, 'menu-390.jpg') };
    if (sy > 100 && tg.tag === 'a') { const hr = await p.eval(`document.querySelector('[data-wfr-toggle]').getAttribute('href') || ''`); add('WARN', `nav toggle ${tg.tag} "${tg.label}" (.${tg.cls}) is an anchor that only scrolls the page by ${sy}px${hr ? ' (to ' + hr + ')' : ''}; no menu panel opens at 390 (menu-390.jpg shows where it lands)`); report.navToggle.jumpOnly = true; }
    else if (!(newly > 0)) add('FAIL', `nav toggle ${tg.tag} "${tg.label}" (.${tg.cls}) did nothing visible: ${before.ids.length} -> ${after.ids.length} visible items${changed ? ' (only aria-expanded changed)' : ''}`);
    else if (tap.length) { /* extra tap check on opened menu */
      const t2 = await ev(p, tapAudit); const s2 = t2.filter((t) => t.status === 'small' && !tap.some((o) => o.label === t.label && o.cls === t.cls && o.w === t.w));
      report.tapTargets.smallInOpenMenu = s2.length;
      if (s2.length) add('WARN', `${s2.length} more small tap targets in the opened menu: ${s2.slice(0, 4).map((t) => `${t.tag} "${t.label}" ${t.w}x${t.h}`).join('; ')}`);
    }
  }
  await p.close();

  report.findings = findings;
  writeFileSync(join(outDir, 'states.json'), JSON.stringify(report, null, 2));

  // ---- print
  const pad = (s, n) => String(s).padEnd(n);
  console.log(`interactive: ${c.total} found, ${c.unique} distinct styles, ${els.length} checked  (${pad('', 0)}rows of sheet.jpg)`);
  console.log(pad('#', 3) + pad('element', 38) + pad('hover', 8) + pad('focus', 8) + pad('active', 8) + 'size');
  for (const e of els) console.log(pad(e.n, 3) + pad(name(e).slice(0, 36), 38) + pad(e.covered ? 'covered' : e.hoverChanges ? 'yes' : 'NO', 8) + pad(e.focusVisible ? 'yes' : 'NO', 8) + pad(e.covered ? 'cover' : e.activeChanges ? 'yes' : 'no', 8) + e.size);
  console.log(`inputs: ${fa.rows.length}, unlabelled ${unl.length}, required ${report.inputs.required}; forms tested ${report.forms.length}` + (report.forms.length ? ' (' + report.forms.map((x) => (x.customError ? 'error shown' : x.native ? 'native validation' : 'NO error state')).join(', ') + ')' : ''));
  console.log(`tap targets @390: ${tap.length} checked, ${report.tapTargets.ok} >=44, ${report.tapTargets.spaced24} 24+spaced, ${report.tapTargets.exemptInline} inline exempt, ${small.length} small`);
  console.log('nav toggle @390: ' + (tg.found ? `${tg.tag} "${tg.label}" -> ${report.navToggle.before} to ${report.navToggle.after} visible items` : report.navToggle.note || 'none'));
  if (!findings.length) console.log('no findings');
  for (const x of findings) console.log(`${x.level}: ${x.msg}`);
  console.log('files: ' + [join(outDir, 'sheet.jpg'), tg.found ? join(outDir, 'menu-390.jpg') : null, ...report.forms.map((x) => x.screenshot), ...report.forms.map((x) => x.valid && x.valid.screenshot), join(outDir, 'states.json')].filter(Boolean).join('\n       '));
  if (findings.some((x) => x.level === 'FAIL')) code = 1;
} catch (e) { console.error('states: ' + e.message); code = 2; } finally { await browser.close(); }
process.exit(code);
