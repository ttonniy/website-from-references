# Motion review

Apply the level in production.md first. Review only applicable interactions. Level 0 keeps immediate feedback and visible focus. Level 1 excludes entrance sequences. Never raise intensity to satisfy a checklist.

Tokens, recipes and scroll behaviours are in motion.md and scenes.md. This file does not repeat them.
For hover, press, focus, form, gesture and phone states see interaction.md.

Three uses: decide before writing, judge a finished page, plan fixes for a site. When reviewing, flag first; approve only when earned. Motion that runs but feels slow, starts from the wrong origin or fires too often is a regression. When unsure, deleting is often the strongest move. Make the call with a one-line reason, not a menu.

## 1. Decision order

Go in order. Stop at the first "no".

### 1.1 Should it animate at all?

| How often it is seen | Rule |
|---|---|
| 100+ times a day, or started from the keyboard (shortcuts, command palette, focus jumps, arrow keys) | No animation. Ever |
| Tens of times a day (hover, list navigation, frequent toggles, tab switches) | Remove, or fast and near-imperceptible |
| Occasional (menus, modals, drawers, toasts, accordions) | Standard, budgets in 1.4 |
| Rare or first visit (hero load, onboarding, success) | Delight allowed. Marketing and explanatory motion may exceed 300ms |

Keyboard actions are a disqualifier, not a judgment call (Raycast has no open or close animation). Data the visitor reads or acts on does not move for style: a decorative mouse-tracking effect suits a marketing page, not a chart. A 180ms dropdown feels quicker than a 400ms one.

### 1.2 What is the purpose?

Name one, or do not animate.
- Feedback: press scale, the interface heard you.
- Spatial consistency: toast enters and leaves by one edge; popover grows from its trigger.
- State indication: morphing button, accordion, skeleton.
- Preventing a jarring change: content that would teleport, appear or vanish.
- Explanation: how a feature works. Marketing and onboarding only.
- Delight: rare, first-visit tier only. The brand, once.

"It looks nice" and "so the page feels alive" are not purposes.

### 1.3 Which property?

| Tier | Properties | Rule |
|---|---|---|
| Composite only | `transform`, `opacity` | Default |
| Exceptions | `clip-path` (reveals, tab colour, hold-to-confirm); `filter: blur()` under 20px, 2 to 5px softens a crossfade | Safari pays most for blur |
| Paint | `box-shadow`, `border-radius`, `color`, `background-color`, `border-color` | Small elements. Shadow: animate `filter: drop-shadow()` (Chrome composites it; measure elsewhere) or fade a pseudo-element |
| Layout | `width`, `height`, `padding`, `margin`, `top`, `left`, `border-width` | No. Only a short accordion with measured height |

Swap down: grow with `scale()` (it scales children, good for press); move with `translate()`, where percentages are of the element's own size (`translateY(100%)` is its own height, prefer over px); fade with `opacity` then `visibility: hidden` at the end; write `transform` on the element, never through a CSS variable on the parent (inherited variables recalculate every descendant). `rotateX/Y` with `preserve-3d` gives depth with no JS.

### 1.4 Curve and duration

| Situation | Curve | cubic-bezier |
|---|---|---|
| Entering, exiting, answering the user | out | 0.23, 1, 0.32, 1 |
| Moving or morphing on screen | in-out | 0.77, 0, 0.175, 1 |
| Sheet or menu from an edge | drawer | 0.32, 0.72, 0, 1 |
| Hover or colour change | `ease` | built-in |
| Constant (progress, marquee, hold fill) | linear | |
| Unsure | out | |

- Never `ease-in` on UI: it is slow when the visitor watches most.
- Built-in `ease-out` and `ease-in-out` are too weak for deliberate motion. Use the three tokens above. Extra curves come from easing.dev or easings.co, never hand-rolled. Reuse the project's tokens; five near-identical beziers are a finding.
- Exception: Sonner-style toasts, 400ms `ease`.

UI stays under 300ms. Modals, drawers, sheets and toasts are the exceptions.

