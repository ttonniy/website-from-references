# The visual handoff

Use [the 2.2 page guide](page-direction.md) for additional search, capture recovery, transfer and final evidence fields.

Write one short `.site-refs/DESIGN.md` shared by all pages. Keep the existing project design
system authoritative. This is a local working format, with no external service required.
Keep the section sequence and copy in their own files.

## Observe, then decide

For the lead, identify what the eye finds first, what reinforces it, and why the relationship
matters for this visitor. Test the hypothesis by imagining the accent, crop or whitespace
removed. Keep only features whose removal changes the reading. Convert each to a concrete
decision for this client's content. Distinguish a measurement from a visual estimate.
A gallery still cannot establish a hover, a phone layout or scroll timing.

For a new design, write the goal and audience in one line. Specify the grid and spacing,
type roles with a fallback supporting the actual alphabet, palette by purpose, controls and
focus states, picture treatment and motion with a reduced alternative. Reuse an existing
brand's values. For each picture specify subject, crop, focal point on phone and provenance.
Use a compact list. Leave out irrelevant sections.

## Five checks

Choose exactly five distinctive, observable decisions before building. Use one line each
with four fields separated by vertical bars. Use each identifier S1 through S5 once. Example:

```md
- S1 | refs/lead/desktop-fold.jpg | Title spans seven columns above the index | Wrap at a phrase boundary in two lines
- S2 | refs/lead/bands/02-light.png | Price and capacity share a baseline | Keep both visible under the object
- S3 | client | Blue marks the active choice with an underline | Retain underline in the compact selector
- S4 | original | The selected hour aligns three schedules | Stack days under the selected hour
- S5 | original | Focus reveals the same caption as hover | Keep the caption visible without hover
```

Replace the example with real evidence. Paths are relative to .site-refs. Use `client` for
a supplied requirement and `original` for a decision made for the task. Explain those origins
in the brief or section map. Cite S1–S5 next to the relevant sections in direction.md.
Locked requirements always apply, even when outside these five checks. Keep each fixed through
review unless the client changes scope or a documented accessibility conflict requires revision.

Run `node <skill>/scripts/check-plan.mjs --lead <slug>` from the project root. Supply the reference directory name under refs. Omit --lead only without captured evidence. Put each verbatim string on its
own line in client-copy.txt, without bullets or comments. The command checks files, evidence
paths, IDs and locked copy. A person or agent must still judge the visual evidence, order,
phones and originality. If Node is unavailable perform these checks manually.

## When the obvious idea feels generic

Try one different medium before adding more galleries. Choose a device for the job.

| Visitor needs to | Study | Transfer | Reject when |
| --- | --- | --- | --- |
| Compare times | printed timetable | shared time axis and aligned rows | times are unknown |
| Judge scale | product packaging | a fixed frame and consistent unit labels | photos lack a common scale |
| Find a record | archive index | stable keys, hover and focus preview | IDs mean nothing to visitors |
| Recognise a title | street poster | one long-distance mark, close-up detail | the title loses legibility |
| Understand a process | exhibition sequence | one object changing state across steps | movement hides the explanation |
| Explore a place | wayfinding | landmarks and persistent orientation | the mobile route becomes ambiguous |

Use a principle, never a borrowed artwork. If two directions remain equally plausible, compare
a short proposal for each on the same brief and available media. Pick one before building.
Do not start extra agents or research by default. On a thin brief, use the visitor's action,
known constraints and actual materials. Never base the concept on invented history.

## From research to execution

Work in this order for a fresh design. Do not copy anything other than compositional principles. Do not begin the site in parallel with the search.

1. After lock create concepts.json. Use three options, each with id, idea, composition, type, image, rhythm, interaction and continuation (second act). Use stable short names for the five structural axes. Vary composition and at least two other axes per pair. A palette swap, repositioned logo or changed heading line count does not qualify. Select choice by id and explain why it beats both alternatives for this audience. For Editorial add sequence and crop to the winner. For adjacent designs in this task include previous as an array of their five-axis descriptions. Compare known work in the project folder or supplied by the user. Never scan unrelated projects. No personal preference database.
2. Keep five DESIGN.md rows. Three or more must derive from references for a full trio. With one supplied source use at least two. Include the lead and each support. Cite the primary local frame for a hybrid. Record each row under its id in transfer.json. Use original or client with an empty refs list only where justified. A hybrid must combine multiple studied sources. Record one hero composition and at least one referenced idea below the fold. Use real selectors. A selector may identify a cropped picture, an interaction, or a full composition. At level 2–3 include an aspect motion with trigger and reduced. If a reference is visibly animated, adapt a studied movement. Document a reason for each exceptional omission.
3. For Product websites add a product object mapping promise, demonstration, benefit and action to four distinct selectors. Example entry for a hybrid (one of five):
~~~json
{"S1":{"kind":"hybrid","refs":["folio","press"],"aspect":"composition","hero":true,"principle":"Title enters the photograph at the fold shared with the index","adapt":"Place the artist name across the score break","selector":".opening","mobileSelector":".opening","test":"The same horizontal rule joins the name and first beat"}}
~~~
4. Run check-plan, then verify-design for the opening and final. Compare actual implementation/<stage>/{1440,390}.jpg and the grid layers to the chosen frames. Record where each principle is visible under observed.S1 etc in the review. Check movement separately. A selector passing only proves a visible target. Reject work that repeats a previous formula even if fields use different words. Keep the final page original.
