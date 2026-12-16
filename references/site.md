# A small multi-page site

When the brief, the wireframe or the navigation asks for more than one page (About, Products, a
product page, Contact, a case study), build a small site: the home page plus up to five inner pages,
in one language and one kit.

## 1. Decide the pages

- Take the pages the person named or the wireframe's navigation shows. Without either: one page is
  the default; add inner pages only when content would overload the home page (a catalogue of more
  than about 12 items, case studies, a long process).
- Write the site map in `content.md`: each page, its job, its sections, its full content (the rules of
  `content.md` apply to every page).
- The art director's section plan gets one table per page. Inner pages use the same schemes; their
  first screens are quieter than the home page's (a title band, not a second hero).

## 2. Build once, reuse

1. The kit first (`kit.html`), shared by all pages: header, navigation with the current page marked,
   footer, buttons, cards, rows, forms.
2. Shared CSS and JS in `assets/`; every page links them. No page-specific copies of components.
3. The home page, section by section, as in the run.
4. Each inner page, section by section, reusing the kit; new components only if the content needs
   one, added to the kit sheet first.

## 3. Between pages

- Relative links (`about.html`), a working back path to home from everywhere, the logo links home.
- One page transition at most, quiet and fast (`motion-review.md`), or none.
- Titles and meta descriptions per page; one `h1` per page.
- A product or case page links to its neighbours (previous and next) and back to the list.

## 4. Check and deliver

- `inspect.mjs`, `states.mjs` and `lint.mjs` on every page; the critic reviews the home page in full
  and one inner page of each type.
- Bundle all pages together so links keep working: `bundle.mjs index.html about.html ...`, or publish
  the folder with its `assets/` as a multi-file artifact.
- The note lists the pages and what is sample content on each.