| Element | Duration |
|---|---|
| Button press | 100 to 160ms |
| Tooltip, small popover | 125 to 200ms |
| Dropdown, select | 150 to 250ms |
| Accordion | about 200ms (layout cost every frame) |
| Modal, drawer | 200 to 500ms: modal about 250ms, edge sheet 500ms on `drawer`, small floating drawer about 200ms |
| Toast | 400ms `ease` |
| Tab or view crossfade | 150 to 270ms by size change (2.4) |
| Marketing (working range) | block reveal 500 to 700ms, hero 700 to 1000ms, page 500 to 800ms |

Rise stays small: 8px list items, 10 to 12px lead, 6px support. Never start from `scale(0)`: use 0.9 to 0.97 plus opacity. Never delay a user response; delay is for things that arrive on their own. Modals keep centred origin; popovers, menus and tooltips use the trigger.

Springs: drag with momentum, living elements, gestures reversed mid-motion, decorative mouse tracking. `{ type: "spring", duration: 0.5, bounce: 0.2 }` or mass 1, stiffness 100, damping 10. Bounce 0.1 to 0.3, avoided in most UI; default `bounce: 0`, add it only after a flick. A spring keeps velocity when interrupted.

### 1.5 Enter and exit

Exit is faster than enter (250ms in, 200ms out), same curve `out`, and goes back along the path it came: slid in from the right, leaves right, not a bare fade. Groups exit together, no reverse stagger. A block that left the viewport does not animate out.

Asymmetry: slow where the visitor decides, fast where the system answers. Hold-to-confirm fills 2s `linear`, snaps back 200ms `out`. Equal speed for press and release is a finding.

### 1.6 Tool and interruptibility

Cheapest tool that works; no library for a fade.

| Need | Tool | Interrupts |
|---|---|---|
| Hover, press, class-toggled state | CSS transition | Yes, retargets |
| Entry on mount | `@starting-style` (fallback `data-mounted`) | Yes |
| One-shot planned motion, smooth during load | CSS keyframes | No, restarts from zero |
| Programmatic, no library | WAAPI | Yes if you read current state |
| Springs, layout, exit, gestures | Motion | Yes, keeps velocity |
| Scroll-tied progress | Scroll timeline | Always live |

If it can be triggered again before it ends (toasts, toggles, drags, expand), use a transition or spring. Test: click three times fast; it settles on the last state. If a crossfade still shows two objects, add `blur(2px)` with opacity 0.7 during the 200ms swap.

## 2. Choreography of groups

Elements arriving together are one scene. Choreography mostly cuts moving parts and runs the rest in parallel: a wave reads as one gesture, a queue as waiting.

### 2.1 Cast

| Role | Treatment |
|---|---|
| Lead (headline, new view, acted-on item) | Moves first, furthest, longest |
| Support (subtitle, buttons, rest of list) | Follows, shorter and smaller |
| Decoration (pills, badges, dividers) | Fades in place or nothing |
| Static (nav, logo, footer, background, text being read or typed) | Does not move |


### 2.2 Relationship per pair

- Same object or moment: together. Order without meaning is only delay: together.
- Order matters and both at once would look broken (two dense views, one thing passing through another): sequence. Start the second just before the first ends (square draws 0.6s, tick starts 0.5s), with `forwards` or `both`.
- Order matters and both can show: overlap, a stagger.
- Cannot control a child (shared layout): carry. Animate the parent.
- A leaving element stops taking space at once so siblings close the gap while it fades (`popLayout`, or `position: absolute` at its spot first).
- View swap in one container: old exits while the new enters. Two dense views resizing both ways: old out first (`mode="wait"`).
- Sub-animations of one component share one timing family (drawer 500ms plus resize 200ms reads as two objects) and one easing family.
- Secondary motion hooks to the lead's start, impact or settle, not a delay that looks about right. Repeat actions skip the buildup.

### 2.3 Rules

| Item | Rule |
|---|---|
| One entrance per container | Panel slides in, children already there. Never animate parent and stagger children |
| Frequent or keyboard UI | No stagger. Menu rows, dropdown items, tab content, list rows appear together |
| Uniform stagger | Forbidden, it is a metronome. Lead travels furthest, support less, decoration fades. Gaps shrink (120ms, then 80ms) |
| Product UI | 30 to 80ms steps, total about 300ms. Long lists: stagger first 5, rest share the fifth's delay |
| Marketing, first run | 100 to 150ms steps on 0.5 to 0.6s entrances can read as a wave |
| Order | Importance, usually top to bottom. Headline and first paragraph can share step 0 |
| Direction | Content top to bottom; triggered things outward from the interaction. Forward enters from the right, back from the left |
| Exit | Together, shorter, simpler, same path as entry, direction passed to the leaving child |
| Never block | Everything visible is clickable now |
| Repeat | Once per page view |
| Reduced | Drop delays and movement, keep opacity, show together (about 200ms) |

