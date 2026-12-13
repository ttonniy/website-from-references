# Polish and comparison

The last 20% of the work is where a page goes from "fine" to "professional". Do it on the screenshots
the inspector saved, not from memory of the code.

## 1. The polish checklist

**Grid and alignment**
- Every text block starts on a grid column; count the distinct left edges on a screen (two or three is
  right, five is a mess).
- Pictures align with text edges or the page edges, never float at arbitrary offsets.
- Outer margins equal on both sides at every width.

**Spacing**
- Every gap comes from the scale. The space between sections is the same everywhere and clearly larger
  than any space inside a section.
- Headings sit closer to their own text than to the previous section.
- No screen is mostly empty unless it is the one deliberate pause.

**Type**
- Five to seven sizes on the page, no more. Display used once or twice.
- Headlines fit their column without a lonely last word; break lines by hand (`<br>` or `text-wrap:
  balance`) where needed.
- Body 16–20px, line length 45–75 characters, full contrast.
- Labels, numbers and captions all set the same way.
- No orphans in short paragraphs (`text-wrap: pretty`).

**Pictures**
- All pictures pass the picture test (`imagery.md` §2): the product, beautiful, consistent.
- Same corner style, same treatment, crops that keep the subject (`object-position` set on purpose).
- No picture is stretched, blurry or upscaled beyond its size.
- Text over a picture sits on a calm area, with a scrim only if needed.

**Components and states**
- Buttons and links look the same everywhere; hover and focus are visible and consistent.
- Lists, figures, cards are the same component each time they appear.
- Forms have labels, sensible sizes, a visible success state.

**Phone**
- The first screen says what and where, with the action reachable by thumb.
- Nothing is a squeezed desktop layout: rows stack, figures go two by two, pictures keep their subject.
- Menu opens and closes, tap targets at least 44px.

**Motion**
- One reveal style everywhere; nothing waits too long to appear; reduced-motion users see everything.

## 2. Compare with the references

Put the first screen and two or three later screens of your page next to the same of each reference.
Answer in writing, one line each:

1. **Composure:** is it as orderly and calm as the references? Where does it look busier or emptier?
2. **Type:** does the type look as controlled (sizes, weight, spacing)?
3. **Pictures:** are they as good? Which one is the weakest; replace it.
4. **Details:** do the references have small things yours lacks (labels, numbers, lines, captions,
   hover states, a footer with real rows)?
5. **Same league:** would someone who knows the references accept yours next to them?
6. **Compare:** run `compare.mjs` (SKILL.md step 10) and read its report before the rest.
7. **Same kit:** zoom on a button, a card, a label and a panel of yours next to the reference's at the
   same size. Do they look made by the same hand (shape, corner, icon, case, spacing)?
8. **Signature elements:** go through the list from `kit.md` §5 and mark each present / missing. With
   a lead reference, at least four in five must be present.
9. **Wireframe blocks:** if there was a wireframe, does any block still look like the wireframe (a
   centred heading over a grey box, plain bullets)? Rebuild it from its mapped build.
10. **Not a copy:** sections `compare.mjs` calls "very close" are re-composed (`inspiration.md` §1a).

Fix the biggest gaps (always every missing signature element, then the three biggest of the rest),
re-render, look once more. Then the clone check (`inspiration.md` §5).

## 3. Score, briefly

For the delivery note and your own sense of quality, score 1–10 on: first impression, structure and
grid, type, pictures, details and states, phone. A page under 7 on any of these is not finished.
