// First-screen check for compare.mjs: measure the page's main picture and headline in the fold, compare with the agent's hero.json estimate.
// measureHero runs in the page (self-contained, serialised by page.eval).
export async function measureHero() {
  scrollTo(0, 0);
  const W = innerWidth, H = 900, skip = /^(SCRIPT|STYLE|LINK|NOSCRIPT|TEMPLATE|HTML|BODY|HEAD)$/;
  const vis = (el) => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
  const inFold = (r) => r.bottom > 0 && r.top < H && r.right > 0 && r.left < W;
  const clipArea = (r) => Math.max(0, Math.min(r.right, W) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, H) - Math.max(r.top, 0));
  let best = null;
  for (const e of document.querySelectorAll('*')) {
    if (skip.test(e.tagName) || !vis(e)) continue;
    const cs = getComputedStyle(e);
    const bg = cs.backgroundImage.replace(/url\([^)]*\)/g, 'U');
    const isPic = /^(IMG|VIDEO|CANVAS)$/.test(e.tagName) || (/url\(/.test(cs.backgroundImage) && !/gradient/.test(bg));
    if (!isPic) continue;
    const r = e.getBoundingClientRect(); if (!inFold(r) || r.width * r.height < 40 * 40) continue;
    const a = clipArea(r); if (!best || a > best.a) best = { e, r, a, cs };
  }
  let pic = null;
  if (best) {
    const { e, r, cs } = best, T = 2;
    const top = r.top <= T || r.top + scrollY <= T || r.top <= 120 ; // top counts as touched in the top 120px (below the nav) or above the document top
    const bleeds = [];
    if (top) bleeds.push('top');
    if (r.right >= W - T) bleeds.push('right');
    if (r.bottom >= H - T) bleeds.push('bottom');
    if (r.left <= T) bleeds.push('left');
    const beyond = r.top < -T || r.left < -T || r.right > W + T || r.bottom > H + T;
    let crop = false;
    if (e.tagName === 'IMG' && e.naturalWidth && /cover/.test(cs.objectFit)) crop = Math.abs((e.naturalWidth / e.naturalHeight) / (r.width / r.height) - 1) > 0.1;
    else if (e.tagName === 'VIDEO' && e.videoWidth && /cover/.test(cs.objectFit)) crop = Math.abs((e.videoWidth / e.videoHeight) / (r.width / r.height) - 1) > 0.1;
    pic = { element: e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/)[0] : ''), box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], bleeds, objectCut: beyond || crop };
  }
  // headline: the largest font-size text element in the fold (h1 wins ties and a 15% margin)
  let hl = null;
  for (const e of document.querySelectorAll('h1,h2,h3,h4,h5,h6,p,a,span,div,li,button,blockquote,figcaption')) {
    if (!vis(e)) continue;
    const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1) || /^H[1-6]$/.test(e.tagName);
    if (!own || !(e.textContent || '').trim()) continue;
    const r = e.getBoundingClientRect(); if (!inFold(r)) continue;
    const fs = parseFloat(getComputedStyle(e).fontSize); const score = fs * (e.tagName === 'H1' ? 1.15 : 1);
    if (!hl || score > hl.score) hl = { e, r, fs, score };
  }
  let head = null;
  if (hl) {
    const { e, fs } = hl, rg = document.createRange(); rg.selectNodeContents(e);
    const rects = [...rg.getClientRects()].filter((q) => q.width > 1 && q.height > 1);
    const tops = []; for (const q of rects.sort((a, b) => a.top - b.top)) { const mid = q.top + q.height / 2; if (!tops.some((t) => Math.abs(t - mid) < q.height * 0.4)) tops.push(mid); }
    const lh = parseFloat(getComputedStyle(e).lineHeight) || fs * 1.2;
    const lines = tops.length || Math.max(1, Math.round(e.getBoundingClientRect().height / lh));
    const x0 = Math.min(...rects.map((q) => q.left)), x1 = Math.max(...rects.map((q) => q.right));
    head = { element: e.tagName.toLowerCase() + (e.id ? '#' + e.id : ''), text: e.textContent.replace(/\s+/g, ' ').trim().slice(0, 40), fontSize: Math.round(fs), lines, widthPercent: rects.length ? Math.round((x1 - x0) / W * 100) : null };
  }
  return { pic, head };
}

// hero.json (or --hero file) fields all optional; returns {rows, gaps, line}
export function judgeHero(est, cover, m) {
  const pic = m.pic, head = m.head, rows = [];
  const row = (field, ref, page, verdict) => rows.push({ field, reference: ref ?? null, page: page ?? null, verdict });
  const has = (k) => est && est[k] !== undefined && est[k] !== null;
  let gaps = 0; const gap = (v) => { gaps++; return v; };
  row('pictureCover', has('pictureCover') ? est.pictureCover : null, cover,
    !has('pictureCover') ? 'no estimate' : Math.abs(cover - est.pictureCover) <= 15 ? 'ok' : gap(cover < est.pictureCover ? 'weaker than the reference' : 'heavier than the reference'));
  const pb = pic ? pic.bleeds : [];
  const miss = has('bleeds') ? est.bleeds.filter((b) => !pb.includes(b)) : [];
  row('bleeds', has('bleeds') ? est.bleeds : null, pb, !has('bleeds') ? 'no estimate' : miss.length ? gap('does not bleed off: ' + miss.join(', ')) : 'ok');
  row('headlineLines', has('headlineLines') ? est.headlineLines : null, head && head.lines,
    !has('headlineLines') ? 'no estimate' : !head ? 'no headline found' : head.lines > est.headlineLines + 1 ? gap('headline runs longer') : 'ok');
  row('headlineWidth', has('headlineWidth') ? est.headlineWidth : null, head && head.widthPercent,
    !has('headlineWidth') ? 'no estimate' : !head ? 'no headline found' : Math.abs(head.widthPercent - est.headlineWidth) <= 15 ? 'ok' : gap(head.widthPercent < est.headlineWidth ? 'headline narrower than the reference' : 'headline wider than the reference'));
  row('objectCut', has('objectCut') ? est.objectCut : null, pic ? pic.objectCut : null,
    !has('objectCut') ? 'no estimate' : !pic ? 'no picture found' : !!est.objectCut === pic.objectCut ? 'ok' : gap(est.objectCut ? 'object is not cut by the frame' : 'object is cut by the frame'));
  return { rows, gaps };
}
