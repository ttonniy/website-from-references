> Adapted from Impeccable with changes for this workflow. See NOTICE-impeccable.txt and licenses/.

# The craft floor

What a professional web page meets before it ships, whatever the style. These are checks on the built result, not intentions. The style comes from the references; this file is the floor under it. The floor holds the mechanics and never picks the direction: when every check is green, spend the page on the committed world, and when torn between refined and committed, commit. A pinned brief or the committed world overrides anything here except a line marked as a ban. Where another file owns a topic, this one gives the number and points there.

## Contents

1. Type setting
2. Spacing and layout
3. Colour
4. Words that work
5. Small human touches
6. Raising and lowering intensity
7. Removing what does not serve
8. The run-through

## 1. Type setting

Scale, pairing and display type are in type.md §2, §3 and §6. These are the setting rules underneath. Use the fewest roles and families that make the hierarchy unmistakable; add a second family only for a role it alone can do. Combine size, weight, space and tone, not size alone. Name type tokens by purpose, not by value.

| Item | Rule | Check |
|---|---|---|
| Body size | 16px (1rem) minimum on every screen, smaller only for a dense role or genuinely secondary text. Never lock the root size in px; leave it to the user's setting. | Computed `font-size` of `p` is at least 16px. Browser zoom to 200% breaks nothing. |
| Measure | Aim for 65-75ch; never outside 45-75ch for prose. Captions and short intros may be narrower. | `max-width: 65ch` or similar on text blocks. Count characters on a long line. |
| Leading | Tune to the face, width, language and contrast, not one ratio. Wider measure needs more leading. Starting points: body about 1.5-1.65, display headings about 1.0-1.15, smaller headings 1.2-1.3. | 75ch at tight leading looks cramped. Descenders of line one never touch ascenders of line two. |
| Light on dark | Compensate on three axes: slightly more line height, a touch more tracking, one weight step if the face is thin. | View the dark section next to a light one at the same size. They should feel equal. |
| Display size | Cap at 6rem unless the poster move is the whole idea. Use `clamp()` so it never overflows at 360px. | No horizontal scroll at 320px. |
| Tracking, display | Slightly negative is fine. Floor is -0.04em; tighter and letters start to touch. | Read "rnm" or "il" in the face at that size. |
| Tracking, caps and small labels | Add space (about +0.04em to +0.12em). Keep caps to short labels, not sentences. | Any `text-transform: uppercase` has `letter-spacing`. |
| Tracking, body | Leave at 0. | No `letter-spacing` on `p`. |
| Optical sizes | If the family has an optical-size axis, use `font-optical-sizing: auto`. Otherwise a text cut for body and a display cut for headings. | Body glyphs at 16px look open, not thin and tight. |
| Numerals | `font-variant-numeric: tabular-nums` in prices, tables and anything that counts or aligns. | Digits in a column line up. A counter does not jitter. |
| Scale and weight steps | Each role reads as its own role at a glance: steps obvious, not 400 vs 500 or 1.1 between sizes. Repeated roles stay identical on every screen and state. | Squint: heading, body, label and metadata still separate. List the distinct sizes; each pair has a clear gap. |
| Paragraph rhythm | Mark paragraph boundaries with space or with first-line indent, not both. | One system per text block. |

Type is also tested, not only set: run the real copy at every breakpoint, with the longest heading, at 200% zoom, in the narrowest container and with the font missing (fallback).

### Line breaks

- Headings and short centred blocks: `text-wrap: balance`. Body: `text-wrap: pretty`. Both degrade safely.
- `pretty` pulls a word down beside a lone last word; it does not fill the last line, and a two-word tail is fine. A single word alone on a line is the thing to fix: by wrapping, by widening the column, or by editing the copy.
- Never leave a line ending in a one-letter word or a preposition before a number. Use a non-breaking space: `10&nbsp;kg`. Slavic and Romance languages need this most.
- A hard `<br>` in a heading belongs only between phrases, after you have looked at it at 360, 768 and 1440px. A break that works on desktop often lands mid-phrase on a phone.
- An uneven break can carry meaning (a headline landing on one word for weight, a poster line, a pull quote). Make it deliberate on that element and keep it rare.
- Rag: a long line then a very short one, repeated down a paragraph, is a bad rag. Change the measure by 2-4ch and look again.
- Justified text only with `hyphens: auto` and a measure of 60ch or more; left-aligned is the safe default.
- Centred text only for short blocks, three lines at most.

