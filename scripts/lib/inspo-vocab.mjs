// Shared vocabulary for inspo.mjs: turns details.so descriptions and motionsites free-text categories into one set of
// section / industry / style tags, and expands a wanted tag into its synonyms for searching.

// details.so section vocabulary, multi-word phrases first so they win over their single words.
const SECTION_PHRASES = [
  ['social proof', 'social-proof'], ['page transition', 'page-transition'], ['section transition', 'section-transition'],
  ['contextual transition', 'contextual-transition'], ['case study', 'case-study'], ['cursor interaction', 'cursor-interaction'],
  ['scroll animations', 'scroll-animations'], ['card hover', 'hover-animations'], ['hover animations', 'hover-animations'],
  ['stacked scroll', 'stacked-scroll'], ['pinned scroll', 'pinned-scroll'], ['horizontal scroll', 'horizontal-scroll'],
  ['media showcase', 'media-showcase'], ['text showcase', 'text-showcase'], ['login sign up', 'login-sign-up'],
];
const SECTION_WORDS = new Set(['about', 'accordion', 'button', 'card', 'carousel', 'contact', 'content', 'cta', 'drawer', 'dropdown', 'faq', 'features',
  'footer', 'hero', 'list', 'logo', 'media', 'modal', 'navigation', 'newsletter', 'preloader', 'pricing', 'products', 'rows', 'services', 'stats',
  'steps', 'tabs', 'team', 'testimonial', 'timeline', 'video', 'morphing', 'parallax', 'blog', 'article', '404', 'legal', 'portfolio', 'fullscreen',
  '3d', 'dashboard', 'form', 'mobile', 'landing']);
// Words people or sites write that mean a vocabulary section.
const SECTION_ALIAS = { testimonials: 'testimonial', reviews: 'testimonial', price: 'pricing', prices: 'pricing', plans: 'pricing', process: 'steps', 'how-it-works': 'steps',
  nav: 'navigation', menu: 'navigation', header: 'navigation', service: 'services', feature: 'features', product: 'products', question: 'faq', questions: 'faq',
  'landing-page': 'landing', 'sign-up': 'login-sign-up', login: 'login-sign-up', work: 'portfolio', projects: 'portfolio', gallery: 'media-showcase', history: 'timeline' };

export function sectionTags(phrase) {
  let s = ' ' + String(phrase).toLowerCase().replace(/[^a-z0-9 -]+/g, ' ').replace(/-/g, ' ') + ' ';
  const out = [];
  for (const [p, tag] of SECTION_PHRASES) if (s.includes(' ' + p + ' ')) { out.push(tag); s = s.replace(' ' + p + ' ', ' '); }
  for (const w of s.split(/\s+/).filter(Boolean)) { const t = SECTION_ALIAS[w] || w; if (SECTION_WORDS.has(t) && !out.includes(t)) out.push(t); }
  return out;
}
export function normSection(raw) {
  const k = String(raw || '').toLowerCase().trim().replace(/[\s_]+/g, '-');
  return SECTION_ALIAS[k] || k;
}

// Free-text motionsites category (+ title) to shared industries. Several may apply.
const INDUSTRY_RULES = [
  ['food', /food|drink|restaurant|caf[eé]|coffee|beverage|bakery|burger|pizza|bar\b|tea\b|wine|snack|chocolate|cook|kitchen|candy/],
  ['fashion', /fashion|apparel|cloth|streetwear|jewel|sneaker|shoe|wear|beauty|cosmetic|perfume|watch|luxury brand/],
  ['ecommerce', /e-?commerce|store|shop|retail|product|marketplace/],
  ['saas', /saas|software|\btech\b|platform|startup|\bapp\b|b2b|devtool|developer|cloud|productivity/],
  ['ai', /\bai\b|artificial|robot|agent|\bllm\b|machine learning/],
  ['finance', /fintech|financ|bank|trading|invest|insurance|payment|wallet|wealth/],
  ['crypto', /crypto|web3|blockchain|nft|defi|bitcoin/],
  ['real-estate', /real[\s-]?estate|property|architect|interior|villa|apartment|home/],
  ['portfolio', /portfolio|personal|resume|\bcv\b|freelance/],
  ['agency', /agency|creative|studio|branding|marketing|design/],
  ['health', /health|wellness|fitness|medical|clinic|spa\b|yoga|gym|pharma|care\b|dental|therapy/],
  ['travel', /travel|hotel|hospitality|tour|resort|trip|vacation|airline|booking|villa/],
  ['auto-industry', /\bauto|\bcar\b|cars|vehicle|motor|automotive|industr|aerospace|space|drone|energy|construction|machin|manufactur|aviation|truck|ev\b/],
  ['education', /educat|course|school|learn|academy|bootcamp|university/],
  ['music', /music|audio|podcast|entertain|film|movie|\bgame|gaming|event|festival/],
  ['sports', /sport|football|basketball|athlet|racing/],
  ['3d', /\b3d\b|interactive|immersive|webgl|three/],
];
export function normIndustry(...texts) {
  const s = texts.filter(Boolean).join(' ').toLowerCase(); const out = [];
  for (const [tag, re] of INDUSTRY_RULES) if (re.test(s) && !out.includes(tag)) out.push(tag);
  if (out.includes('auto-industry')) out.push('industrial');
  return out;
}
// A wanted industry expands to every tag that means the same on either site.
const IND_GROUPS = [['hospitality', 'travel'], ['studio', 'agency'], ['industrial', 'auto-industry'], ['real-estate', 'architecture'], ['finance', 'crypto'],
  ['product-design', 'saas'], ['media', 'video'], ['health', 'wellness'], ['fashion', 'beauty'], ['food', 'restaurant']];
