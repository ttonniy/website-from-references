# Finding references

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
| **A: chosen by a jury or editors** | Awwwards Site of the Day / of the Month / of the Year and Honorable Mentions with a jury score, The FWA (FWA of the Day), CSS Design Awards (Website of the Day), Readymag Websites of the Year, Codrops Webzibition (tympanus.net/codrops/webzibition), Mindsparkle Mag (editorial website features), Behance projects marked Featured or in Best of Behance (web design), Dribbble shots by known studios with high appreciation, the bundled library's Awwwards sites, **details.so** (real sites, by section) and **motionsites.ai** (first-screen and block concepts), searched with `inspo.mjs` (`inspo.md`) | the **lead must be tier A** |
| **B: strict curation, human-picked** | designeer.xyz (finds and its gallery directory), Seesaw (seesaw.website), A1 Gallery (a1.gallery: full pages with fonts and colours), Curated (curated.design: sites and their sections), SaaSpo (saaspo.com: SaaS and AI products only), Siteinspire, Recent (formerly Godly), Minimal Gallery, Hoverstat.es, case studies on the sites of well-known design studios | supports |
| **C: open galleries** | One Page Love, Land-book, Lapa Ninja, Framer Gallery, the bundled library's One Page Love sites | at most one support, after the check in §3, never the lead |
| **Never** | a company's own site found through ordinary search, "best websites" listicles, template and theme marketplaces (ThemeForest, Webflow, Framer, Tilda templates), AI-generated galleries other than motionsites.ai | not a reference; a category leader's site may only tell you what content the audience expects (§1), never how it looks |

**Proof line.** Every reference you found gets one line in the brief, and one without proof is not
used:

```text
<name> — <url> — <tier> — <proof: award and date, jury score, curator, or "Featured on Behance"> — <why: one line>
```

For example: `Studio North — studionorth.example — A — Awwwards Site of the Day, March 2026, 7.9 —
the price list set as a timetable`.

When you study a reference you found yourself, mark it: `study.mjs <url> --by self`. A reference the
person gave is `--by person` (the default).

## 2a. Search by character and device, not by niche

Searching "<category> website" brings the category's stock look (for a bakery: cream, rust brown,
thin serif capitals). The look must come from elsewhere:

- **At least two of three references come from other sectors** with the same character (§1), found
  by mood and by the device the idea needs (`ideas.md`), not by the client's industry.
- **At most one** from the client's own sector, and that one only if it is tier A and does not wear
  the category's stock palette.
- Reject any candidate whose look is the category cliché (`ideas.md` §1 lists the usual ones; for
  food: cream with brown or rust and a thin serif; for tech: dark with a neon glow; for eco: green
  with leaves), however well it is made.
- The set must differ: three references sharing one palette, one type genre or one layout are one
  reference three times.

## 2b. Search in this order

1. **The trusted sources, by section** (`inspo.md`): `inspo.mjs sync`, then search details.so,
   motionsites and designeer by the sections the page needs, the character and adjacent industries;
   look at the previews on one sheet and keep only what fits. This also gives **block references**:
   how one kind of section is built on a real site.

2. **The bundled library**, offline (202 sites with their idea, type, colour, hero and what to
   steal). `refs.mjs` shows tier A only (Awwwards Sites of the Day, score 7.5 and up) unless told
   otherwise:

   ```bash
   node <skill>/scripts/refs.mjs --sector <adjacent>,<adjacent> --mood <w,w,w> --not-sector <client sector> --limit 10
   node <skill>/scripts/refs.mjs --search "<device or feeling>"
   node <skill>/scripts/refs.mjs --all ...          # tier C too, for one support at most
   node <skill>/scripts/draw.mjs --site <id>        # one site in full
   ```

3. **Award and curated galleries, live**, through a browser tool (the built-in browser or the
   person's Chrome when available); most of them block plain fetching:

   | Where | How to search |
   | --- | --- |
   | Awwwards | awwwards.com/websites/ by category and tag; Sites of the Day and collections; open the jury score |
   | The FWA | thefwa.com, FWA of the Day archive |
   | CSS Design Awards | cssdesignawards.com, Website of the Day by category |
   | Behance | behance.net/search/projects?field=web+design with the mood or device in words; sort by Most Appreciated, prefer Featured; multi-screen projects by studios |
   | Dribbble | dribbble.com/search/<words>; Popular; studios and designers with many shots and followers, full-page shots over single UI cards |
   | Siteinspire, Recent, Minimal Gallery | by style, type and subject |

   Search with mood and device words ("warm editorial timetable", "product as exhibit", "bold type
   food"), in English. Behance and Dribbble shots are concepts: study them with `study.mjs --images`.

4. **Without a browser** (no tool, or the galleries block it): the library's tier A only, and the
   delivery note says the live search could not be done.

Never sign in to a gallery and never bypass a block.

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

## 5. When the person gave one reference

Do not add references for the look. The one the person chose is the lead (`inspiration.md` §1): its
type, palette, kit, section builds and picture style decide. Adding two "with the same character"
averages the taste away, and the person sees a page that is not their reference.

Look elsewhere only for what the reference does not show, and only in its own kit: the phone layout
of a desktop-only shot, states and motion of a still image, a section type the client needs and the
reference lacks (a price table, a form). Take these from the library or one support site whose
character matches, rebuilt with the lead's components, never with a new palette, face or card style.

When the person gave two or more without singling one out, add one if they disagree on character, so
the shared taste is visible. When they gave three or more, add none unless some could not be opened.

## 6. When nothing can be searched

No network, no browser: use the library's tier A only (`refs.mjs`), and study each site from its written notes
(`draw.mjs --site <id>`). Say in the delivery note that live references could not be reached.