### Hyphenation

- Set `lang` on `<html>`. Without it the browser cannot hyphenate or pick the right quotes.
- Body copy in narrow columns: `hyphens: auto`. Headings: `hyphens: manual`, and edit the words.

### Font loading

Details are in type.md §5. The floor:

- Load only the families, weights and scripts actually used. As few files on first load as the hierarchy allows.
- `font-display: swap` or `optional`. Text is never invisible.
- A fallback adjusted with `size-adjust`, `ascent-override` and `descent-override` so the swap does not move the layout.
- Check: throttle to Slow 4G, reload, watch whether the heading jumps when the font arrives. It should not.

## 2. Spacing and layout

Margins, grid and empty space are in layout.md §2 and §4. Layout turns priority into reading order, grouping and rhythm. Diagnose the structural problem before moving boxes.

### One scale, used

- Pick a documented scale on a 4px base (an 8-only scale misses the useful middle steps) and use only its steps, for example 4, 8, 12, 16, 24, 32, 48, 64, 96, 128. Define them as custom properties with names by role.
- Use `gap` for sibling rhythm instead of child margins.
- Check: search the CSS for pixel values in `margin`, `padding` and `gap`. Anything off the scale needs a reason. Read computed values in the render.

### Proximity

Group by meaning first. Use proximity before adding boxes, borders or decoration. Starting values, then judge by eye:

| Relationship | Gap |
|---|---|
| Label to its field, caption to its image | 4-8px |
| Heading to its paragraph | 12-16px (display size: 16-24px) |
| Paragraph to paragraph | 0.75-1em |
| Item to item inside a group | 16-24px |
| Group to group | 48-64px |
| Section to section | 96-160px on desktop, 64-96px on a phone |

- Always clearly more space above a heading than below it. A heading belongs to what follows.
- Squint test: blur your eyes. You can still name the primary element, the secondary one and the major groups, in that order. If everything sits at the same distance, there is no grouping.
- Depth only where it clarifies state or hierarchy. A shadow has an offset and a soft blur; a zero-offset coloured halo is decoration.

### Alignment

- Every element sits on a declared edge: the left margin, a grid column line, or the centre. Keep to a few lines.
- Check: draw a vertical line down the page in dev tools. Text, image edges and buttons share few left edges, not drift by 8px here and 12px there.
- Buttons in a row share height, baseline and radius. Icon and label share one optical centre line.
- Make optical corrections only after looking at the render, not by formula.

### Optical alignment

- Large headings at the left margin look indented by the side bearing. Pull display type left by a small amount (about -0.04em to -0.08em) so the stem lines up with the body below.
- Round and pointed shapes (O, play triangles, circles) overshoot or shift 1-2px to look aligned with square ones. A play icon in a circle sits 2-3px right of centre.
- Icons next to text: size to the x-height plus a little, align to the text midline, not to the box.

### Density per screen

- One viewport carries one main idea, one primary action and a small number of items: about 3-4 groups, or a headline plus a supporting line plus one button plus the image.
- A decision point shows at most about 4 options; 5-7 needs grouping; 8 or more is overload. Primary navigation: 5 top-level items at most.
- A section with more than six equal items loses scanning. Split it, rank it (one large, the rest small), or cut.
- Check: take a screenshot of each viewport and name its single message in five words. If you cannot, it holds too much.

### Structure and adaptation

- The topology fits the content. Repeated cards or columns are for genuinely equivalent items, not a framework default. Cards inside cards are always wrong.
- Responsive change is structural: what reorders, collapses, reflows or stays fixed follows what matters. DOM and focus order agree with the visual order.
- Small marks keep a usable touch target. Check long content, empty states, sticky elements and overlays for structural failure.

### Rhythm between sections

