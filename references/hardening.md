> Adapted from Impeccable with changes for this workflow. See NOTICE-impeccable.txt and licenses/.

# Hardening

Making a page production-ready. A page that works only with perfect data, a fast connection, a mouse and good eyes is not finished. Do this after the design is settled and before final polish (polish.md). Each section ends with a check you can run. Say what produced the evidence (emulated viewport, synthesized touch, which engine, a real device) and name what stayed untested.

## Contents

1. Accessibility
2. Responsive adaptation
3. Performance
4. Resilience
5. SEO and sharing
6. Release checklist

## 1. Accessibility

### Structure

- Landmarks: one `<header>`, one `<nav>` (label it if there are two), one `<main>`, one `<footer>`. Content outside a landmark is invisible to landmark navigation.
- Headings: exactly one `<h1>`, then `h2`, `h3` in order, no skipped levels. Choose the level for meaning, then size it with CSS.
- Use the right element: `<button>` for actions, `<a href>` for navigation, `<ul>` for lists. A `<div onclick>` has no keyboard, no role, no focus. Add ARIA only where native HTML cannot say it.
- `<html lang="en">` (or the real language). Mark passages in another language with their own `lang`.
- Check: turn off CSS. The page should still read in a sensible order. Read the heading and landmark outline in the accessibility tree.

### Images and media

| Image | Alt |
|---|---|
| Informative photo or chart | Says what a sighted person learns: "Chef plating fish at the pass". Not "image of". |
| Decorative | `alt=""` so it is skipped. |
| Logo that links home | `alt="Studio name, home"` |
| Icon-only button | Name on the button: `aria-label="Open menu"`, not on the icon. |
| Text inside an image | Repeat the text in the alt, or use real text. |
| Background video | No audio, `muted`, `playsinline`, a pause control if it runs over 5 seconds, a poster. |

Check: read every alt aloud without seeing the image. It should make sense.

### Forms

- Every input has a visible `<label for>`. Placeholder is not a label.
- Set `type`, `name` and `autocomplete` (`email`, `name`, `tel`). Browsers fill in and show the right keyboard.
- Link hints and errors with `aria-describedby`. Mark invalid fields with `aria-invalid="true"` and put the error text next to them. Announce errors and state changes to assistive technology (live region).
- On submit failure, move focus to the first error or to a summary at the top.
- Font size in inputs at least 16px, or iOS Safari zooms the page on focus and breaks the layout.
- Check: complete and submit the form with the keyboard only.

### Focus and keyboard

- Everything clickable is reachable with Tab, in reading order. No positive `tabindex`. Fix the DOM order instead of reordering with CSS `order` or absolute positions.
- Focus is always visible: for example a 2px outline with 2px offset, 3:1 against the background and the element. Use `:focus-visible` so mouse clicks stay clean. Never `outline: none` without a replacement.

```css
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
```

- Skip link as the first focusable item: `<a href="#main" class="skip">Skip to content</a>`, hidden until focused.
- Menus and dialogs: Escape closes, focus moves in, focus returns to the opener. Use `<dialog>` or `inert` on the page behind, not hand-built traps.
- Anchors that land under a sticky header: `scroll-margin-top` equal to the header height.
- Check: put the mouse away and use the whole page. Every control works, you always see where you are, and nothing traps you.

### Colour, motion, size

- Colour is never the only signal. Links in text keep an underline or another non-colour cue. Errors carry an icon or text, not only red. Contrast numbers are in craft.md §3. Test Windows forced-colours (high contrast) mode: controls and focus stay visible.
- `prefers-reduced-motion: reduce` needs an intentional alternative, not a global kill. Remove parallax, scroll-jacking, autoplay and large movement; keep what carries state change and hierarchy (a short fade, an instant state swap). A blanket `animation-duration: 0.01ms` override destroys useful feedback and is a defect. No flashing above the safe threshold, and no motion that blocks focus, reading or finishing the task. See motion.md §8.
- Targets: aim for 44x44px for touch. The WCAG AA floor (2.5.8) is 24x24 CSS px unless an exception applies: enough spacing (a 24px circle centred on the target overlaps no other target), an equivalent control, inline text, browser-default styling, or an essential size. Grow small icons with padding, not margins.
- Zoom: the page works at 200% with no horizontal scroll and no clipped text. Never `user-scalable=no` or `maximum-scale`.
- Check: Lighthouse is a floor, not a pass. Add one pass with a screen reader (VoiceOver: Cmd+F5) through the top of the page and the main form.

