# The run with references, on one page

Follow this page when the person gave references (and maybe a wireframe, copy, brand files). Open
another file only at the step that names it, and only the section named: for long files list the
sections with `grep -n '^##' <file>` and read that section with an offset and limit. Commands run from
the project root; `<skill>` is the skill folder, `<ref>` is `.site-refs/refs/<name>`.

| # | Do | Output | Done when |
| --- | --- | --- | --- |
| 1 | Write the one-line reading. Read client documents for facts, copy, brand (skip any access or password sections). Put copy that must stay exact in `.site-refs/client-copy.txt`. | `.site-refs/brief.md` | audience, language, facts, pictures available are written |
| 2 | Decide the lead: one reference, or one the person singled out, leads alone; add none for the look (`finding.md` §5). | brief: lead named | |
| 3 | `node <skill>/scripts/study.mjs --images <file or url> --name <name>` (concept shot) or `study.mjs <url>` (live site). Add `--by self` to a reference you found yourself (only tier A/B with a proof line, `finding.md` §2). Open every band; zoom with `crop.mjs`. | `<ref>/bands/`, `card.json`, KIT block for live sites | every band looked at full size |
| 4 | Write the kit (`kit.md` §1–5): page map, a recipe per section, the component table, the picture brief, 6–10 signature elements, the first-screen estimate and the density. Write the first-screen estimate also as `<ref>/hero.json`: `{"pictureCover": 55, "bleeds": ["top","right"], "headlineLines": 3, "headlineWidth": 45, "objectCut": true}`. | brief: kit; `<ref>/hero.json` | the kit has numbers, not adjectives |
| 5 | Brand: pick the row in SKILL.md "An existing brand" (logo only / guide with colour and face / full system). | brief: one line | |
| 6 | Wireframe (`wireframe.md`): keep its order and words; map every block to a reference build; long headlines split by `wireframe.md` §2a. Without a wireframe: `structure.md`. Sections the lead does not show well may get a block reference from details.so or motionsites (`inspo.md` §4), at most four. | brief: the map | no block left in wireframe layout |
| 6a | The idea (`ideas.md` §1–2): inventory of the client's facts, 12 ideas, strike the first three and the clichés, score, pick one with its first-screen form and one live detail; then 2–3 live sites with a similar device (Awwwards, FWA, Codrops for code). | brief: idea + how others built it | the idea passes "a competitor could not use it unchanged" |
| 7 | Tokens from the kit (palette with proportions, type set the reference's way, spacing from its density). Then `.site-refs/kit.html`: empty grid + every component; `inspect.mjs .site-refs/kit.html --sheet`; set the shots next to the reference crops. | `kit.html`, `inspect-kit/` | a button, card, label and panel look made by the same hand |
| 8 | Pictures (`imagery.md` §2): client's own, or generated from client photos with the picture brief (hero staged for the first screen, backdrop on the section's ground), or treated stock. No grey boxes. | `assets/` | every picture passes the picture test |
| 8a | Three first screens (`ideas.md` §3): `.site-refs/heroes/a.html` (reference's), `b.html` (the idea's), `c.html` (bold); `node <skill>/scripts/heroes.mjs .site-refs/heroes/*.html --ref <ref>`; score, keep one. | `.site-refs/heroes/sheet.jpg`, brief: scores | the chosen one wins on the five questions |
| 9 | Build: each section from its mapped build, **re-composed** (`inspiration.md` §1a: change at least two of zones, picture place, element order, carrier, bleed), marked `data-ref-band="N"`. Kit closed: no parts the reference lacks. | `index.html` | |
| 10 | `node <skill>/scripts/inspect.mjs index.html --ref <ref>` and `lint.mjs .` | `.site-refs/inspect/` | 0 FAIL; WARNs fixed or defended |
| 11 | `node <skill>/scripts/compare.mjs index.html --ref <ref>` | `.site-refs/compare/` | see the bars below |
| 12 | Polish (`polish.md`), bundle, deliver with the note (`delivery.md` §4: what was taken, what is missing). | artifact or folder | |

**Bars for step 11.** Fix and re-run until all hold (two rounds at most, then say what is left):

- **Language kept (no drift):** at least four in five signature elements on the page; no large colour
  the reference lacks; pictures no more colourful than the reference's when it is muted; FIRST SCREEN
  "matches" (or each gap explained); the page not more than 30% sparser, and at most half of the
  sections "taller" than their bands.
- **Not a copy:** no more than a third of the sections "very close", and never the hero; at most two
  of the reference's signature compositions repeated as compositions.

**Never:** the reference's words, logo or pictures; reordering the wireframe; cutting the client's
copy to fit; asking the person questions before delivering.
