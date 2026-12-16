# Interaction detail

Tokens, recipes and scroll scenes live in motion.md and scenes.md. This file does not repeat them.
For the decision order and the review checklist see motion-review.md.

A page is finished when every element you can touch answers. Most generated pages answer only on hover. This file is the layer under that: states, forms, phone behaviour, gestures, and a pass that tries to break the page.

## Curves used here

| Name | Value | Use |
|---|---|---|
| out | cubic-bezier(0.23, 1, 0.32, 1) | things entering, or responding to the user |
| in-out | cubic-bezier(0.77, 0, 0.175, 1) | things that move or morph on screen |
| drawer | cubic-bezier(0.32, 0.72, 0, 1) | sheets and menus from an edge |
| ease | built-in `ease` | hover and colour changes |
| linear | linear | progress bars, marquees, hold-to-confirm fill |

Never `ease-in`. The built-in `ease-out` is too weak for deliberate motion; use `out`. Reuse the project's tokens rather than adding curves.

## 1. States for every interactive element

Every button, link, input, card that links, tab, toggle and menu item has these states. Write all of them before styling the page.

| State | Rule | How to check |
|---|---|---|
| Rest | Looks clickable without hover: colour, underline, border or shape | Screenshot with no cursor. Can you find every control? |
| Hover | Only inside `@media (hover: hover) and (pointer: fine)`. About 150ms, `ease`. Change colour, offset or fill, not size | Emulate touch. Nothing stays changed after a tap |
| Press (`:active`) | `transform: scale(0.97)`, 100 to 160ms, `out`. Range 0.95 to 0.98. Feedback fires on press, not on release | Hold the mouse down and take a frame. Element is visibly smaller |
| Focus | `:focus-visible` ring: 2px solid, 2px offset, 3:1 contrast against both the element and the page | Tab through the page. Ring on every stop, never cut by `overflow: hidden` |
| Disabled | 40 to 50% opacity, `cursor: not-allowed`, `aria-disabled`, no hover, no press | Hover and press it. Nothing moves |
| Loading | Label stays, a 16px spinner or bar replaces the icon, width does not change, control is inert | Click and watch the width. No jump |
| Success | Label or icon swaps for 1.5 to 2s, then returns. Say what happened ("Copied", "Sent") | Trigger it and wait 2s |
| Error | Border and message, see section 6 | Submit empty |

Rules behind the table.

- Do not remove `outline` without a replacement. `outline: none` alone is a failure.
- Use `:focus-visible`, not `:focus`. A mouse click must not leave a ring on a button.
- Put the press scale on a wrapper if the element has a hover offset, so the transforms do not fight. `scale()` scales children too, so label and icon come along: that is why it reads as a physical press.
- Transition named properties only: `transition: transform 160ms var(--out), background-color 160ms var(--out)`. Never `transition: all`.
- Hit area: 44 by 44px. Extend a small icon with an invisible `::before` or `inset: -8px`, not by growing layout. Do not let two extended areas overlap.
- Hover gap tolerance: a 1px gap between neighbouring hover targets makes the pointer flicker between states. Close gaps with padding, not margin.

```css
.btn { transition: transform 160ms var(--out), background-color 160ms ease; }
.btn:active { transform: scale(0.97); }
@media (hover: hover) and (pointer: fine) {
  .btn:hover { background-color: var(--accent-strong); }
}
.btn:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
.btn[aria-disabled="true"] { opacity: .45; pointer-events: none; }
```

## 2. Buttons and links