```css
.stagger > * { animation: enter .6s ease both; animation-delay: var(--delay, 0ms); }
@keyframes enter { from { opacity: 0; transform: translateY(10px); } }
```

Delays like 0, 0, 120, 200ms. `both` stops later items flashing their end state during the delay.

### 2.4 Adapt to what changed

Container resizing between views: fade duration `clamp(150ms, heightChange / 500 s, 270ms)`, so a tiny jump does not flicker. Box and content share one family. Smaller elements need more bounce; with few states hardcode values per transition. For small, similar views use a crossfade with 8px shift and light blur, not a 110% slide.

### 2.5 Interruption and loops

Re-triggering mid-sequence (hover out halfway, double click Next) stops in-flight animations first, never stacks. Rapid view switches can leave two children mounted: give each a stable key.

### 2.6 Plan and check

Hero: title 0ms (600ms, fade plus 12px rise), subtitle 80ms (500ms, 8px), buttons 140ms (500ms, 6px), pill fades at 0, nav and background still, done before 1.2s. Tabs in an app: no animation.

Write one row per moving element (role, start, duration, motion, relationship) plus up to 5 elements that deliberately stay still. Film at 0, 150, 300, 600, 900ms: at 300ms there is a lead, at the end nothing moves.

## 3. Performance

60fps gives 16.7ms a frame; 120Hz screens (most phones) give 8.3ms. Design for the smaller. Your laptop is the least representative device; the bar is a mid-range phone.

| Symptom | Fix |
|---|---|
| Stutter | `transform` and `opacity`, not `width`, `height`, `top`, `margin` |
| Choppy shadow | `filter: drop-shadow()` or a faded pseudo-element |
| Jank only while navigating or loading | CSS or WAAPI, off the main thread |
| Motion `x`, `y` drop frames | Motion 14.2+ accelerates them; older: full `transform` string. `layout`, `layoutId`, `onUpdate`, inertia, drag and `useTransform` stay main thread always |
| Hand-built animation drops frames in React | Write `ref.current.style.transform`, no setState per frame |
| Drag worsens as list grows | Set `transform` directly, not an inherited variable |
| Blur lags | Under 20px |
| Unexpected properties animate | Replace `transition: all` with a list |
| 1px shift at start or end | `will-change: transform`, once you see it |

A `requestAnimationFrame` loop (GSAP, Motion layout) is main thread; a long task freezes it. CSS and WAAPI on `transform` and `opacity` can run on the compositor (`filter`, `clip-path`, `background-color` are gaining). Acceleration is best effort, so choose the cheap property yourself; percent transforms stay right for unknown sizes. Working split: CSS for simple motion and anything playing while the page is busy; a JS library for complex, interruptible, gesture-driven motion.

`will-change` is the last step: only after you see a shift or measure drops, on the animating element, never `*` or large containers.

Also: reading `offsetHeight` after a style write forces layout (batch reads, then writes). Passive scroll listeners, `IntersectionObserver`. Animate the wrapper not a filtered `<img>`; animate text after fonts load; stop off-screen loops.

Measure.
1. DevTools Performance, 3 seconds: red frames, "Layout" and "Recalculate style" inside the animation, tasks over 50ms.
2. Rendering: Paint flashing, Layer borders. Big flashes during a transform animation mean repaint.
3. CPU throttle 4x or 6x. It models a slow CPU, not a weak GPU, so confirm on a real mid-range phone.
4. Playwright: sample `requestAnimationFrame` for 3 seconds, count intervals above about 25ms. Zero is the goal.
5. Slow motion 2 to 5 times, frame by frame.

## 4. Reduced motion

Fewer and gentler, not zero. Keep what aids comprehension, drop movement. A blanket `0.01ms !important` reset removes all feedback and is a finding. Ship the gentler variant with each animation.

