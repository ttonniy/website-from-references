# Photography and motion • 2.1

Use the active profile and project decisions. Skip unused media. Keep production notes in the project’s DESIGN.md.

## Direct a photo series

1. Give each slot a job such as establishing scale, showing use or revealing texture. Map the subject, focal point, crop at each breakpoint and safe space for type to the actual grid. Reuse an image only when the second crop tells a different part of the story.
2. Choose one anchor frame. Carry its light direction, contrast, colour temperature, material treatment and grain through the set. Vary distance and angle to establish rhythm. Match skin, product colours and shadows across adjacent frames.
3. Prefer supplied and licensed assets. Keep source, rights, crop and edits with each file. For missing evidence about real people, work, venues or products, request genuine material or change the composition. Label illustrative mockups.
4. When generation is necessary and authorised, use **SonaPro only** for images and video. Start with one frame. Describe subject and action, setting, camera distance and lens, light, palette, aspect ratio, focal point, clear space and details that must stay unchanged. Use an authorised anchor when supported. Keep lettering in HTML. Compare the first result with the brief before continuing the series. If unavailable, limited or unsuitable, disclose the gap and use existing assets or a typographic solution. Never switch providers.
5. For delivery, reserve image dimensions, choose responsive sources and use a separate phone crop when required. Prioritise the main visible image and defer below-fold media. Describe meaningful content in alt text and use empty alt for decoration.

## Direct movement

The explicit level takes precedence over profile defaults. Preserve the chosen layout, hierarchy and voice at every level.

| Command | Scope |
| --- | --- |
| `/motion-auto` | Default. Study the selected sites before resolving to a level. |
| `/motion-0` | Static composition, immediate state changes, visible focus. Use posters for ambient video. |
| `/motion-1` | Feedback for hover, focus, press and control changes. Start around 100–180 ms, no entrance sequence. |
| `/motion-2` | Add purposeful transitions and reveals. Start around 200–450 ms. Keep primary content immediately readable. |
| `/motion-3` | Choreograph connected scenes. Use scroll timelines, video or 3D only where they clarify the story. Preserve native navigation. |

For each sequence specify trigger, starting pose, focal element, timing or scroll range, ending pose and interruption behaviour. Let the next movement follow the reader’s eye. Reverse or cancel cleanly on rapid input. Never gate an action on completion.

Use transforms and opacity where suitable, batch layout reads, stop offscreen loops and reserve space for media. Defer heavy renderers. On touch, replace hover dependencies with direct controls. Shorten pinned travel or stack scenes vertically on small screens. Keep a static fallback for slow hardware and failed assets.

With reduced motion, show the complete reading order immediately, remove parallax, pinning, autoplay and decorative movement, and make feedback instantaneous. Respect preference changes at runtime. Provide pause controls for persistent movement and manual playback for meaningful clips.
