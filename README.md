# Website from References 2.2.1

**A skill for AI agents that builds websites from references, the way a designer does.**
Give it a few links you like (live sites, Behance or Dribbble shots) and a one-line brief. It studies
the references, extracts their design system, borrows the best pieces, and builds one finished,
polished page for your client without asking questions and without cloning any one site.

![A page built by the skill from three Behance references: a dark, strict site for a modular-house builder](docs/example-desktop.jpg)

<sub>Built by the skill from three Behance real-estate concepts for "a modular-house builder in Uzhhorod,
minimal, strict, dark". Photos: Unsplash. Company and prices are sample content.</sub>

## What it does

- **Reads references properly.** Live sites are opened in a real browser and measured: typefaces,
  type scale, colours by area, sections, margins, buttons, pictures, motion libraries, the phone
  layout. Behance and Dribbble shots become contact sheets with their palettes.
- **Builds a design system before any block.** Grid, type scale, how labels, numbers and lines are
  set, a spacing scale, colours and two or three section schemes, all taken from the references.
  That is what makes a page look composed instead of assembled.
- **Takes the reference's kit, not just its mood.** Panels and their corners, buttons, cards, labels,
  lines, section builds, how the page is sorted and the picture style are read band by band and
  rebuilt. A single reference you chose leads alone; with several, no more than four of the eight big
  decisions come from one. Words, logo and pictures are always the client's own.