```css
@media (prefers-reduced-motion: reduce) { .element { animation: fade .2s ease; } }
@keyframes fade { from { opacity: 0; } }
```

| Keep | Remove |
|---|---|
| Opacity fades about 200ms, colour changes | Parallax, zoom, big slides, bounce |
| State changes that explain | Scroll hijack, pinned scrub |
| Progress and loaders | Auto-play loops, marquees, looping video (show a still) |
| Drag tracking | Momentum flings, decoration around gestures |

Also `prefers-reduced-transparency` (solid surfaces, no blur) and `prefers-contrast: more` (near-solid, clear border). Avoid full-viewport moving backgrounds, loops near 0.2Hz, brightness jumps. Content is visible with no animation run; a blank page fails. Gate hover with `@media (hover: hover) and (pointer: fine)` at the same time. Test with OS setting or DevTools emulation. No-script and phone scenes are in scenes.md.

## 5. What to remove

Burden of proof is reversed: motion stays only if it passes.

- Keyboard-started, or 100+ a day (core navigation, tab switches, list rows, in-app route changes): delete.
- On data being read (charts, tables, numbers): delete, unless it shows a real value change on user action.
- No nameable purpose: keep only rare first-time moments; else delete.
- Tens a day (hover, toggles): reduce.
- Over budget, or a slide where a fade says the same: reduce.

Reduce is a smaller version of the same motion: hover scale, lift or shadow becomes colour or opacity only, 150ms or less; frequent slide or scale becomes opacity, about 150ms; UI over 300ms becomes 200 to 250ms; product stagger over 80ms per item or 300ms total capped at 30ms or one group fade; infinite loops run once.

Hunt list. Fade-up on every section, heading and image (seen once per section every visit, holds content back from fast scrollers; one hero entrance is fine). Hover scale on secondary cards. Pulsing badges, glow orbs. Parallax on text. Two showy scenes in view. Bounce. Charts redrawing on mount, numbers counting up on load. Spinners or shimmer on content under 300ms (reads as a glitch). Loading screens over 1s covering showable content. Motion while reading or typing.

Hazards before deleting: hidden start states (`opacity: 0` with `forwards`, `initial`, reveal classes) must go with the animation or the element stays invisible; `onAnimationEnd`, `transitionend`, exit callbacks and timeouts sized to a duration; exit animations that delayed unmount; a layout animation masking a jump (keep it, report the shift); focus moved in a callback; tests waiting on classes. Then clean orphaned keyframes, variants, wrappers, imports. Method: set all durations to 0, add back only what has a purpose.

Finding opportunities: pass each candidate through frequency (reject 100+/day), purpose (one of the six), speed (1.4 budgets), function. Expect to reject most. Report 5 to 7 per site with exact values, plus up to 5 rejected with the question that killed each. Real seams: pressables without `:active`, destructive actions needing hold-to-confirm, teleporting content, popovers detached from their trigger, draggables that snap without physics.

## 6. Vocabulary: vague words to terms

| Someone says | Term | Note |
|---|---|---|
| "Appears from nowhere" | Scale-0 entrance | Scale 0.95 plus fade |
| "Snappy" | Short, strong `out` | 120 to 200ms |
| "Slides out of the corner" | Wrong origin | Origin-aware at the trigger |
| "Restarts when I click fast" | Keyframes | Use a transition |
| "Words one by one" | Stagger | 30 to 80ms product, more on hero |
| "Opens like a curtain" | Clip-path reveal | `inset()` to 0 |
| "Text rises from a line" | Masked line reveal | Overflow hidden plus translateY |
| "Number ticks up" | Ticker | `tabular-nums` |
| "Follows the scroll" | Scroll-driven | `animation-timeline` |
| "Slower than the scroll" | Parallax | Ratio 0.05 to 0.15 |
| "Hover drags a bit" | Lerp follow | 0.15 to 0.2 |
| "Squishes on click" | Press feedback | 0.97 |
| "Springy" | Spring, bounce | 0.1 to 0.3, after a flick only |
| "Resists at the edge" | Rubber-banding | Progressive resistance |
| "Keeps speed when I let go" | Momentum, velocity handoff | Spring with release velocity |
| "Blurry swap" | Blur crossfade | 2px, 200ms |
| "One thing becomes another" | Morph | Crossfade if overlap; shared element if it travels |
| "Sketch first" | Skeleton, shimmer | Not a spinner |
| "Shakes" | Shake | One 4px shake under 300ms |
| "Stutters" | Jank, dropped frame | Section 3 |