| Item | Rule |
|---|---|
| Primary button | One per view. Height 44 to 56px. Horizontal padding at least 1.25 times the line height |
| Label | Verb plus object ("Book a call"). Never "Submit" or "Click here" |
| Icon in button | Moves 2 to 4px on hover with `out`. Never rotates more than 45deg |
| Press feedback | Scale 0.97 as above. Same on every button on the page |
| Link in text | Underline at rest. Hover changes underline thickness or colour, not layout. `text-underline-offset: 0.2em` |
| Link that opens elsewhere | Says so: arrow glyph or label, `rel="noopener"` |
| Card as link | One link per card, stretched with `::after { inset: 0 }`. Not nested links |
| Async button | Disable on first click. A second click never fires a second request |
| Text swap | When a label changes (Copy to Copied), crossfade 200ms with `blur(2px)` and opacity 0.7 during the swap, fixed width so nothing shifts. Keep blur under 20px |
| Scale from zero | Never. Enter from `scale(0.95)` plus `opacity: 0`. Nothing real appears from nothing |
| Hold to confirm | For destructive actions. Overlay `clip-path: inset(0 100% 0 0)`, on `:active` to `inset(0)` over 2s `linear`; release snaps back in 200ms `out`. Plus press scale 0.97 |

How to check: in DevTools, force `:hover`, `:active`, `:focus-visible` on each control type. Grep the CSS for `transition: all`, `outline: none`, `outline: 0`, and `:hover` outside a `hover: hover` query. Each hit is a finding.

## 3. Navigation and the mobile menu

Desktop nav.
- Current page marked with colour and `aria-current="page"`, not colour alone.
- Hover on a link: about 150ms, or none; nav is hit tens of times a day. Moving between links must not retrigger a long delay.
- Sticky header hides on scroll down and returns on scroll up: 200ms, `out`, `translateY(-100%)`. Show it at once when focus enters it.
- Header background switches to solid after 8 to 16px of scroll. 200ms.
- Header height does not change by more than 16px when it condenses.

Mobile menu. Opened occasionally, so it animates, but as one move.

| Item | Rule |
|---|---|
| Trigger | 44px target, `aria-expanded`, `aria-controls`. Icon morphs in 200ms |
| Open | Panel enters from its edge or the trigger. Full-height edge-attached panel: 500ms on `drawer`. Small floating panel: about 200ms. Backdrop fades in the same time as the panel, so they read as one surface |
| Close | Faster than open, same path back. Closes on link tap, Escape, backdrop tap, swipe toward the edge |
| Links | No stagger. One entrance per container: the panel carries the links. Menu rows appear together |
| Scroll lock | `overflow: hidden` on `html` plus `overscroll-behavior: contain` on the panel. Restore position on close |
| Focus | Moves to the first link on open, trapped inside, returns to the trigger on close |
| Height | `100dvh`, never `100vh`. Bottom padding `env(safe-area-inset-bottom)` |
| Reduced motion | Panel appears with opacity only |

How to check: open at 390 by 844. Frames at 0, 100, 200, 300ms. Scroll the page behind. Press Escape. Tab twice past the last link: focus wraps, not leaves.

## 4. Dropdowns, popovers, tooltips

Origin. A popover grows from the thing that opened it, not from its own centre.

```css
.popover { transform-origin: var(--origin, top left); transform: scale(0.95); opacity: 0;
  transition: transform 200ms var(--out), opacity 200ms var(--out); }
.popover[data-open] { transform: scale(1); opacity: 1; }
```

Set the origin from the anchor: a menu under a left-aligned trigger uses `top left`, under a right one `top right`. Library popovers expose it as a variable (`var(--transform-origin)`). Modals are the exception: they stay centred, `transform-origin: center`.

| Kind | Open | Close | Notes |
|---|---|---|---|
| Dropdown, select | 150 to 250ms | faster than open | Scale from 0.95 plus opacity. Never from 0 |
| Small popover, tooltip | 125 to 200ms | 0 to 80ms for tooltip | Tooltip: opacity and scale 0.97 only |
| Modal | about 250ms | faster | Centred. Opacity plus scale from 0.96. Backdrop animates in the same time |
| Bottom sheet or drawer | 500ms edge-attached; about 200ms if floating | faster | `drawer` curve, `translateY(100%)` to 0 |
| Toast | 400ms, `ease` | faster | Enters from its edge with `translateY(100%)` via `@starting-style`, leaves by the same edge. Auto close 4s, paused on hover and when the tab is hidden |
| Accordion | about 200ms | faster | See section 5 |

