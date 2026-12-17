# Delivering one page, and editing it after

## 1. One page

The person receives one finished page: not options, not a draft, not a plan to approve. Any choice
between directions happens in your notes. If a choice was close, mention the road not taken in one
line of the note; never ask the person to pick.

## 2. How to deliver

Build in a project folder (`index.html` plus `assets/`, or the project's own stack) so the gate can
run. Then deliver in the best form the environment allows:

1. **An artifact or page-publishing tool is available** (an artifacts connector, a publish tool, a
   canvas or preview that serves HTML): use a private preview if authorised. Public deployment or external sharing needs explicit permission.
   - Multi-file publishing: send `index.html` with its `assets/`.
   - Single-file viewers: make one self-contained file first:

     ```bash
     node <skill>/scripts/bundle.mjs index.html --out .site-refs/dist/index.html
     ```

     Check warnings. For JavaScript-built image paths, use static image elements in a template and clone them at runtime. Test the final file offline in an empty folder away from the original assets. Exercise the primary action and verify the images again.

     It inlines local CSS, scripts, images, fonts (Google Fonts and Fontshare are fetched and
     embedded) and small videos. Before bundling, resize pictures to at most 2000px on the long side
     and save them as JPEG or WebP around quality 80, so the file stays under about 8 MB. Large
     videos stay as separate files: in a single-file viewer, use the poster frame instead and say so.
   - Some sandboxed viewers block pictures from other hosts: that is why found pictures are
     downloaded into the project, never hot-linked.
2. **A chat interface that renders HTML artifacts directly, with no file system:** write the page as
   one HTML document with inline CSS and JS, fonts from Google Fonts, pictures drawn in code or from
   hosts the viewer allows; say in the note which pictures are stand-ins.
3. **Nothing to publish to:** leave the folder, give the path to `index.html` and one line on how to
   open it (or the dev server command for a framework project).

Publishing to the open web, sharing with other people or deploying to a host is the person's
decision: publish privately where the tool allows, and let them share.

## 3. Editing after delivery

Every later request changes **this page**, in place:

- Edit the same files; republish to the **same artifact** as a new version, not a new artifact.
- Change only what was asked. Do not restyle other parts or "improve" things on the way; if you see a
  real problem elsewhere, mention it in one line.
- Keep the system: a new section uses the existing tokens, type and grid; a new colour enters as a
  token.
- The person's explicit request wins over the house rules (they ask for a gradient, they get it, done
  well); say nothing about the rule unless it harms the page, and then in one line.
- Re-run the gate on what changed (one viewport first), look at the changed part, then republish.
- "Start over", "another direction", "completely different": only then draw a new direction, from the
  same references unless new ones are given, and deliver it as a new version of the same artifact.
- New references mid-way: study them (step 3), update the brief, and apply their principles to the
  existing page unless the person asks for a rebuild.
- **"Closer to the reference", "it doesn't look like my reference", "more like this":** the most
  common request after a page built from references. Do not guess and do not restyle at random:
  1. run `node <skill>/scripts/compare.mjs index.html --ref .site-refs/refs/<name>` and open
     `overview.jpg` and the pairs;
  2. go through the signature elements (`kit.md` §5) and the kit table: list what is missing or made
     differently (a button shape, the label grammar, the panel corner, the picture treatment);
  3. read the report's palette and picture lines: a colour the reference does not have, pictures more
     colourful than the reference's, a different rhythm of dark and light fields;
  4. fix in this order: pictures, palette and its proportions, type setting, the kit, then the
     compositions of the sections the person pointed at;
  5. keep the content, the order and the client's own compositions (`inspiration.md` §1a) unless the
     person asked for the reference's layout too; then re-run compare and say in one line what changed.
- **"Too similar to the reference":** re-compose the sections `compare.mjs` reports as very close
  (`inspiration.md` §1a), keep the language.

## 4. The note

Short, in the person's language, no tables of scores:

```text
<link or path>
Reading: <one line>
Idea: <one line> · Live thing: <one line>
References: <site> — took <one principle>; <site> — took <one principle>; …
From the lead reference: <signature elements present, e.g. label grammar ✓, notched panel ✓,
  round arrow cards ✓, greyscale pictures with the accent ✓> · Not reached: <what and why, e.g.
  "pictures are treated stock: no image generator; replace with greyscale shots of your machines">
To replace: <sample content> · Credits: <where they are on the page>
Not checked: <anything that could not run>
```
