# Studying movement

Use [the 2.2 page guide](page-direction.md) for additional search, capture recovery, transfer and final evidence fields.

Run from the project directory with Node and this skill's scripts, once per live finalist.

    node <skill>/scripts/motion-study.mjs <URL> --out .site-refs/refs/<id>/motion --hover ".main-link"

Choose an actual visible control. Without a selector, the first visible link or button is sampled. The tool does not click. Review the frames by timestamp and scroll position alongside motion.json. Use --width 390 for the phone and a separate output directory. Review clips from galleries for transitions not exposed on the first screen. Inspect keyboard states locally.

Record moving true or false on the candidate. When true add trigger, sequence, timing (duration, curves and stagger where observed), fallback. Describe entry, text masks, image crop, transitions between sections, scroll and hover. Identify which elements share an axis before and after the movement. Explain adaptation to content. Compare with still frames. For still-only sources or blocked capture record staticReason and moving false, never invent timings. No WAAPI records does not prove a still page. Canvas, scripts, video, iframes or events before load may be missed. Mark estimates explicitly.

For auto choose 0 for an intentionally still brief, 1 for controls, 2 for coordinated transitions, 3 for narrative scenes. If the strongest idea is moving type or changing composition, implement it or explain the specific content, performance or accessibility conflict. A colour hover alone cannot stand in for choreography. Keep important information immediately readable.

For the built page at level 2 or 3 run the command twice with the local page in place of URL, under .site-refs/implementation/final/normal and .site-refs/implementation/final/reduced (add --reduced). Verify the intended trigger with real interaction when the script cannot reach it. Compare the sequence and the reduced result to the planned device. Confirm that reduced motion keeps content and actions intact.