Tooltip delay rules.
1. First tooltip: delay on hover, about 300 to 500ms. No delay on keyboard focus.
2. Moving to a neighbouring trigger within about 300ms: no delay and no animation (`transition-duration: 0ms`, set by `data-instant`). This is what makes a toolbar feel fast.
3. Leaving: hide fast.
4. Touch devices: no hover tooltips. Put the text in the label.
5. The tooltip stays open while the pointer is over it, so text can be selected. Bridge the gap with a transparent pseudo-element.
6. Never the only copy of important information.

Also: Escape closes the top layer first. Click outside closes. Focus returns to the trigger. A menu with a trigger near the bottom flips upward when there is less than its height below. Use transitions, not keyframes, for anything opened fast; keyframes restart from zero.

How to check: slow DevTools animations to 10 percent and watch the origin. Hover three triggers in a row: one delay, then none. Click a toggle three times quickly: it settles on the last state.

## 5. Accordions and tabs

Accordion.
- Header is a `<button>` with `aria-expanded`, full width, 48px or more.
- Height animation costs layout every frame, so keep it short: about 200ms, `out`, with opacity at the same time. `grid-template-rows: 0fr` to `1fr` with an inner wrapper `overflow: hidden; min-height: 0`, or a measured height. Delay the fade slightly only if content shows while the box is still short; the opacity and height pair is tuned by eye.
- Chevron rotates 180deg in the same time. Closing is faster.
- Opening one may close the others, but the page below must not jump: check the scroll anchor.
- Do not hide content from search: `hidden="until-found"` where supported.

Tabs.
- Arrow keys move between tabs, Home and End jump. Active tab has `aria-selected`.
- Indicator slides to the new tab: 250ms, `in-out` (it moves on screen), animating `transform` and `width` via `scaleX` or a measured translate.
- Tab colour change: duplicate the tab list, style the copy as active, clip it with `clip-path: inset()` so only the active tab shows, and animate the clip on change. Text and background change in perfect sync, which timing separate colour transitions never gets.
- Panel swap: crossfade, old exits while the new enters, with a 0.96 scale and 8px shift. Duration 150 to 270ms, scaled to the height difference; the container height eases in the same time. Tabs used all day in an app panel: no animation at all.
- Tab bar scrolls sideways on narrow screens with `scroll-snap-type: x proximity`; the active tab scrolls into view.
- No animation on first paint.
- Forward and back: content moves left when going forward and right going back.

How to check: click quickly three times. The result settles on the last click with no restart from zero.

## 6. Forms

| Part | Rule |
|---|---|
| Label | Visible, above the field, always. Placeholder is an example, not a label. Label click focuses the field |
| Font size | 16px minimum in every input, or iOS zooms on focus and does not zoom back |
| Height | 48 to 56px. Gap between fields 16 to 24px |
| Type | Right `type`, `inputmode` (`numeric`, `decimal`), `autocomplete`, `enterkeyhint` (`send`, `search`, `done`). `autocapitalize="none"` and `autocorrect="off"` on usernames and codes |
| Required | Marked in the label text, not colour |
| Validation timing | On blur for the first check. After an error, on every input so it clears at once. Never while the user types the first time |
| Error | Message under the field, 14px or larger, says how to fix it ("Add the @ sign"). `aria-describedby`, `aria-invalid`. Border colour plus an icon, never colour alone |
| Error animation | Message fades and drops 4px, under 200ms. One horizontal 4px shake under 300ms on submit is the limit. Reserve space or let the layout move once, not twice |
| Focus | Moves to the first invalid field on failed submit, with 24px clearance under a sticky header |
| Submit | Button goes to loading, form inert, width fixed. Minimum 400ms of loading so it never flashes |
| Success | Replace the form in place, same height, 250ms crossfade. Say what happens next |
| Failure | Network error keeps typed values, shows a retry near the button |
| Autofill | Check the autofill background does not break the dark theme (`:-webkit-autofill`) |
| Select, date | Native control on touch devices |

