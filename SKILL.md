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
  without references or a brief (ТЗ), and when a page looks generic, unfinished or "AI-made".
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
2. **Borrow, don't clone.** Take typefaces, palettes, layouts, sections and effects from the
   references openly. From any one reference, up to four of the eight big decisions (six when asked for
   "like this one"); never its words, logo or pictures; never the whole site again
   (`references/inspiration.md`).
3. **One finished page.** Not options, not a draft.
4. **Delivered so it can be edited.** An artifact where the environment can publish one, otherwise a
   folder with `index.html`. Later requests change this page in place (`references/delivery.md`).

## The run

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

### 2. Gather the references

- **The person gave links or images:** take them all; they set the taste. With only one, add two with
  the same character (`references/finding.md` §5).
- **Behance, Dribbble, Pinterest:** these are concept presentations, often the most common kind of
  reference. They block automated browsers; open the project in a real browser tool, collect the
  image URLs (`[...document.images].map(i=>i.currentSrc)`), and study them with `study.mjs --images`
  (step 3).
- **The person gave none:** find three to five yourself, without asking (`references/finding.md`):
  the bundled library (`node <skill>/scripts/refs.mjs --sector <s> --mood <words>`), the category's
  best-designed companies, live galleries. Fit to the audience's character, not only the category.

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
  footer.
- **Section schemes:** two or three layouts that every section is built from (for example: label
  column left and content in the right two thirds; full-bleed picture with text on the grid; a list of
  rows divided by lines). Repetition is what makes the page coherent; vary content and proportions,
  not the scheme every time.
- **Picture treatment and motion:** one light and colour treatment for all pictures, one corner style;
  one reveal, one easing, one duration family.
- **The borrowing map:** where each of the eight big decisions comes from (`references/inspiration.md`).

### 5. Plan the structure

Start from what the audience needs to decide (`references/structure.md` lists the sections customers
expect by category: for a house builder, models with areas and prices, how it is built and how long,
materials and what is included, guarantees, examples, the region served, contact). Order them as an
argument, one claim per section, and give each section one of the schemes from step 4.

An idea or an interactive element is welcome when it helps the customer decide (a price calculator,
a model switcher, a floor plan) and stays on the subject. Never add a section about history, heritage
or a metaphor the customer did not come for.

### 6. Write the words

The whole page as a copy deck in the page's language, before markup (`references/copy.md`): short
headlines that read well at their size (two or three lines on desktop at most), one supporting
sentence, one primary action named for what it does, full content in every section (every model with
its price, every step with its time). Sample details are fine and listed; proof is never invented as
real (no fake client quotes, logos or press).

### 7. Choose the pictures

`references/imagery.md` §2. In order: the client's own; generated with an image tool if you have one,
directed by the references' art direction; beautiful photographs of the product category from free
stock libraries (Unsplash, Pexels) found with a browser and downloaded; open collections
(`assets.mjs`, with `--sheet` to see candidates as one contact sheet) for context only; drawn in code
for plans and diagrams. Every picture passes the **picture test**: it shows the product, its use or the
life it gives; it is as beautiful as the references' pictures; it matches the others in light, colour
and crop. Never take a picture from a reference.

### 8. Build

1. Tokens and the grid first; check the empty grid at three widths.
2. The first screen at desktop and phone.
3. Every section from its scheme, aligned to the grid, spacing from the scale only.
4. States: hover, focus, active, a phone layout composed for the thumb (not shrunk desktop).
5. Motion last: the one reveal from the system applied consistently, hover feedback, at most one
   signature move borrowed from a reference and rebuilt in the page's own code; transform and opacity
   only; a `prefers-reduced-motion` fallback (`references/motion.md`).

### 9. Check what is broken

```bash
node <skill>/scripts/inspect.mjs <path/to/index.html>
node <skill>/scripts/lint.mjs <folder>
```

