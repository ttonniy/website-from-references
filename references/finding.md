# Finding references

Use [the 2.2 page guide](page-direction.md) for additional search, capture recovery, transfer and final evidence fields.

Apply style-control.md first. All suggestions below are limited to the resolved profile. Only compatible supplied references may lead.

When the person gives no references, find them yourself, as part of the work: do not ask whether to,
and do not ask the person to choose among them. When the person gives one, it leads alone (§5). The goal is
three to five real, live, well-made sites whose **character** fits this audience, not sites that
happen to sell the same thing.

## 1. Know what you are looking for

Before searching, write four lines in `.site-refs/brief.md`:

- **Sector** (draw.mjs names: `node <skill>/scripts/draw.mjs --list sectors`) and two **adjacent
  sectors with the same character** (perfume → fashion, jewellery, gallery; construction →
  architecture, industrial design, engineering; kids' school → toys, children's books, museums for
  families; law firm → architecture studio, private bank, publishing house).
- **The six character positions** from `audience.md` §2.
- **Mood words**, three to five, in the library's vocabulary (`refs.mjs --list moods`).
- **What the page must do** (sell one product, book a table, show a portfolio, explain a service):
  the references must show that job done well, not only look good.

## 2. Only vetted sources

A reference teaches the page its taste, so it must come from a place where people with taste chose
it. A site is not a reference because it exists or because it sells the same thing: most live sites,
including most sites of the client's category, are average or templated.

| Tier | Where | Use |
| --- | --- | --- |
| **A: chosen by a jury or editors** | Awwwards Site of the Day / of the Month / of the Year and Honorable Mentions with a jury score, The FWA (FWA of the Day), CSS Design Awards (Website of the Day), Readymag Websites of the Year, Codrops Webzibition (tympanus.net/codrops/webzibition), Mindsparkle Mag (editorial website features), Behance projects marked Featured or in Best of Behance (web design), Dribbble shots by known studios with high appreciation, the bundled library's Awwwards sites, documented original studio projects with independent recognition | the **lead must be tier A** |
| **B: supports** | details.so (technique or interaction only, any clip count), motionsites.ai (concepts for a first screen or block only), designeer.xyz (finds and its gallery directory), Seesaw (seesaw.website), A1 Gallery (a1.gallery: full pages with fonts and colours), Curated (curated.design: sites and their sections), SaaSpo (saaspo.com: SaaS and AI products only), Siteinspire, Recent (formerly Godly), Minimal Gallery, Hoverstat.es, case studies on the sites of well-known design studios | supports |
| **C: open galleries** | One Page Love, Land-book, Lapa Ninja, Framer Gallery, the bundled library's One Page Love sites | at most one support, after the check in §3, never the lead |
| **Never** | a company's own site found through ordinary search, "best websites" listicles, template and theme marketplaces (ThemeForest, Webflow, Framer, Tilda templates), AI-generated galleries other than motionsites.ai | not a reference; a category leader's site may only tell you what content the audience expects (§1), never how it looks |

**Proof line.** Every reference you found gets one line in the brief, and one without proof is not
used:

```text
<name> — <url> — <tier> — <proof: award and date, jury score, curator, or "Featured on Behance"> — <why: one line>
```

The library score is a local ranking signal. Never present it as a jury score. Check the
official award page for the project, date and result. If unavailable, cite the library ID as
unverified, omit the number and rely on a separately verified lead. Record comparative fit in words.
For a details.so site the proof names the clip count ("details.so, 11 clips"). For example: `Studio North — studionorth.example — A — Awwwards Site of the Day, March 2026, 7.9 —
the price list set as a timetable`.

When you study a reference you found yourself, mark it: `study.mjs <url> --by self`. A reference the
person gave is `--by person` (the default).

## 2a. Search by character and device, not by niche

Searching "<category> website" brings the category's stock look (for a bakery: cream, rust brown,
thin serif capitals). The look must come from elsewhere:

- **At least two of three references come from other sectors** with the same character (§1), found
  by mood and by the device the idea needs (`ideas.md`), not by the client's industry.
- **At most one** from the client's own sector, and that one only if it is tier A and does not wear
  the category's stock look. Such a lead is allowed. Tie-break order: character fit, the page's job,
  a different source than the supports, newer.
- Hold every candidate against the stock-look table of `review.md` §2 (gate a) for the client's category.
- Reject any candidate whose look is the category cliché (`ideas.md` §1 lists the usual ones; for
  food: cream with brown or rust and a thin serif; for tech: dark with a neon glow; for eco: green
  with leaves), however well it is made.
- The set must differ: three references sharing one palette, one type genre or one layout are one
  reference three times.

## 2b. The hunt: a pool, a sheet, a choice

Finding references is the heart of this skill. Do it as a hunt with numbers, never as "a quick look
at the library". The gate is `.site-refs/pool/pool.jpg` plus the scoring table in the brief.

**1. Write the queries** (in the brief): the six character positions, 3–5 mood words, two or three
adjacent industries (§1), the client's industry to exclude, the device the page needs (a timetable, a
catalogue, a configurator), and the sections the page will have.

**2. Fill a pool of at least 15 candidates from at least three sources.** Pool items that are plain
URLs need a proof line before they may be shortlisted. A candidate whose pool frame is a preloader
or blocked is re-shot or dropped, never scored blind. A shortlist needs at least two sources among
its top three.


```bash
node <skill>/scripts/inspo.mjs discover --limit 24
# For extra clip sources only, refresh the index if needed
node <skill>/scripts/inspo.mjs sync
node <skill>/scripts/inspo.mjs sites --industry <adjacent>,<adjacent> --style <style> --words "<mood words>" --not-industry <client> --limit 12
node <skill>/scripts/inspo.mjs search --section <device or section> --words "<mood words>" --limit 12
node <skill>/scripts/refs.mjs --sector <adjacent>,<adjacent> --mood <w,w,w> --not-sector <client> --limit 10
```

| Source | Take | How |
| --- | --- | --- |
| curated whole sites (`inspo.mjs discover`) | primary pool | prioritise strong complete sequences and varied sectors, verify awards |
| FWA, CSS Design Awards, recognised studios | other leads | inspect original studio case, editorial selection or jury entry |
| SiteInspire and Readymag | typography and structure | inspect beyond the cover |
| details.so and MotionSites | supporting mechanisms | search for a particular interaction, never promote based on clip count |
| live galleries in a browser | 3–6 | Awwwards: the SOTD filter ignores the search text, so search by text (`awwwards.com/websites/?text=<words>`) and read the award on each site's page. Behance: search "<mood words> website", Most Appreciated. Siteinspire: use its category and style pages (search is unreliable). Seesaw: mostly tech and startups. A1, Curated. motionsites: concepts only, often generic, at most one in a pool shortlist. When a browser tool is available |

Without live access disclose missing evidence and never certify a selection from text records alone.

**3. Put them on one sheet and look:**

```bash
node <skill>/scripts/inspo.mjs pool --hunt <id> <id> ... <url> --out .site-refs/pool
```

Start with 18–24 candidates. A failed hunt still saves its sheet when at least one preview loaded.
Open each sheet in pool.json at full size. Count unique designs with visible content and identifiable vetted sources.
Check `pool.json` for preview type. A section clip cannot establish first-screen quality.
Exclude loaders, duplicate designs across sources, wrong domains and unusable previews by row number:
`node <skill>/scripts/inspo.mjs check-pool --exclude 2,7` (omit the flag if none).
Use the same `--out` as pool. Replenish and rebuild if below either minimum. If sources remain
unavailable, report the shortfall. Never count multiple clips of one design as different sites. Write one line per candidate: keep or drop, and why.

**4. Compare the shortlist** (5–8 kept) on audience, idea, execution and originality past the first fold.
Use the categories and evidence in style-control.md. Never use a clip count as a quality threshold.