- Vary, do not repeat. Alternate dense and spacious, tall and short, text-led and image-led. Three sections of one shape in a row reads as a template (tells.md §5).
- Hold section spacing to one or two values, then break the pattern once for emphasis.
- At least one peak (largest type or image), a few quiet passages, and an ending. Layout.md §6 and §8 cover how.
- Check: shrink the full page to 15% width. You see varied bands, not a stack of identical slabs.

## 3. Colour

Roles, proportion and banned families are in colour.md §2, §3 and §9. Colour is hierarchy, meaning and atmosphere; it is never decoration with no relation to hierarchy, state, content or the world.

### Roles

Build roles, not a bag of swatches: canvas and raised surface, primary and muted text, action, focus and selection, borders, the accent with its hover and pressed state, status colours (error, success, warning) if the page has forms or alerts, data colours if there are charts. Define each once as a custom property and use the property everywhere. Let the strongest colour own a deliberate region or role instead of scattering small accents, and keep the primary action's colour for the action. Dosage follows the brief: a restrained page and an immersive one are both valid; there is no fixed percentage rule.

For a new palette prefer OKLCH: vary lightness and reduce chroma near white and black. Prefer explicit colours over chains of translucent overlays, which make contrast depend on what is behind.

### Contrast

| Item | Minimum |
|---|---|
| Body, small text and placeholder | 4.5:1 |
| Large text (24px, or 19px bold) | 3:1 |
| Icons, input borders, controls, focus rings | 3:1 against what they sit on |
| Text on photographs | Check the worst area behind the text, not the average |

- Check with a tool on the real pair in every state: hover, disabled, visited, selected, over an overlay, and in both themes. Do not trust eyesight.
- Text on a coloured surface takes a tint of that surface's hue or the foreground colour, never flat grey.
- Muted text still needs 4.5:1. Light grey on white is the most common failure.
- Colour never carries information alone: add text, shape, icon or position. For data, vary lightness, shape, label or pattern too. Simulate common colour-vision deficiencies.

### Neutrals

- Tint neutrals toward the brand hue only when it creates cohesion (a very small chroma is enough). Plain grey is valid when it serves the world. Do not leave neutrals that match nothing next to a tinted palette.

### Dark mode and dark pages

See colour.md §6 for style. A dark theme is composed, not the light one inverted.

- Background not pure black; a trace of hue. Raise surfaces by lightness steps, not shadow; shadows barely read on dark.
- Text not pure white; muted text clearly dimmer but still passing contrast.
- Lower the accent's saturation from its light-page value; a vivid accent glows on dark. Thin borders at low white opacity.
- Light text on dark gets the type compensation in §1.
- If you support both, use `prefers-color-scheme` plus a visible switch. Check every page in both; photos and logos need a dark variant.

## 4. Words that work

Voice and headlines are in copy.md. These are the functional micro-texts that most pages get wrong. Per state decide: the one fact the visitor needs now, the action next, only context that changes the decision. Say each idea once; if the heading already explains the state, the intro adds new information or goes.

### Buttons and links

- A button names its result: "Book a tasting", "Send message". Not "Submit", "OK", "Click here", "Learn more". Describe what happens, not the gesture.
- Verb first, two to four words. One primary action per viewport; secondary actions look quieter.
- Same action, same label and same noun everywhere.
- Link text makes sense out of context. Icon-only controls get an accessible name.
- Destructive actions name the object and the consequence; prefer undo to a confirm; a confirm names the action on the button, not Yes/No/OK.
- Check: read every button aloud with no surrounding text. Each tells what happens.

### Form microcopy

- Label above the field, always visible. A placeholder is an example, never the label.
- Mark optional fields as "optional"; required and optional treatment is consistent. State format and eligibility before submission.
- Hint text only for what people will not guess: format, why you ask. No hint that repeats the label.
- The submit button says what happens: "Request a quote". Under it, one short line if trust matters: what happens next, how soon.

### Errors

An error says what failed, why if known and useful, and how to recover. It sits next to the field, announced accessibly, not only at the top.

| Weak | Better |
|---|---|
| "Invalid input" | "Enter your email like name@example.com" |
| "Error 500" | "We could not send your message. Try again, or write to hello@..." |
| "Required" | "Add your name so we know who to reply to" |

