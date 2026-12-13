# Website from References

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
- **Never asks.** It states its reading of the brief in one line and builds. Missing details become
  sample content listed for replacement.
- **Delivers one page,** as an artifact where the environment supports it, and edits it in place
  afterwards.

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

## How it works

| Step | What happens |
| --- | --- |
| 1. Read | One-line reading of the brief, the audience on six character scales, the facts, the page language. |
| 2. Gather | Your references, or found ones from award juries and curated galleries, with proof, never random sites. |
| 3. Study | `scripts/study.mjs` measures and films live sites and reads their components; `--images` cuts concept shots into full-size section bands; `scripts/crop.mjs` zooms on a detail. The lead reference is taken apart into its kit: page map, section builds, components, picture style, signature elements. |
| 4. System | Grid, type, small-text grammar, spacing, colour, section schemes, and a borrowing map. |
| 5. Structure | Your wireframe's sections, order and copy, each mapped to a reference build; or the sections customers in this category expect. |
| 6. Words | A full copy deck in the page's language. |
| 7. Pictures | Product first: the client's own, generated, or free stock; credited. |
| 8. Build | Tokens, grid, first screen, sections from schemes, states, phone, motion. |
| 9. Check | `scripts/inspect.mjs` at 1440 / 768 / 390 fails only real breakage (grey placeholder boxes included); `--ref` checks the reference workflow. |
| 10. Polish | A checklist, then `scripts/compare.mjs`: the page next to the lead reference, section by section, with palette, rhythm, pictures, density and first-screen checks for drift, and closeness checks for copying. |
| 11. Deliver | One page, as an artifact or a folder, with a short note. |

### Why so few rules

The skill started as a strict "no ornament" skill: no labels above headings, no section numbers, no thin
lines. In a blind test on the same brief and references, a page built with no skill at all beat it,
because those rules removed exactly the structure that made the references look good. The current
version keeps only a short list of real slop (gradient blobs, icon cards, emoji icons, fake
dashboards, invented testimonials) and lets the references and the design system decide the rest. The
rebuilt page above is from the next round of the same test.

## What's inside

```text
SKILL.md              the run, the promises, the slop list
references/           audience, finding, studying, system, inspiration, structure, polish, delivery,
                      imagery, copy, motion; plus background on type, colour, layout and a study of
                      247 award sites
scripts/study.mjs     measure and film reference sites; --images for concept shots
scripts/refs.mjs      search the library of studied sites by sector, mood and text
scripts/inspect.mjs   render at three widths, screenshots, breakage checks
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

- Reference sites lend layouts, type settings, palettes and effects; the skill never reuses their
  pictures, words, logos or identity, and uses commercial typefaces only with a licence.
- Library photographs are served by Lorem Picsum from Unsplash under the Unsplash licence; pictures
  found with `assets.mjs` keep their own licences and are credited on the page.
- Fonts come from Google Fonts and Fontshare; check each face's licence for your use.

## License

[MIT](LICENSE)
