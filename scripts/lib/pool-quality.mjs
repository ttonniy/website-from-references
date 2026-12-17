export function sourceKey(item){
 const name=String(item.source||'').match(/details\.so|motionsites|awwwards|one page love|siteinspire|saaspo|seesaw|a1 gallery|curated\.design|behance|dribbble|codrops|mindsparkle|designeer|readymag|the fwa|css design awards|hoverstat|recent\.design|minimal gallery|studio portfolio|cssda|fwa/i)?.[0].toLowerCase()||'';
 return name==='cssda'?'css design awards':name==='fwa'?'the fwa':name;
}
// Count each candidate once. Human review still decides relevance and confirms provenance.
export function checkPool(items, exclude = []) {
  const urls = new Set(), seen = new Set(), sources = new Set(), excluded = [];
  for (const x of items) {
    const s = x.source || '';
    const match=sourceKey(x);
    // Several details.so clips can document one design. Older pools have only a title.
    const site = x.siteName || (/details\.so clip/i.test(s) ? x.name.split(': ')[0] : x.name);
    const key = site.toLowerCase().replace(/^www\./, '').replace(/[^\p{L}\p{N}]+/gu, '') || x.input;
    let address;
    if (x.sitePage || x.url) {
      try {
        const u = new URL(x.sitePage || x.url);
        address = u.hostname.replace(/^www\./, '') + u.pathname.replace(/\/$/, '');
      } catch {}
    }
    const reason = exclude.includes(String(x.n)) ? 'visual reject'
      : /preloader only|proof needed|blocked/i.test(s) || !match ? 'unusable or missing source'
      : seen.has(key) || (address && urls.has(address)) ? 'duplicate' : '';
    if (reason) { excluded.push({ n: x.n, reason }); continue; }
    seen.add(key);
    if (address) urls.add(address);
    sources.add(match);
  }
  return { count: seen.size, sources: [...sources], excluded, ok: seen.size >= 15 && sources.size >= 3 };
}