How to check: submit empty. Submit with one bad value. Type a valid value in an invalid field. Turn the network off. Press Enter in the last field. Each shows a clear result within 100ms.

## 7. Cursor details

- Pointer cursor on everything clickable, including cards. Text cursor on text inputs. `not-allowed` on disabled.
- A custom cursor follower only on desktop with a fine pointer. It lags 80 to 150ms (lerp 0.15 to 0.2), hides over inputs, never replaces the real cursor on links for keyboard users. Off on touch and under reduced motion. It is decorative: drive it through a spring, not raw pointer position, and never on functional data.
- Cursor labels ("View", "Drag") appear after 100ms, scale from 0.8, and fade at once on leave.
- `cursor: grab` at rest and `grabbing` while dragging, set on `body` during the drag so it does not flicker.
- Magnetic buttons: pull of at most 8px, radius 80px, release with a spring. Optional; one per page.
- UI text that is a control gets `user-select: none`. Content stays selectable, never `none` on `body`. Set `::selection` to a brand colour.

## 8. Scroll behaviours

| Item | Rule |
|---|---|
| Anchor links | `scroll-behavior: smooth` only inside `@media (prefers-reduced-motion: no-preference)`. `scroll-margin-top` equals the sticky header height plus 16px |
| Scroll position on back | Restored. Test it |
| Scroll lock for modals | `overflow: hidden` on `html`, with `scrollbar-gutter: stable` so the page does not shift |
| Sticky elements | `position: sticky` before any scroll script |
| Scroll snap | `x mandatory` only for carousels, `proximity` for tabs. Never on the page |
| Scroll hijack | Do not change wheel speed or direction. Pin and scrub scenes are in scenes.md |
| Progress bar | `animation-timeline: scroll()`, no listener (recipe in motion.md) |
| Reveal on scroll | Marketing only, never daily-use UI. Fires once, never on every pass; trigger with `IntersectionObserver` about 100px inside the viewport. `clip-path: inset(0 0 100% 0)` to `inset(0)` over about 600ms `in-out`, or a short fade-rise. Do not reveal every section: that holds content back from fast scrollers. Content visible without script |
| Scrollbars | Leave the native bar. Style only `scrollbar-width: thin` and `scrollbar-color` |
| Inner scrollers | `overscroll-behavior: contain`, so the page does not move at the end |
| Listeners | `{ passive: true }` on `scroll`, `touchstart`, `wheel`. Never `touchmove` plus `preventDefault()` to stop overscroll |

How to check: scroll with a trackpad flick and with the keyboard (Space, End). Open a modal on a long page: header and content must not shift sideways.

## 9. Mobile-native web fixes

An emulator is not a phone. Sticky hover, tap delay, address-bar height, input zoom, overscroll, safe areas and the keyboard only show on hardware. Connect a phone, open the dev server by LAN IP, use Safari Web Inspector or `chrome://inspect`. Use media queries and capability checks, never user-agent sniffing.

