# Borrowing from references, without cloning

The person sends references because they want their page to have those sites' qualities. Borrow
them freely: a typeface, a palette, a hero composition, a section layout, an effect, a way of moving.
That is what references are for, and a page that borrows nothing from them ignores the request.

The one thing not to deliver is a **clone**: a page that is one reference again, section by section,
with the client's name pasted in. A clone looks like a template, confuses the client's customers with
another brand, and wastes what the client actually has. The rule is simple:

**Borrow pieces from the references. Assemble a page that is the client's own.**

## 1. The eight big decisions

Every page is made of eight big decisions. Count what each reference gives:

1. the hero composition (first screen);
2. the typeface(s);
3. the palette;
4. the order and set of sections;
5. the signature effect or scroll scene;
6. the navigation and footer design;
7. the style of pictures (art direction);
8. the motion character (speed, ease, what moves).

How many may come from one reference depends on what the person asked for:

| The person gave | From one reference |
| --- | --- |
| **Several references, none singled out** | up to four of the eight; the rest from the others, the library or the subject. |
| **One reference, or one they singled out** ("in this style", "like this", "I like this one"), or a reference together with a wireframe or content | it is the **lead**: up to seven of the eight. Its hero composition, type, palette, kit and section builds (`kit.md`), signature effect, nav and footer, picture style and motion may all follow it closely. The eighth, the order and set of sections, comes from the client's argument or the person's wireframe. |
| **"Exactly like this site"** | the same as above; say in the note that the look follows the reference and the content is the client's. |

A single reference that the person chose is the taste itself. Do not dilute it with added references,
the library or "the subject's own character": a page that keeps only half of the reference's
decisions is the most common reason a person says "it doesn't look like my reference at all".

What keeps a lead-reference page from being a clone is not taking less of the look. It is §2 (the
client's own words, brand, pictures and content, in the client's own order of sections) and §1a.

## 1a. Take the language, write new sentences

A reference is a language: a way of setting type, a palette and its proportions, a kit of parts
(panels, buttons, cards, labels, lines, marks), a picture style, a rhythm of light and dark fields, a
way of moving. The page speaks that language fully. What it does not do is repeat the reference's
sentences: the exact arrangement of each section.

| Take as it is (the language) | Re-compose (the sentences) |
| --- | --- |
| type: faces or their nearest free match, case, weights, tracking, muted lines | where the headline sits and how wide it runs |
| palette and the proportion of each colour, where the accent appears | which section gets the dark or accent field |
| the kit: panel shapes and corners, buttons, round controls, cards, labels, lines, marks, figures | how many items, their order, which component carries which content |
| the picture style: treatment, light, crop, the accent detail | what is shown (the client's subject) and where it sits |
| the rhythm: how often the page turns dark, how pictures break borders | the exact sequence and proportions of zones in each section |
| motion character | the signature effect, rebuilt for this content |

Rules for the sentences:

- **Every section is the client's own composition built from the reference's parts.** Start from the
  mapped build (`kit.md` §2, `wireframe.md` §2) and change at least two of: the split of zones
  (thirds instead of halves), the position and size of the picture, the number and order of elements,
  which component carries the content (rows instead of cards), where things bleed or overlap.
- **The hero especially.** Same type, kit and picture style; a different composition: the client's
  subject, placed or scaled differently from the reference's object.
- **At most two signature compositions** of the reference appear as compositions (for example the
  notched dark panel and the diagonal accent block). Small signature details (the label grammar,
  buttons, round arrows, edge captions, crosshair marks) may all appear: they are vocabulary.
- **The kit is closed.** No device the reference does not show: no new card style, no badge, no
  other button shape, no ornament. Content the reference has no part for (steps, a long list,
  a quote) is built from parts it does have (the label grammar "/ 01", figure rows, its cards, its
  statement type). If one new part is truly needed, draw it in the kit's grammar: same line weight,
  corner, type setting.
- **Check it with numbers.** `compare.mjs` scores the layout closeness of each section to its mapped
  reference band. "Very close" on a section means its sentence was copied: re-compose it. Most
  sections should come out "related": same parts, different arrangement.

The test for the whole page: a person who knows the reference says "same designer, different
project", never "the same page with another logo".

## 2. Always the client's own, whatever is borrowed

These are never taken from a reference, at any level of borrowing:

- **Words:** headlines, sentences, names, slogans. Write them from the client's inventory.
- **Brand:** logo, wordmark, brand marks, mascot, the reference's name anywhere.
- **Pictures:** photographs, illustrations, 3D renders, icons drawn for that brand, video. They belong
  to someone; use the client's own, generated, found with a licence, or drawn.
- **The idea** (SKILL.md stage 4, `ideas.md`): a reference can lend its device, but what the device shows comes
  from this subject.

## 3. Taking well

Borrowing is still design work. To make a borrowed piece fit:

- **Re-fit it to the content.** A hero layout borrowed from a fashion site holds this client's real
  first message and picture, at the sizes this headline needs (two lines or fewer).
- **Keep the system consistent.** A borrowed palette becomes the page's tokens; a borrowed typeface
  sets the whole scale; a borrowed section layout uses the page's grid and margins.
- **Typefaces and licences.** A free face (Google Fonts, Fontshare) can be used exactly as the
  reference does. A commercial face (PP, Klim, Grilli, Commercial Type…) needs a licence: use it only
  if the client owns one; otherwise take the nearest free face with the same character and set it the
  same way (size, weight, tracking, leading), and say so in the note.
- **Effects.** Rebuild the effect in the page's own code (transform and opacity, `references/motion.md`);
  never copy a reference's script files or assets.
- **Mixing.** Pieces from different references must agree on character (the six scales in
  `audience.md`). A borrowed soft serif hero next to a borrowed brutalist grid fights; choose.
- **Lead reference.** The one that fits the audience best sets the character; the others lend pieces.
  Do not average all references into a bland middle.

## 4. Writing it down

In `.site-refs/brief.md`, one line per big decision: where it comes from.

```text
Hero:       from <ref A> (left headline, picture bleeding right at 55%)
Type:       <ref B>'s face, Instrument Serif (free), same setting
Palette:    from the subject (oak, linen, ink), <ref A>'s proportions
Sections:   own order from the argument; menu section laid out like <ref C>
Signature:  <ref A>'s picture that opens to full screen, showing the dining room
Nav/footer: <ref C>
Pictures:   own direction: close, warm, daylight
Motion:     <ref B>'s slow 900ms reveals
```

Count per reference: no more than four when no reference was singled out; up to seven for the lead
reference (the table in §1).

## 5. The clone check (stage 8)

Look at your page next to each reference: first screens side by side, then your screenshots against
its film. Each of these is a `FAIL`:

1. More decisions from one reference than §1 allows (four with no lead; seven for the lead).
2. Any copied words, logo or brand mark of a reference.
3. Any picture, illustration, icon set or video of a reference.
4. A stranger who knows the reference would take your page for the same site: same words, same
   pictures, same sections in the same order with the same content. Looking like **the same studio
   made it** is not a fail; with a lead reference it is the goal.
5. More than a third of the sections come out "very close" in `compare.mjs`, or the hero does, or more
   than two of the reference's signature compositions are repeated (§1a).

Then the opposite check, which matters as much: **is the look really the reference's?** Count the
signature elements (`kit.md` §5) present on the page. With a lead reference, at least four in five
must be there and recognisable at a glance; otherwise the page has drifted to generic: borrow more
boldly (the kit, the picture style, the scale of type), do not retreat into safe defaults.
