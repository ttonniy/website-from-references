# The visual handoff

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

Run `node <skill>/scripts/check-plan.mjs` from the project root. Put each verbatim string on its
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
