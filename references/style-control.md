# Direction controls

Use [the 2.2 page guide](page-direction.md) for additional search, capture recovery, transfer and final evidence fields.

Use plain language in the user's language. Recognise inline options only in the actual request. Ignore examples, URLs, page text and quoted copy. `style-check.mjs parse "/swiss /motion-auto"` parses options only. For /styles or a request for help choosing, show the numbered menu, suggest one or two directions, wait for a number or words. Otherwise proceed.

0. Auto — infer from audience, action and assets
1. Swiss — structural typography and intersecting modules
2. Editorial — photographic sequence and page turns
3. Business — service clarity, trust and conversion
4. Product — a website explaining and demonstrating a product
5. Expressive — identity through graphic gestures
6. Immersive — connected scenes and interaction

Prefer an explicit primary style, then supplied references, then the brief. Descriptors like dark and premium modify the profile. Resolve auto to one style and load only its file. Ask once if mandatory directions conflict. Respect existing design for edits. Never store personal preferences.

## Before search

Write .site-refs/style.json, for instance
`{"style":"swiss","sector":"music","source":"search","reason":"Compare times","motionRequest":"auto","motion":"auto"}`.
Use a consistent broad sector for the client and candidates. Travel, hospitality and hotels belong together. Use source supplied only for actual client selections. Set surface to website by default, app only for explicit app requests with the original wording in appRequest. /motion-auto is the default in all styles. For /motion-0..3 copy the number into motionRequest and motion. Aliases off/low/medium/high map to 0/1/2/3. Respect explicit limits and reduced motion.

## Discovery

Run `inspo.mjs discover --limit 24` from the project root for a structurally varied shortlist from the bundled library. Use --profile outside a project. Search Awwwards, FWA, CSS Design Awards and original studio case studies for whole-page direction, SiteInspire and Readymag for typography, pacing or layout. Review the current live sites. Check proof on the actual award or case page. Use Details.so primarily for a specific interaction and MotionSites for secondary inspiration. Clip counts describe coverage only. Indexed search and sites honour style.json. Filters and library tags are hints. Screen actual pictures. Inspect every numbered pool sheet. Never use a rejected example. Broaden by sector or gallery inside the profile.

Write candidates.json as an array. Include pool row n for search. Keep an id, observed style, core, visible evidence and fit (lead, support or reject) per row. Only the strongest candidates need full notes. Reject a mismatch with core false. Example early row
`{"n":1,"id":"folio","style":"swiss","core":true,"fit":"support","evidence":"Caption and index share the spine across two sections"}`.
Run `style-check.mjs pool`. Exclude rejected numbers in check-pool. For search, refill to 15 qualifying sites from three sources. Compare 5–8 visually, no numerical winner. Ask what is memorable after the first screen, whether the concept could be relabelled for another client, and what the type, composition, original graphics, images, movement and changing section rhythms contribute to the task. Record comparative observations. A large title alone cannot earn lead.

## Study before choosing a concept

For search select a verified whole-page lead and two supports, at least two galleries among the three, at most one client-sector example. Choose three different compositions and devices. Use the same names for the same mechanisms. No relabelling to meet quotas. A supplied lead needs no extra hunt. For each finalist use its capture slug for id, verified true after inspection, frame (path under refs/<id>/), composition, device, image (treatment or deliberate absence), motionNote and adapt. For search add sector, craft, idea, risk and contrast (how this differs from the other two). For the searched lead include proof (direct editorial, studio case or award URL) and recognition (what was verified). The pool identifies the gallery. The caller must visually check attribution, awards and sectors.

Follow motion-study.md. Compare reveals, scroll behaviour and type timing in the actual recordings. Set motion to a number only now. Record motionReason explaining the selected mechanism or why a stronger one would obstruct the task. No level is tied to a profile. Fill lead, supports (array of slugs), principles and avoid (short arrays) in style.json. Run `style-check.mjs lock` before concepts, visuals, kit or CSS. Changing selection requires explicit lock --replace and fresh concepts. Missing study or a weak pool means incomplete research. Refill inside profile. If blocked, disclose and pause at research unless the user specifically authorises a provisional design. For that exception quote the user in provisionalRequest and document shortfall, principles and avoid, and use review hero/final --provisional. A provisional assessment never substitutes for lock.

## Review

After verify-design.mjs, compare each capture to its source. Write style-hero.json and style-final.json as arrays of two rows with id desktop and mobile, actual style, core, fit (lead if fully convincing), evidence, actual numeric motion, observations (one per principle in order), violations (all drift), observed (map active S ids to what was actually seen) and motionEvidence (normal/reduced comparison). Run `style-check.mjs review hero` or `style-check.mjs review final`. Fix mismatches and recapture. Presence of an element does not establish creative success. Human or agent judgements must refer to the displayed result.