| Problem | Fix | Check |
|---|---|---|
| Hover stays after tap | Hover rules inside `@media (hover: hover) and (pointer: fine)`; give touch its feedback through `:active` | Tap a card, tap elsewhere. It must not stay highlighted |
| Grey flash on tap | `html { -webkit-tap-highlight-color: transparent; }` and your own `:active` on every tappable | Tap a link |
| `100vh` wrong height | App shell: `height: 100dvh`. Hero or first screen: `min-height: 100svh` (`dvh` shifts layout mid-scroll on marketing content). `lvh` almost never | Scroll so the address bar collapses; nothing jumps |
| Input zoom on focus | `font-size: 16px` or more on `input`, `textarea`, `select`. Never `user-scalable=no` or `maximum-scale`: pinch zoom stays on | Focus a field on iOS: no zoom |
| Laggy tap | `touch-action: manipulation` on controls, feedback on `pointerdown`/`:active`, not on `click` | Rapid taps |
| Pull-to-refresh hijacks scroll | `overscroll-behavior: none` on `html, body` for an app shell (drop it where refresh is welcome); `contain` on inner scrollers | Pull down at top and bottom |
| Content under the notch | `viewport-fit=cover` in the viewport meta, then `env(safe-area-inset-*, 0px)` padding on fixed bars and sheets. Without the meta the values are 0 | Landscape and portrait |
| Long press selects label or opens callout | `user-select: none; -webkit-user-select: none; -webkit-touch-callout: none` on controls only | Hold a button |
| Horizontal drag fights scroll | `touch-action: pan-y` on a horizontal carousel; `pan-x` on a vertical sheet handle; `none` only on a surface that owns every axis | Swipe diagonally |
| Status bar colour wrong | `<meta name="theme-color">` per `prefers-color-scheme`, plus `color-scheme`, matched to the colour at the top of the page. PWA: same in the manifest | Both schemes |
| Fixed bar jumps with keyboard | `interactive-widget=resizes-content` in the viewport meta, or `visualViewport` | Open the keyboard near the bottom |
| Page scrolls sideways | No element wider than the viewport. `overflow-x: clip` on the wrapper, not on `body` | Width 320px: `scrollWidth` equals 320 |
| Text inflation in landscape | `-webkit-text-size-adjust: 100%` | Landscape frame |
| Rubber band shows wrong colour | `html` background equals the page edge colour | Pull at both ends |
| Heavy `backdrop-filter` | Max 2 on screen, blur 20px or less. Bigger surfaces may read thicker, never a light translucent surface on another. `prefers-reduced-transparency` gets solid | Scroll test on a mid phone |

## 10. Gestures on the web

A gesture has two phases. While the pointer is down, the element is the finger: 1 to 1, no easing, no duration, no spring, no transition. After release, physics finishes the motion.

Use pointer events, one code path. Save a short position and time history, because release velocity decides everything.

```js
el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); grab = e.clientY - el.getBoundingClientRect().top; /* track */ });
el.addEventListener('pointermove', e => { /* write transform on this element, no transition, no setState */ });
el.addEventListener('pointerup',   e => { /* velocity = distance / elapsed ms */ });
```

| Rule | Detail |
|---|---|
| Start | Respond on pointer down. A drag starts after about 10px of movement, so a tap is still a tap; then lock the axis. Keep the offset from where the user grabbed, never snap to the centre |
| While dragging | `transition: none` (a `data-swiping` flag works). Write `transform` on the element, never a CSS variable on a parent (that made a drawer laggy past about 20 items). No React state per move |
| Release | Dismiss on distance or velocity: past about 40 to 50 percent of travel, or velocity above 0.11 px/ms (`abs(distance) / elapsedMs`). A flick over a short distance counts |
| Settle | Animate from the live on-screen value, never the target, so a grabbed element does not jump. Spring `{ duration: 0.5, bounce: 0.2 }` seeded with release velocity; or on CSS-only sheets the `drawer` curve at 500ms (about 200ms for a small floating one). Never a keyframe. A snap-back after a failed drag is fast |
| Bounce | Only after a drag, which applied force. Closing the same sheet with a button gets zero bounce. Bounce 0.1 to 0.3, more for small elements |
| Edge | Rubber-band, not a wall: past the limit the element follows a fraction (Motion `dragElastic` about 0.2; or `over * dim * 0.55 / (dim + 0.55 * over)`). Real things slow before they stop |
| Momentum | Project the resting point: `(v / 1000) * d / (1 - d)` with `d` 0.998 (0.99 snappier), then snap to the nearest point. Or use native scrolling with scroll-snap |
| Interrupt | A touch during a settle grabs the element where it is. Read the current transform with `getComputedStyle` and stop the animation. Never lock input during a transition; CSS keyframes cannot be caught mid-flight |
| Capture | `setPointerCapture`; release on `pointerup` and `pointercancel` |
| Multi-touch | Ignore extra touch points after the drag begins, or the element jumps to the new finger |
| Ignore | Drags starting on buttons, links, inputs, or selected text. Mark interactive children inside a sheet so pressing them does not drag |
| Scroll shield | `touch-action` on the drag axis only: `pan-x` for a vertical drag, `pan-y` for a horizontal one, `none` only if the element owns every axis |
| Linked values | Overlay opacity and background scale derive from drag progress (one value), not separate animations, so reversing mid-gesture stays in sync |
| Direction | An element dismisses along the axis it entered: toast in from the bottom leaves down |
| Hold gestures | `linear` during the hold, since it shows time passing; fast `out` snap back on early release |
| Keyboard | Every swipe action has a button, and arrow keys work |
| Reduced motion | Tracking stays (the user makes the motion). Flings, bounce and decoration go |

