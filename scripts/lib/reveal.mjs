// Make reveal-on-scroll content visible before a picture is taken. Measurements must run BEFORE this.
// REVEAL_CSS: transitions/animations off, common reveal hooks shown. revealAll(page) scrolls once through the
// page (fires IntersectionObservers), injects the CSS, waits for images and fonts; unreveal(page) removes the CSS again.
export const REVEAL_CSS = '*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}[data-reveal],[data-animate],[data-aos],[data-scroll],[data-in],.reveal,.fade-in,.fade-up,.is-hidden,.js-reveal,[class*="reveal"],[style*="opacity: 0"]:not([style*="opacity: 0."]),[style*="opacity:0"]:not([style*="opacity:0."]){opacity:1!important;transform:none!important;visibility:visible!important;clip-path:none!important}';
const ID = '__wfr_reveal';
export const INJECT = `(() => { if (!document.getElementById('${ID}')) { const s = document.createElement('style'); s.id = '${ID}'; s.textContent = ${JSON.stringify(REVEAL_CSS)}; (document.head || document.documentElement).appendChild(s); } return true; })()`;
export const REMOVE = `(() => { const s = document.getElementById('${ID}'); if (s) s.remove(); return true; })()`;
const WAIT = `(async () => { for (const i of document.images) { if (i.loading === 'lazy') i.loading = 'eager'; } await Promise.all([...document.images].map((i) => i.complete ? 0 : Promise.race([i.decode().catch(() => {}), new Promise((r) => setTimeout(r, 3000))]))); try { await document.fonts.ready; } catch {} await new Promise((r) => setTimeout(r, 150)); return true; })()`;
const SCROLL = `(async () => { const step = Math.max(400, innerHeight * 0.8), total = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight), y0 = scrollY; for (let y = 0; y < total; y += step) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 90)); } scrollTo(0, y0); return true; })()`;
export async function revealAll(page, { scroll = true } = {}) {
  if (scroll) await page.eval(SCROLL).catch(() => {});
  await page.eval(INJECT).catch(() => {});
  await page.eval(WAIT).catch(() => {});
}
export const unreveal = (page) => page.eval(REMOVE).catch(() => {});
// Photograph with the reveal CSS on, then take it off again so later measurements see the real page.
export async function shotRevealed(page, opts, { scroll = false } = {}) {
  await revealAll(page, { scroll });
  try { return await page.screenshot(opts); } finally { await unreveal(page); }
}

// A variant without <meta name="viewport"> renders at ~980px in a phone view: add the standard one before the 390 shot.
// Returns true when it had to inject it (caller prints a note).
export async function ensureViewport(page) {
  const added = await page.eval(`(() => { if (document.querySelector('meta[name="viewport"]')) return false; const m = document.createElement('meta'); m.name = 'viewport'; m.content = 'width=device-width, initial-scale=1'; (document.head || document.documentElement).appendChild(m); return true; })()`).catch(() => false);
  if (added) await new Promise((r) => setTimeout(r, 400));
  return added;
}