- No blame, no internal codes as the main message, no promise of a cause or fix the system cannot know. Serious tone for payment, privacy, deletion and blocked work; warmth is welcome, jokes are not.
- Keep what the user typed. Never clear a form on error.
- Check: trigger each error on purpose and read it as someone who never saw the page.

### Empty states and in-between states

- Distinguish first use, no results, filters, permission and failure. A search with no result says what was searched and offers a next step.
- A gallery with no items yet says when, or hides.
- Loading text names the real operation and sets an honest expectation. Show determinate progress when you have it; never invent progress.
- Success confirms the outcome and mentions the next step only when it changes what to do: "Sent. We reply within one working day."
- 404: one line saying the page is not here, a link home, a link to the main sections.

### Length

- Cut every sentence that explains what the heading said. Check: remove each sentence in turn; if nothing is lost, it stays removed.
- Alt text carries the image's information; decoration gets empty alt.

## 5. Small human touches

Delight is product character shown in a small, specific moment, not a layer of generic whimsy. State in one sentence what the visitor should feel and why it belongs to this subject. It is a seasoning, never the meal. Do not manufacture a celebration for an ordinary click.

Where it fits: a 404 or empty state; the moment after success; the end of the page or colophon; a cursor, selection colour or focus ring in the page's own colour; a hover that reveals a real detail; copy that sounds like the person behind the business. On a tool or reading page, keep it to meaningful moments (first use, completion, recovery). On a showcase page it may run through voice, composition and motion while the work stays the focus.

