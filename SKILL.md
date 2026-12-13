---
name: website-from-references
description: >-
  Builds a modern, professional website from a brief and from references: the user's reference links
  ("make a site based on these", "in the style of this"), Behance or Dribbble shots, screenshots, or
  none at all, in which case it finds references itself for the audience. It studies each reference,
  extracts a design system from them (grid, type scale, labels and lines, section schemes, colour,
  picture style), borrows their best pieces without cloning any one site, shows the product with
  beautiful pictures, and builds one finished, polished page without asking questions, delivered as
  an artifact that can then be edited. Use whenever someone asks to make, design, build, redesign or
  restyle a website, landing page, one-pager, portfolio, product or event page, in any stack, with or
  without references, a brief (ТЗ) or a wireframe, and when a page looks generic, unfinished or "AI-made".
---

# Website from References

You can already build a good page. This skill adds what you miss on your own, and nothing that fights
your judgement:

1. **References read properly.** What the person likes, measured and looked at, not guessed.
2. **A design system before blocks.** A professional page looks organised because every section
   stands on the same grid, uses the same few type sizes, the same kind of labels, lines and spacing,
   and two or three section schemes repeated with variation. Pages look amateur when every block is
   invented anew.
3. **Pictures that sell.** The customer sees the product, beautifully, from the first screen.
4. **A polish pass and an honest comparison** with the references before delivery.

In a blind test, a page built this way without a heavy rulebook beat pages built under strict
"no labels, no lines, no numbering" rules: those rules removed the very structure that made the
references look good. This skill has no taste bans beyond the short slop list below. The references
and the design system decide.

In the commands below `<skill>` is this skill's folder. Run them from the project's root, so working
files land in `.site-refs/`. The scripts need Node 22+ and an installed Chrome, Edge or Chromium, and
install nothing.

## Four promises to the person asking

1. **No questions.** Never ask before building. Decide, state the reading in one line, build. Missing
   facts (prices, names, addresses) become plausible sample content, listed for replacement. With no
   subject at all, build for a clearly named placeholder brand in the references' category.
2. **Borrow, don't clone.** Take the references' language openly: typefaces, palette, the component
   kit, labels and lines, picture style, rhythm, effects. With several references, up to four of the
   eight big decisions from any one; a single or singled-out reference leads and may give seven
   (`references/inspiration.md`). Speak its language, write your own sentences: every section is a new
   composition built from its parts (§1a). Never its words, logo, pictures or content.
3. **One finished page.** Not options, not a draft.
4. **Delivered so it can be edited.** An artifact where the environment can publish one, otherwise a
   folder with `index.html`. Later requests change this page in place (`references/delivery.md`).

## The run

**When the person gave references, work from `references/reference-run.md`:** the whole run on one
page, with the commands and the bar for each step. The sections below explain the steps; open them
(and the files they name) only when the one-page run points there.

### 1. Read the brief and the audience

Write the **reading** in one line as your first output and keep going: *"Reading: a one-page site for a
modular-house builder in Uzhhorod, for families and investors comparing builders, dark, strict and
minimal, built from your three references."*

Then, in `.site-refs/brief.md`:

- **The audience** (`references/audience.md`): who decides, what they want to feel, what would make
  them leave, how they read, and the six character scales (soft–strict, warm–cool, quiet–loud,
  classic–experimental, airy–dense, accessible–exclusive).
- **The page language.** It decides the fonts: Cyrillic, Greek or Vietnamese pages need faces with
  that script.
- **The facts** the brief gives or implies (place, numbers, prices, timelines, guarantees, what is
  sold), so the content is concrete.