## 2. Responsive adaptation

Phone composition is its own design (layout.md §9); adaptation rethinks the experience for the context, it does not scale pixels. These are the technical rules.

### Breakpoints from content

- Write the narrow layout first. Widen the window until the layout looks wrong (line too long, gaps too big), and add a breakpoint there. Do not chase device names.
- Three usually suffice: about 640, 768 and 1024px (phone up to ~767, tablet 768-1023, desktop 1024 and up as a rough frame). Fluid `clamp()` values replace many breakpoints.
- Use `min-width` queries only. Mixing min and max causes overlap bugs and loads unneeded styles first on mobile.
- Check at 320, 360, 390, 768, 1024, 1440 and 1920px, a few awkward widths such as 560 and 1100, and a very large screen (4K). No horizontal scrollbar at any width. Test portrait and landscape.

### Fluid sizing

```css
h1 { font-size: clamp(2.25rem, 1.2rem + 4.5vw, 5.5rem); }
section { padding-block: clamp(4rem, 2rem + 8vw, 9rem); }
```

- Always include a `rem` term in the preferred value, or zoom will not scale the text.
- The minimum must fit the longest word at 320px ("Verantwortungsvolle" or the longest word in your copy).
- Fluid for display type and spacing. Body copy stays 1rem to 1.125rem.
- `dvh` for full-height heroes, not `vh`, so the mobile browser bar does not cut content. Use `min-height`, never a fixed 100dvh when content may be taller.

### Layout tools

- Grid with `repeat(auto-fit, minmax(min(100%, 18rem), 1fr))` for card rows. The `min(100%, ...)` prevents overflow at 320px.
- Container queries where a component lives in different widths:

```css
.card-wrap { container-type: inline-size; }
@container (min-width: 28rem) { .card { grid-template-columns: 1fr 2fr; } }
```

- Flex items that hold text need `min-width: 0`, or long words push the layout out.

### Touch and input

- Screen size does not tell you the input method. No information or action behind hover only; hover is an extra.
- Wrap hover effects in `@media (hover: hover) and (pointer: fine)`; otherwise they stick after a tap. Give touch a pressed state instead.
- Navigation: a mobile menu is a full layer with large links, not a shrunk desktop bar. Main action within thumb reach.
- Custom controls (before/after slider, drag surface, scrollable strip): confirm tap and a full drag work under touch. A swipe along the page's scroll axis across the control scrolls the page without activating it; a drag that starts on the control moves the control, not the page. Set `touch-action` on pointer-event drag surfaces. Clear drag state on `pointercancel`, `lostpointercapture` and `blur`, and a second finger must not hijack the drag. Neither failure throws an error, so try both. A resized viewport proves layout, never the gesture.
- Check: use real devices for the final pass, at least one iPhone and one Android (cheap Android phones show problems simulators hide), a tablet if relevant. DevTools emulation misses real touch, performance, font rendering and browser chrome. Unreachable hardware is a reported gap, not a blocker.

### Images and video

```html
<img src="hero-800.webp"
     srcset="hero-480.webp 480w, hero-800.webp 800w, hero-1280.webp 1280w, hero-1920.webp 1920w"
     sizes="(min-width: 1280px) 1280px, 100vw"
     width="1920" height="1080" alt="...">
```

- `sizes` describes the displayed width. A wrong `sizes` makes the browser pick the wrong file.
- Different crop on phones: `<picture>` with `media` on `<source>`. Keep the subject in the safe area with `object-position`.
- `width` and `height` always set, with `aspect-ratio` in CSS, so nothing jumps.

### Safe areas and edges

- Add `viewport-fit=cover` to the viewport meta, then pad fixed bars:

```css
.bar { padding-bottom: max(1rem, env(safe-area-inset-bottom)); }
```


## 3. Performance

Measure first, find the actual bottleneck for this page, fix the biggest one, then measure again. Do not optimize what is not slow, and do not trade away accessibility or function for speed.

### Targets (75th percentile, mid-range phone, 4G)

| Metric | Good |
|---|---|
| LCP | under 2.5s |
| INP | under 200ms (it replaced FID in 2024) |
| CLS | under 0.1 |

