# Ideas, how others built them, and three first screens

References give a page its language. They do not give it a reason to be remembered. That comes from
an **idea taken from the client's own subject**, shown on the first screen and carried by one live
detail. A page with only the reference's language is a good page in someone else's voice; a page
with an idea is this client's page.

Three steps, after the kit and the wireframe map, before the build:

1. the idea factory (§1);
2. how others built it (§2);
3. three first screens, one chosen (§3).

## 1. The idea factory

### Inventory first

Write 10–15 short facts that only this client has. Ideas come from facts, not from "the industry":

- **material and making:** what it is made of, how, by hand or machine, tolerances, sounds, heat, time;
- **numbers:** years, temperatures, batch sizes, minutes, counts, distances, guarantees;
- **use:** the moment the product is used, who touches it, what goes wrong without it;
- **place and history:** where it is made, the founding story, a famous order, a tradition;
- **the customer's fear and wish:** what they lose with the wrong choice, what they want to feel.

### Generate, then kill the first ones

Write **12 ideas**. Each idea is one line in this form:

```text
<concept in one sentence> → <the device that shows it: layout, interaction, motion or picture> → <where: first screen / a section / the whole scroll>
```

Examples of the form (a bicycle workshop): "every bike has a service record" → the page is a service
card with stamps that fill in as you scroll → the whole scroll. "Wheels are trued to 0.2 mm" → a
wheel in the hero that straightens under the cursor → first screen.

Then strike out:

- **the first three you wrote:** they are what any model writes first;
- **category clichés:** the look and the picture everyone in the category uses (cream with rust brown
  and a thin serif for bakeries and cafés, blueprints and gears for engineering, steam for coffee, leaves for anything green, glowing networks for AI, a handshake for
  B2B, a skyline for real estate);
- **metaphor sections:** an idea that needs its own section the customer did not come for (a poem
  about steel). The idea must carry real content: the products, the process, the proof;
- **effects without a concept:** "a 3D object that rotates" is a device, not an idea.

### Score what is left

Score each remaining idea 1–5 on five questions and keep the highest total (a tie goes to the more
specific one):

| Question | 5 means |
| --- | --- |
| **Own:** could a competitor use it unchanged? | no, it is built from this client's facts |
| **Seen:** is it visible in the first three seconds? | it is the first screen |
| **Useful:** does it help the customer decide? | it shows the product, the proof or the price |
| **Buildable:** can it be done well with the pictures and time we have? | yes, with what is in hand |
| **In the language:** does it fit the lead reference's style? | it uses the kit's parts |

Write in `.site-refs/brief.md`: the inventory, the 12 lines with the struck ones marked, the scores,
and the chosen idea with **where it shows on the first screen** and **its one live detail** (an
interaction, a scroll scene, a calculator, a switcher, a counter). One idea per page; one live detail
at the heart of it; everything else stays calm.

With a lead reference, the idea lives inside its language (`inspiration.md` §1a): the reference
decides how the page speaks, the idea decides what it says. Without references, the idea also picks
the direction for finding them (`finding.md`).

## 2. How others built it

Once the idea is chosen, look for two or three live sites that use a **similar device** (not the same
industry): how a scroll drives a process, how a product is shown as an exhibit, how numbers become the
hero. The aim is the mechanism and how it was done well, never another look.

Where to look, by what you need:

| Need | Source | Notes |
| --- | --- | --- |
| a device on real award sites, with the jury's reasons | Awwwards (Sites of the Day, collections, blog case studies), The FWA, CSS Design Awards | search by keyword or category; often block automated fetching: use a real browser tool |
| how an effect is built, with code | Codrops (tympanus.net/codrops): tutorials and demos | demos are MIT: logic may be reused with the notice kept; never its photos, fonts or third-party assets; prefer rebuilding in the page's own code (`motion.md`) |
| a quick visual scan of many live sites | Siteinspire, Land-book, One Page Love, Minimal Gallery, Lapa Ninja, Recent (formerly Godly), Readymag gallery | screenshots or short videos, filters by type and style, few explanations |
| type pairings and settings in real use | Fonts In Use, Typewolf | search by face or by industry |

Rules:

- **Two or three sites, about twenty minutes.** Searching longer averages the idea away.
- Search by the **device** in plain words ("scroll timeline process", "product exhibit museum",
  "numbers hero", "configurator"), not by the client's industry.
- For each site write three lines in the brief: the device, why it works, how it will be rebuilt here
  (in the page's kit and grid, with the client's content). Study it with `study.mjs <url>` if it
  matters.
- These sites lend a mechanism only. They never change the lead reference's palette, type, kit or
  picture style, and they do not count as references for the borrowing limits unless no reference
  was given (then they can join the set, `finding.md`).
- Never copy a site's words, pictures, brand or code other than an MIT demo's logic.

## 3. Three first screens

Before the full page, build three first screens as small files with the same tokens, kit, real copy
and the pictures already in hand (reuse and re-crop; at most one extra picture for all three):

- **`.site-refs/heroes/a.html` — the reference's hero, re-composed:** the safe one.
- **`.site-refs/heroes/b.html` — the idea's hero:** the chosen idea is the first screen.
- **`.site-refs/heroes/c.html` — the bold one:** one step beyond the reference: larger type, a
  harder crop, a stronger picture, a more unusual composition; still in its language.

Then:

```bash
node <skill>/scripts/heroes.mjs .site-refs/heroes/a.html .site-refs/heroes/b.html .site-refs/heroes/c.html --ref .site-refs/refs/<name>
```

It renders each at 1440 and 390, puts them on one sheet next to the reference's band 01, and
measures each against `hero.json`. Open `sheet.jpg` and score each 1–5:

1. in the reference's language at a glance;
2. the client's product and offer clear in three seconds;
3. the idea visible;
4. would a viewer remember it tomorrow;
5. nothing generic (`tells.md`), works on the phone.

Pick the highest, or combine two only if the combination is obvious (b's idea with c's scale). Write
the scores and the reason in the brief; the delivery note may mention the road not taken in one line
(`delivery.md` §1). The person still receives one page, never the three options.