- **Same language, its own sentences.** It takes the reference's style and details closely and
  re-composes every section for your content, then checks both ways with `compare.mjs`: drift (the
  style got lost) and copy (a section came out as the reference's layout re-filled).
- **Works with your wireframe.** The wireframe gives sections, order and copy; the reference gives the
  look of every block. Nothing is delivered in wireframe grey.
- **Finds references itself** when you give none, only in vetted places (details.so, motionsites.ai
  and designeer.xyz searched by section, award sites such as Awwwards and FWA, Featured Behance, top
  Dribbble studios), each with proof of the award, and by
  character rather than by niche, so a bakery does not get the usual bakery look: perfume reads soft
  and exclusive, a construction company strict and dense, a kids' school warm and loud.
- **Knows what customers expect.** Section checklists by category: models and prices for a house
  builder, the menu for a restaurant, doctors and prices for a clinic.
- **Shows the product beautifully.** Pictures must show what the customer buys, be as good as the
  references' and match each other.
- **Automatic by default.** It states its reading of the brief in one line and builds. Missing details become
  sample content listed for replacement.
- **Delivers one page or a small site** (home plus up to five inner pages from one kit), as an
  artifact where the environment supports it, and edits it in place afterwards.
- **Project direction.** Keep one profile and motion level through search, implementation and review.

## Quick start

**Claude Code**

```bash
git clone https://github.com/ttonniy/website-from-references.git ~/.claude/skills/website-from-references
```

Then just ask: *"Make a site for a small coffee roastery in Lisbon, based on these: <link> <link>"*.
The skill triggers on any request to build or redesign a website.

**Updating.** A cloned skill does not update itself. Pull the latest version now and then:

```bash
git -C ~/.claude/skills/website-from-references pull
```

**Claude.ai** (Settings → Capabilities → Skills): download `website-from-references.zip` from the
[latest release](https://github.com/ttonniy/website-from-references/releases/latest) and upload it.

**Other agents** that read `SKILL.md` (Codex, Cursor and others with skill support): put the folder
wherever your agent loads skills from.

### Example prompts

```text
Make a one-page site for Brickline, a construction company in Kraków (warehouses, 120 projects since
2009). Do it like this: https://example-reference.com
```

```text
Сделай сайт для нишевого парфюмерного бренда, 4 аромата, ручной розлив. Вот референсы: <ссылки>
```

```text
Landing page for a dentist in Vienna. No references, find them yourself.
```

## Version 2.2.1

Choose references by the job of the page as well as its style. Trace a continuous device across
the whole visit or identify how several distinctive devices work together. Compare those relationships
in the finished design, including what happens between sections and on a phone.

## Version 2.2

Expand discovery beyond the bundled galleries and retain partial reference captures when a study times out.
Plan density, scale and changes in composition across the whole page. Compare the chosen devices against
implementation frames, including a characteristic movement where appropriate and its reduced alternative.
The [same-brief comparison](evals/pair.md) is a deferred evaluation for two independent runs within
one style. It runs only by request. No 2.2 benchmark results are claimed.

## Version 2.1

Include options in your message to the skill, or describe the style in ordinary language.
Use /styles to choose by number. /auto chooses from the brief. Example requests:

- `/swiss /motion-1 Design a cinema schedule in German.`
- `/editorial /premium /motion-2 Design a hotel website.`
- `/business`, `/product`, `/expressive`, `/immersive` select the other profiles.

Default /motion-auto studies movement before committing. /product builds a product website with an optional demo. Ask explicitly for an app to build a standalone tool.
Start discovery with `node scripts/inspo.mjs discover --profile swiss`. See [decisions](references/decisions.md) for contrasting directions and implementation evidence and [movement](references/motion-study.md) for recording instructions.

Motion levels are static (0), feedback (1), transitions (2) and scenes (3). Options are text
within a request. No host command registration required. See [selection](references/style-control.md),
[grid specification](references/grid.md), [media](references/production.md) and
[future evaluation](evals/styles/README.md). Three local trial builds exercised Swiss, Editorial and Product. That earlier shortlist did not enforce source diversity among the finalists. The revised selection rejects that hotel trio. No claim of full six-profile coverage.

## Version 2.0

Ask for **art direction only** to stop before code or images. For an edit, reuse the existing
direction and check just the affected interactions and layouts. For a full build, the designer
and critic share five observable decisions in `.site-refs/DESIGN.md`. This is a local project
format. No additional design service or globally installed skill is required.

Run `node scripts/check-plan.mjs` from this repository with a project’s .site-refs directory as
the argument. It checks structure, evidence paths and locked strings. Visual judgement remains
a separate step. Contributors can run `node --test evals/*.test.mjs` and use
[blind comparisons](evals/blind.md) on the same brief. These tools assess different things.
The screenshots above are earlier examples, not evidence of a v2 comparison.

## How it works

Version 2 changes how the work is done: three roles, gates between stages, content first, a build
section by section, a detail pass, and a critic who did not build the page.

| Stage | What happens | Gate |
| --- | --- | --- |
| 1. Brief | One-line reading, the audience on six character scales, facts, language, pictures available. | `brief.md` |
| 2. Content | Every section and every item in full (prices, steps, answers, microcopy) before any design. | `content.md` |
| 3. References | Yours, or found in vetted sources with proof; studied into full-size bands; the lead taken apart into its kit. | a card and kit per reference |
| 4. Art direction | One direction, a section map and five visual decisions checked on desktop and phone. Planning requests stop here. | `direction.md` + `DESIGN.md` |
| 5. Kit | Tokens and every component with its states, next to the reference's crops. | `kit.html` + states sheet |
| 6. Pictures | Product first; generated pictures checked against the client's photos for invented parts. | `imgcheck` sheets |
| 7. Build | Section by section, each rendered next to its reference band (`section.mjs`). | a pair sheet per section |
| 8. Detail pass | States, phone menu, forms, motion, accessibility, performance, SEO (`states.mjs`, `inspect.mjs`, `compare.mjs`). | 0 FAIL |
| 9. Critic | A separate critic judges the screenshots by a fixed rubric and identifies up to three concrete fixes; up to three rounds. | PASS |
| 10. Deliver | Polish, bundle, deliver privately, a short note; the person's reactions saved as lessons for next time. | |

### Why so few rules

The skill started as a strict "no ornament" skill: no labels above headings, no section numbers, no thin
lines. In a blind test on the same brief and references, a page built with no skill at all beat it,
because those rules removed exactly the structure that made the references look good. The current
version keeps only a short list of real slop (gradient blobs, icon cards, emoji icons, fake
dashboards, invented testimonials) and lets the references and the design system decide the rest. The
rebuilt page above is from the next round of the same test.

## What's inside

```text
SKILL.md              the run: stages, gates, roles
roles/                prompts for the art director and the critic subagents
references/           audience, finding, studying, system, inspiration, structure, polish, delivery,
                      imagery, copy, motion; plus background on type, colour, layout and a study of
                      247 award sites
scripts/study.mjs     measure and film reference sites; --images for concept shots
scripts/refs.mjs      search the library of studied sites by sector, mood and text
scripts/inspect.mjs   render at three widths, screenshots, breakage checks
scripts/section.mjs   one section next to its reference band
scripts/states.mjs    hover, focus and pressed states, phone menu, empty form, tap targets
scripts/imgcheck.mjs  generated picture next to the client's photo
scripts/heroes.mjs    three first screens on one sheet
scripts/inspo.mjs     search details.so, motionsites.ai, designeer.xyz
scripts/lint.mjs      catch lorem, placeholders and slop in source
scripts/assets.mjs    free pictures and clips from open collections, with credits; --sheet
scripts/bundle.mjs    inline a page into one self-contained HTML file
scripts/draw.mjs      optional section compositions and type systems from the library
library/              202 studied sites, type systems, palettes, compositions
assets/               a neutral CSS/JS foundation, scroll scenes, app UI fragments
evals/evals.json      briefs for testing the skill against a no-skill baseline
```

## Requirements

Node 22+ and an installed Chrome, Edge or Chromium (set `CHROME_PATH` if it is somewhere unusual).
No dependencies, no API keys. `study.mjs`, `assets.mjs` and `bundle.mjs` need network access. Without
a browser the skill still works and says which checks it could not run.

## Credits

Website from References is built on [tasteskill v2](https://github.com/Leonxlnx/taste-skill) by Leonxlnx (MIT, see
`LICENSE.taste-skill`): the 247-site study, the direction library, the inspector's foundation, the
scroll scenes and several reference documents come from it.

- `references/craft.md`, `hardening.md` and parts of `review.md` are adapted from
  [Impeccable](https://github.com/pbakaus/impeccable) by Paul Bakaus (Apache-2.0, see
  `NOTICE-impeccable.txt`); `references/interaction.md`, `motion-review.md` and parts of `review.md`
  from Emil Kowalski's skills (MIT, see `NOTICE-emil.txt`). Both rewritten for websites.
- Reference sites lend layouts, type settings, palettes and effects; the skill never reuses their
  pictures, words, logos or identity, and uses commercial typefaces only with a licence.
- Library photographs are served by Lorem Picsum from Unsplash under the Unsplash licence; pictures
  found with `assets.mjs` keep their own licences and are credited on the page.
- Fonts come from Google Fonts and Fontshare; check each face's licence for your use.

## License

[MIT](LICENSE)