Measure with Lighthouse for a first look, then PageSpeed Insights or real-user data, on a throttled connection (Slow 4G, even 3G) with 4x CPU slowdown. Desktop Chrome on fast wifi is not representative. Compare before and after, and test on a low-end Android, not only a flagship iPhone.

### Images

- Format: AVIF first, WebP next, JPEG as fallback via `<picture>`. SVG for logos and line art. PNG only for sharp UI with transparency.
- Size: never load a 3000px file for a 300px slot; a 600px slot needs at most about 1200px.
- Quality: 80-85% is usually imperceptible. Check sky and skin for banding.
- The hero image (LCP element): never `loading="lazy"`, add `fetchpriority="high"`, preload it if it is a CSS background. Do not lazy-load anything above the fold.
- Everything below the first screen: `loading="lazy"` and `decoding="async"`.
- Video: compress (H.264 or AV1), a `poster`, `preload="none"` below the fold, and do not load it on slow connections or with `prefers-reduced-data`.

### Fonts

- Subset to the scripts used (Latin and Latin Extended; add Cyrillic only if the page has it). Serve WOFF2 only.
- Preload only the one or two files used above the fold, with `crossorigin`. Limit weights loaded; use a system font where it fits.
- `font-display: swap` or `optional`, with a metric-matched fallback (craft.md §1). Variable fonts when you need three or more weights from one family.

### CSS and JavaScript

- Remove unused CSS and dependencies. Inline the critical CSS for the first screen if the stylesheet is large; defer the rest.
- `<script defer>` or `type="module"`. Nothing render-blocking in the head without a reason. Split code by route and lazy-load what is not critical.
- Do not load a library for one effect. Rough prices: a full animation library 30-100 KB, a carousel 20-40 KB, a date or utility library 20-70 KB. Ask whether CSS can do it (scroll-driven animation, `position: sticky`, `scroll-snap`, `<details>`).
- Third-party tags (analytics, chat, maps, embeds) are often the worst offenders. Load after interaction or when scrolled near; use a poster image that loads the real map or player on click.
- Check: in the network tab, sort by size and by time. Remove or defer anything big that is not in the first view.

### Layout and animation

- No layout thrash: do not read layout (`offsetHeight`, `getBoundingClientRect`) and write styles in a loop. Batch reads, then writes. Use `IntersectionObserver` instead of scroll listeners, `ResizeObserver` instead of resize, `requestAnimationFrame` for script animation, and debounce or throttle handlers.
- Movement on `transform` and `opacity` is the reliable path. Blur, filter, mask, clip-path, shadow and colour shifts are allowed when they create real polish and stay smooth: keep their painted area small and isolated. Do not casually animate layout-driving properties (`top`, `left`, `width`, `height`, `margin`).
- `will-change` only on the element about to move, for a known expensive effect, and never left on at rest. Aim for 16ms per frame.
- Long lists: `content-visibility: auto` or CSS `contain` for independent regions; virtualize very long lists; keep the DOM small and shallow.
- CLS: set dimensions on images, video, embeds and ads; reserve space for late content; do not insert banners above existing content.
- INP: break tasks over 50ms; keep click handlers light; defer heavy work with `requestIdleCallback` or after paint.
- Check: record a trace while scrolling the whole page. No long yellow blocks, no layout shifts, 60fps on the mid-range phone. Does it feel faster?

## 4. Resilience

Test with the worst inputs, not the demo ones.

### Long and short text

- Longest names, headings and button labels the client could type (100+ characters), plus empty states and 1000+ items (paginate, never render all). Also one word and an empty string. Include emoji.
- Translations grow 30-40% (German, Finnish, Russian). Leave room; no fixed widths on text containers, do not size buttons to the English label.
- Rules: `overflow-wrap: break-word` on text containers, `min-width: 0` on flex and grid children, `text-overflow: ellipsis` only on single-line labels, `-webkit-line-clamp` for cards with a 2-3 line limit and the full text available elsewhere.
- Check: paste 120 characters where a name goes. Nothing overflows, overlaps or hides a button.

### Languages and formats

- UTF-8 everywhere. Test CJK and Cyrillic. If the page may be read right-to-left (Arabic, Hebrew), use logical properties (`margin-inline-start`, `padding-inline`), flip directional icons, and keep Persian/Kurdish zero-width non-joiners in text (never strip them).
- Format dates, numbers and currency with `Intl` for the locale (1,000 vs 1.000), not by hand. Plural rules differ by language; use a proper i18n function, not `count + "s"`.