Separate industry from page purpose. For a public Product site, each searched finalist must present a product and help a visitor evaluate it. A watch and an editing tool can both qualify. A shared audience alone is insufficient. Keep isolated detail sources outside the trio.

For every profile ask what would disappear if the example were reduced to its first frame. Trace a single evolving device across sections or identify the ensemble of decisions that gives the page its character. Replace a candidate when only a generic detail can survive the brief.

**5. Choose** one verified whole-site lead and two distinct supports across at least two sources.
Take at most one from the client sector. Prefer different mechanisms and page structures.
Write the proof lines (§2). Then study them (`study.mjs <url> --by self`, or
`--images` for Behance and motionsites frames).

**6. Verify before committing.** For each finalist, record gallery URL or library ID, live URL,
preview vs desktop fold, a numbered interior band, mobile evidence, updated score and verdict in the brief.
If the design has changed, discard the stale visual evidence. A past award does not automatically
qualify the replacement design. Re-score the actual page, verify its provenance or promote a verified
alternative. Concept images may inspire a block but cannot stand in for live mobile evidence.
Compare the final three side by side for repeated layouts, type and industry. If the study reports
flat or missing bands, inspect scroll frames and cite the usable frames or replace the reference.

When the person gave references, there is no hunt for the look (§5): the pool is only for block
references the lead does not show (`inspo.md` §4).

## 3. Accept or reject in a minute

Open the candidate (or its gallery screenshot) and keep it only if all are true:

- It is a **real, live site** of a real organisation or person, built in roughly the last three years.
- It fits **at least four of the six** character positions.
- It has **an idea** you can say in one sentence, not only a style.
- Its type, pictures and composition are strong on the **first screen and after it**.
- It **does the job** this page must do (shows a menu well, sells one product well, books well).
- It **works on a phone**.

Reject:

- Templates and theme demos (ThemeForest, Webflow/Framer/Tilda template marketplaces), and any page
  that looks like one.
- Anything without a proof line (§2), and anything from the "Never" row.
- The category's stock look (§2a), however polished.
- Behance and Dribbble shots that are a single UI card, a template for sale or an unfinished concept:
  take only full-page, multi-screen work of tier A quality. Concept shots the **person** gave are full
  references and usually the lead; study them with `study.mjs --images`.
- The direct local competitor of the client (the page must differ from it, not resemble it).
- Sites whose whole quality is a WebGL world or a photo shoot this build cannot honestly match: keep
  as mood only, and take the principle, not the effect.
- Three references with the same layout: that is one reference three times.

## 4. Choose the set

Three to five, and record each with one line on why:

- **Lead:** tier A, the best fit for the audience; it sets the character.
- **Two or three supports:** tier A or B (one tier C at most), mostly from adjacent sectors with the
  same character (§2a); at most one from the client's own sector.
- **At most one wild card:** a site from anywhere with one principle this page needs (a way of handling
  a menu, a price list, a timeline).

## 5. When the person supplied references

Do not add references for the look. The one the person chose is the lead (`inspiration.md` §1): its
type, palette, kit, section builds and picture style decide. Adding two "with the same character"
averages the taste away, and the person sees a page that is not their reference.

Look elsewhere only for what the reference does not show, and only in its own kit: the phone layout
of a desktop-only shot, states and motion of a still image, a section type the client needs and the
reference lacks (a price table, a form). Take these from the library or one support site whose
character matches, rebuilt with the lead's components, never with a new palette, face or card style.

When the person gave two or more without singling one out, choose the lead by (1) closeness on the
six character positions, (2) which does the page's job, (3) richer kit. Say which and why in the
brief. Resolve differences by assigning specific jobs to each reference. Preserve the client's
locked order and copy. A third example is only for a missing block or interaction, never to average
the two styles. For three or more, add none unless some could not be opened.

## 6. When nothing can be searched

With no network or browser, consult the written library notes using inspo.mjs discover. Report which links could not be verified and follow the incomplete research branch in style-control.md. Never use a gallery title as evidence of motion.