const IND_WORDS = { restaurant: 'food', cafe: 'food', coffee: 'food', beverage: 'food', hotel: 'hospitality', tourism: 'travel', bank: 'finance', fintech: 'finance',
  startup: 'saas', software: 'saas', car: 'auto-industry', cars: 'auto-industry', automotive: 'auto-industry', shop: 'ecommerce', store: 'ecommerce', 'e-commerce': 'ecommerce',
  wellness: 'health', fitness: 'health', medical: 'health', school: 'education', gallery: 'art', 'real estate': 'real-estate', realestate: 'real-estate', web3: 'crypto' };
export function expandIndustry(wanted) {
  const w = String(wanted).toLowerCase().trim().replace(/\s+/g, '-'); const base = IND_WORDS[w] || IND_WORDS[w.replace(/-/g, ' ')] || w;
  const set = new Set([base]);
  for (const g of IND_GROUPS) if (g.includes(base)) g.forEach((x) => set.add(x));
  return set;
}

// Style words found in the text of an item (title, description, raw category). Name -> trigger words.
export const STYLES = {
  minimal: /minimal|clean|simple|restrained|whitespace|white space|airy|quiet/, editorial: /editorial|magazine|serif|typograph|journal/,
  brutalist: /brutal|raw\b|harsh|stark/, playful: /playful|fun\b|whimsic|colou?rful|cheerful|cartoon|kids|quirky/,
  luxury: /luxur|premium|elegant|high-end|refined|sophisticated|upscale/, dark: /\bdark|black|night|noir|midnight/,
  retro: /retro|vintage|y2k|nostalg|pixel|90s|80s/, '3d': /\b3d\b|three\.?js|webgl|render/, experimental: /experiment|avant|abstract|unconventional|weird/,
  'image-led': /photograph|image-led|cinematic|full-?bleed|visual|imagery/, organic: /organic|natural|earth|botanic|plant|soft/,
  maximalist: /maximal|bold|vibrant|loud|neon/, warm: /warm|cozy|sunny|golden|cream|beige|terracotta/,
};
export const STYLE_SYN = { clean: 'minimal', simple: 'minimal', serif: 'editorial', bold: 'maximalist', cinematic: 'image-led', elegant: 'luxury', premium: 'luxury', fun: 'playful', colorful: 'playful', black: 'dark' };
export function styleTags(text) { const s = String(text).toLowerCase(); return Object.keys(STYLES).filter((k) => STYLES[k].test(s)); }
export const WORD_SYN = { process: ['steps', 'timeline', 'how it works'], pricing: ['plans', 'price'], timetable: ['schedule', 'timeline'], menu: ['navigation'], reviews: ['testimonial'], gallery: ['showcase', 'portfolio'] };

// A wanted section also matches these tags (weaker than the exact tag). Keys are the words people type, before aliasing.
const SECTION_SYN = {
  pricing: ['pricing', 'products'], plans: ['pricing', 'products'], price: ['pricing', 'products'], products: ['pricing', 'products'],
  steps: ['steps', 'timeline'], process: ['steps', 'timeline'], timeline: ['steps', 'timeline'], 'how-it-works': ['steps', 'timeline'],
  menu: ['products', 'list', 'rows'], list: ['list', 'rows', 'products'], rows: ['rows', 'list', 'products'],
  about: ['about', 'team'], story: ['about', 'team'], team: ['team', 'about'],
  contact: ['contact', 'form', 'login-sign-up'], form: ['form', 'contact'], booking: ['contact', 'form'],
  hero: ['hero', 'landing', 'navigation'], header: ['hero', 'landing', 'navigation'], landing: ['landing', 'hero'],
};
// Returns { exact: tags that are the wanted section itself, syn: weaker synonym tags }.
export function expandSection(raw) {
  const k = String(raw || '').toLowerCase().trim().replace(/[\s_]+/g, '-'), n = normSection(k);
  const exact = new Set(k === 'menu' ? [] : k === 'header' ? ['hero'] : [n]), syn = new Set();
  for (const key of [k, n]) for (const t of SECTION_SYN[key] || []) if (!exact.has(t)) syn.add(t);
  return { exact, syn };
}
