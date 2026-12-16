# Content before design

Professional sites look deep because they have a lot to say and say it precisely. Generated sites
look thin because the content was invented to fill a layout. So the content comes first, complete,
in `.site-refs/content.md`, before the art direction.

## 1. The sections

- **The person gave a wireframe, page plan or copy:** its sections, order and words
  (`wireframe.md`). Add only what is missing for the page to work (a contact block, a footer).
- **Otherwise:** what this audience needs to decide, in the order of an argument
  (`structure.md` lists the sections customers expect by category). One claim per section.

## 2. Every item in full

For each section write all of its content, not a sample of it:

| Section kind | What "full" means |
| --- | --- |
| Products, menu, catalogue | every item: name, one line of what it is, the number that matters (price, weight, size, area), the variant or option, what is included |
| Services | each service: what you get, for whom, how long, from what price, the result |
| Process, steps | each step: what happens, who does it, how long, what the customer does |
| Proof | real numbers from the brief (years, projects, clients served), certifications, guarantees; testimonials only if the person gave them |
| FAQ | the 5–8 questions this audience really asks (price, timing, delivery, what if, guarantees), each answered in 1–3 sentences |
| Contact, visit | address, hours by day, phone, messenger, map link, how to get there, parking |
| Team | names and roles only if given. If the category expects it and the facts are missing (a clinic's doctors without names), keep the section with roles, portrait slots and clearly marked placeholders ("[Name], dentist"), listed for replacement; never invented biographies |
| Portfolio works | the works are the proof: never generate or invent works; without them, keep the structure with clearly labelled slots (title, role, year, tools as "[sample]") listed for replacement |
| Footer | navigation, contacts, legal lines, social links, a last action |

Missing facts become **plausible sample content** in the right shape (a real-looking price, a
working-hours table), listed at the end of `content.md` for replacement. Proof is never invented as
real: no fake quotes, client logos, press mentions or statistics. Never invent achievement numbers or
proof (projects done, years, ratings, clients), even marked as sample. Sample values are for ordinary
facts only: prices, hours, weights, addresses. A proof strip without real numbers is left out or
replaced by facts the brief gives.

## 3. Microcopy

Write it now, not during the build:

- every button and link named for what it does ("Order for tomorrow", not "Submit");
- form labels, placeholders only as examples, help text, each error message (what went wrong and how
  to fix it), the success message and what happens next;
- empty and loading states if anything loads or filters;
- the page title, meta description and the share text.

## 4. Headlines

Short enough to set at the size the references use: two or three lines on desktop at most
(`copy.md`). One supporting sentence per section, specific to this client: a reader should not be able
to swap in a competitor's name.

## 5. The check (gate)

- Every section in the plan has its content written in full.
- Every number, name and price has a source: the brief, the client's documents, or the sample list.
- No sentence that would fit any business in the category ("quality and passion", "we care about
  every detail"). Replace it with a fact.
- The language is the page's language throughout.