### Missing and slow images

- Every image box has a `background-color` close to its mean colour, or a low-quality placeholder, so the layout looks right before the file loads.
- `alt` text shows when an image fails, so write it so the page still reads. Never use an image as the only carrier of text.
- Check: block images in dev tools and reload. Is the page still readable?

### No JavaScript, or JavaScript that fails

- Content and navigation work without script. Script improves, it does not create. Use feature detection, not browser detection, and give fallbacks for unsupported CSS.
- Reveal-on-scroll must not hide text by default in CSS. Start visible; script adds the hidden state (`.js` class on `<html>`), or use `<noscript>` styles.
- Forms post to a real endpoint and are validated on the server too; client checks are help, never protection. Sanitize input. Use `maxlength`, `pattern` and `required` with a visible hint.
- Check: disable JavaScript and reload. Can you read everything, find everything and contact the owner?

### Errors, slow or offline network

- Buttons that trigger requests show a loading state and disable repeat clicks (click submit ten times). Race conditions and double submission must not duplicate the action.
- Errors say what failed and how to retry; a failure in one component does not block the whole page. Handle request failures by kind: validation (400), sign-in (401), permission (403), not found (404), rate limit (429), server (500). Offer a retry, a message, and a way to reach a person.
- Keep what the user typed on every failure.
- Check: Slow 4G and offline. Submit the form offline and read the message.

### Printing

- A `@media print` block: hide the nav, video, sticky bars and decoration; black text on white; show link URLs for body links; avoid page breaks inside cards and after headings.
- Check: print preview of the main pages.

## 5. SEO and sharing

### Head essentials

```html
<title>Primary keyword and place, brand | 50-60 characters</title>
<meta name="description" content="One sentence a visitor would click. 140-160 characters.">
<link rel="canonical" href="https://example.com/page/">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#...">
```

- Each page has its own title and description. Do not repeat across pages.
- One `<h1>` that says what the page is. It need not equal the title.
- `sitemap.xml` and `robots.txt` if the site has more than one page.

### Social sharing

- Open Graph: `og:title`, `og:description`, `og:image`, `og:url`, `og:type`. Add `twitter:card` set to `summary_large_image`.
- The image: 1200x630px, under 300 KB, text large and near the centre (platforms crop), absolute URL. A designed card, not a screenshot.
- Check: paste the URL into a link-preview tool or send it to yourself in a chat app. Fix the title, picture and cut-off.

### Icons

- `favicon.svg` (works at 16px and in dark mode via `prefers-color-scheme` inside the SVG), `favicon.ico` fallback at 32px, `apple-touch-icon.png` at 180px. Plus a web manifest with 192 and 512px icons if the site may be installed.

### Structured data

Use JSON-LD matching what is visible. Never mark up content that is not there.

```html
<script type="application/ld+json">
{ "@context": "https://schema.org", "@type": "LocalBusiness",
  "name": "...", "image": "...", "url": "...", "telephone": "...",
  "address": { "@type": "PostalAddress", "streetAddress": "...", "addressLocality": "...", "postalCode": "...", "addressCountry": "..." },
  "openingHoursSpecification": [{ "@type": "OpeningHoursSpecification", "dayOfWeek": ["Monday","Tuesday"], "opens": "09:00", "closes": "17:00" }] }
</script>
```

- Local business: type the real subtype (Restaurant, Dentist), name, address, phone, opening hours, geo, image.
- Product: `Product` with `name`, `image`, `description`, and `offers` (price, currency, availability). Add `aggregateRating` only with real reviews.
- Check: run the markup through a rich-results test and fix every error.

### Language and legal

- `lang` on `<html>`, `hreflang` if the site has several languages.
- Imprint, privacy, and contact reachable from every footer where the law requires it.

## 6. Release checklist

1. Keyboard only through the entire page and the form; reduced motion on; zoom 200% (§1).
2. 320 to 1920px with no horizontal scroll; real iPhone and Android tested; touch gestures on custom controls (§2).
3. LCP, INP and CLS in range on a throttled mid-range device, with before and after numbers (§3).
4. Long text, blocked images, no JavaScript, offline, print (§4).
5. Title, description, share card, favicon, structured data (§5).
6. Console free of errors, no layout shift, images load everywhere.
7. Screenshot comparison against the references and final score (polish.md).
