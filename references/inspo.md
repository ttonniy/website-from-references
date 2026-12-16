# Trusted inspiration sources: whole sites and blocks

Three sources are curated well enough to take references from directly. Their libraries are large
and mixed, so the work is choosing: most items there are good, and most will not fit this page.
`scripts/inspo.mjs` keeps a local index of all three and searches it.

| Source | What it holds | Tier | Use for |
| --- | --- | --- | --- |
| **details.so/inspo** | about 800 real live sites, cut into some 3,500 short clips of single sections and interactions, tagged by section type (hero, pricing, footer, page-transition, stats, timeline...), industry and style | A only for a site with 8 or more clips or an award elsewhere; fewer clips is B (support only). The proof line names the clip count | the lead, supports, and **block references**: how one section type is built on a real site |
| **motionsites.ai** | about 900 AI-generated designs (mostly heroes, also features, footers, CTAs, pricing), with preview images and videos | B, concepts only, never the live lead | first-screen and block ideas; they are concepts, not live sites: study them as images (`study.mjs --images`), never copy their prompts or code (sold under licence) |
| **designeer.xyz** | a curated directory: about 150 inspiration galleries, plus "finds": short clips of interfaces and motion posted by designers | B | motion and interaction details (finds); more vetted galleries to search (`inspo.mjs galleries`) |

Details.so and motionsites have paid tiers. Use only what loads without signing in; never sign in,
never buy, never fetch paid code or prompts.

## 1. Sync

```bash
node <skill>/scripts/inspo.mjs sync            # builds the index; refreshes itself after 7 days
node <skill>/scripts/inspo.mjs --list sections # the vocabulary: sections | industries | styles
```

No network: skip this file and use the library (`finding.md` §6).

## 2. Know what to search for

From the brief, the idea (`ideas.md`) and the wireframe map, write the query before searching:

- **Sections the page needs**, in the source's words: hero, about, services, products, pricing,
  steps, timeline, stats, testimonial, team, faq, contact, footer, plus page-level devices if the idea
  needs them (pinned-scroll, horizontal-scroll, page-transition, text-showcase).
- **Character**: two or three style words (minimal, editorial, brutalist, luxury, playful, retro,
  image-led, maximalist, experimental, 3d) from the six character positions (`audience.md` §2).
- **Industries**: two or three **adjacent** ones with the same character (`finding.md` §1), and the
  client's own industry as `--not-industry` for the look (§2a there: the category's stock look stays
  out).
- **The idea's device** in plain words (`--words "timeline process"`, `"product exhibit"`).

## 3. Search, look, choose

```bash
node <skill>/scripts/inspo.mjs search --section hero --style editorial,minimal --industry fashion,architecture --not-industry food --limit 12
node <skill>/scripts/inspo.mjs search --section pricing,steps --words "timetable" --limit 12
node <skill>/scripts/inspo.mjs sheet <id> <id> <id> ...      # previews on one sheet: .site-refs/inspo/sheet.jpg
```

Open `sheet.jpg` and judge every candidate by **fit, not by beauty**. Keep one only if all are true:

1. **Character:** it fits at least four of the six character positions.
2. **Job:** the block does what this page's block must do (a pricing block that makes comparison
   easy, a hero that shows the product), with content close to the client's (similar amount of text,
   similar number of items, pictures the client can actually have).
3. **Language:** with a lead reference, the block speaks its language or can be rebuilt in it
   (`kit.md`): same grid logic, type genre, carrier and picture style. A beautiful block in another
   language is rejected.
4. **Not the category's stock look** (`finding.md` §2a).
5. **Buildable:** no WebGL world or photo shoot this build cannot match (take the principle only).

Write each kept item as a proof line in the brief (`finding.md` §2):
`<title> — <source url> — A (details.so) — <section> — <why it fits, one line>`.

## 4. Two ways to use what you keep

**A whole-site reference** (the lead or a support, when no reference was given):

- details.so: get the live site with `inspo.mjs sheet <id> --site`, then study the live site like any
  other: `study.mjs <live url> --by self`.
- motionsites: `study.mjs --images <downloaded frames> --name <id> --by self`; it can lead the first
  screen and the kit, the rest of the page is built in its language.

**A block reference** (one section of the page): the lead decides the page's language; a block
reference shows **how one kind of section can be built**: its zones, the order of its parts, how it
handles many items, what moves. Map it in the wireframe map next to the section
(`wireframe.md`): `pricing → details.so/inspo/<id> (rows with a sticky total), in the lead's kit`.

Rules for block references:

- **At most one per section, and at most four on the page**; sections without one are built from the
  lead as before.
- Take the **build**, never the look: palette, type, radius, carrier and pictures stay the lead's.
  The section is re-composed (`inspiration.md` §1a) and marked `data-ref-band` with the lead's band
  it borrows its parts from.
- Motion seen in a clip is rebuilt by the page's own motion rules (`motion.md`), quietly; never
  copy a site's code.
- With a lead reference the person gave, block references only fill what the lead does not show
  (`finding.md` §5): a section type the lead lacks, the states and motion of a still shot.

## 5. More block galleries (browser)

Section-only galleries, human-picked, free to browse; open them with a browser tool when a section
needs more options than `inspo.mjs` gives, and choose by §3:

| Gallery | Section |
| --- | --- |
| Navbar Gallery (navbar.gallery) | navigation and menus |
| Footer.design (footer.design) | footers |
| Sections.wtf (sections.wtf) | pricing, CTA, hero, footer and more |
| HeroGrids (herogrids.com) | first screens |
| Supahero (supahero.io) | first screens |

Record a kept one as a block reference with its proof line (the gallery is the proof).

## 6. Motion: 60fps.design

60fps.design is a curated library of interface motion (mostly app screens): short clips with a name
that says what moves and how ("theme-picker-circle-reveal-interaction"). Use it for the page's **one
live detail** (`ideas.md`) and for the motion of a component, never for the page's look.

- Pick the **motion word** first, from what the detail must do: reveal, stagger, scroll, scrub,
  parallax, morph, shared-element, slide, flip, card-stack, carousel, counter, ticker, progress,
  timer, drag, hold, long-press, pricing, stats, loading, success-state, button, menu, tabs.
- Browse `https://60fps.design/shots/filter/<word>` (for example `/shots/filter/counter`,
  `/shots/filter/scroll`); the snippet pages (`/snippets/<name>`) show one interaction in detail.
- Keep a clip only if the same motion helps this page's visitor (shows the product, makes a number
  felt, guides through steps) and can be rebuilt on the web quietly. Phone gestures (swipe, pinch,
  gyroscope) translate to scroll or hover, or are dropped.
- Write it as: `<detail> — 60fps.design/<path> — <what moves, timing, easing in words>`, then build it
  with the page's motion rules (`motion.md`), never with the clip's code.

## 7. When a source fails

The index cannot sync, a preview will not download, or a source changed its pages: carry on with the
other sources and the library, and say which source failed in the delivery note.
