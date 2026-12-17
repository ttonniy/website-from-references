# What made this reference worth selecting?

Apply to every style. Reuse candidates.json, transfer.json and the two review rows. Keep this internal. Do not ask the visitor for extra design terminology.

## Before selecting

Watch the opening, middle and ending. Imagine removing the main relationship. A good answer says what information, spatial tension or progression the visitor would lose. If all that remains is a button, alignment, colour, large type or object tilt, look again. A purely static composition can be distinctive. Look for its specific relationship of type, crop, scale, negative space and repeated axes. Never assume a still is evidence of motion.

For searched public Product, assess surface during pool screening. A qualifying row has surface `product-site` and productEvidence with object, demonstration and decision, each describing something visible. A time rail from an adjacent tool cannot fill a slot. Keep details in a separate note, outside the count. Apply the same rule to a provisional shortlist. If a person supplies a non-product page, preserve it as a requested detail or constraint and obtain compatible presentation evidence before claiming a Product transfer. An explicit app brief uses its existing exception.

For each finalist record sameStyleReason and removalTest before choosing a concept. Choose pattern and devices.

- single — one distinctive composition, interaction or typographic relationship.
- sequence — one subject evolves as the visitor scrolls across sections. Keep its identity, trigger and progression. Observe the actual rotation, reveal or transformation. One still of the subject cannot establish the sequence.
- ensemble — two or three different relationships working together. Identify what the opening sets up and how later typography, imagery or motion develops it. A minor common detail cannot replace one of the essentials.

Each device needs a short key in lowercase ASCII, aspect (composition, type, image, rhythm, interaction or motion), zone (opening, body or across), invariant (the relationship that must survive), loss (what a weaker substitute would lose) and frames (filenames relative to refs/<id>/). Cite a later frame for body, at least two for across. A motion device also has subject and trigger (entry, scroll, focus, action or hover). Use at least three ordered filenames under motion/ from the matching capture. For sequence use one motion device, zone across, trigger scroll. Use --steps 12 --stride 0.35 to study beyond the first fold, adjusting to the page. Add --scroller with the inner scrolling selector if needed. Never infer a specific implementation technology from appearance.

For public Product, The Watch earns credit for an evolving object across scroll positions. Butter needs the opening subject, construction of the body text and motion. For Swiss, Francéclat needs composition with type choreography. If those versions are unavailable or the mechanism is incompatible, find a better source. Use subject-specific original material. Never force a 3D effect on every site.

If movement is defining, choose level 2 or 3 for auto. For a moving page with only incidental animation state secondaryMotionReason and use the existing omission fields. Respect explicit motion constraints. Reselect incompatible searched references before locking. For an explicitly supplied source under a low ceiling agree only to compatible static relationships and disclose the untransferred movement. Keep reduced motion legible and immediately usable.

## Plan and prove

In transfer.json add bindings, e.g. `{"watch/rotation":"S2","studio/text-stage":"S3"}` using real ids. Every device maps to a decision of the same aspect citing that source in refs. Opening uses hero true, body uses false. Use separate decisions within one ensemble. Across sources a hybrid can share a decision only when it expresses the same relationship. Keep five decisions. If the set is overloaded, choose more compatible supports before locking.

For motion set event to the source trigger and subject to the actual subject in the design. Keep the existing trigger description and reduced fields. signature.decision names the lead's defining movement when present. For sequence add beats as ordered objects with section and state. Use three or more distinct states across at least two sections, starting at the decision's section. Track one persistent, tightly framed element via selector and mobileSelector. Its containing opening section can remain the owner while subsequent sections pass through view. Avoid tracking body, the entire animated scene or a changing background. Plan a meaningful phone treatment and an accessible still alternative.

Run motion-study.mjs with --plan on the built page for both widths and both modes, writing to the four folders in page-direction.md. Tune step count and stride so recorded positions span every beat. --focus and --activate are described in that guide. For a dynamic device inspect the S-numbered subject crops alongside full frames. Check whether the subject itself changes as intended. A moving background, a new label over a still object, a tiny shift or a colour hover cannot prove a changing viewpoint. Distinct file hashes only detect exact duplicates.

In each final comparison.Sx.frames use a source frame from the bound device, prefixed with refs/<id>/. Add comparison.Sx.devices keyed like bindings. Each entry gives preserved, lostIfRemoved and Boolean match. For motion include frames from the normal capture for this width and states describing the visible subject in each frame. For sequence use one frame per beat. Review the reduced result separately. Evaluate the body without the hero and the motion without colour. If the subject, relationship or progression is missing, mark match false, revise and recapture. In the delivery identify each source's contribution and any incomplete transfer. Provisional authorisation can relax research coverage only. If key evidence is missing, report incomplete transfer.
