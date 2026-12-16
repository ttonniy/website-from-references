# Reading the reference's kit

A reference is not liked for its mood. It is liked for **how its parts are made**: how a panel is cut,
how a button sits, how a label is set, how a picture meets a dark block, how one section hands over to
the next. A page that takes only the "mood" (colours and a font) and rebuilds every part from defaults
looks like another site with a similar palette. A page that takes the kit looks like the same studio
made it.

So, for the lead reference (and for every reference the person singled out), take the page apart into
four layers and write each down with numbers. This is the most important part of studying.

1. **The page map:** how the page is sorted.
2. **Section builds:** how each section is constructed.
3. **The component kit:** panels, buttons, cards, labels, lines, figures, nav, footer.
4. **The picture style:** what the pictures look like and how they sit in the layout.

## 0. Look closely enough

A page shot from Pinterest or Behance is a long, small image. Looking at it whole, you see the mood and
miss the parts. Look at it **band by band, at full size**:

- `study.mjs --images` cuts every page shot into bands, one per section, at full resolution (and at 2x
  when the shot is small) into `.site-refs/refs/<name>/bands/`, and writes a draft page map (light →
  dark → light → accent) into `card.json`. For Pinterest it fetches the original size, not the 736px
  preview. Open every band.
- Zoom on the small things with `node <skill>/scripts/crop.mjs <image> <x,y,w,h> --scale 2` (pixels or
  fractions): a button, a card corner, a label, a figure row, a mark.

For live sites, `study.mjs` prints a **KIT** block measured from the page (button styles, repeated
cards, panels, labels, lines): start the component table from it, then check it on the scroll film.

## 1. The page map

How the page is sorted from top to bottom, as a sequence of fields:

```text
1 Hero        off-white ground, headline left 50% in heavy serif, product photo in a tall arch right
2 Origin      deep green rounded panel inside margins, two zones: big statement | photo with caption
3 Range       off-white, heading centred-left, a row of four cards on mustard ground tiles
4 Visit       full-bleed photo with a cream text card overlapping its lower edge
5 Footer      green field, oversized wordmark across the width, small columns above it
```

Write for each: ground (light / dark / accent), width (full bleed, inside margins, panel), how it meets
the next one (hard edge, overlap, a picture crossing the border, a diagonal, a notch), and its height in
screens. Note the **rhythm**: where the page turns dark, where the accent appears, how often a picture
breaks a border. This rhythm is a large part of the look; keep it even when the sections change.

## 2. Section builds

For each section of the reference, describe its construction as a reusable recipe, independent of
its words:

```text
Origin panel:
  container   green #1f3a2e, radius 28px, inside page margins, one corner square (top-right)
  zones       cols 1–6 statement, cols 7–12 photo flush to the panel's right and bottom edges
  text zone   label "(02) Origin" in small italic serif → statement 4 lines → two short facts → text link
  picture     warm daylight close-up, shallow focus, cut by the panel corner, a cream caption tab on it
  facts       2 pairs: number 40px serif + caption 13px, side by side, no lines
  overlay     a small round stamp (logo seal) overlapping the panel edge
```

These recipes become the page's **section schemes** (`system.md` §3): a vocabulary of constructions.
Every section of the new page is built from one of them and then re-composed for its content
(`inspiration.md` §1a): the same parts and the same way of building, a new arrangement.

## 3. The component kit

Measure or estimate (mark estimates) every component the reference shows. Missing one is the usual
reason a page "doesn't look like the reference".

| Component | What to write down |
| --- | --- |
| **Panels and plates** | ground colour, radius, notched or cut corners (where, how big), border or none, inner padding, whether a picture bleeds out of it, shadow or none |
| **Buttons** | fill / outline / text-only, height, padding, radius, case and tracking of the label, the icon (arrow ↗ or →, in a circle or bare), primary and secondary pair side by side |
| **Round controls** | circular arrow buttons, play buttons, plus icons: size, line weight, where they sit (corner of a card, beside a heading) |
| **Cards** | ratio, radius, ground, order inside (number → title → text → picture → control), where the picture sits (bottom, bleeding off), the corner icon |
| **Labels** | the exact grammar, e.g. "(02)" in accent + gap + "Origin" muted, size, tracking, case; where it sits relative to the heading |
| **Headlines** | case, weight, tracking, leading, how many lines, whether a line is in a muted colour, whether it stacks words one per line |
| **Small text blocks** | the little three-line captions ("SCROLL / FOR A / CLOSER LOOK"): size, case, line breaks, position on the screen edge |
| **Lines and marks** | hairlines (colour, where), vertical rules with a dot at the end, crosshair "+" marks, corner ticks, coordinates, small dots |
| **Figures** | number size against caption, units, separators, alignment |
| **Navigation** | logo position, link size and case, the action button, the search or menu icon |
| **Footer** | how it is built (columns, the logo, social icons), and whether it lives inside another block |
| **Avatars, badges, small proof** | stacked round photos + "trusted by" text, their size |
| **Accent use** | where exactly the accent colour appears (labels, one dot, a block, a picture detail) and how rarely |

