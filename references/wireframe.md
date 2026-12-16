# A wireframe and references together

People often send two things: a **wireframe** (grey boxes, real or draft copy, the order of
sections) and a **reference** (the look they want). They answer different questions:

| The wireframe decides | The reference decides |
| --- | --- |
| which sections exist and in what order | how each section is built (`kit.md` §2) |
| the words: headlines, text, lists, button labels | type: case, size, weight, muted lines |
| what each section must contain (7 bullets, 4 products, 3 steps, two buttons, a phone number) | components: panels, cards, buttons, labels, lines, figures |
| where a picture is needed (each grey box) | what the pictures look like (`kit.md` §4) |
| | palette, grid, rhythm of light and dark fields, motion |

The usual failure is to let the wireframe decide both: its centred headings, its grey rectangles and
its plain rows get coloured in, and the reference survives only as a font and an accent. That page
does not look like the reference at all. **The wireframe's own layout is not a design**: its boxes
say "something goes here", not "it goes here like this".

## 1. Read the wireframe

For each block write one line: its role (hero, problem, proof, products, process, story, contact,
footer), its content in counts (heading of 9 words, 3 paragraphs, 7 bullets, 4 items with one
expanded, 2 buttons), and its picture slots. Keep the words exactly; fix only typos. If the copy is
long, keep it and give it a calm reading column rather than cutting it.

## 2. Map every block to a reference build

The art director writes the map in `direction.md`'s section plan (stage 4), not in the brief at stage 1. The builder only lists the wireframe's blocks and words in `content.md`. The map looks like this:

```text
Wireframe block               → Reference build (kit.md §2)          How the content fits
Hero: headline + text + CTA   → Hero: headline left, photo in arch    headline in the heavy serif, one
                                right                                 italic word; CTA as the kit's pill
Problem: text + picture       → Visit: photo with overlapping card   text in the cream card
Why us: 6 bullets + photo     → Origin panel, two zones              bullets as fact pairs; numbers
                                                                      (years, repairs a month) as figures
Services: 5 items             → Range cards on mustard tiles          5 cards, the first one wider
Process: 3 steps              → Fact pairs or cards from the kit      step label in the "(0N)" grammar
Story: 2 text blocks + photos → Origin panel, mirrored                statement in display type
Contact + footer              → Wordmark footer                       phone and email as large lines
```

Rules:

- **Every block gets a build from the reference.** If the reference has fewer kinds of sections than
  the wireframe has blocks, reuse its builds with different proportions and content, as the reference
  itself would. If no build fits, compose one from the kit's components and the grid.
- **Keep the wireframe's order; get the reference's rhythm from the fields.** Never move a section to
  imitate the reference's sequence. If the reference goes light → dark panel → light → accent, choose
  which of the wireframe's sections, in their own order, get the dark panel and the accent field so
  the page has the same pattern of turns (a dark panel second, an accent block last), even if the
  section that gets it is a different one. Do not give every wireframe block the same background as
  the wireframe did.
- **Content changes the size, not the build.** Seven bullets where the reference has four figures:
  seven hairline rows in the same style. A long paragraph where the reference has one line: the same
  column, more lines.
- **Same parts, new arrangement.** The mapped build is a starting point: re-compose each block
  (`inspiration.md` §1a) so the page is not the reference's sections re-filled one by one.
- **Mark the mapping in the markup.** Give each section `data-ref-band="N"` (the reference band it was
  mapped to, numbered as in `.site-refs/refs/<name>/bands/`) so `compare.mjs` can put them side by
  side.
- **Facts become the reference's devices.** Years, counts, guarantees, certifications are figures,
  labels or small captions in the kit's grammar, not plain list items, where the reference has such
  devices.
- **The wireframe's own drawing is not content.** Circles with numbers, centred icons, grey boxes, its
  font sizes are how the wireframe was sketched. Keep what they say (three ordered steps), draw it
  with the kit. A device from the wireframe may stay when it reads well in the kit's grammar (large
  step numerals set in the reference's display type, for example).
- **Picture slots get pictures** in the reference's picture style (`imagery.md` §2). A grey box is
  never delivered.
- **The brand** (logo, maybe a colour) follows SKILL.md "An existing brand".

## 2a. Long headlines from the wireframe

The wireframe's words stay exact, but a 12-word headline does not fit a reference whose headlines are
three or four big words. Fit the words, not the size of the reference's words:

1. Split the headline at its natural break and use the reference's own device for the second part
   (the muted last line, a smaller second line, the supporting sentence position): "Bicycles repaired
   and rebuilt / by hand in our workshop" + muted "since the first frame we built". All words kept, in order.
2. Size it so it runs at most three lines on desktop (four for 10+ words) while it is still the largest
   thing on the screen; widen its column before shrinking it.
3. If the face has a narrower width or the reference sets tight tracking, use that before going
   smaller.
Never cut or reword the person's copy to make it fit; say in the note if a headline is long for the
style.

## 3. Check

Put each wireframe block's band next to the reference build it was mapped to. Each pair must read as
"the reference, with this content", not "the wireframe, coloured in". Then count the signature
elements (`kit.md` §5).