The inspector renders 1440, 768 and 390, saves screenshots to `.site-refs/inspect/`, and fails only
real breakage: overflow, clipped or covered text, low contrast, fonts not loading, broken images,
script errors, invisible content, empty screens, tiny tap targets. Fix every `FAIL` and `WARN`. Its
style notes are information: ignore any that describe what your system does on purpose.

### 10. Polish and compare

Open the screenshots and go through `references/polish.md`: alignment to the grid, the spacing scale,
the type scale, picture consistency, rag and orphans, density of every screen, the phone. Then put your
screens next to the references' and ask: is this as composed, as calm and as finished as they are?
Where it is not, fix the three biggest gaps. Run the clone check (`references/inspiration.md` §5).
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
- feature cards with an icon in a tinted square, three in a row, as the default answer to everything;
- emoji as icons; clip-art icons; generic stock (handshakes, smiling people at laptops, hard hats);
- fake dashboards of grey bars, lorem ipsum, invented client logos, quotes or statistics presented as real;
- everything centred, every section the same width and rhythm with no grid;
- a styled "accent word" in every headline;
- inconsistent pictures (different light, colour and corners on one page);
- decoration that does not belong to the system (random lines, badges, blobs, pills).

## Special cases

**An existing brand.** Its colours, faces and logo win; references give structure, rhythm, pictures and
motion.

**"Make it exactly like this site."** Borrow up to six of the eight big decisions; content, brand,
pictures and at least two decisions stay the client's own. Say so in one line of the note.

**Redesign of an existing page.** Inspect the before (`inspect.mjs <url> --out .site-refs/before`), keep
the stack, content, routes and what works, rebuild with the system, show before and after.

**An app screen** (dashboard, admin, settings): `references/app-screens.md`, with its style notes read
the same way as here.

**No checkout or form backend.** The action goes to the real destination if given; otherwise a
`mailto:` with subject and body, or a clearly flagged `#checkout`. Never fake a payment form.

**No browser or no Node 22.** Study references from whatever screenshots you can take or from the
library's notes (`draw.mjs --site <id>`), build, and say in the note what could not run.

## Files

| File | Read it when |
| --- | --- |
| `references/audience.md` | Step 1: audience, the six character scales, the category table. |
| `references/finding.md` | Step 2: finding references, adding to one. |
| `references/studying.md` | Step 3: what to analyse, the card. |
| `references/system.md` | Step 4: building the design system from references. |
| `references/inspiration.md` | Steps 4 and 10: what to borrow, the eight big decisions, the clone check. |
| `references/structure.md` | Step 5: the sections customers expect, by category. |
| `references/copy.md` | Step 6: the copy deck. |
| `references/imagery.md` | Step 7: picture priority, stock, the picture test, credits, video. |
| `references/motion.md` | Step 8: motion tokens and recipes. |
| `references/polish.md` | Step 10: the polish checklist and the comparison with references. |
| `references/delivery.md` | Step 11 and every edit after. |
| `references/type.md`, `colour.md`, `layout.md`, `scenes.md`, `research.md`, `tells.md`, `critique.md` | Background from tasteskill: measurements of 247 award sites, type and colour detail, scroll scenes. Read their bans as observations; the system and references decide. |
| `scripts/study.mjs` | Measure live references; `--images` for concept shots. |
| `scripts/refs.mjs` | Search the library of 202 studied sites. |
| `scripts/assets.mjs` | Open-collection pictures and clips; `--sheet` for a contact sheet. |
| `scripts/inspect.mjs`, `lint.mjs` | Step 9: breakage only; style notes are information. |
| `scripts/bundle.mjs` | One self-contained HTML for single-file viewers. |
| `scripts/draw.mjs` | Optional: section compositions and type systems from the library when references leave a gap (`--alternatives <role>`, `--list`). |
| `assets/` | `base.css`/`base.js` foundation, scroll scenes, app fragments. |