Carousel without a library: a flex row with `overflow-x: auto; scroll-snap-type: x mandatory; scroll-snap-align: start; scrollbar-width: none`. The browser gives drag, momentum and interruption. Add arrow buttons that call `scrollBy({left: slideWidth, behavior: 'smooth'})`, dots from an IntersectionObserver, and `scroll-padding` for the gutter. Use JS drag only for what the browser cannot do (3D tilt, stacked cards, draggable timeline).

Sheets are hard to hand-roll (focus trap, Escape, snap points, velocity dismissal): prefer a library drawer over a custom one. Swipe to dismiss on a sheet works only from the handle or when content is at the top, so content can scroll. A weird spring is usually fixed by more damping; a stuttering gesture is a performance problem, check the track phase first.

How to check: on a touch device, drag slowly and release at 30 percent (returns), drag fast and short (goes), grab it mid-settle (stops under the finger), drag diagonally on a vertical page (the page still scrolls).

## 11. Break it

Run this on every page with data, forms or lists. Use values a real user could produce or the longest the backend accepts, not random strings. Find each field's limit in the schema; "no limit found" is itself a finding. Put the worst case through the same fixture or props as the demo data and mix failures across rows. Look at it at the component's real container width, 320, 768, the widest layout, at 200 percent zoom, and in dark mode and `dir="rtl"` if supported.

| Case | Test value | What breaks |
|---|---|---|
| Long name | `Aleksandra Wiśniewska-Kowalczyk` | Wraps, pushes siblings |
| Name with suffix | `Christopher Alexander Montgomery III` | Naive initials give `CI` |
| Very long name | 80 characters of words | Row height, ellipsis rules |
| Unbreakable string | `bartholomew.fitzgerald@northwind-industries-holdings.example.com` | Overflows. `overflow-wrap: anywhere`, `min-width: 0` on flex children |
| Long URL, file name | 120 characters, `Q3 Board Deck FINAL v12.pdf` | Truncate the middle, not the end, when the end differs |
| One letter, two | `J`, `Jo` | Empty look, tiny target |
| Empty, missing | Missing field, empty list, zero results | Orphaned dash, blank hole. Needs an empty state with the next action |
| Whitespace | Three spaces | Passes "required", renders nothing |
| Huge count | `1,248,903`, `99+` | Badge grows. Tabular numbers, compact format, `Intl.NumberFormat` |
| Zero, one, negative | `0`, `1`, `-1` | Division, "1 members". Use `Intl.PluralRules` |
| Long price | `$12,345,678.99` | Overflows a card |
| Raw values | `null`, `NaN`, `0.1 + 0.2` | Printed literally |
| Non-Latin | `王秀英`, `Đặng Thị Ngọc Hân`, `Ólafur` | No spaces to wrap, tall diacritics clipped by tight `line-height` plus `overflow: hidden` |
| RTL | `نور الهدى` | Icons and punctuation on the wrong side. Test `dir="rtl"` and `dir="auto"` |
| Emoji | `🦊 Fox`, `👩🏽‍💻 Priya` | `.charAt(0)` splits a pair. Use `Intl.Segmenter`, skip Jr, III |
| Escaping | `<b>`, `&amp;`, `**x**` | Must render as literal text |
| Wide German word | `Benachrichtigungseinstellungen` | Needs `hyphens: auto` and `lang`. UI copy grows about 30 percent in translation |
| Dates | Now, 12 days ago, future, `1970-01-01` | "0 seconds ago", wrong day across time zones. Use `Intl.RelativeTimeFormat` |
| Zoom | Browser text zoom 200 percent | Fixed heights clip text |
| Slow | Throttle to slow 3G | Layout shift, blank images, no skeleton |
| No image | 404 avatar, 4000x200 panorama | Broken icon, distortion. `object-fit: cover`, `aspect-ratio`, initials fallback |
| States | Loading, API error, partial data, every status at once | Skeleton not matching layout, raw error text |
| No JS | Script off | Content stays visible |
| 1,000+ rows | Unpaginated list | Scroll cost. Virtualize or paginate |
| Double click | Fast clicks on submit | Double request |
| Offline | Network off | Silent failure |

