# Geometry from references

Before layout, measure the lead at each available viewport. Read CSS coordinates from study data when available. Convert screenshot pixels to CSS pixels using the captured viewport width. Mark estimates with confidence. Cluster repeated left/right edges of logo, title, labels, images, text, controls and footer within 2 CSS px. Try plausible column counts including 3, 5, 6, 8 and 12. For each, compute (viewport − outer fields − total gutters) / count. Prefer the simplest explanation of repeated boundaries across unrelated sections. Distinguish nested tracks from outer ones. Do not claim a unique grid from a single crop. Record missing widths, observed axes, rhythm, baseline, crop ratios, offsets and intentional breaks in direction.md. Build an original responsive grid for actual content.

In DESIGN.md record the outer container/max width, column spans, compact related spaces versus larger group gaps, text leading and baselines, image ratios and phone reflow. Example scale 4, 8, 16, 24, 40, 64, 96, 128 px. Derive it from content. Use shared CSS variables, grid tracks and line heights. A seven-day timetable may nest seven columns inside a larger outer span. Align nav, images, captions, headings and footer across sections. Map each block to named lines. At intermediate widths adapt before content collides.

Write .site-refs/grid.json. Replace all examples with measured or designed CSS px. Use physical left-to-right column indices starting at 1, inclusive end. Specify actual resolved margins including any max-width centring. Add the tablet and any critical wrapping widths to views. Global rules apply to every view, local rules append.

~~~json
{
 "rules":[{"selector":"header .inner","hero":true,"start":1},{"selector":"footer .inner","start":1}],
 "views":[
  {"width":1440,"viewportHeight":900,"columns":12,"margin":64,"gutter":24,"baseline":8,
   "reference":{"width":1440,"columns":12,"margin":60,"gutter":20,"baseline":8,"image":"refs/folio/desktop-fold.jpg"},
   "rules":[{"selector":"h1","hero":true,"start":1,"end":8,"shift":-3,"endShift":0,"rhythm":true,"origin":4},
    {"selector":".film","start":1,"end":12,"gap":24,"sameWidth":true,"css":{"padding-top":16}},
    {"selector":".times","start":6,"end":12,"nested":{"columns":7,"gutter":8,"selector":":scope > button"}},
    {"selector":"figure","align":"figcaption","inset":0},{"selector":"figure img","ratio":1.5}]},
  {"width":390,"columns":4,"margin":20,"gutter":12,"baseline":4,
   "rules":[{"selector":"h1","start":1,"end":4,"hero":true},{"selector":".film","gap":16,"start":1,"end":4}]}
 ]
}
~~~

Set hero true on every first-screen rule. Final uses all rules. Specify gap for repeated siblings in document order (axis "x" for rows), css for resolved numeric properties, top for absolute page Y, and rhythm for box tops relative to origin. For fluid layouts use resolved per-width values. Use optional only for genuinely conditional states. Mark intentional departures with exception and a written reason on the specific selector. Use shift/endShift for small optical offsets. Tolerance defaults to 2px per view and can be tightened to 0–2px. Include checks for internal axes and repeated gaps as well as both outer fields. Reference is optional for missing evidence. Always include a local raster image path relative to .site-refs when available.

Run `node <skill>/scripts/grid-audit.mjs index.html --stage hero` before building the rest and again with --stage final afterwards. grid-overlay.mjs is an equivalent entry point. --config and --out override paths. Inspect .site-refs/grid/<stage>/ for width.json, -clean.jpg, -grid.jpg, -issues.jpg and -compare.jpg with a supplied reference. Images cover up to 16000px. Inspect longer pages in sections. The script measures declared DOM boxes. Review text baselines, hanging punctuation, large glyph side bearings, circular shapes, icon weight, button centring, image focal points and cropped edges visually at actual size. Inspect sticky and scrolled states separately. Fix shared tracks first, then tokens, then local optical offsets. Never suppress errors by deleting rules or inflating tolerance.

For neighbouring text columns with small gutters, measure visible text as well as boxes.
Example rule `{"selector":".meta","hero":true,"textGap":{"to":".date","min":8}}`.
Use precise selector pairs. Only overlapping lines are compared, so vertically stacked captions
remain valid on phones. Include a narrow phone and a width near the layout change.

## Horizontal modules

Set top-level style to the resolved profile. Swiss requires both axes on every view. Study horizontalAxes and rowIntervals in the reference card alongside the actual image. Use repeated edges and baseline positions to derive module height, fields and inter-row gaps. A 4px baseline alone is insufficient. Supply rows per view. Example for equal 80px modules starting at y=20 with a 20px gap:

~~~json
{"rows":{"origin":20,"height":80,"gap":20},"rules":[{"selector":"header","hero":true,"start":1,"rowStart":1,"rowEnd":1},{"selector":".poster","hero":true,"rowStart":2,"rowEnd":4},{"selector":".line","baselineRow":5,"baselineOffset":60,"rowStep":1}]}
~~~

Row numbers start at one. rowStep increments repeating elements, rowShift allows a pixel correction. baselineRow measures the first inline baseline using a temporary inline marker on a text container. baselineOffset is measured from the module top. Bind two distinct opening elements to y-axes and specify below-fold anchors on the final screen. Use different module heights per viewport. Leave dynamic paragraphs free to grow. Pink lines mark horizontal modules, blue lines mark columns and baseline increments.