| Rule | Check |
|---|---|
| One idea, used sparingly. | Count the moments. Many feels like a theme park. |
| It comes from the subject (the bakery's flour dust), not from stock confetti and emoji. | Could this sit on another business's site? Then it is generic. |
| It never delays, blocks or hides the task. No fake work or staged waiting. | Do the main task with the effect on and off; the time is the same. |
| It survives repetition. Charm once becomes friction daily. | Imagine the hundredth visit. |
| It respects reduced motion, keyboard and touch, and carries no information alone. Loops that are not essential stop when hidden. | Turn on `prefers-reduced-motion`; the page still makes sense. |
| No sound without consent; mute is honoured. | Load the page: silent. |
| Not on errors that cost money or time, in legal or medical text, or in a serious brand. | Read the context aloud. |

## 6. Raising and lowering intensity

Decide the direction first, then change the few things that carry it. Scope is literal: "everything else stays" means touch only the named target. Do not restyle neighbours, and do not add colours, fonts, radii or shadows the page does not already own; if the system cannot express the direction, say what addition is needed and why instead of adding it. Reaching for more effects is the opposite of bold.

### Making a flat section stronger

A section looks flat when it opts out of the page's own strongest moves. Look at the display type, the motif, the density and the colour field elsewhere, and bring those to the section.

1. Choose the one decisive move: size, a colour field, a crop, a scale jump, a break in the grid.
2. Make it fully. A timid nudge does nothing; a real jump does.
3. Quiet everything around it so the move is legible. If everything gets louder, the section gets flatter.
4. Let it be a peak in the scroll: a change in density and pace from its neighbours.
5. Use only the page's own fonts, colours and motifs. Stronger looks more like the same site, not a new one.

Skeleton test: remove the words and look at the bare structure. If it still tells you what matters, the design is doing the work. If it only works with the words, the strength is in the text size. A picture or artifact placeholder names a job (anchor, evidence), not a spot for a decorative photo.

### Making a loud section quieter

| Dial | Move |
|---|---|
| Saturation | Lower to about 70-85% of its value; neutrals carry more, accent is about the last 10% on this pass. |
| Size | Reduce the largest type a step or two; reduce the jumps between sizes. |
| Weight | Heaviest weights drop (900 to 600, 700 to 500); heavy weight is only for the one thing that must win. |
| Contrast | Soften extreme pairs, but keep 4.5:1. High contrast only where it matters. |
| Motion | Shorter distances (10-20px, not 40px), gentle ease-out, fewer elements moving; no bounce or elastic. Remove what has no purpose. |
| Spacing | Even out extreme jumps; consistent rhythm calms. |
| Decoration | Remove gradients, glows, stacked shadows, thick borders, badges and icons that repeat information. |
| Greys | Warm or cool tinted greys, never grey on a colour. |

Quieter does not mean blank, grey or generic. Generic quiet is grey text on white, one sans at one weight and a grid of identical cards. Keep one point of tension and a point of view, or the page goes lifeless.

### Checks for both

- Everything outside the target is unchanged. No new colour, font or radius appeared.
- Claims and content stay true; do not invent proof to look strong.
- Anything that drives an action still works and is still findable.
- At 15% width in the full-page screenshot, the intended peak is where you meant it.

## 7. Removing what does not serve

Most pages improve by taking things away. Ask for each element what it does for the visitor; if you cannot answer, remove it. Simplicity removes obstacles, not features. Mystery is not minimalism.

### Find the 20%

- Name the one thing the visitor must do. Everything that does not lead to it or support trust is a candidate for cutting.
- Rank the content. Keep the top few, move the rest to a second page or a link.

### What to cut

| Layer | Cut |
|---|---|
| Structure | Sections that repeat the same promise; pages reached by one link nobody takes; tabs hiding what should be visible. |
| Navigation | More than 5 top-level items. Keep the one primary call to action in the header. |
| Visual | Decorative gradients, shadows, borders and icons with no meaning. When simplifying, aim for 1-2 colours plus neutrals, one family, 3-4 sizes, 2-3 weights. |
| Layout | Nested boxes. Equal-weight grids where one item should lead. Sidebars that can move inline. |
| Interaction | Modals for things that need neither interruption nor protected focus; carousels; effects that delay reading; extra steps. |
| Copy | Jargon, filler openings ("Welcome to our website"), repeated claims, hedging, three adjectives where one works. Active voice. |
| Code | Unused CSS, a library for one effect, five variants where three cover everything. |

### The step after cutting

- Fill the freed space with proportion, not new content (layout.md §4). Keep one obvious next action.
- Do not delete anything needed for legal, accessibility or conversion reasons without saying so.

## 8. The run-through

Do this once, on the built page, in one batch of screenshots at 360, 768 and 1440px. Fix what one look shows before looking again.

1. Real copy in, not placeholder. Longest and shortest values of every field.
2. Measure, leading, size steps and line breaks per section (§1).
3. Spacing from the scale, grouping visible, shared alignment lines, squint test (§2).
4. Contrast on every state, neutrals consistent, dark surfaces stepped (§3).
5. Every button, error and empty state read aloud (§4).
6. At most a few small touches; none in the way (§5).
7. One peak, calm elsewhere, nothing without a job (§6, §7).
8. Hover, focus, active, disabled, loading and error states visible, plus keyboard focus on every control. Real, working controls.
9. Motion: one authored moment, not scattered effects and not the same entrance on every section. Exponential ease-out starting from an already-visible default. Blur, backdrop-filter, clip-path, mask and shadow are fair game when they stay smooth.
10. Browser-drawn parts themed from the palette: `::selection`, `caret-color`, `accent-color`, scrollbars (`scrollbar-color`), focus ring, link `text-underline-offset`, tabular numerals in data, `color-scheme`. This is the quiet signal that the page was built, not assembled.
11. Coverage: every brief requirement is present and findable within seconds.
12. Refuse list, held against the screenshots:
   - Same-size icon, heading and text cards as the page structure; the big-number-plus-small-label stats template; section numbers (01/02/03) unless the sequence matters; a modal for a task needing no interruption.
   - **Ban:** a kicker or eyebrow label above a heading, unless a reference **the person gave** sets labels this way (then use its grammar, `tells.md` §4). The heading carries its own weight; delete the label.
   - Gradient text; glass and blur as decoration; a coloured `border-left` or `border-right` above 1px on cards or callouts; hard offset shadows (`4px 4px 0`) outside a truly neobrutalist world; sparklines, rings and soft rounded boxes standing in for content.
   - Monospace as a costume for "technical"; a system display face (Impact, Arial Black, the platform sans) as the display voice; emoji or Unicode glyphs as an icon system (draw icons in one stroke and weight); circle or polygon masks faking an organic contour (cut the real image); light or dark chosen by category instead of by who uses it, where and under what light.
13. Continue with hardening.md for access, responsiveness, speed and sharing, then polish.md for the final comparison.