- **What pictures exist** (the client's own, an image tool you can call, or nothing yet).

**Client documents.** Read questionnaires, catalogues and brand guides for facts, copy and assets.
Sections with logins, passwords, hosting or account access are skipped: never copy, quote, store or
use them, and do not mention their values in the note. If the person's copy must stay word for word,
put it in `.site-refs/client-copy.txt` (the wireframe's text): `lint.mjs` then skips copy warnings on
it.

### 2. Gather the references

- **The person gave links or images:** take them all; they set the taste. With only one, or one they
  singled out, it is the **lead**: do not add references for the look (`references/finding.md` §5).
- **Behance, Dribbble, Pinterest:** these are concept presentations, often the most common kind of
  reference. They block automated browsers; open the project in a real browser tool, collect the
  image URLs (`[...document.images].map(i=>i.currentSrc)`), and study them with `study.mjs --images`
  (step 3).
- **The person gave none:** find three to five yourself, without asking (`references/finding.md`):
  **vetted sources only**: the lead from tier A (award juries and editors: Awwwards, FWA, CSS Design
  Awards, Featured Behance, top Dribbble studios, the library's Awwwards sites), supports from tier A or
  B, never an ordinary company site from search. Each gets a proof line (award, date, score). Search by
  character and by the idea's device, not by niche: at least two of three from other sectors, none
  wearing the category's stock look. Start with the trusted sources searched by section
  (`references/inspo.md`, `scripts/inspo.mjs`: details.so, motionsites.ai, designeer.xyz), which also
  give **block references** for single sections. Study them with `--by self`.

### 3. Study them

```bash
node <skill>/scripts/study.mjs <url> [<url> ...]                       # live sites
node <skill>/scripts/study.mjs --images <files|dir|urls> --name <ref>   # concept shots, screenshots
```

Live sites are measured (faces, sizes, colours by area, sections, margins, buttons, pictures, motion
libraries) and filmed; image references get a contact sheet and their palette. Then look at the
first screen, a few frames and the phone view, and write a card per reference
(`references/studying.md`). Pay most attention to the **structure**: the grid and where its lines
show, how labels, numbers and small text are set, how a section is built (label column, content
column, figures, lists), how much space sits between and inside sections. That is what makes a page
look designed.

For the lead reference, also take it apart into its **kit** (`references/kit.md`): the page map (how
the page is sorted, where it turns dark or accent), a recipe for each section build, every component
(panels and their corners, buttons, round controls, cards, labels, headlines, lines and marks,
figures, nav, footer), the picture brief, and 6–10 signature elements. Look at a concept shot band by
band at full size, not as one small image: `study.mjs --images` writes the bands, `crop.mjs` zooms on
a component; for live sites its KIT block measures the components.

### 4. Build the design system

Before any section, write the system in `.site-refs/brief.md` and as CSS custom properties
(`references/system.md`):

- **Grid:** columns, gutter, outer margins at desktop, tablet and phone; which lines of the grid are
  visible (hairlines, column rules) if the references show them.
- **Type:** one family or a pair, the scale (5–7 sizes), how display, headings, body, labels and
  figures are set (weight, tracking, leading, case). Display size follows the references and the
  character: a strict minimal page sets large but controlled type; a giant wordmark is a single
  deliberate band, never the default for every heading.
- **Small text grammar:** labels, section numbers, captions, figures, as the references set them.
- **Spacing:** one scale (for example 4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 160) used for everything.
- **Colour:** ground, surface, ink, muted ink, lines, accent, with their proportions.
- **Components:** button, link, list row, figure (number with caption), card if any, form field, nav,
  footer, built from the reference's kit (`references/kit.md` §3), not from defaults.
- **Section schemes:** two or three layouts that every section is built from (for example: label
  column left and content in the right two thirds; full-bleed picture with text on the grid; a list of
  rows divided by lines). With a lead reference, these are its section builds (`kit.md` §2).
  Repetition is what makes the page coherent; vary content and proportions, not the scheme every
  time.
- **Picture treatment and motion:** one light and colour treatment for all pictures, one corner style;
  one reveal, one easing, one duration family.
- **The borrowing map:** where each of the eight big decisions comes from (`references/inspiration.md`).

### 5. Plan the structure

**The person gave a wireframe, a page plan or the copy** (`references/wireframe.md`): its sections,
their order, their content and its words are the structure; do not reorder, cut or add to them beyond
what is missing for the page to work. The wireframe does not give the look: map every block to one of
the reference's section builds and draw it with the reference's kit. No block may stay in the
wireframe's own layout (centred title over a grey box).

Otherwise, start from what the audience needs to decide (`references/structure.md` lists the
sections customers expect by category: for a house builder, models with areas and prices, how it is built and how long,
materials and what is included, guarantees, examples, the region served, contact). Order them as an
argument, one claim per section, and give each section one of the schemes from step 4.

**The idea** (`references/ideas.md`): before building, run the idea factory (an inventory of the
client's own facts, 12 ideas, the first three and the clichés struck out, the rest scored), pick one
idea with where it shows on the first screen and its one live detail, and look at how two or three
live sites built a similar device. Then build three first screens (the reference's, the idea's, a
bold one), compare them with `scripts/heroes.mjs`, and keep the best. The idea or interactive element
must help the customer decide (a price calculator, a model switcher, a floor plan) and stay on the
subject. Never add a section about history, heritage
or a metaphor the customer did not come for (a section the person's wireframe or brief asks for is not
"added": keep it).

### 6. Write the words

The whole page as a copy deck in the page's language, before markup (`references/copy.md`): short
headlines that read well at their size (two or three lines on desktop at most), one supporting
sentence, one primary action named for what it does, full content in every section (every model with
its price, every step with its time). Sample details are fine and listed; proof is never invented as
real (no fake client quotes, logos or press).

### 7. Choose the pictures

`references/imagery.md` §2. In order: the client's own; generated with an image tool if you have one,
directed by the picture brief from the lead reference (`references/kit.md` §4); beautiful
photographs of the product category from free stock libraries (Unsplash, Pexels) found with a browser and downloaded; open collections
(`assets.mjs`, with `--sheet` to see candidates as one contact sheet) for context only; drawn in code
for plans and diagrams. Every picture passes the **picture test**: it shows the product, its use or the
life it gives; it is as beautiful as the references' pictures; it matches the others in light, colour
and crop, and it follows the lead reference's picture style (subject, colour treatment, light, crop).
Never take a picture from a reference. Grey placeholder boxes are never delivered: every picture slot
of a wireframe gets a picture.

### 8. Build

1. Tokens, the grid and the kit sheet first: `.site-refs/kit.html` (`references/kit.md` §3) shows
   the empty grid with the section frames and every component once; render it with
   `inspect.mjs .site-refs/kit.html --sheet` (three widths) and put it next to the reference's crops.
   Mark each section of the page with `data-ref-band="N"`, the reference band it was mapped to.
   `inspect.mjs --ref` warns when the kit sheet, the band marks or the signature list are missing.
2. The first screen at desktop and phone.
3. Every section from its scheme, aligned to the grid, spacing from the scale only.
4. States: hover, focus, active, a phone layout composed for the thumb (not shrunk desktop).
5. Motion last: the one reveal from the system applied consistently, hover feedback, at most one
   signature move borrowed from a reference and rebuilt in the page's own code; transform and opacity
   only; a `prefers-reduced-motion` fallback (`references/motion.md`).

### 9. Check what is broken

```bash
node <skill>/scripts/inspect.mjs <path/to/index.html> [--ref .site-refs/refs/<name>]
node <skill>/scripts/lint.mjs <folder>
```

With `--ref`, the inspector hides its style notes (the lead reference decides the devices) and checks
the reference workflow. It saves fold, part and full-page screenshots with reveal animations forced
visible. Contrast follows WCAG: 4.5:1 for text, 3:1 for text from 24px (19px bold), so a reference's
muted display line usually passes; if a muted colour fails, darken it only as far as needed, keep its
hue and its role.

The inspector renders 1440, 768 and 390, saves screenshots to `.site-refs/inspect/`, and fails only
real breakage: overflow, clipped or covered text, low contrast, fonts not loading, broken images,
script errors, invisible content, empty screens, tiny tap targets. Fix every `FAIL` and `WARN`. Its
style notes are information: ignore any that describe what your system does on purpose.

### 10. Polish and compare

Open the screenshots and go through `references/polish.md`: alignment to the grid, the spacing scale,
the type scale, picture consistency, rag and orphans, density of every screen, the phone. Then put your
screens next to the references' and ask: is this as composed, as calm and as finished as they are?
Where it is not, fix the three biggest gaps. Then compare with the lead reference:

```bash
node <skill>/scripts/compare.mjs index.html --ref .site-refs/refs/<name>
```

It writes the two pages side by side (`overview.jpg`), each section next to its mapped band
(`pair-NN.jpg`), and reports colours the reference does not have, the rhythm of light and dark fields,
pictures more colourful than the reference's, the density (page sparser than the reference), the
first screen against your estimate in `<ref>/hero.json` (`references/kit.md` §4a), and how close each
section's composition is. Fix before
delivery:

- **Drift** (the language got lost): fewer than four in five signature elements (`references/kit.md`
  §5), a foreign colour, pictures in another style, a page sparser than the reference by more than
  30%, FIRST SCREEN gaps against band 01 (`references/kit.md` §4a). Take more of the language.
- **Copy**: sections "very close" to their bands. Re-compose them (`references/inspiration.md` §1a).
  "Re-composed" and "related" are both fine: closeness only detects copying, never drift.

Run the clone check (`references/inspiration.md` §5).
Two rounds at most; look only at what changed.

### 11. Deliver

One page (`references/delivery.md`): published as an artifact where possible
(`node <skill>/scripts/bundle.mjs index.html` makes a single self-contained file), otherwise the folder
and how to open it. The note is short, in the person's language: the link, the reading, what was taken
from each reference, what is sample content and which pictures to replace with the client's own,
credits, and anything not checked.

## The slop list

These make a page look generated whatever the references say; avoid them unless the person asks:

- gradient blobs, glowing orbs, purple-to-blue "AI" gradients, gradient text;
- feature cards with an icon in a tinted square, three in a row, as the default answer to everything
  (cards built from a reference's kit are not this);
- emoji as icons; clip-art icons; generic stock (handshakes, smiling people at laptops, hard hats);
- fake dashboards of grey bars, lorem ipsum, invented client logos, quotes or statistics presented as real;
- everything centred, every section the same width and rhythm with no grid;
- a styled "accent word" in every headline;
- inconsistent pictures (different light, colour and corners on one page);
- decoration that does not belong to the system (random lines, badges, blobs, pills).

## Special cases

**An existing brand.** Its logo always stays as it is. Decide by what the brand actually defines:

| The brand has | It gives | The lead reference gives |
| --- | --- | --- |
| only a logo | nothing beyond the logo | everything: palette, type, kit, pictures |
| a guide or materials naming its colour(s) and typeface(s), even one page | its accent colour, placed exactly where the reference uses its accent and in the same share; its typeface (or the nearest free face), **set the reference's way** (case, weight, tracking, muted line) | grounds, greys, inks and their proportions, the kit, rhythm, pictures, motion |
| a full system (several colours with roles, backgrounds, layout rules) | its palette with its roles, its faces | the kit, rhythm, picture style, motion, how type is set |

When the brand's face differs in width or weight from the reference's (an extended brand face, a
normal-width reference), keep the brand's face and match the reference's *texture*: the same case,
the same visual weight on the screen and about the same number of characters per line, by choosing
the face's width and weight axes (or the nearest free face) so a display line has the reference's
density; never stretch type.

The person's request overrides the table ("use our colour everywhere", "keep the reference's accent").
Say in the note which row you used.

**A wireframe, page plan or copy document** (PDF, Figma frames, a list of sections): it is the content
and the order; the references are the look (`references/wireframe.md`).

**"Make it exactly like this site."** The reference leads: up to seven of the eight big decisions,
its kit included; the content and its order, the brand and the pictures stay the client's own. Say so
in one line of the note.

**Redesign of an existing page.** Inspect the before (`inspect.mjs <url> --out .site-refs/before`), keep
the stack, content, routes and what works, rebuild with the system, show before and after.

**An app screen** (dashboard, admin, settings): `references/app-screens.md`, with its style notes read
the same way as here.

**No checkout or form backend.** The action goes to the real destination if given; otherwise a
`mailto:` with subject and body, or a clearly flagged `#checkout`. Never fake a payment form.

**No browser or no Node 22.** Study references from whatever screenshots you can take or from the
library's notes (`draw.mjs --site <id>`), build, and say in the note what could not run.

## Files

Long files (`motion.md`, `imagery.md`, `app-screens.md`, `research.md`, `layout.md`) are never read
whole: list their sections with `grep -n '^##' <file>` and read only the section a step names, with
an offset and limit.

| File | Read it when |
| --- | --- |
| `references/inspo.md` | Step 2: details.so, motionsites.ai, designeer.xyz: search by section and character, choose by fit, whole-site and block references; block galleries (navbar, footer, sections, heroes); 60fps.design for motion. |
| `references/ideas.md` | Step 5: the idea factory, how others built it (sources), three first screens. |
| `references/reference-run.md` | First, whenever references were given: the run on one page. |
| `references/audience.md` | Step 1: audience, the six character scales, the category table. |
| `references/finding.md` | Step 2: finding references, adding to one. |
| `references/studying.md` | Step 3: what to analyse, the card. |
| `references/kit.md` | Step 3: the lead reference's page map, section builds, components, picture brief, signature elements; step 10: the signature count. |
| `references/wireframe.md` | Step 5 when the person gave a wireframe, page plan or copy: mapping its blocks to the reference's builds. |
| `references/system.md` | Step 4: building the design system from references. |
| `references/inspiration.md` | Steps 4 and 10: what to borrow, the eight big decisions, the clone check. |
| `references/structure.md` | Step 5: the sections customers expect, by category. |
| `references/copy.md` | Step 6: the copy deck. |
| `references/imagery.md` | Step 7: picture priority, stock, the picture test, credits, video. |
| `references/motion.md` | Step 8: motion tokens and recipes. |
| `references/polish.md` | Step 10: the polish checklist and the comparison with references. |
| `references/delivery.md` | Step 11 and every edit after. |
| `references/type.md`, `colour.md`, `layout.md`, `scenes.md`, `research.md`, `tells.md`, `critique.md` | Background from tasteskill: measurements of 247 award sites, type and colour detail, scroll scenes. Read their bans as observations; the system and references decide. |
| `scripts/study.mjs` | Measure live references (with a KIT block); `--images` for concept shots, cut into bands. |
| `scripts/crop.mjs` | Zoom on one component of a reference image. |
| `scripts/inspo.mjs` | Step 2: index and search details.so, motionsites.ai, designeer.xyz; preview sheet; live URL of a details.so site. |
| `scripts/heroes.mjs` | Step 5: three first-screen variants on one sheet next to the reference's band 01. |
| `scripts/compare.mjs` | Step 10 and "closer to the reference": the page next to the lead reference, with drift and copy signals. |
| `scripts/refs.mjs` | Search the library of 202 studied sites; tier A (Awwwards, 7.5+) by default, `--all` for the rest, `--not-sector` to keep the client's niche out. |
| `scripts/assets.mjs` | Open-collection pictures and clips; `--sheet` for a contact sheet. |
| `scripts/inspect.mjs`, `lint.mjs` | Step 9: breakage only (grey placeholder boxes included); style notes are information, hidden with `--ref`. |
| `scripts/bundle.mjs` | One self-contained HTML for single-file viewers. |
| `scripts/draw.mjs` | Optional: section compositions and type systems from the library when references leave a gap (`--alternatives <role>`, `--list`). |
| `assets/` | `base.css`/`base.js` foundation, scroll scenes, app fragments. |
