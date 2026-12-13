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

**From any one reference, take up to four of the eight directly,** as close to the original as you
like. Take the rest from the other references, from the library or from the subject. With a single
reference and nothing else, the other four come from the subject and the audience reading.

When the person explicitly asks for a page "like this one" or "the same as this", take up to six from
that reference; the other two, the content and the idea stay the client's own.

## 2. Always the client's own, whatever is borrowed

These are never taken from a reference, at any level of borrowing:

- **Words:** headlines, sentences, names, slogans. Write them from the client's inventory.
- **Brand:** logo, wordmark, brand marks, mascot, the reference's name anywhere.
- **Pictures:** photographs, illustrations, 3D renders, icons drawn for that brand, video. They belong
  to someone; use the client's own, generated, found with a licence, or drawn.
- **The idea** (SKILL.md step 6): a reference can lend its device, but what the device shows comes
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

Count per reference: no more than four (six when the person asked for "like this one").

## 5. The clone check (step 10)

Look at your page next to each reference: first screens side by side, then your screenshots against
its film. Each of these is a `FAIL`:

1. More than four of the eight decisions come from one reference (six when asked for "like this one").
2. Any copied words, logo or brand mark of a reference.
3. Any picture, illustration, icon set or video of a reference.
4. A stranger who knows the reference would take your page for the same site or its template.

Then one question: does the page play in the same league and mood as the references? **Must be yes.**
If not, it has drifted to generic: borrow more boldly (scale, type, the signature effect), do not
retreat into safe defaults.