Then write the kit as CSS components **before any section** (`.panel`, `.panel--notch`, `.btn`,
`.btn--ghost`, `.btn-round`, `.label`, `.card`, `.figure-row`, `.mark`) and put them on a plain sheet,
`.site-refs/kit.html`: every component once, at the size it will have on the page. Screenshot it
(`inspect.mjs .site-refs/kit.html --sheet`, which renders 1440, 768 and 390) and set the shot next to
the zoomed crops of the reference. Put the empty grid on the same sheet: the columns, margins and one
frame per section at its planned height, so the grid and the density are checked in the same pass. If a button or a card does not look like the reference's at the same size, fix it now;
every section will inherit it. The kit takes the reference's parts closely; the compositions built
from them are the page's own (`inspiration.md` §1a).

## 4. The picture style

Pictures are often the half of the look that people remember. Describe them as a photographer's
brief, in one block, and use it for every picture of the page (`imagery.md` §2):

```text
Subject      the product and the hands that make it, close; materials (grain, steam, paper)
Treatment    warm natural colour, slightly faded, low contrast; one green or mustard object per frame
Light        soft window daylight from the left, long gentle shadows
Crop         close and tight, the subject cut by the frame; arches and rounded frames for products
Placement    hero photo in a tall arch at the right; panel photos flush to the panel edges
```

When the reference's pictures carry the look this strongly, a page with ordinary colour stock photos
cannot look like it, however exact the layout. Generate in this style, or choose and treat photographs
to match it (greyscale, the same crop, the accent placed in the layout next to them), and say in the
note what is still missing.

## 4a. The first screen carries the most weight

The first screen is where a page is judged "like the reference" or not. From desktop-fold.jpg (first band for image-only input) write: the share
of the fold the picture covers (estimate, e.g. 55%), which edges it bleeds off, how large the object is
against the frame (cut by the frame or whole), the headline's share of the width and its line count,
and what small elements frame it (edge captions, proof row, marks). The page's first screen matches
these within about 15%: same picture weight, same bleeds, the object at the same monumental scale.
The client's subject is staged for it (generated or chosen as the largest, closest, most sculptural
shot), not a product photo placed in a box. Write the estimate as `<ref dir>/hero.json`:

```json
{"pictureCover": 55, "bleeds": ["top", "right"], "headlineLines": 3, "headlineWidth": 45, "objectCut": true}
```

`compare.mjs` measures the same five things on the page's first screen and lists every gap.

## 4b. Density

Measure how tightly the reference is packed: the height of each band as a share of its width, the gap
between sections, the padding inside panels (as a share of the width). The page keeps that density:
spacing tokens come from these measurements, not from a default scale. Long client copy makes a
section wider (more columns, a reading column beside the picture), not taller with empty space.
`compare.mjs` reports the density per section next to its mapped band, for the whole sequence, and
how many sections are more than 30% taller than their band. Drift: the page more than 30% sparser
overall, or more than half of its sections taller than their bands. Splitting a section in two to pass
is not a fix; judge the pair together. Tighten the
sections marked "taller by N%" first, by their padding and gaps, not by cutting the client's copy.

## 5. Write it down

In `.site-refs/brief.md`, after the reference's card: the page map, one recipe per section, the kit
table, the picture brief, and a shortlist of observed signature elements for the five checks in DESIGN.md: the things a person would point
at to say "it's that style" (for the example above: heavy serif headlines with one italic word; "(0N) Label" in small italic;
green rounded panels with one square corner; arch-shaped product frames; cards on mustard tiles;
warm faded photographs with one green or mustard object; overlapping cream caption tabs; the giant
wordmark footer). The final comparison (`polish.md` §2) counts them.
