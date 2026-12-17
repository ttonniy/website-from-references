// The visual contract since v2. Both the plan validator and inspector read the same rows.
export function decisionRows(markdown) {
  const rows = [];
  markdown.split(/\r?\n/).forEach((line, i) => {
    if (!/^\s*-\s+S\d+\b/.test(line)) return;
    const [id, source, decision, phone, ...extra] = line.trim().slice(1).split('|').map(s => s.trim());
    const valid = /^S[1-5]$/.test(id) && !!source && !!decision && !!phone && !extra.length;
    rows.push({ id, source, decision, phone, valid, line: i + 1 });
  });
  return rows;
}

export function hasDecisions(design, brief) {
  if (design == null) return /^\s*(?:[-*]\s*)?\**signature(?: elements)?\s*:/im.test(brief);
  const rows = decisionRows(design);
  return rows.length === 5 && rows.every(r => r.valid) && new Set(rows.map(r => r.id)).size === 5;
}