## 7. Review checklist

Report findings as a table with Before, After and Why columns, one row per issue, with `file:line`; never a "Before:/After:" list. Take every value from this file.

| # | Look at | Pass | How |
|---|---|---|---|
| 1 | Purpose | One of the six, per animated element | List and write it |
| 2 | Frequency | Nothing keyboard-started or 100+ a day animates | Mark repeat controls |
| 3 | Budget | At most 3 distinct motions per view, one lead | Frames 0, 300, 600ms |
| 4 | Properties | Transform, opacity, clip-path, small filter; measured accordion | grep for `width`, `height`, `top`, `left`, `margin`, `padding`, `all` |
| 5 | Curves | Tokens, no `ease-in`, no weak built-in on deliberate motion, max 3 | grep `cubic-bezier`, `ease-in` |
| 6 | Durations | Match 1.4 | Read values |
| 7 | Start | No `scale(0`; 0.9 to 0.97 plus opacity | grep |
| 8 | Exit | Faster, same path | Compare pair |
| 9 | Asymmetry | Press slow, release snaps | Compare pair |
| 10 | Origin | Popovers from trigger, modals centred | DevTools at 10 percent |
| 11 | Interrupt | Triple click settles; no keyframes on rapid UI | By hand or script |
| 12 | Stagger | 30 to 80ms product (about 300ms total), up to 150ms marketing; not uniform; one entrance per container | Frames, code |
| 13 | Lead and still | One lead; nav, logo, reading text still | Frame at 300ms |
| 14 | Repeat | Reveals fire once | Scroll up and down |
| 15 | Frames | Inside budget, no gap over about 25ms | Section 3 |
| 16 | `will-change` | Only where a shift or drop was seen | grep |
| 17 | Variables | No parent variable driving child transforms | grep `setProperty` |
| 18 | Reduced motion | Readable, gentler not zero, hover gated | Emulate, screenshot |
| 19 | No script | Content visible | JS off |
| 20 | Phone | No hover-only motion, no jank | 390px, CPU 4x, then a real phone |
| 21 | Layout shift | CLS under 0.05 | Lighthouse |
| 22 | Cohesion | Motion fits the brand: crisp for dashboards, bounce only where playful | Read against brand |
| 23 | Taste | No tells from motion.md section 9 | Read list against page |

Escalate on sight: `transition: all`; `scale(0)`; `ease-in` on UI; motion on keyboard or 100+/day actions; UI motion over 300ms with no reason; centred origin on a trigger popover; keyframes on toasts or toggles; layout properties; parent variable driving child transforms; movement without reduced-motion handling; ungated `:hover`; symmetric press and release; an all-at-once group where a stagger belongs.

Fix in this order: delete; reduce; fix easing; fix origin and physicality; make interruptible; move to compositor; asymmetric timing; polish (blur crossfade, stagger, `@starting-style`, spring); reduced motion, hover gating, cohesion.

Verdict, highest impact first: feel-breaking regressions; missed simplifications; performance; interruptibility and timing; origin and cohesion; accessibility. Each finding is pass, fix or remove. Block on: any feel-breaking regression, motion on keyboard or frequent actions, `scale(0)` or `ease-in`, an easy-fix non-compositor animation, or any failure in 4, 11, 15 or 18. Otherwise approve.

Site-wide audit. Map first: stack, where motion lives, tokens, personality, frequency tier per surface. Audit eight categories: purpose and frequency, easing and duration, physicality and origin, interruptibility, performance, accessibility, cohesion and tokens, missed opportunities (max 4, real seams). Rate HIGH (feel-breaking), MEDIUM (wrong origin, non-interruptible rapid UI, no reduced motion), LOW (polish). Re-read the cited code before listing; drop what is by design (long marketing reveal, centred modal). Each fix plan is self-contained: file and line, current code, exact target values, steps, boundaries, and a feel check (slow motion at 10 percent, frame by frame, reduced motion, a real phone for gestures).

Source: adapted from Emil Kowalski's skills (MIT), see ../NOTICE-emil.txt.
