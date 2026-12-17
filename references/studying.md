# Studying a reference

Use [the 2.2 page guide](page-direction.md) for additional search, capture recovery, transfer and final evidence fields.

The aim of studying is not a description of the site. It is a short list of **principles with
numbers**, each with the reason it works for its audience, that can be applied to a different subject.
A designer who has studied a site can say "it works because the display type is nine times the body
size and nothing sits in between, so every screen has one voice"; that sentence can be used, a
screenshot cannot.

Two layers: **measured** (by `study.mjs`, exact) and **judged** (by looking, which measurement cannot
do). Neither alone is enough: a model guessing from a screenshot gets sizes and fonts wrong, and the
numbers alone miss the idea.

## 1. Measure

```bash
node <skill>/scripts/study.mjs <url> [<url> ...]          # writes .site-refs/refs/<site>/
```

Read the printed summary (or `card.json`). It gives:

| Area | Measured |
| --- | --- |
| Type | faces and their share of text, weights, sizes by area, the largest text in px and vw, its leading and tracking, body size, leading and measure, the display-to-body ratio |
| Headings | the first headings with word count and rendered lines |
| Colour | grounds, inks and button fills by area, merged; the ground, ink and accent candidates |
| Sections | each top-level block: height in screens, ground colour, heading, media count, columns, alignment, repeated cards, full-bleed media |
| Frame | content width, outer margins, gap between sections |
| Components | button styles (radius, padding, fill), navigation, counts of hairlines, shadows, gradients, blur, small caps labels, monospace |
| Pictures | count, share of the page, cover of the first screen, video, canvas, SVG |
| Motion and tech | smooth-scroll and animation libraries, WebGL hints, the builder (Webflow, Framer, Next…), running animations, transitions, custom cursor, sticky elements, page length |
| Phone | display size, menu type, length, sections |

## 2. Look

Open, for each reference: the first screen (`desktop-fold.jpg`), three or four frames of the scroll
film chosen to cover the page (not all of them), and the phone first screen. For sites with pinned or scroll-revealed content, read the scroll-film frames where a band is blank;
`study.mjs` now substitutes such bands from scroll frames and says so. Then judge, one short
line each:

1. **The idea.** What concept from its subject does the page carry? ("A typeface sold as a vintage city
   guide.") If none, say so: then it is a style reference only.
2. **The first five seconds.** What does a visitor understand, and what do they look at first?
3. **Hierarchy.** How many levels of importance are visible on a screen, and how are they separated
   (size, weight, colour, space)?
4. **Composition of each screen.** The focal point; symmetric or asymmetric; where the weight sits;
   how much is empty and whether the emptiness is closed by something; overlaps; what bleeds off the
   edge.
5. **Rhythm of the scroll.** How sections change from one to the next: field colour, scale, picture
   versus text, dense versus airy. Where the page slows down and where it speeds up.
6. **Type character.** Not only the name: geometric or humanist, sharp or soft, condensed or wide,
   high or low contrast, how it is set (case, tracking, leading) and what feeling that produces.
7. **Colour character.** Temperature, saturation, contrast, the proportions (how much ground, how
   much ink, where the accent appears and how rarely).
8. **Art direction of pictures.** Subject, distance, light, crop, colour treatment, consistency, how
   large; photograph, drawing, 3D or interface.
9. **Motion character.** From the libraries found and the frames: smooth scroll or native, pinned
   chapters, reveals (what, how far, how fast), hover behaviour, page transitions. Slow and soft, or
   quick and exact.
10. **Words.** Tone, headline length, how plainly it says what it is, how it asks for the action.
11. **Phone.** What is recomposed for the phone rather than shrunk.
12. **The signature move.** The one or two things a visitor would remember and describe to a friend.
13. **What is ordinary.** The stock parts (a standard footer, a generic contact form, a card row).
    Never take these.
14. **Why it works for its audience.** One sentence tying the above to the people it is for.

Do not spend tokens reading every frame of every site; the fold, a few frames and the phone are enough
to judge, and the numbers cover the rest.

## 3. Write the card

Into `.site-refs/brief.md`, one card per reference, about 15 lines:

```text
## <name> — <url>  (lead | support | wild card; given by the person | found)
Idea: …
Why it works for its audience: …
Measured: type <faces, display px/vw, body px, ratio>, colour <ground / ink / accent, proportions>,
  frame <margins, width>, sections <count, average height in screens>, pictures <cover of first
  screen>, motion <libraries, character>.
Principles (transferable, with numbers):
  1. …
  2. …
  3. …
Signature move: …  → how it would show our subject's material: …
Ordinary (do not take): …
Worth borrowing directly: <hero layout / typeface (free or commercial) / palette hex / a section /
  an effect>, each with where it would go on our page.
Kit (lead and singled-out references, `kit.md`): page map, section builds, component table, picture
  brief, observed signature elements for DESIGN.md.
Never take: its words, logo, pictures and illustrations.
```

## 4. From observation to principle

Write each principle at a level where it survives a change of subject, and keep its number.

| Observation (too specific) | Principle (transferable) |
| --- | --- |
| "Huge black 'NEUE' over a red background" | "The name set as the largest thing on the first screen, about 17vw, filling 60% of the width; everything else small." |
| "Three columns of perfume bottles on beige" | "One ground colour for 80% of the page, products small on large fields, so each product reads as precious." |
| "The menu is a big list with prices on the right" | "The full content set as typography, one size, price aligned to the far margin, no cards." |
| "Pictures slide in when you scroll" | "Each section's picture rises 24px and fades over 700ms after its heading, slow ease-out." |
| "They use PP Editorial New" | "A high-contrast light serif at display size with tight tracking against a plain grotesk for text." |
| "The construction site shows big numbers" | "Facts (m², years, deadlines) set as display type, the largest thing in their section." |

A principle names **proportion, relation, rhythm or behaviour**, not an object. If the sentence still
contains the reference's brand, product or picture, it is an observation, not a principle.

## 5. Screenshots, images and concept shots

When the person sends images instead of links (a screenshot, a Pinterest pin, a Dribbble shot), study
by looking only: cut the shot into one band per section and look at each at full size (`kit.md` §0),
estimate sizes in proportion to the frame (display ≈ x% of the width), name the type by character
rather than guessing a family, read colours approximately, and mark every number in the card as an
estimate.

A concept shot is a full design language, not only a mood: take its page map, its section builds, its
component kit and its picture style (`kit.md`) as well as its type and colour. What it does not give is
the client's content: its section list belongs to its fictional company, so the new page keeps its own
argument (or the person's wireframe) and dresses each section in one of the shot's builds. Concept
shots often skip states, the phone and the full footer; design those in the same kit.