Failure signature to cause.
- Avatar or icon squished to an oval: flex child shrinking. `flex-shrink: 0`.
- Text overflows its box: flex or grid child has `min-width: auto`. `min-width: 0`, or `minmax(0, 1fr)`.
- Trailing action pushed off screen: middle took all the space. `min-width: 0` on the middle, `flex-shrink: 0` on the action.
- Badge wraps: `white-space: nowrap; flex-shrink: 0`, and decide what yields.
- Avatar adrift beside a three-line name: top-align once text can wrap.
- Mid-word break in a heading: `word-break: break-all`; use `overflow-wrap: anywhere`.
- Numbers jitter on update: `font-variant-numeric: tabular-nums`.
- Hardcoded fixed-width button breaks on translation: `min-width`, not `width`.

Truncate, wrap or clamp, per field. Wrap what identifies (names, titles). Truncate at the end for secondary metadata, with the full value one step away (`title`, detail view). Truncate in the middle for file names, paths, hashes and emails. Clamp (`-webkit-line-clamp: 2`) for card previews. Never truncate numbers, amounts or dates.

Layout rules this pass enforces:
- Every text block has a max width in `ch` or a wrapping rule. Flex children that hold text get `min-width: 0`.
- Fixed heights are rare. Use `min-height`.
- Headlines use `text-wrap: balance`, body uses `text-wrap: pretty`.
- Every list has an empty state, a loading state and an error state.
- Truncation is never used on the only copy of a key fact.

How to check: put the values into the markup, take screenshots at four widths, and look for overflow, overlap, clipping, one word per line, and any horizontal scrollbar. Console: `[...document.querySelectorAll('*')].filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX === 'visible')` lists overflowing boxes. Report findings as broken (unreadable or unreachable), ugly (visibly wrong) or fragile (one realistic step from breaking), with the fix. Fix a worst case without regressing the demo data; keep the worst-case fixture as a regression test.

## 12. Final pass

| Question | Fail if |
|---|---|
| Can a keyboard user reach and use everything? | Any focus stop is invisible or trapped |
| Does every control answer a press? | A button has no `:active` change |
| Is hover gated? | A `:hover` rule sits outside the hover query and changes layout |
| Does touch feel right? | Targets under 44px, grey tap flash, input zoom |
| Does it survive worst data? | Any overflow at 320px |
| Can an animation be interrupted? | Fast repeat clicks restart it |
| Does a gesture track 1 to 1? | A transition runs while the finger is down |
| Are all forms complete? | Missing error, loading or success state |

Source: adapted from Emil Kowalski's skills (MIT), see ../NOTICE-emil.txt.
