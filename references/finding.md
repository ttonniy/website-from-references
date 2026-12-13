# Finding references

When the person gives no references, find them yourself, as part of the work: do not ask whether to,
and do not ask the person to choose among them. When the person gives one, add two (§5). The goal is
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

## 2. Search in this order

1. **The bundled library**, offline and already reviewed (202 award and gallery sites, each with its
   idea, type, colour, hero and what to steal):

   ```bash
   node <skill>/scripts/refs.mjs --sector <sector>,<adjacent> --mood <w,w,w> --min-score 7 --limit 10
   node <skill>/scripts/refs.mjs --search "<material or feeling>"
   node <skill>/scripts/draw.mjs --site <id>        # one site in full
   ```

2. **The category's leading brands.** The real leaders' own sites are often the best references for
   what the audience expects (for perfume: independent houses known for design; for construction:
   firms known for architecture-grade work). Search "best designed <category> websites", "<category>
   brand website design" and the names you know.

3. **Live galleries**, with the site's own search or category pages, through whatever web search,
   fetch or browser tool you have:

   | Gallery | Good for |
   | --- | --- |
   | Awwwards (awwwards.com/websites) — Sites of the Day, by category | ambitious, motion-heavy, award level |
   | Godly (godly.website) | current, bold, motion |
   | SiteInspire (siteinspire.com) — by style, type and subject | calm, well-typeset, editorial |
   | One Page Love (onepagelove.com) | one-pagers, landing pages |
   | Land-book (land-book.com), Lapa Ninja (lapa.ninja) | landing pages by industry |
   | Minimal Gallery (minimal.gallery) | quiet, restrained |
   | Httpster (httpster.net), Hoverstat.es | typographic, experimental |
   | CSS Design Awards (cssdesignawards.com) | broad, by category |
   | Fonts In Use (fontsinuse.com) | how a typeface behaves in real work; type character only |

   Useful queries: `site:awwwards.com <category>`, `<category> website awwwards`, `<category> landing
   page design 2026`, `<material/feeling> website design`, in English, and in the page's language for
   local leaders.

Galleries change and some block automated reading; if one fails, move to the next. Never sign in to a
gallery and never bypass a block.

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
- Concept shots (Behance, Dribbble) you found yourself, when real sites of the same quality exist:
  prefer live sites. Concept shots the **person** gave are full references and usually the lead;
  study them with `study.mjs --images`.
- The direct local competitor of the client (the page must differ from it, not resemble it).
- Sites whose whole quality is a WebGL world or a photo shoot this build cannot honestly match: keep
  as mood only, and take the principle, not the effect.
- Three references with the same layout: that is one reference three times.

## 4. Choose the set

Three to five, and record each with one line on why:

- **Lead:** the best fit for the audience; it sets the character.
- **Two or three supports:** one from the category or its leaders (what the audience expects), one or
  two from an adjacent category with the same character (where freshness comes from).
- **At most one wild card:** a site from anywhere with one principle this page needs (a way of handling
  a menu, a price list, a timeline).

## 5. When the person gave one reference

One reference studied alone tends to get cloned. Add two more that share its character (same mood words, close
scale positions), at least one of them from another category, and study all three. The person's
reference stays the lead and is weighted highest; the added two exist to show which of its qualities
are the taste (shared) and which are its particulars (borrow them sparingly).

When the person gave two, add one. When they gave three or more, add none unless some could not be
opened.

## 6. When nothing can be searched

No network, no browser: use the library only (`refs.mjs`), and study each site from its written notes
(`draw.mjs --site <id>`). Say in the delivery note that live references could not be reached.
