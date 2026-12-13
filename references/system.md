# The design system

The difference between a page that looks designed and one that looks assembled is rarely a single
element. It is that every element obeys the same few decisions: one grid, one spacing scale, a short
type scale, one way of setting small text, a few repeated section schemes. Write these decisions down
before building any section, take them from the references, and then never improvise outside them.

## 1. Read the system off the references

For each reference, from its measurements and screenshots, note:

| Question | What to look for |
| --- | --- |
| Grid | How many columns? Where do text blocks start (left edges)? Are the outer margins narrow (16–40px) or wide? Does content run edge to edge? |
| Visible structure | Are there hairlines (column rules, row dividers, a line under the nav)? Section numbers "(01)"? Labels in a left column? Corner marks? |
| Type | One family or two; how big the display is relative to the screen (vw); how many sizes; how labels are set (uppercase, tracking, size). |
| Small text | Labels, captions, meta (year, area, price): their size, case, colour, and where they sit relative to the big text. |
| Spacing | Gap between sections; gap between a heading and its text; padding inside rows. |
| Section build | The two or three layouts that repeat (see §3). |
| Colour | Ground, surface, ink, muted ink, line colour, accent; how rare the accent is. |
| Pictures | Size relative to the screen, corners, light, colour treatment, where text sits on them. |
| Motion | What moves, how far, how fast. |

What all references share becomes the system. Where they differ, the lead reference decides. With a
single or singled-out reference, the system is that reference's, read in full with `kit.md`: its
components and section builds, not a generic set coloured in its palette.

## 2. Write it as tokens

```css
:root {
  /* grid */
  --cols: 12; --gutter: 24px; --margin: clamp(16px, 2.5vw, 40px); --max: 1600px;
  /* spacing scale: use nothing else */
  --s1: 4px; --s2: 8px; --s3: 12px; --s4: 16px; --s5: 24px; --s6: 32px;
  --s7: 48px; --s8: 64px; --s9: 96px; --s10: 128px; --s11: 160px;
  /* type */
  --font: "Inter Tight", system-ui, sans-serif;
  --t-display: clamp(56px, 9vw, 160px);  /* one band per page */
  --t-h1: clamp(40px, 5.2vw, 88px);
  --t-h2: clamp(30px, 3.4vw, 56px);
  --t-lead: clamp(20px, 1.6vw, 26px);
  --t-body: 17px;
  --t-small: 13px;                       /* labels, captions, meta */
  --lh-tight: 0.98; --lh-head: 1.05; --lh-body: 1.55;
  --track-display: -0.04em; --track-head: -0.02em; --track-label: 0.06em;
  /* colour */
  --ground: #0f0f0e; --surface: #171716; --ink: #f2f0eb; --muted: #9a978f;
  --line: rgba(242, 240, 235, 0.14); --accent: #c9a46a;
  /* shape and motion */
  --radius: 0; --ease: cubic-bezier(.2,.7,.1,1); --dur: 700ms;
}
```

The values above are an example of a strict dark system; take yours from the references. Rules:

- **Spacing** from the scale only, and the scale taken from the references' density (`kit.md` §4b):
  a reference packed tightly gives small section gaps and panel padding; do not fall back to a roomy
  default.
- **Muted colours and contrast.** Keep the reference's muted ink for what it is used for (the muted
  headline line, captions). Text from 24px (19px bold) needs 3:1, smaller text 4.5:1; if the
  reference's grey falls short, darken it just enough, same hue, same role. Inside a section, small steps; between sections, one large step
  (often `--s10` or `--s11` on desktop), the same everywhere.
- **Type**: five to seven sizes in all. Display is used once or twice (a wordmark band, the hero line);
  headings are large but sized to fit their column; body never below 16px; labels 12–14px.
- **Lines** (if the references use them): one colour (`--line`), one weight (1px), used for one
  purpose each: under the nav, between list rows, above a figure row, as column rules. Never as
  decoration.
- **Labels and numbers** (if the references use them): one style for all, placed consistently (for
  example top of the left column, aligned with the section heading's first line).

## 3. Section schemes

With a lead reference, its section builds (`kit.md` §2) are the schemes; use the table below only to
fill a gap. Otherwise pick two or three that fit the references and build every section from them. Common ones on
professional minimal sites:

| Scheme | Build |
| --- | --- |
| **Label column** | Columns 1–3: section label (and number). Columns 4–12: heading, text, content. The most reliable scheme for strict pages. |
| **Statement** | A large paragraph (lead size or h2) across columns 5–12, figures in a row beneath divided by lines. |
| **Picture with text on the grid** | A full-bleed or wide picture; heading and one sentence placed on grid columns over a calm part of it or beside it. |
| **Split** | Picture in columns 1–6, content in 8–12 (or mirrored); the picture can stay pinned while the text scrolls. |
| **Row list** | Rows divided by lines: name, two or three attributes, value at the far right; hover reveals a picture. Perfect for models, services, projects, prices. |
| **Figures** | Three or four numbers in a row, each with a short caption, on the grid. |
| **Gallery band** | Two or three pictures of planned different sizes on the grid, aligned top or bottom, never randomly offset. |
| **Closing** | The name or a big call line across the width, contact details on the grid, footer rows. |

Vary proportions, picture size and content between sections; keep the scheme vocabulary small.
Neighbouring sections may share a scheme; what they must not share is the exact same picture-text
arrangement twice in a row.

## 4. The phone

The system has a phone version: margins 16–20px, one or two columns, label above the heading (not in
a side column), display reduced but still dominant, row lists stacked with their value under the name,
tap targets at least 44px, the nav as one button. Compose it; do not let it collapse by itself.

## 5. Check the empty system

Before filling content, render the page with grey blocks at 1440, 768 and 390: if the empty grid,
margins and section rhythm already look orderly, the page will. If they do not, no picture will save it.
