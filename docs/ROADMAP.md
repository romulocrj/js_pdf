# Roadmap

Ordered plan for the port dart_pdf-master. Current coverage is in
[PORTING-STATUS.md](PORTING-STATUS.md); conventions are in
[ARCHITECTURE.md](ARCHITECTURE.md).

**Last updated:** 2026-12-11


**Important** if you find an issue in the original code, correct it in the port and document it in [ORIGINAL-ISSUES.md](../ORIGINAL-ISSUES.md) with brief instructions for reproducing and correcting it.

## Current position

The MVP is restructured into a module tree that mirrors `dart_pdf`, written in
TypeScript, with the runtime contract and attribution enforced by
`npm run check`. Output is a valid PDF written through a real indirect-object
model, with per-page resource dictionaries and **embedded TrueType fonts** —
subset, written as Type0/CIDFontType2 composites, and selected through a theme.
Beyond text, `SvgImage` exposes the SVG painter with fitting, alignment,
clipping and PDF shading-pattern gradients, tables lay out fixed, intrinsic and
flexible tracks across as many pages as their rows require, and raster images
flow through the public `Image` widget/provider surface.

**Phases 0 through 5.7 are complete.** The
foundations, layout system, SVG/raster pipelines and every API required by the
ported upstream examples are in place; all eight examples now generate.

**Phase 0.0 — TypeScript migration — landed 2026-08-05.** Every module is `.ts`;
`tsconfig.json` compiles against the ES2020 lib with no DOM and no host types,
which turns the runtime contract into a compile error rather than a convention.
`Widget<TData>` makes the `layout` → `paint` hand-off type-safe. Output is
byte-identical to the JavaScript it replaced. Done before the font work, not
during it, so the branded integer types that phase 1 needs (glyph id vs.
codepoint vs. CID) exist from the start.

**Phase 0.1 — Type1 font metrics — landed 2026-08-05.** Real AFM advance widths
for all 14 standard fonts behind a `PdfFont` interface, which is the seam phase 1
plugs embedded TTF into.

**Phase 0.2 — object model — landed 2026-08-05.** `src/pdf/format/` holds the
PDF value types and `src/pdf/obj/` the indirect objects; `document.ts` is a
registry that assigns serial numbers and writes the file. Output is
byte-identical to the string builder it replaced.

**Phase 0.3 — resource dictionary — landed 2026-08-05.** `PdfGraphicStream`
collects `/Font`, `/XObject` and `/ExtGState` per page; `PdfCanvas` allocates
`/F1`, `/F2`, … as it writes, and `PdfDocument` binds those names to one font
object per distinct font. The single-font limit is gone.

**Phase 3.3 — basic widgets — completed 2026-08-05.** Its foundation landed
early: `Padding`, `Align`, `Center`, `SizedBox`, `Divider`, `EdgeInsets`,
`Alignment` and `StatelessWidget`. Once graphics and `/ExtGState` were ready,
the phase closed with `Transform`, `Opacity`, `FittedBox`, `AspectRatio`,
`FullPage`, builder/custom-paint primitives, `LimitedBox` and `VerticalDivider`.
The two widgets that fundamentally need minimum constraints move into 3.4. The
phase reduced the example missing-API total first from 147 to 124, then 84 to
75.

**Phase 3.4 — full flex and constraints — landed 2026-08-05.** Public
`BoxConstraints` now carries minimums and maximums through the layout tree.
`Flex`, `Row` and `Column` implement tight/loose proportional allocation, every
main/cross alignment, axis sizing and vertical order; `Expanded`, `Flexible`
and proportional `Spacer` are public. `ConstrainedBox`, `OverflowBox` and the
minimum-preserving `LimitedBox` close `basic.dart`. Twelve tests and the retained
V8 proof cover the phase, and the missing-API total fell 75 → 69.

**Phase 3.5 — decoration — landed 2026-08-05.** `BoxDecoration`, background
and foreground `DecoratedBox`, `Border`/`BorderSide`/`BorderStyle`, physical and
directional `BorderRadius`, linear/radial gradients and vector box shadows are
public through every API surface. `Container` and table row/cell decoration now
share the same painter. Nine tests plus a retained Node/V8 PDF proof cover the
phase, and the missing-API total fell 69 → 53.

**Phase 3.6 — stack, wrap, grid and partitions — landed 2026-08-05.** Public
`Stack`/`Positioned`, multi-run `Wrap`, fixed-track `GridView` and parallel
`Partition`/`Partitions` use pure layout data and immutable continuation state.
The original constructor spelling `new EdgeInsets(...)` now works alongside
its factories. Ten focused tests and a retained V8 proof cover the phase;
`calendar.pdf` generates end to end and the missing-API total fell 53 → 45.

**Phase 3.7 — rich text — landed 2026-08-05.** `InlineSpan`, `TextSpan`,
`WidgetSpan` and `RichText` preserve inherited styles through immutable run and
line layout data. The breaker supports font fallback, explicit RTL placement,
start/end alignment, justification, inline widgets, backgrounds, combined
single/double decorations and page continuation. Six tests and a retained V8
proof cover the phase; the missing-API total fell 45 → 37.

**Phase 3.8 — content widgets — landed 2026-08-05.** `Header`, `Paragraph`,
`Bullet` and `TableOfContent` are public. Headers create unique named
destinations and a hierarchical PDF outline; a table placed before its headings
requests one deterministic collection replay. Five tests and a retained V8
proof cover the phase; document's blockers fell from six to two and the global
missing-API total fell 37 → 33.

**Phase 3.9 — placeholders — landed 2026-08-05.** `Placeholder`, `PdfLogo`,
`FlutterLogo`, deterministic `LoremText` and the stable `Lorem` widget port the
complete upstream file. Six tests and a retained V8 proof cover the phase;
`certificate.pdf` now generates 126,676 bytes in both runtimes, the gate reaches
3/8 examples and the missing-API total falls 33 → 28.

**Phase 3.10 — clipping widgets — landed 2026-08-05.** `ClipRect`,
`ClipRRect` and `ClipOval` scope the existing path clip operators around pure
child layout data. Five tests and a retained V8 proof cover the phase; resume
loses `ClipOval`, the missing-API total falls 28 → 27, and phase 3 is complete.

**Phase 4.3 — image widget and provider — landed 2026-08-05.** Public
`Image`, `ImageProvider`, `ImageProxy`, `MemoryImage` and `RawImage` now bridge
the existing PNG/JPEG object layer to widgets, including BoxFit/alignment crop
layout data and clipped painting. Six focused tests plus `examples/image-phase-4.3.mjs`
cover the surface; the current proof generates 70,170 bytes in both Node and
bare V8, and resume loses `Image` + `MemoryImage` (27 → 25 missing APIs).

**Phase 5.2 — barcodes — landed 2026-08-06.** `Barcode`, `BarcodeWidget` and
the Apache-licensed `barcode` generators are public, including PDF417 for the
invoice. QR preserves the adapter API but is an independent js_pdf encoder;
no code from the separately licensed Dart `qr` library is ported. Seven focused
tests cover the public surface, a reference QR matrix, capacity, PDF417,
row-major matrices and pure widget layout. `invoice.pdf` now generates 102,664
bytes, the gate reaches 5/8 examples and the missing total falls 25 → 7.
`examples/barcode-phase-5.2.mjs` is the retained host-free visual/V8 proof.

**Phase 5.3 — annotations and links — landed 2026-08-06.** URL and named
destination link annotations now flow from `UrlLink`, `Link`, `Anchor` and
inline `AnnotationUrl`/`AnnotationLink` spans into each page's `/Annots` array.
Clickable table-of-content rows reuse the outline destinations. Five focused
tests and `examples/annotations-phase-5.3.mjs` cover widget rectangles, active
transforms, inline inheritance and internal navigation. `document.pdf` and
`server.pdf` now generate in Node and bare V8, taking the gate to 7/8 examples
and reducing the missing total 7 → 3.

**Phase 5.4 — icons — landed 2026-08-06.** `Icon`, `IconData` and
`IconThemeData` are public; `ThemeData.withFont({ icons })` supplies their
caller-loaded font, and the existing TrueType subsetter embeds only the glyphs
used. The widget inherits size, colour and opacity, accepts explicit overrides
and mirrors directional glyphs in RTL. Six tests and
`examples/icons-phase-5.4.mjs` cover the surface in Node and bare V8. Resume's
missing total falls 3 → 1.

**Phase 5.5 — progress — landed 2026-08-06.** `CircularProgressIndicator` and
`LinearProgressIndicator` port upstream's determinate ring/bar painting,
clamping, default colours and HSL-shaded linear track. Seven focused tests and
`examples/progress-phase-5.5.mjs` cover the surface. Finishing the resume also
exposed and fixed the port's ignored `MultiPage.pageTheme`: the build callback
now receives a complete themed render context and page background/foreground
layers paint on every physical page. `resume.pdf` generates 74,273 bytes and
the complete upstream example gate reaches 8/8 with zero missing APIs.

**Phase 5.7 — remaining widgets — landed 2026-08-06.** The retained public
surface now includes `Inseparable`, `NewPage`, `ListView`, `Watermark`,
`Footer`, `Directionality`, all `GridPaper` presets, vector shape widgets,
SVG path-data `Shape`, five geometric annotation widgets, `Outline`,
`InheritedWidget` and `DelayedWidget`. Native square, circle, polygon,
polyline and ink annotations serialize into each page's `/Annots` array.
Eleven focused tests and `examples/widgets-phase-5.7.mjs` cover every added
widget, including valid two-point polylines and rejection of numeric values
that would serialize invalid PDF operators or annotation widths.
`Signature` remains intentionally out of scope with encryption and digital
signatures.

**Upstream example parity follow-up — landed 2026-08-06.** Comparison against
the retained original PDFs completed the pure continuation protocol for
`Flex`/`Column`, `Container` and `StatelessWidget`; `MultiPage` now measures a
spanning child intrinsically before fragmenting it and rebuilds headers and
footers with global page numbers and the final total. Text line boxes use the
selected font's ascent/descent and apply `lineSpacing` only between lines.
Contained SVG backgrounds keep their fitted size, `FullPage` positions them at
the physical bottom, and `PdfLogo` keeps its intrinsic 24×27 ratio. The result
matches the original page counts: document 6, invoice 2, resume 2 and server 1.

**Upstream fidelity and bounded-memory follow-up — landed 2026-08-06.** The
remaining high-impact omissions found by comparing the port with dart_pdf are
now closed: non-WinAnsi PDF strings use UTF-16BE, JPEG EXIF orientation and
DPI-aware decode/resampling work, Arabic shaping feeds a complete Unicode bidi
pass, and SVG supports text, embedded PNG/JPEG data URLs and luminosity masks.
The same audit removed per-byte and per-pixel plain arrays, stopped retaining
duplicate page canvases and image channels, and writes graphics and compressed
streams through geometric typed buffers. A 4096×3515 PNG now decodes and
materializes under a 64 MB JavaScript heap in the retained regression test.

**Mixed page orientations — landed 2026-08-05.** One document can hold pages in
different orientations *and* different paper sizes. `orientation` is a per-section
option on `Page` and `MultiPage` as well as on `PageTheme`, and every physical
page is written with its own `/MediaBox`. Requested by the user, who could not
get this to work in dart_pdf. See the dedicated section below.

**Phase 2.4 — SVG transforms and units — landed 2026-08-05.**
`src/svg/transform.ts` reads the `transform` attribute and `src/svg/parser.ts`
the numeric half of upstream's parser — `SvgNumeric` with its length units,
`splitDoubles`, `convertStyle`.

**Phase 2.5 — SVG painter, shapes and groups — landed 2026-08-05.**
`rect`, `circle`, `ellipse`, `line`, `polyline`, `polygon` and `path` paint with
inherited fill/stroke state; groups scope transforms and opacity; `<use>`
resolves both `href` forms and symbols. Every SVG asset used by the examples
now produces operators, although no public widget drives the painter until 2.7.

**Phase 2.6 — SVG clipping and masks — completed 2026-08-06.** Referenced clip
paths emit `W n` or `W* n` in the target operation's saved graphics scope, including
`objectBoundingBox` units and nesting. Masked operations now render their mask
into a transparency-group form XObject and select it through a luminosity
`/SMask` graphic state.

**Phase 2.7 — SVG parser and widget — landed 2026-08-05.** Public `SvgImage`
sizes from explicit or intrinsic dimensions, supports every `BoxFit`, aligns a
cropped viewBox, clips its box and installs the y-down-to-PDF matrix. It removed
`SvgImage` from six example dependency lists; the total fell from 94 to 88.

**Phase 2.8 — SVG gradients — landed 2026-08-05.** Linear and radial paint
servers now serialize as PDF axial/radial shadings, with type-2 interpolation
or type-3 stitching for multiple stops. Units, transforms, inherited
references, fill/stroke selection and the real invoice/document assets are
covered end to end.

**Phase 3.1 — tables — landed 2026-08-05.** `Table` computes shared fixed,
flex, fraction or intrinsic column tracks, aligns cells vertically and paints
row/cell decoration plus exterior/interior rules. `TableHelper.fromTextArray`
adds theme-aware text, padding, formatting callbacks and repeatable headers. It
removed `TableHelper` from four example gates; the missing total fell 88 → 84.

**Phase 3.2 — spanning widgets — landed 2026-08-05.** `SpanningWidget` returns
an immutable continuation snapshot with each page fragment. `MultiPage` drives
those fragments inside the space left by its header/footer, and `Table` resumes
at the next unpainted row while repeating marked headers. The parity follow-up
completed upstream's delegation through `StatelessWidget` and `Container`, and
vertical `Flex` resumes at direct-child boundaries without making horizontal
rows fragmentable.

**Phase 2.3 — XML reader — landed 2026-08-05.** `src/svg/xml.ts` reads
elements, attributes, text, CDATA, comments, entities and namespaces. Every SVG
in `examples/assets/` and the inline markup in `server-assets.json` parse.

**Phase 2.2 — SVG path data parser — landed 2026-08-05.** `src/svg/path.ts`
reads the whole `d` grammar and reduces it to move / line / cubic / close, plus
`drawShape` and `shapeBoundingBox`. Every `d` attribute in `examples/assets/`
parses.

**Phase 2.1 — graphics path operators — landed 2026-08-05.** The canvas grew
the whole path surface — segments, ellipses, rounded rectangles, elliptical arcs,
both fill rules, clipping, the CTM, cap/join/miter/dash and `/ExtGState` — plus
`src/pdf/matrix.ts` and `src/pdf/rect.ts`. No example advances directly, but the
four widgets phase 3.3 left open and all of phase 2 were waiting on it.

**Phase 1 — TTF fonts — landed 2026-08-05.** 1.1 reads a font, 1.2 subsets it,
1.3 embeds it, 1.4 selects it. Portuguese, Japanese and Arabic *characters* all
draw from an embedded font with the font's own advance widths, and the
`/ToUnicode` CMap round-trips them back to the source string, so selection and
search still work. The missing-API total across the seven examples fell from 124
to 94: `Font`, `TextStyle`, `ThemeData`, `PageTheme`, `Theme` and
`DefaultTextStyle` are gone from every list.

**Post-roadmap PORT GAP audit — landed 2026-08-06.** Every retained marker was
compared with the current upstream implementation. Direct canvas shadings,
two-byte CID word spacing, caller-supplied pie legend widgets and format-17
CBLC/CBDT colour-emoji fallback were real parity gaps and are now implemented.
The remaining notes were reclassified explicitly as upstream parity,
compatibility behaviour, serialization choices, deliberate divergences,
runtime scope or format limits; no unresolved port-gap marker remains.

**PR #15 review — merged in 1.0.0.** Corrected colour-alpha
leaks into images, gradients, direct shadings and forms, ignored nested tspan
opacity, and dropped directional margins on text and flex widgets. Seven
regression tests cover paint operators, state restoration, wrapping and
pagination. `examples/review-pr15.mjs` is the shared browser/Node visual proof.

**1.0.0 — 2026-11-10.** Phases 7.0–7.7 fix the
defects found by comparing the port with open upstream pull requests and add
packed static tables; phase 6.9 adds directional layout and phase 6.11 PDF/A
output. See [Phase 7](#phase-7--100-upstream-audit-fixes) and
[6.11](#611-pdfa--output-intent-xmp-id-and-attachments) below.

**2026-12-11 audit (merged in PR #16).** Helper tables honour an explicit
column direction across page breaks and align narrow children. PDF text strings
preserve leading byte-order marker lookalikes, PDF names escape all delimiters,
and pages with no resource references carry an empty resource dictionary.
PDF/A-3 attachment specifications map both file-name entries to the embedded
stream. The shared UTF-8 decoder preserves text after malformed sequences and
Code 128 rejects overlong encodings of printable letters.
The regenerated Factur-X example passed veraPDF 1.30.4 under profile 3b.

**Example gate:** all eight upstream examples generate. The last page of the
[directional layout example](../examples/directional-layout-phase-6.9.mjs)
shows an explicit LTR table on an RTL page.

**Form-field follow-up (merged in PR #17).** Password fields open empty.
Shared widgets must agree on password protection. Explicitly empty text and
choice values survive serialization. Text alignment and wrapping follow the
field settings, and editors can replace marked text in text and combo boxes.

**Example gate:** all eight upstream examples generate. The
[forms example](../examples/forms-phase-5.6.mjs) includes an editable password
field and a right-aligned reference.

**Navigation and annotations (merged in PR #18).** URI actions preserve Unicode
destinations using UTF-8 percent escapes. Bookmarks follow transformed headings
and preserve sibling relationships across skipped levels. Point annotations include
stroke width in their selection bounds. Form appearances follow the widget transform.

**Example gate:** [annotations and links](../examples/annotations-phase-5.3.mjs)
exercises all five cases alongside the eight upstream examples.

**Compact and shared fields (on the review branch).** Compact text and choice
fields fit their ascent and descent inside the existing widget bounds. Repeated
controls must agree on field type, current value and reset value. A saved field
can acquire additional widgets without duplicating its field dictionary entries.

**Example gate:** the [forms example](../examples/forms-phase-5.6.mjs) includes
default-height text and choice controls and two widgets for one checkbox field.

## Next step

> Review the compact and shared field fixes for 1.0.1. After merge,
> continue the planned external PDF/A validation beyond the Factur-X example
> and revisit GSUB-only Arabic fonts.

## Phase 7 — 1.0.0: upstream audit fixes

Audit of 2026-11-10: upstream master moved from `b97c4a63dc` only to
`277b367` (README), and the three upstream PRs merged since the previous audit
(#1977–#1979) were already ported in 6.6, 6.2 and 6.7. The open pull requests
filed since then — chiefly the bug sweep #1980 by Baghdady92, plus #1716,
#2005, #2009, #2011, #2029 and issues #1989, #2000 and #2028 — were checked
item by item against the port. About sixty defects affected it, plus several
port regressions. The user approved fixing every pertinent item for 1.0,
including painted colour alpha and the chart axis correction, and excluded
GSUB-only Arabic fonts and PDF/A.

Every item has a regression test that failed first. Upstream defects are in
[ORIGINAL-ISSUES.md](../ORIGINAL-ISSUES.md#phase-7-audit-defects-also-reported-in-open-upstream-pull-requests);
port regressions and behaviour changes are in the CHANGELOG. Translated
pull-request code is credited in NOTICE.

| Order | Domain | State |
|---|---|---|
| 7.0 | Size headroom: pack the palette, PDF417 codewords and Type1 widths (−28,164 bytes, output identical) | In 1.0.0 |
| 7.1 | Serialization and PDF objects: numbers, text strings, names, destinations, outlines, page labels, shared fields, TOC replay | In 1.0.0 |
| 7.2 | Fonts: cmap ranking and formats, glyph clamping, hinting tables, sfnt header, ToUnicode, WinAnsi coverage | In 1.0.0 |
| 7.3 | Text: logical-order breaking with per-line bidi, ignorables, soft hyphen, ZWSP, NBSP, separators, letter spacing | In 1.0.0 |
| 7.4 | SVG: crash fixes, display/visibility, percentages, viewports and preserveAspectRatio, tspan runs, alpha | In 1.0.0 |
| 7.5 | Graphics: painted colour alpha with `colorAlpha`, composed opacity, `isDark`/`isLight`, arcs, Adobe CMYK | In 1.0.0 |
| 7.6 | Layout: linear table pagination, min-content columns, rotateBox, axis labels, infinity guards | In 1.0.0 |
| 7.7 | Follow-ups: `Container.color`, split tails, tight tables, axis modulo, SVG robustness, translucent tracks | In 1.0.0 |

**Example gate:** all eight upstream examples generate. Byte counts change
for the documented reasons: hinting tables (all examples with TrueType), the
chart axis (report, server), letter-spacing
centring (certificate), `Container.color` (resume) and tight tables (server).
Each domain adds one proof, registered after phase 6.12 in `Browser.html`
and `run-phase-examples.mjs`: `serialization-phase-7.1`, `fonts-phase-7.2`,
`text-bidi-phase-7.3` (with a Noto Sans Arabic subset under the OFL),
`svg-phase-7.4`, `graphics-phase-7.5` and `layout-phase-7.6`, which 7.7
extends.

**6.9 directional layout** landed on the same branch: `EdgeInsetsDirectional`,
`AlignmentDirectional`, `PositionedDirectional`, `resolveInsets`,
`resolveAlignment`, RTL Flex/Wrap/Stack/GridView/Table, directional page
margins and `MultiPage.crossAxisAlignment`, with #1980's L74/L81/L83/L85
corrections applied from the start. Upstream has no baseline cross-axis
alignment, so that item was dropped rather than invented. Left-to-right output
of all 48 example PDFs is unchanged; `directional-layout-phase-6.9` is
registered between 6.8 and 6.10.

**6.11 PDF/A**, deferred at the audit, then landed on the same branch:
PDF/A-2 and PDF/A-3, levels B and U, as a `Document({ pdfa })` option, with
#1980's four `pdfa/` corrections applied from the start. The 49 existing
example PDFs are byte-identical; see
[6.11](#611-pdfa--output-intent-xmp-id-and-attachments).

**Decisions recorded for 1.0.0 (2026-11-10):** hyphens follow upstream #1980 —
they only place the cut of a word longer than the line, never ordinary
wrapping; subsets keep their hinting tables; no further table packing; the
series ships as one PR.

## Phase 6 — remaining compatibility and upstream follow-up

Approved scope: all items from the 2026-09-28 audit, keeping the existing
exclusions. Audit reference: `DavBfr/dart_pdf@b97c4a63dc`. This records the
comparison point; it does not assert blanket parity with that revision.

Before each behavior change, add and run its regression test to demonstrate
the missing behavior. Every PR must then pass `npm run verify` and
`npm run examples`, refresh committed bundles and the example report, and
update this roadmap and PORTING-STATUS. Optimization PRs also need measured
benchmarks with unchanged behavior.

Every PR also adds a focused, reproducible example. Visual examples belong in
`examples/Browser.html` and `examples/run-phase-examples.mjs`, using the same
exported generator in both environments. Nonvisual APIs need executable
assertions, and performance work needs a benchmark runner. Keep the asset
credits and licenses alongside the example.

| Order | Domain / scope | State |
|---|---|---|
| 6.1 | Images: DPI guards, cache, rotated axes, JPEG quality-90 re-encoding, EXIF stripping on re-encoding, CMYK decode regression | Merged in PR #5 |
| 6.2 | Charts: full-circle pie rounding tolerance (`80daf820cd`) | Merged in PR #6 |
| 6.3 | Pages: apply `PageTheme.clip`, expand upstream paper formats | Merged in PR #7 |
| 6.4 | Text: `LineSplitter`, CJK break customization and hyphenation | Merged in PR #8 |
| 6.5 | Serialization: synchronous output destinations and lazy JPEG writers | Merged in PR #9 |
| 6.6 | Performance: unchanged `BoxConstraints` reuse, Flex copies, ASCII single-word path; benchmark in V8 | Merged in PR #10 |
| 6.7 | Colors: color value types, named constants, DeviceGray, CMYK and upstream color conversions | Merged in PR #11 |
| 6.8 | Fonts: simple TrueType compatibility mode and CFF/PostScript support | Merged together in PR #12 |
| 6.9 | Layout: directional geometry, RTL Flex/tables (baseline alignment dropped: upstream has none) | In 1.0.0 |
| 6.10 | PDF objects: text-note annotations, complete annotation borders and public generic form XObjects | Merged together in PR #12 |
| 6.11 | PDF/A: output intent, XMP agreeing with `/Info`, trailer `/ID`, PDF/A-3 attachments and the checks that are cheap (parts 2–3, levels B/U) | In 1.0.0 |
| 6.12 | API conveniences: `DefaultTextStyle.merge` and the remaining listed compatibility aliases | Merged together in PR #12 |

The boundaries may be split into smaller PRs within the same domain where
needed for review. Only one PR is open at a time. Do not expand into reading
PDFs, rasterization, crypto/signatures, full EXIF metadata or platform shims.

### 6.1 Images — implementation and validation

Ports the DPI corrections from `e2e3974f32`, `94e93729fc`, and the zero-target
regression `b9b34aebf9`. A synchronous RGB JPEG encoder translates the 4:4:4
path of `brendan-duncan/image@82ae9fc9053a9d9d899a3a353908e4cce3b925f1`,
which dart_pdf delegates to. No runtime dependency or host API is introduced.
The decoder leaves pixels unrotated, so this port explicitly maps displayed
width to stored pixel width and retains orientation on the image resource.

Original JPEGs pass through when DPI would not reduce them. Reduced JPEGs
are re-encoded at quality 90 without source EXIF. PNG/Raw alpha is preserved.
Real CMYK fixtures found an existing decoder helper-scope error, fixed here.
Tests cover degenerate sizes, original/reduced cache order, all orientations,
RGB/gray/CMYK/progressive JPEGs, PNG alpha, PDF DCT operators, encoder padding
and a 64 MB heap limit. Existing image tests remain, with the obsolete raw-RGB
expectation updated to require JPEG compression.

**Example gate:** all eight upstream examples continue to generate.
`examples/image-dpi-phase-6.1.mjs` adds a three-page visual proof: original vs.
72/288 DPI JPEGs with actual pixel/byte counts, eight orientations using an
asymmetric pattern, and PNG alpha on pale/dark backgrounds. It is included in
`npm run phase-examples` and the **Image DPI & JPEG** card in `Browser.html`.
The two local assets are original Apache-2.0 artwork with an optional Pillow
regeneration script; no Python dependency is needed to run the example.


### 6.2 Charts — full-circle rounding

Translates `DavBfr/dart_pdf@80daf820cd72d57f8b367cd8e5dab2c70d2fefa6`:
`PieDataSet` recognizes a complete turn within 1e-12 radians. A single value
of 75 naturally exercises the rounding case in `PieGrid`; it now renders
identically to a single value of 1. Filled/bordered pies and donuts use the
complete ellipse paths, ignore slice offsets and keep the full-circle legend
placement. Real partial arcs outside that tolerance retain their behavior.

Regression tests cover both shapes, shifted starting angles, layout/legend
coordinates, emitted paths and the complete Chart/PieGrid pipeline. The
original attribution and source mapping are unchanged.

**Example gate:** all eight upstream examples still generate.
`examples/pie-full-circle-phase-6.2.mjs` compares exact and rounded circles
and donuts against partial-slice controls on one landscape page. The browser
card follows phase 6.1, and `npm run phase-examples` writes
`examples/out/pie-full-circle-phase-6.2.pdf`. No new assets or licenses.


### 6.3 Pages — clipping and paper formats

`PageTheme.clip` now scopes every body/layer paint to the resolved margin
rectangle. It also applies to `MultiPage` fragments, headers and footers on
every page. Layout/pagination remain unchanged; the default is still false.
The port retains full-page layout for background/foreground builders, while
clip limits their painting. The separate solid `background` option remains a
full-page paper fill. The upstream MultiPage omission is documented in
[ORIGINAL-ISSUES.md](../ORIGINAL-ISSUES.md).

`PageFormat` adds A3, A5, A6, LEGAL, ROLL57, ROLL80, UNDEFINED and STANDARD,
with upstream margins. A4/LETTER retain their existing dimensions. `PageUnit`
is public, including upstream's `dp`. `Page` resolves infinite axes from its
body's measured size plus margins before painting or writing `/MediaBox`.
`MultiPage` rejects infinite paper dimensions, as upstream requires. Invalid
paper or non-finite fitted dimensions fail before serialization.

Regression tests cover asymmetric/rotated clips, every layer on multiple
pages, the disabled default, preset dimensions/margins, roll and fully fitted
paper, repeated saves, and invalid dimensions. All eight upstream examples
still generate with unchanged byte counts.

**Example gate:** `examples/page-formats-phase-6.3.mjs` generates eight pages:
A5 clipping off/on, landscape A6, two clipped MultiPage pages, 57/80 mm receipts,
and a content-sized label. The **Page clipping & formats** browser card follows
phase 6.2 and shares its generator with `npm run phase-examples`. No assets or
third-party licenses are added.

### 6.4 Text — custom boundaries and hyphenation

Ports `LineSplitter` from `ed4b958522` and the hyphenation path from
`widgets/text.dart` (introduced by `0a7acd8d18`), retaining synchronous callbacks
on both `Text` and `RichText`. Default whitespace wrapping remains unchanged.
Caller-provided boundaries allow CJK text to fill the line after a short prefix
and keep closing punctuation attached to preceding text. This hook does not
supply a Unicode line-break algorithm or language dictionaries.

The port preserves the original whitespace between returned source segments,
rather than synthesizing a space after every token as Dart does. This keeps
its existing additive `wordSpacing` semantics and makes character splitting
work without artificial CJK gaps. Returned arrays are never mutated. Invalid
segments/syllables fail explicitly instead of dropping text or risking a loop.
Hyphenation includes the visible hyphen in fitting, retries on a new line when
needed, and retains the existing hard-split fallback. Callbacks must be pure
because spanning layout can invoke them again. Tests also exposed and fixed
the direct-font escape hatch measuring tokens with the theme font.

**Example gate:** all eight upstream examples still generate with unchanged
byte counts. `examples/text-breaking-phase-6.4.mjs` compares default/custom CJK
prefix wrapping, punctuation and hyphenation on one page. The browser card is
after phase 6.3 and uses the same generator as the phase runner. A renamed
24 KB Noto Sans SC subset ships with its complete OFL, upstream attribution,
pinned source hash and an optional fonttools regeneration script.

### 6.5 Serialization — synchronous destinations and lazy JPEGs

Ports `DavBfr/dart_pdf@8fd782b860`: `Document.write(output)` and low-level
`PdfDocument.write(output)` serialize into a caller-owned `PdfStream` without
collecting a final PDF byte array. `save()` now collects the same write path.
`PdfStream` is public, and its string writes dispatch through the byte writer;
a destination overrides `offset`, `putByte` and `putBytes`. The in-memory
stream also supports bounded patches and copying another stream's used bytes.
The upstream capacity-copy issue is recorded in ORIGINAL-ISSUES.md.

`PdfImage.jpegStream({ width, height, length, write, orientation })` holds a
synchronous writer for already encoded RGB JPEG data. It trusts the declared
image metadata, checks the emitted length, and calls the writer once per
resource per serialization, even when multiple pages reuse the image. Use
`ImageProxy` for widget composition. The caller owns source/destination I/O;
no host API, asynchronous operation, encryption or new runtime dependency is
introduced. Page rendering and other resource processing still use memory;
this is not an incremental layout engine. The port's existing empty-document
validation and repeatable-save behavior remain.

**Example gate:** all eight upstream examples still generate with unchanged
byte counts. `examples/synchronous-output-phase-6.5.mjs` verifies byte parity
and lazy image reuse, and supplies the browser card after phase 6.4. Run
`node examples/run-synchronous-output.mjs` after building for direct file
output with JPEG input in 1 KB chunks. Its separate verification step compares
the file with `save()`. A regression test sends a 64 MB opaque payload to a
non-collecting destination in 1 MB chunks. No new assets or licenses.

### 6.6 Performance — constraints, Flex and ASCII text

Adapts upstream `5e820c33c7` (unchanged constraints reuse), `0a8b89bdb2`
(Flex sublist removal) and `b97c4a63dc` (single-word splitting). `enforce`
returns its receiver only when all four clamped values are unchanged, including
signed zero. Flex pagination measures an index range in the original children;
layout results and continuation state remain independent. Printable non-space
ASCII spans bypass string splitting only with the default splitter. Custom
callbacks, Unicode whitespace, newlines, font selection and wrapping retain
the existing path and behavior.

The [reproducible benchmark](PERFORMANCE.md) compares the PR #9 merge with this
branch on Node's V8: median times fell 56.6% for unchanged constraints, 10.7%
for paginated Flex and 3.8% for ASCII text in these workloads. These are local
microbenchmarks, not measured ClearScript or whole-document speedups. Tests
were added and failed before implementation; equivalence checks cover geometry
and PDF bytes (normalizing only the generated CreationDate).

**Example gate:** all eight upstream examples remain required.
`examples/layout-performance-phase-6.6.mjs` supplies a paginated ticket example
in Browser.html after phase 6.5 and in the phase runner. The same module supplies
workloads for `examples/benchmark-layout.mjs`; retained measurements include a
same-version control. No new assets or licenses.

### 6.7 Colors — values, palette and device spaces

Ports `color.dart` and `colors.dart` from `DavBfr/dart_pdf@b97c4a63dc`:
`PdfColor`, `PdfColorGrey`, `PdfColorCmyk`, `PdfColorHsv`, `PdfColorHsl` and
`PdfColors`, exposed through named exports, the namespace and the composition
API. Includes hex/ARGB factories, RYB interpolation, RGB/CMYK/HSV/HSL conversion,
copy helpers, flattening, luminance, shading and the upstream harmony offsets.
JavaScript uses `equals`/`hashCode` rather than overloaded operators. Named
palette entries and the primary/accent lists are frozen.

Solid painting and form/annotation color arrays retain explicit gray and CMYK
components instead of converting them to RGB. Existing hexadecimal strings and
RGB tuples preserve their output. Gradients, SVG filters and outline metadata
remain RGB; alpha values do not automatically change graphics opacity. Use
`Opacity` or explicit flattening. No ICC profiles or PDF/A claims are introduced.

Corrects upstream's RGB maximum expression and black division by zero during
CMYK conversion, and the achromatic HSL saturation expression. Linear progress
shading now uses the public conversion, fixing non-finite output for black.
Source observations and reproductions are recorded in ORIGINAL-ISSUES.md.

**Example gate:** all eight upstream examples generate with unchanged byte
counts. `examples/colors-phase-6.7.mjs` shows device spaces, the named palette,
conversions, flattened alpha and an RGB gradient on one page. It is integrated
after phase 6.6 in Browser.html and the phase runner. No new assets or licenses.

### 6.8 + 6.10 + 6.12 — fonts, PDF objects and API conveniences

Merged together in PR #12 at the user's explicit request, after PR #11.

- **6.8:** `Document({ simpleTrueTypeFonts: true })`, explicit per-font
  `Font.ttf(bytes, { unicode: false })`, and `PdfTtfFont` support
  full-program WinAnsi TrueType; legacy `true` sfnt headers select that mode
  automatically. Default TrueType still uses the existing Unicode subset.
  CFF1 OpenType is embedded whole as `/FontFile3 /OpenType`, using a Type0
  font with a CIDFontType0 descendant. An explicit encoding preserves both
  name-keyed glyph indices and CID-keyed charset/ROS mappings. CFF advances
  come from hmtx; ink bounds are approximate (no charstring interpreter).
  No CFF subset, CFF2, variable-font instancing or raw Type1/PFB support.
- **6.10:** public reusable `PdfFormXObject` snapshots, nested resources and
  per-document deduplication; `PdfCanvas.drawForm` uses PDF user coordinates,
  like `drawImage`. Text notes expose metadata/open state/icon and transformed
  rectangles. `PdfBorder` supports solid/dashed/beveled/inset/underlined styles
  and dash arrays on annotation specs; geometric/link builders and TextField
  forward them. Signature/encryption exclusions remain.
- **6.12:** context-time `DefaultTextStyle.merge`, `PdfPageFormat` value helpers
  alongside unchanged `PageFormat` presets, `ChartValue`/`LineChartValue`
  compatibility, recursive `PdfDict.merge` and stable scalar/reference
  `PdfArray.uniq`. `PdfPageFormat.marginAll` overrides individual margins as
  upstream does; the historical rounded A4 dimensions remain unchanged.

**Example gate:** all eight upstream examples retain their byte counts.
The shared `examples/fonts-objects-api-phases.mjs` provides three proofs in the
browser and phase runner, ordered 6.8, 6.10, 6.12 after 6.7. CFF examples use
renamed Source Sans 3 subsets with the original copyright and complete OFL;
fonts are external assets, never part of dist. Font specimens were rendered
and their accented/Euro/Greek text extracted; form stamps were rendered and
extracted twice on each of two pages. See [bundle measurements](BUNDLE-SIZE.md)
and [usage details](../AI_USAGE.md#font-compatibility-and-cff).

### 6.11 PDF/A — output intent, XMP, `/ID` and attachments

Released in 1.0.0. Translates `pdf/lib/src/pdf/obj/pdfa/` — the colour
profile, `PdfaRdf`, `PdfaFacturxRdf`, the date format and the attached files —
with #1980's fixes by Baghdady92 from the start: byte `/Params /Size`, a sorted
and escaped name tree, escaped XMP values and no literal `null`. Upstream
attaches those objects to `pdf.document`; the widget `Document` builds a fresh
`PdfDocument` on every save, so the port exposes them as one option:

```js
new Document({ theme, creationDate, pdfa: {
  part: 3, conformance: 'B', colorProfile: iccBytes, outputCondition: 'sRGB',
  attachments: [{ name: 'factur-x.xml', data: xml, relationship: 'Alternative' }],
  extensionRdf: new PdfaFacturxRdf().create()
} });
```

- **Written:** `/OutputIntents` `/GTS_PDFA1` with the ICC stream, `/N` from
  its header; the XMP packet from the document metadata, with the same
  cleaned values and the same instant as `/Info` (`/ModDate` too, both UTC);
  a 16-byte trailer `/ID` hashed from the objects, so `save()` is repeatable;
  `/EmbeddedFiles`, `/AF`, `/AFRelationship`, MIME `/Subtype` and `/Params`;
  an end-of-line before every `endstream`; a normal-only `/AP` on every
  annotation but a link (an empty one for markup and empty fields, a one-state
  dictionary for push buttons); CMap dictionary keys for CFF encodings.
- **Refused early:** part 1 (transparency), level A (structure tree), a
  malformed or unsuitable ICC profile, attachments in part 2, `xmpMetadata`
  with `pdfa`; at `save()`, standard Type1 fonts, DeviceCMYK under an RGB
  intent and the reverse, annotation colours without an RGB intent, `protect`
  fonts under level U, page sizes outside 3–14,400 and `q` nesting beyond 28.
- **Left to the caller and a validator:** characters a font lacks (drawn as
  `.notdef`), zero-advance Arabic marks whose widths differ from the font
  program, simple-TrueType `cmap` requirements and the content of
  `extensionRdf`. The PDF/A-3B example passed veraPDF 1.30.4 during PR #15
  review; this does not establish conformance of every generated document.

`test/support/icc-profile.mjs` generates a port-authored sRGB-like ICC v2
display profile, committed as `examples/assets/JsPdfSrgbExample.icc` for the
example; it is not in dist, and production PDF/A should embed a standard
profile such as the ICC's sRGB2014. Tests parse the generated files.

**Example gate:** all eight upstream examples generate, and they and the
other 41 existing example PDFs are byte-identical with dates normalised: nothing
changes without `pdfa`. `examples/pdfa-phase-6.11.mjs` is a two-page PDF/A-3B invoice with an
embedded Factur-X XML, followed by the errors `save()` raises for five
forbidden documents; it is registered between 6.10 and 6.12 in `Browser.html`
and `run-phase-examples.mjs`.

Phase 5.7 is complete: the remaining retained widgets are in, `Signature` stays
out of scope, and the complete upstream example set still generates end to end.

Stream compression closed the largest gap left in the output path. Upstream
declares a `DeflateCallback` on `PdfSettings` and expects the caller to pass one
in — advice the port cannot take, because bare V8 ships no compressor to pass.
So `src/pdf/format/deflate.ts` is the port's own RFC 1951/1950 encoder, and
`PdfDictStream` applies upstream's rules around it: a stream that already names
a `/Filter` is written through untouched, and the deflated bytes are kept only
when they came out smaller. Derived `/Filter` and `/Length` entries are emitted
from a temporary dictionary, so repeated serialization is byte-identical and
does not leave the original bytes paired with a stale filter. Compression is on
by default and turned off with `new Document({ compress: false })`.

This matters most for images, which are embedded as raw samples: a flat-colour
logo collapses by two orders of magnitude. `ImageProvider` still resamples only
when it is given a `dpi`, so an oversized source is embedded at full resolution
even when it is compressed — `src/pdf/diagnostics.ts` exists to say so, either
through a sink the caller installs with `setPdfDiagnosticHandler` or, with none
installed, on the host console.

Compression also exposed a second cost that had been hiding behind the first.
The PNG inflate accumulated into a `number[]`, which V8 stores eight bytes to
the element: decoding one 4096×3515 source meant roughly half a gigabyte of JS
heap for 57.6 MB of pixels. Every binary accumulator now uses a geometrically
growing `Uint8Array`; PNG IDAT collection and row unfiltering reuse typed
buffers; image objects retain RGB and alpha channels without a second RGBA
copy; page canvases and compressed streams avoid full-size intermediate
copies. The retained 4096×3515 regression completes under a 64 MB heap. The
rule is written down as §3 of AGENTS.md so the next one is caught in review.

That console is the one deliberate exception to §2 of AGENTS.md, and it is
written so the rule stays true anyway: it is reached as `globalThis.console`,
never as a bare name, and every step of the access is optional, so a host that
provides no console is not a host the library breaks on. Two tests hold that
line — one deletes `globalThis.console` outright, the other leaves a console
with no `warn` on it. The type comes from a three-line local interface rather
than from widening `lib` to `dom`, which would have brought `document`, `window`
and `fetch` into `src/` along with it.

---

## Mixed page orientations ✅

**One document, several orientations and paper sizes.** An A4 portrait cover, an
A4 landscape table and a Letter appendix are three sections of one `save()`:

```js
createPdf({}, api => [
  new api.Page({ pageFormat: api.PageFormat.A4, build: () => cover }),
  new api.MultiPage({
    pageFormat: api.PageFormat.A4,
    orientation: 'landscape',       // this section only
    build: () => wideRows
  }),
  new api.Page({ pageFormat: api.PageFormat.LETTER, build: () => appendix })
]);
```

`orientation` takes `'natural'` (the format as declared), `'portrait'` or
`'landscape'`, and is accepted by `Page`, `MultiPage` and `PageTheme` alike.

Why this works, and what to be careful of if it is ever refactored:

- **Nothing in the pipeline holds a document-wide page size.** A section renders
  to `SerializedPage[]`, each carrying its own `format`; `PdfDocument.addPage`
  hands that format to a fresh `PdfPage`, which writes its own `/MediaBox`. A
  change that hoisted the format up to `PdfDocument` would break this silently —
  the file would still open, at the wrong size.
- **The rotation is real, not a `/MediaBox` edit.** `RenderContext.pageFormat`
  reports the resolved dimensions, so a widget sizing itself against the page
  follows the turn, and margins rotate with the paper (a `left` margin on
  portrait becomes the `top` margin on landscape).
- **`PageTheme.mustRotate` swaps the paper's dimensions rather than rotating the
  content through the CTM**, which is what upstream does. The page a reader sees
  is the same. Now that phase 2.1 has the `cm` operator the other approach is
  possible, but swapping is the better one *for this feature*: `/MediaBox` then
  states the true page size, which is what a printer's imposition step reads.

**Test:** `test/page_orientation.test.mjs`, nine cases.

---

## Example gates

`examples/` holds JavaScript ports of the upstream `dart_pdf` examples. They are
**capability probes, not reduced approximations**: each one still references
every widget the Dart original used, and calls `requireFeatures()` to report the
public APIs `js_pdf` does not have yet. That turns the example set into an
executable definition of "done" for each phase.

```sh
npm run examples     # build, then try to generate all of them
```

Successful runs write `examples/out/<name>.pdf`; failures land in
`examples/generation-results.json` with the list of missing APIs, and one
failure does not stop the rest. During implementation, a non-zero exit was the
expected capability signal. With phase 5.7 complete, the current run must exit
zero with all eight examples generated.

Every phase below carries an **Example gate** line naming the examples it
advances, and the phases marked ⇒ are the ones where an example first generates
end to end. When a phase lands, run `npm run examples` and check the PDFs it
was supposed to unlock.

Completed implementation phases also keep a synchronous, host-free proof
generator named `examples/*-phase-X.Y.mjs`. The module returns PDF bytes without
performing I/O, so the same file can be imported by the local runner and by
`test/v8/run.sh`.the latter writes its copy to `test/v8/out/` and proves the
shipped bundle works under bare ClearScript V8.

| Example | Upstream source | Unlocks at | What it proves |
|---|---|---|---|
| `hello-world` | `pdf/example/main.dart` | ✅ now | document, page, text, serializer |
| `calendar` | `demo/lib/examples/calendar.dart` | **3.6** | TTF + theming + SVG + grid layout |
| `certificate` | `demo/lib/examples/certificate.dart` | **3.9** | absolute positioning, transforms, rich text |
| `report` | `demo/lib/examples/report.dart` | **5.1** | charts and tables — the only example needing no SVG and no images |
| `invoice` | `demo/lib/examples/invoice.dart` | **5.2** | tables, decoration, barcodes — the archetypal business document |
| `document` | `demo/lib/examples/document.dart` | **5.3** | long-form content: headers, paragraphs, TOC, links |
| `server` | `demo/lib/examples/server.dart` | **5.3** | charts + SVG + links together |
| `resume` | `demo/lib/examples/resume.dart` | **5.5** | everything: images, icons, clipping, partitions, progress |

`resume` is deliberately last — it is the widest probe in the set, so it doubles
as the acceptance test for the port as a whole.

### Visual proof audit

Every phase with an independent visual surface now has a retained generator.
The earlier phases without a phase-named PDF were reviewed and deliberately do
not need another gallery:

- **0.0, 0.2 and 0.3** are type/object/resource plumbing; 0.2 was explicitly
  required to change no observable output.
- **0.1 and 1.1–1.4** feed text metrics, embedding and themes already visible in
  every upstream document and in the later text/layout proofs.
- **2.1–2.7** are the operators, parser and painter consumed together by
  `svg-gradients-phase-2.8`; a separate PDF for each internal layer would repeat
  the same rendered shapes.

Phases 2.8, every 3.x and 4.x phase, and every 5.x phase now have a dedicated
visual PDF. Metadata, XMP and viewer page labels from 5.6 are object-level
features, so focused serialization tests cover them; only the form controls add
a visual proof there. Phase 5.7 adds both the three-page remaining-widget
gallery and the retained production pagination regression.
Phases 6.1–6.12 and 7.1–7.6 each have a proof as well; 7.0 changes no output
and is covered by the table fingerprints and byte-identical example PDFs,
and 7.7 extends the 7.5 and 7.6 proofs.

---

## Phase 0 — foundations

Prerequisites that phases 1–3 all depend on. Do these before the big
subsystems, not alongside them.

**Example gate:** none — phase 0 unlocks no API requested by the upstream
examples. `hello-world` kept generating throughout: its metrics-dependent
positions changed in 0.1 to match the AFM tables, 0.2 left every byte alone, and
0.3 renumbered its objects without changing its length. The current artifact is
743 bytes.

### 0.0 TypeScript migration ✅ *(landed 2026-08-05)*

- `src/` is TypeScript under `strict` + `noUncheckedIndexedAccess`.
- `lib: ["ES2020"]`, `types: []` — the runtime contract is now a compiler
  setting, not just a grep in `tools/check-source.mjs`.
- `Widget<TData>` types the measure→paint hand-off; heterogeneous children use
  `AnyWidget = Widget<unknown>`, with no `any` anywhere in `src/`.
- Declarations ship in `dist/types/`, so consumers get autocomplete on the
  widget API for the first time.
- Node runs `src/*.ts` directly via type stripping, so tests need no build step.

### 0.1 Type1 font metrics ✅ *(landed 2026-08-05)*

- **Ports:** `pdf/lib/src/pdf/font/type1_fonts.dart`, `font/font_metrics.dart`
- **Into:** `src/pdf/font/type1_fonts.ts`, rewrite `src/pdf/font/font_metrics.ts`
- Real AFM widths for Helvetica (regular/bold/oblique/bold-oblique), Times,
  Courier, Symbol, ZapfDingbats. `PdfFontMetrics` with ascent, descent, and
  advance width.
- Introduce a `PdfFont` interface — `stringMetrics(text, size)`,
  `encodeText(text)`, `resourceDict()` — with `PdfType1Font` as the first
  implementation. Everything in phase 1 plugs into this seam.
- **Test:** width of a known string against the AFM table; a document using each
  standard font.

Landed with the complete 256-entry tables for the ten distinct proportional
faces (the four Courier faces use their fixed 0.600 em advance),
`PdfFontMetrics`, and the `PdfFont` seam. `DocumentOptions.font` selects one of
the 14 standard fonts through `PdfType1Font`; per-page multi-font registration
remains phase 0.3. The serializer structure is unchanged, while alignment and
wrapping now use the real advances.

### 0.2 Object model ✅ *(landed 2026-08-05)*

- **Ports:** `pdf/lib/src/pdf/obj/object.dart`, `object_dict.dart`,
  `object_stream.dart`, `catalog.dart`, `page.dart`, `page_list.dart`,
  `info.dart`, `format/base.dart`, `object_base.dart`, `dict.dart`, `array.dart`,
  `name.dart`, `indirect.dart`, `dict_stream.dart`, `bool.dart`,
  `null_value.dart`, `num.dart`, `string.dart`, `stream.dart`, `xref.dart`
- **Into:** `src/pdf/format/*.ts`, `src/pdf/obj/*.ts`
- Replace the flat object table in `src/pdf/document.ts` with real indirect
  objects that serialize themselves. Required before a document can hold a
  variable number of fonts, images, or XObjects.
- **Test:** byte-identical output to the current serializer for the existing
  fixtures — this phase must change nothing observable.

Landed as a 13-module `format/` layer (`PdfDataType` and the value types, plus
`PdfObjectBase`, `PdfStream` and `PdfXrefTable`) and a 6-module `obj/` layer
(`PdfObject`, `PdfObjectStream`, `PdfCatalog`, `PdfPageList`, `PdfPage`,
`PdfInfo`). Verified byte-identical across 20 fixtures — the 14 standard fonts,
both page formats, accented text, empty and full metadata, multi-page overflow
and vector drawing — and `hello-world` currently generates at 788 bytes.

`PdfInfo` leaves `/Creator` absent by default and mirrors upstream producer
attribution: the port URL alone, or `caller value (port URL)`. It also stamps
`/CreationDate` at construction in upstream's UTC `D:YYYYMMDDHHmmssZ` format.

Divergences worth knowing, each noted in the file that makes it:

- `output(stream)` takes no settings object and no indent. Upstream's exist for
  compression, encryption and a verbose pretty-printer. The port has no
  encryption and no verbose mode, and it settles compression on the document
  rather than on every value, so a value never consults its owning object.
- Dictionaries and arrays keep the port's spacing (`<< /Type /Page >>`,
  `[/A /B]`) rather than upstream's compact form. That is what made byte
  identity achievable, and it is what the tests assert.
- Object bodies are laid out in serial order, not creation order, so the xref
  table is a single contiguous block and the catalog can be object 1 while still
  referencing a page list created after it.
- `PdfName` also escapes `)`, which upstream's escape list omits.
- `PdfFont.resourceDict()` returns a `PdfDict` instead of a string, which is the
  seam TTF embedding needs in 1.3 — a descriptor and a `FontFile2` stream are
  references, and a reference cannot be spliced into text.

### 0.3 Resource dictionary ✅ *(landed 2026-08-05)*

- **Ports:** `pdf/lib/src/pdf/obj/graphic_stream.dart`, `page.dart`
- **Into:** `src/pdf/obj/graphic_stream.ts`
- Per-page resource registration: `/Font`, `/XObject`, `/ExtGState`, with
  automatic `/F1`, `/F2`, … naming. Ends the hardcoded single-font `/Resources`
  dict.
- **Test:** a page using two fonts emits two `/Font` entries and the right `Tf`
  operators.

Landed as `PdfGraphicStream`, which `PdfPage` extends. Names are allocated by
`PdfCanvas.addFont` in first-use order as the content stream is written, and
`PdfDocument.addPage` binds each one to a font object created on first use, so a
font shared by twenty pages is written once. A page that drew no text gets no
`/Resources` key at all.

Divergences worth knowing, each noted in the file that makes it:

- Upstream is a `mixin ... on PdfObject<PdfDict>` so `PdfGraphicXObject` can
  take it too. TypeScript has no mixin that survives `strict` without an `any`,
  so this is a base class; when form XObjects land in phase 4, lift
  `resources()` into a free function rather than duplicating it.
- Names are **page-local**, not `/F$objser` as upstream derives them. A canvas
  renders to operators before any document exists, so the serial is not
  available at the point the name is written. Consequence: two pages using the
  same font both call it `/F1` and share one font object.
- No `/ProcSet`. Upstream emits it for readers predating PDF 1.4, gated on an
  `altered` flag the port does not have.
- `/Pattern` and `/ExtGState` entries are direct, per-page dictionaries rather
  than pointing at document-wide objects. Standalone `/Shading` resources are
  still absent; SVG gradients nest their shading inside a pattern.

Two consequences outside `obj/`. `Text` and `Vector`'s `text()` accept a `font`,
the minimal ancestor of upstream's `TextStyle.font` — a per-page resource dict is
pointless if nothing can ask for a second font, and phase 1.4 folds the option
into a real `TextStyle`. `Vector`'s text also stopped encoding with the library
default while the page's one `/Font` entry named the document's font; the two
disagreed for any non-default font.

---

## Phase 1 — TTF fonts

**The most technically important subsystem.** It removed the Latin-1 ceiling:
without it, any text outside WinAnsi was silently replaced with `?`.

Depended on phases 0.1–0.3.

**Example gate:** 1.4 was the single biggest unblock in the roadmap — *every*
failing example needs `Font`, `TextStyle` and `ThemeData`. None generates as a
result, but all seven moved: 124 missing APIs down to 94.

### 1.1 TTF parser ✅ *(landed 2026-08-05)*

- **Ports:** `pdf/lib/src/pdf/font/ttf_parser.dart` (693 lines)
- **Into:** `src/pdf/font/ttf_parser.ts`
- Table directory; `head`, `hhea`, `hmtx`, `maxp`, `name`, `post`, `OS/2`;
  `cmap` formats 4, 6 and 12; `loca`/`glyf` bounds; optional `CFF ` detection.
- Read from a `Uint8Array` with `DataView` — no host buffer API.
- **Test:** parse the fixtures already in `examples/assets/` (`OpenSans-Regular`,
  `Roboto-Regular`); assert unitsPerEm, a known advance width, and a known
  codepoint→glyph mapping.

Landed with `cmap` format 0 as well, per-glyph `PdfFontMetrics` normalized to em
units, and `readGlyph` walking both simple and composite glyph programs. The
parser is **internal** — nothing is exported from `src/index.ts` until 1.3 has
something to embed, the same way the object model stayed internal through 0.2.

Divergences, each noted in the file:

- Upstream asserts its way through malformed input, which a Dart release build
  compiles out. The port throws: a font failing these checks cannot be subset or
  embedded either, so parse time is where the error is cheapest to read.
- No `CBLC`/`CBDT` bitmap glyphs. Colour emoji is a separate feature from the
  outline path phase 1 needs, with its own metrics shape.
- No bidi coupling. Upstream's format 4 reader also maps each Arabic codepoint's
  isolated form to the same glyph; that belongs with the unported
  `font/arabic.dart` and `bidi_utils.dart`.

**Test coverage:** all eleven fonts in `examples/assets/` parse; `loca` offsets
are monotonic and in bounds; every glyph in `OpenSans-Regular` and
`Roboto-Regular` reads without overrunning its `loca` entry and refers only to
glyphs inside the font; `MaterialIcons` resolves Private Use Area codepoints,
which phase 5.4 uses.

### 1.2 TTF subsetting writer ✅ *(landed 2026-08-05)*

- **Ports:** `pdf/lib/src/pdf/font/ttf_writer.dart` (399 lines)
- **Into:** `src/pdf/font/ttf_writer.ts`
- Build a subset containing only the used glyphs plus their composite
  dependencies; rebuild `loca`, `glyf`, `hmtx`, `cmap`; recompute checksums.
- **Test:** the subset re-parses with the phase-1.1 parser and retains the
  requested glyphs.

Landed as `TtfWriter.withChars(codePoints)`. All eleven fonts in
`examples/assets/` subset and re-parse; `OpenSans-Regular` goes from 130 kB to
under 4 kB for a typical page of text. The whole-file `checkSumAdjustment` is
asserted, not just assumed.

Divergences, each noted in the file:

- **The CID-to-glyph identity is kept.** Glyph `i` of the subset is the glyph for
  code point `i` of the input, always — that identity is what lets 1.3 declare
  `/CIDToGIDMap /Identity`. Upstream breaks it twice: it drops a code point the
  font has no glyph for, and it substitutes an arbitrary glyph when two code
  points resolve to one. Either shifts every later CID onto the wrong glyph.
  `MaterialIcons.ttf`, which phase 5.4 uses, has no space glyph and hits the
  first case. The port emits a blank placeholder instead.
- Upstream's compound-glyph rewriter advances 6 or 8 bytes per component and
  never skips the optional scale or 2×2 transform, though its own reader does.
  The port skips them; otherwise a composite with a scaled component has its
  later component indices rewritten at the wrong offsets.
- A font without `OS/2` or `post` is written anyway rather than throwing.
- Glyph traversal is guarded against a composite that reaches itself.
- The sfnt header's `searchRange`/`entrySelector`/`rangeShift` are upstream's
  values, which do not follow the specified formulas. They are binary-search
  hints no reader depends on, and matching upstream keeps the two
  implementations byte-comparable.

### 1.3 Embedding ✅ *(landed 2026-08-05)*

- **Ports:** `pdf/lib/src/pdf/obj/ttffont.dart`, `unicode_cmap.dart`,
  `font_descriptor.dart`
- **Into:** `src/pdf/obj/ttf_font.ts`, `src/pdf/obj/unicode_cmap.ts`,
  `src/pdf/obj/font_descriptor.ts`
- Type0/CIDFontType2 composite font, `/Identity-H` encoding, `FontDescriptor`
  with the real bbox and flags, `FontFile2` stream, and a `/ToUnicode` CMap so
  the PDF stays searchable and copyable.
- `format/string.ts` gained `pdfHexString`: with a TTF font, text is emitted as
  `<glyph indices>` rather than WinAnsi bytes.
- **Test:** a document with accented and CJK text; the `/ToUnicode` stream
  round-trips back to the source string.

`PdfFont.resourceDict` grew a registry argument, which is the change that made
this possible: a font can now create the objects its dictionary references.
`PdfTtfFont` hands out CIDs from `encodeText` as pages are drawn and builds its
subset, descriptor, widths array and CMap afterwards, in `resourceDict`. That
ordering works because this port renders every page to operators before any
document exists; upstream defers the same work to `prepare()`, since its fonts
are indirect objects from birth.

Divergences, each noted in the file:

- Originally Type0-only; phase 6.8 adds the explicit simple TrueType and
  full-program CFF1 paths while keeping Unicode TrueType subsetting the default.
- Arabic/bidi coupling landed after this phase, including zero-advance
  Arabic diacritics.
- `/ItalicAngle`, `/CapHeight` and `/StemV` are upstream's constants rather than
  measurements. They are required entries no reader consults when the program is
  embedded.

### 1.4 Font selection and theming ✅ *(landed 2026-08-05)*

- **Ports:** `pdf/lib/src/widgets/font.dart`, `theme.dart`, `text_style.dart`,
  `page_theme.dart`
- **Into:** `src/widgets/font.ts`, `src/widgets/theme.ts`,
  `src/widgets/text_style.ts`, `src/widgets/page_theme.ts`
- `Font`, `TextStyle`, `Theme`, `ThemeData`, `DefaultTextStyle`, `PageTheme`.
- **Test:** nested styles resolve to the expected font per text run.
- **Example gate:** unblocked `Font`/`TextStyle`/`ThemeData`/`PageTheme` for
  `calendar`, `certificate`, `document`, `invoice`, `report`, `resume`,
  `server` — all seven.

Landed with the four font slots (`fontNormal`/`fontBold`/`fontItalic`/
`fontBoldItalic`) that make `fontWeight` and `fontStyle` work, `TextStyle.merge`
with upstream's `inherit` rule, and the full `ThemeData` style set.

The initial port scoped only theme values directly on `RenderContext`. Phase
5.7 added the general `Inherited`/`InheritedWidget` surface while retaining
immutable context maps instead of upstream's dependency registration.
`Theme.of(context)` remains a direct field read; custom inherited values and
`Directionality` use the general scoped map.

Other divergences worth knowing:

- `letterSpacing` and `wordSpacing` default to `0` and are absolute PDF units —
  the `Tc` and `Tw` operands, which `PdfCanvas.text` emits when they are
  non-zero. Text height follows upstream's selected-font metrics and a default
  `height` multiplier of `1`.
- `PageTheme.mustRotate` swaps the paper's dimensions rather than rotating the
  content through the CTM, which needs **2.1**. The page a reader sees is the
  same; `/MediaBox` reports the rotated size.
- `fontFallback`, painted backgrounds/decorations and justification landed with
  the real line breaker in **3.7**.
- `IconThemeData` landed with `Icon` in **5.4** and rides on the same scoped
  `ThemeData` field as the text styles.
- `DefaultTextStyle.merge` was added in phase 6.12 using `Builder`; originally one of
  the widgets **3.3** left open.
- `Font` is a pure declaration; the built `PdfFont` is cached on the `Document`
  rather than on the declaration, because an embedded font accumulates the code
  points it has encoded and two documents must not share a subset.
- `DocumentOptions.font` still works, as shorthand for a one-face theme.
- `pdf/graphics.ts`'s exported `TextStyle` was renamed `CanvasTextStyle`, since
  `TextStyle` is now the widget-level value type.

**Done when:** a document renders Portuguese, Japanese and Arabic *characters*
from an embedded TTF, with correct advance widths and working text selection.
(Arabic *shaping* is separate — `font/arabic.dart` and `bidi_utils.dart`, later.)

✅ **Done.** A code point the chosen font has no glyph for draws blank but still
gets its own CID and its own `/ToUnicode` entry, so the text remains selectable
and copyable either way; none of the fonts in `examples/assets/` carries CJK or
Arabic outlines, which is a corpus limit rather than a port limit.

---

## Phase 2 — SVG

Depends on phase 2.1 landing first; the rest can proceed in any order once it
does. Phase 1 is complete, so nothing here is waiting on fonts.

**Example gate:** `SvgImage` (2.7) is needed by six of the seven remaining
examples. `report` is the exception, which makes it the useful probe while this
phase is in flight.

### 2.1 Graphics path operators ✅ *(landed 2026-08-05)*

- **Ports:** `pdf/lib/src/pdf/graphics.dart` (path and transform sections),
  `pdf/lib/src/pdf/graphic_state.dart`, `pdf/lib/src/pdf/rect.dart`,
  `pdf/lib/src/pdf/point.dart`
- **Into:** `src/pdf/graphics.ts`, `src/pdf/graphic_state.ts`,
  `src/pdf/matrix.ts`, `src/pdf/rect.ts`
- `moveTo`/`lineTo`/`curveTo`/`close`, fill rules (`f`/`f*`/`B`/`B*`), the CTM
  (`cm`), line join/cap/dash, and clipping (`W`/`W*`/`n`). Prerequisite for
  every remaining item in this phase.
- **Test:** assert on the emitted operator sequence for a known path.

Landed with `drawRect`/`drawRRect`/`drawEllipse`, the SVG-compatible
`bezierArc`, `setMiterLimit`, `setLineDashPattern`, `setFillColor`/
`setStrokeColor`, and `setGraphicState`. 23 tests assert on operator sequences.

Divergences, each noted in the file that makes it:

- **Two coordinate systems now live in `graphics.ts`.** The path API is a
  literal port and takes PDF user space (y up); the older shape helpers
  (`fillRect`, `line`, `circle`, `text`) take the widget layer's y-down
  coordinates and flip them. `toPdfY` and `flipMatrix` are the bridge, and
  `flipMatrix` is what a widget setting a `cm` has to conjugate with — a
  transform written in y-down coordinates rotates and translates the wrong way
  otherwise.
- **No `Matrix4`.** Upstream takes one from the `vector_math` package and throws
  away ten of its sixteen cells at the point it writes `cm`. `src/pdf/matrix.ts`
  carries the six PDF stores. Nothing the port transforms is three-dimensional.
- **`PdfLineCap`, `PdfLineJoin` and `PdfBlendMode` are string unions**, not
  `enum`s — `src/` has to stay erasable TypeScript — with the operand looked up
  in a frozen table.
- **`/ExtGState` entries are inline dictionaries registered per page**, keyed by
  value so a page drawing fifty half-transparent boxes writes one dictionary.
  Upstream keeps a single `PdfGraphicStates` indirect object for the whole
  document; the port cannot, for the same reason `/F1` is page-local — a canvas
  is rendered to operators before any document exists.
- `restoreContext` with nothing saved writes no `Q`, where upstream's is also a
  no-op but leaves the buffer's indent counter shifted.
- Dart's `%` on doubles returns a non-negative remainder and JavaScript's does
  not, so `bezierArc` normalizes the sweep angle's sign before correcting it.
  Missing this draws the complement of the requested arc.
- `setMiterLimit` throws below 1, where upstream asserts — which a Dart release
  build compiles out.

### 2.2 Path data parser ✅ *(landed 2026-08-05)*

- **Ports:** `pdf/lib/src/svg/path.dart` (320 lines)
- **Into:** `src/svg/path.ts`
- Full `d` grammar: `M m L l H h V v C c S s Q q T t A a Z z`, absolute and
  relative, implicit repeated commands, compact number syntax. Elliptical arcs
  converted to cubic Béziers.
- **Test:** a table of path strings → expected operator sequences, including the
  arc-conversion edge cases (zero radii, large-arc/sweep flag combinations).

Landed as `writeSvgPathDataToPath`, `drawShape` and `shapeBoundingBox`, with 24
tests. The module is **internal** — nothing is exported from `src/index.ts`
until 2.7 has an `SvgImage` to export, the same way the TTF parser stayed
internal through 1.1.

Divergences, each noted in the file:

- **Upstream does not implement this.** `svg/path.dart` holds the shape-to-`d`
  factories (a `<rect>` written out as a path, which is **2.5** here) and hands
  the grammar to the `path_parsing` package — itself a translation of Chromium's
  SVG path parser. The port has no runtime dependencies, so the grammar is
  translated here, keeping `path_parsing`'s two-stage shape (a string source
  that yields segments, a normalizer that turns them absolute and emits them) so
  the two stay comparable when a path renders differently.
- **The command letter is the command.** `path_parsing` has an
  `SvgPathSegType` enum and a letter-to-enum table; `enum` is not erasable
  TypeScript, and the letter carries the same information.
- `parseSegments` returns an array, not a generator. A `d` string is bounded and
  the port is synchronous, so nothing is gained by streaming.
- `drawShape` and `shapeBoundingBox` are free functions here, not `PdfCanvas`
  methods as in `graphics.dart`. The port's import direction is one-way: `svg/`
  may reach into `pdf/`, never the reverse. Upstream can put them on the canvas
  because `path_parsing` is an external package to it.
- Upstream throws `StateError` for every malformed input; the port distinguishes
  `SyntaxError` (a grammar violation) from `RangeError` (a number out of range),
  so a caller can tell a broken file from an unrepresentable one.

### 2.3 XML reader ✅ *(landed 2026-08-05)*

- **Into:** `src/svg/xml.ts`
- A minimal, dependency-free XML parser: elements, attributes, text, CDATA,
  comments, entities, namespaces. No `DOMParser` — it does not exist in
  ClearScript.
- **Test:** malformed input fails with a position; entity and namespace handling.

Landed with 22 tests. There is no upstream file to translate — dart_pdf calls
`XmlDocument.parse` from the `xml` package — so what is reproduced is the
*interface* `svg/parser.dart` and `widgets/svg.dart` consume, under the Dart
names, so those two modules read the same in both languages:
`XmlDocument.parse`, `rootElement`, `getAttribute(name, namespace)`,
`setAttribute`, `children`, `descendants`, `name.local`.

Deliberately out of scope, each a silent no-op rather than an error because an
SVG exporter may emit them and none changes what is drawn:

- The internal DTD subset is skipped, so a custom `<!ENTITY>` is not expanded;
  the reference survives into the text rather than the text being dropped.
- No attribute-value normalization: a newline inside an attribute stays one.
  Every attribute the port reads is split on whitespace anyway.
- No DTD validation, no XInclude, no `xml:space`.

The tree is **mutable by design** — `setAttribute` exists because upstream's
`SvgParser.convertStyle` flattens a `style` attribute into real attributes on
the element it found it on.

### 2.4 Transforms and viewBox ✅ *(landed 2026-08-05)*

- **Ports:** `pdf/lib/src/svg/transform.dart`, the numeric half of
  `pdf/lib/src/svg/parser.dart`
- **Into:** `src/svg/transform.ts`, `src/svg/parser.ts`
- `matrix translate scale rotate skewX skewY`, composed left-to-right, plus
  `viewBox` + `preserveAspectRatio` → the outer CTM.
- **Test:** composed transform matrices; each `preserveAspectRatio` alignment.

Landed with 19 tests. `src/svg/parser.ts` carries the pieces transforms need
now — `SvgNumeric` and its units (`px pt em cm mm in %`), `splitDoubles`,
`splitNumeric`, `getDouble`, `getNumeric` and `convertStyle`; the `SvgParser`
class itself, with the viewBox and `findById`, lands with the rest of the file
in 2.7. `PageUnit` was added to `src/pdf/page_format.ts` for the physical units.

Divergences:

- **`SvgTransform.none` is distinct from the identity matrix.** Upstream writes
  no `cm` operator at all for an element with no `transform` attribute, and the
  emitted content stream stays comparable only if the port does the same.
- **No `preserveAspectRatio`, in either implementation.** Upstream fits the
  viewBox into the widget's box with `BoxFit` and `Alignment`, which covers
  every alignment the attribute can express but is stated by the caller instead
  of read from the document. That fitting is **2.7**.
- **`sizeValue` returns `value / 100` for a percentage**, which is upstream's
  behaviour and wrong in the general case — a percentage is relative to the
  viewport. Kept, because changing it would silently move every SVG that has
  one; fixing it needs the viewport threaded down to every attribute lookup.
- `convertStyle` lets a `style` declaration **overwrite** the presentation
  attribute of the same name, as CSS specificity requires and as upstream does.
- A malformed number throws `SyntaxError` where upstream's `double.parse`
  throws `FormatException`; an unrecognized `transform()` function is ignored
  rather than fatal, matching upstream's switch with no default.

### 2.5 Painter, shapes, groups ✅ *(landed 2026-08-05)*

- **Ports:** `pdf/lib/src/svg/painter.dart`, `operation.dart`, `shape` handling,
  `group.dart`, `use.dart`, `symbol.dart`, `brush.dart`, `color.dart`,
  `colors.dart`
- **Into:** `src/svg/painter.ts`, `src/svg/brush.ts`, `src/svg/color.ts`
- `rect circle ellipse line polyline polygon path`; `<g>` with inherited
  presentation attributes; `<use>`/`<symbol>` resolution; fill/stroke
  resolution including `currentColor`, `none`, opacity and stroke properties.
- **Test:** per-element operator assertions; attribute inheritance through
  nested groups.

Landed with the full named-colour table, hex/RGB/RGBA/HSL and `currentColor`,
all seven basic shape elements, inherited presentation state, scoped transforms,
opacity/blend modes, visibility, groups, symbols and both `href` spellings.
Ninety-four SVG tests cover the individual operator streams and paint every
asset in the examples corpus. The document-level half of `SvgParser` moved here
from 2.7 because `<use>` needs `findById`; only the widget remains there.

### 2.6 Clipping and masks ✅ *(completed 2026-08-06)*

- **Ports:** `pdf/lib/src/svg/clip_path.dart`, `mask_path.dart`
- **Into:** `src/svg/clip_path.ts`, `src/svg/mask_path.ts`,
  `src/pdf/soft_mask.ts`
- `clipPath` via `W n`; `clipPathUnits`; nested clips.
- **Test:** clip operators appear in the right `q`/`Q` scope.

Landed with referenced paths, even-odd clipping, `userSpaceOnUse`,
`objectBoundingBox`, missing-reference fallback and nested target scopes.
The follow-up completed masks as luminosity `/SMask` dictionaries backed by
transparency-group form XObjects with their own font, image, pattern and
graphic-state resources. Operator and serialized-PDF tests cover both halves.

### 2.7 Parser and widget ✅ *(landed 2026-08-05)*

- **Ports:** `pdf/lib/src/svg/parser.dart`, `widgets/svg.dart`
- **Into:** `src/svg/parser.ts`, `src/widgets/svg.ts`
- An `SvgImage` widget taking an SVG string, sizing from `viewBox`/`width`/
  `height`, painting through the phase-2.1 canvas.
- **Test:** end-to-end fixtures rendering to expected operator streams.
- **Example gate:** the assets in `examples/assets/` are the real corpus —
  `logo.svg`, `invoice.svg`, `calendar.svg`, `document.svg`, `resume.svg`,
  `medail.svg`, the four `swirls*.svg`, `garland.svg`, and the inline SVG in
  `server-assets.json`. Unblocks `SvgImage` for `calendar`, `certificate`,
  `document`, `invoice`, `resume`, `server`.

Landed as a public `SvgImage` in named exports, `js_pdf` and the `createPdf`
callback API. Nine tests cover pure layout data, intrinsic/explicit sizes, all
seven fits, crop alignment, clipping, the coordinate-flip matrix, colour
filtering, malformed input and an end-to-end serialized PDF. The six example
gates no longer report `SvgImage`; none generates yet because each still has
later layout dependencies.

### 2.8 Gradients ✅ *(landed 2026-08-05)*

- **Ports:** `pdf/lib/src/svg/gradient.dart`, `pdf/lib/src/pdf/obj/shading.dart`,
  `pattern.dart`, `function.dart`
- Linear and radial gradients as PDF shading patterns. Defer until 2.1–2.7 are
  solid.

Landed with direct PDF shading-pattern dictionaries, axial and radial
coordinates, type-2 interpolation for a two-colour ramp and type-3 stitching
for longer stop lists. `gradientUnits`, `gradientTransform`, object bounding
boxes, `href`/namespaced inheritance, fill, stroke, group inheritance and
colour filtering all work. Four parity follow-ups add per-stop luminosity masks
and bounded type-3 ramps for true `repeat`/`reflect` spread. Fifteen focused
tests render both
`invoice.svg` and `document.svg` through the complete serializer.
`examples/svg-gradients-phase-2.8.mjs` is the retained visual/V8 proof.

The port uses direct type-2/type-3 dictionaries instead of upstream's indirect
sampled streams because pages are painted before a `PdfDocument` exists; the
resulting RGB interpolation is equivalent and keeps pattern resources
page-local. Repeated ramps are expanded only over the operation bounds and are
limited to 4096 visible periods, preventing malformed tiny periods from
creating unbounded arrays or output.

**Done when:** a real-world SVG logo and a chart exported from a drawing tool
render correctly, including transforms, viewBox, groups and clipping.

---

## Phase 3 — layout completeness

Once text is real, the widget gaps become the limiting factor. This phase
produces the first two fully generated examples.

### 3.1 Table ✅ *(landed 2026-08-05)*

- **Ports:** `widgets/table.dart`, `table_helper.dart`
- Column widths (fixed / flex / intrinsic), cell alignment, borders, repeating
  headers.
- **Example gate:** `TableHelper` for `document`, `invoice`, `report`, `server`.

Landed as a pure `TableLayoutData` hand-off: column and row measurements, cell
offsets and allocated tracks all travel from `layout()` to `paint()` without
being cached on the widget. Fixed, flex, intrinsic and fractional column-width
strategies work with `min`/`max` table sizing; top, middle, bottom and full cell
alignment remain distinct. `TableBorder` paints each exterior and interior
side in widget coordinates. Phase 3.5 later replaced the structural row/cell
subset with the shared `BoxDecoration`/`Border` painter.

`TableHelper.fromTextArray` covers headers from a separate array or leading
data rows, repeat markers, theme table styles, per-column alignment, padding,
minimum heights, format/build/style/decoration callbacks and odd-row variants.
Ten tests assert layout numbers and emitted operators. Repeat markers are part
of the layout data consumed by 3.2's continuation protocol.
`examples/table-phase-3.1.mjs` is the retained visual/V8 proof.

### 3.2 Spanning widgets ✅ *(landed 2026-08-05)*

- **Ports:** `widgets/multi_page.dart`'s `SpanningWidget` protocol
- A long table or paragraph splits across pages instead of throwing. Requires
  the layout protocol to grow a save/restore context.
- **Example gate:** no new API, but `document`, `invoice` and `report` all
  overflow a page — without this they will throw `RangeError` even once their
  widgets exist.

Landed as a public `SpanningWidget<TData, TState>` base. In place of upstream's
mutable `WidgetContext.clone/apply`, `layoutSpan()` takes an immutable state and
returns the fragment box, its successor state and `hasMore`. This preserves the
repository's central rule that layout never caches on `this`: replaying one
snapshot produces the same rows and cannot overwrite a fragment already
assigned to an earlier page.

`MultiPage` detects direct spanning children, constrains every fragment to the
space left after its header/footer, starts a fresh page while `hasMore`, and
guards the loop with upstream's `maxPages` option. `Table` keeps column widths
stable across fragments, resumes at the next row and includes every `repeat`
row on continuations. Four tests cover immutable replay, three-page output,
headers/footers, repeated table headers, page limits and an indivisible row.
`examples/table-spanning-phase-3.2.mjs` is the retained visual/V8 proof.

### 3.3 Basic widgets ✅ *(completed 2026-08-05)*

- **Ports:** `widgets/basic.dart`, `widgets/geometry.dart`, `widgets/widget.dart`
- **Into:** `src/widgets/basic.ts`
- `Align`, `Center`, `Padding`, `SizedBox`, `AspectRatio`, `Transform`,
  `Opacity`, `FittedBox`, `Divider`, `FullPage`; `EdgeInsets` as a real exported
  type rather than the internal `normalizeInsets`; `StatelessWidget` for
  composition.
- **Example gate:** the second-largest unblock after 1.4 — all seven examples.

The first batch landed `Padding`, `Align`, `Center`, `SizedBox`, `Divider`,
`EdgeInsets`, `Alignment` + `inscribe`, and `StatelessWidget`; it reduced the
missing-API total 147 → 124. The closing batch ports `Transform` (including
origin/alignment and layout-adjusting transforms), alpha/blend graphic-state
scoping through `Opacity`, every `BoxFit` mode in `FittedBox`, `AspectRatio`,
`FullPage`, `Builder`, `LayoutBuilder`, `CustomPaint`, `LimitedBox` and
`VerticalDivider`. Ten focused tests cover public surfaces, pure layout data and
emitted transform, clip, alpha and paint-order operators. It removes nine more
feature occurrences from the examples, taking the total 84 → 75.
`examples/basic-widgets-phase-3.3.mjs` is the retained visual/V8 proof.

The constraint-dependent tail (`ConstrainedBox`, `OverflowBox` and the
minimum-preserving branch of `LimitedBox`) landed with **3.4**.

One divergence worth knowing:

- `Divider` fills its rule directly rather than composing `SizedBox` + `Center` +
  `Container` + `BoxDecoration` + `Border` + `BorderSide`. The emitted `re f` is
  what upstream's bottom border produces anyway, with a smaller layout tree.

### 3.4 Full flex and constraints ✅ *(landed 2026-08-05)*

- **Ports:** `widgets/flex.dart`, the constraint-dependent pieces of
  `widgets/basic.dart` and `widgets/geometry.dart`
- `mainAxisAlignment`, `crossAxisAlignment`, `Expanded`, `Flexible`, `FlexFit`,
  `mainAxisSize`, `BoxConstraints`, `ConstrainedBox`, `OverflowBox`; complete
  `LimitedBox`.
- **Example gate:** `Expanded`/`Flexible` for `calendar`, `certificate`,
  `invoice`, `report`, `server`.

Landed as a public immutable `BoxConstraints` value with tight/expand/finite
factories, bounded/tight queries, constrain/aspect-ratio operations and
`tighten`, `deflate`, `loosen`, `enforce`, `copyWith`. Existing low-level probes
that provide only maxima remain structurally accepted, while pages and parents
now pass complete instances. `Padding`, `SizedBox`, `Container`, text, vector,
SVG, tables and the basic composition wrappers all preserve minimums.

`Flex` follows upstream's two-pass algorithm: measure inflexible children on an
unbounded main axis, divide remaining bounded space by flex factor, then place
children using all six main-axis alignments, four cross-axis alignments,
`mainAxisSize`, tight/loose fit and vertical order. The port retains `gap`,
`margin` and weighted `Row.widths` as explicit extensions. Twelve tests cover
layout numbers, public surfaces, failure on tight flex in an unbounded axis and
painted PDF tracks. The example gate removed six API occurrences, reducing the
total 75 → 69. `examples/flex-layout-phase-3.4.mjs` is the retained visual/V8
proof.

### 3.5 Decoration ✅ *(landed 2026-08-05)*

- **Ports:** `widgets/decoration.dart`, `box_border.dart`, `border_radius.dart`
- `BoxDecoration`, `Border`, `BorderSide`, `BorderRadius`: per-side borders,
  radii, gradients, shadows.
- **Example gate:** `calendar`, `certificate`, `document`, `invoice`, `resume`,
  `server`.

The physical and direction-aware radius values accept circular and elliptical
corners; a numeric shorthand keeps the JavaScript examples concise. Uniform,
per-side, solid, dashed and dotted borders paint in widget coordinates.
`BoxDecoration` scopes background/foreground order, colour, circle/rectangle
shape, axial/radial PDF shading patterns, shadows and DPI-aware
`DecorationImage` fitting/alignment/clipping, and both `Container` and table
decorations use it. Ten tests cover values, operators, resources and paint
order. The six example gates remove 16 missing-API occurrences, reducing
the total 69 → 53. `examples/decoration-phase-3.5.mjs` is the retained
visual/V8 proof.

Two deliberate corrections/divergences:

- Oversized corner radii are proportionally scaled before the path is built;
  the upstream path can self-intersect when opposing radii exceed an edge.
- Until the phase-4 raster subsystem exists, blurred shadows are concentric
  vector fills with scoped opacity rather than temporary raster images. Offset,
  spread, blur extent, colour and opacity remain represented without adding a
  host dependency.

### 3.6 Stack, Wrap, Grid ⇒ `calendar` ✅ *(landed 2026-08-05)*

- **Ports:** `widgets/stack.dart`, `wrap.dart`, `grid_view.dart`,
  `partitions.dart`
- `Stack`, `Positioned`, `Wrap`, `GridView`, `Partitions`.
- **Example gate:** ⇒ **`calendar` generates end to end here.** Also advances
  `certificate`, `invoice`, `resume`.

`Stack` measures normal children according to loose/expand/passthrough fit,
resolves every positioned edge and scopes clipping around overflow. `Wrap`
forms aligned horizontal or vertical runs. `GridView` divides fixed cross-axis
tracks and continues by complete runs, while `Partitions` advances several
fixed/flexible columns in parallel. Their fragment cursors are immutable, so a
page never overwrites measurements retained by an earlier page.

The phase also restores the upstream-compatible `new EdgeInsets({...})`
constructor while keeping the existing static factories and plain structural
return values. Ten tests cover offsets, clipping, run formation, continuation
and uneven partitions. The example gate removes eight API occurrences,
reducing the total 53 → 45; `calendar.pdf` currently generates 22,102 bytes
under both Node and V8. `examples/layout-phase-3.6.mjs` is the retained
visual/V8 proof.

Four original defects corrected while porting are recorded with reproduction
steps in [ORIGINAL-ISSUES.md](../ORIGINAL-ISSUES.md): stale `Positioned` dimensions,
the grid's unconditional continuation and aspect-ratio compression, and early
termination of uneven partitions.

### 3.7 Rich text ✅ *(landed 2026-08-05)*

- **Ports:** `widgets/text.dart`
- `RichText`, `TextSpan`, per-span styles, justification, decorations.
- **Example gate:** `certificate`, `document`, `invoice`, `server`.

The public inline tree visits parent text before children and merges styles at
each level. Layout resolves fonts per run (including ordered fallbacks), embeds
widgets at a shared baseline, wraps long words, mirrors runs for explicit RTL,
and distributes justified slack only across real gaps. Background decorations
paint before text; combined underline/overline/line-through rules paint after
it, including double rules. `RichTextState` is an immutable line cursor for
`MultiPage` continuation.

Six focused tests cover the public API, style inheritance, safe justification,
backgrounds/decorations, inline widgets and continuation. The four example
gates remove eight API occurrences, reducing the total 45 → 37.
`examples/rich-text-phase-3.7.mjs` currently generates a 4,208-byte proof under
both Node and bare V8. The fidelity follow-up ports Arabic contextual forms and
ligatures and applies full UAX #9 reordering and mirroring before font fallback
and measurement.

The original single-run justification division-by-zero defect is recorded with
its reproduction in [ORIGINAL-ISSUES.md](../ORIGINAL-ISSUES.md).

### 3.8 Content widgets ✅ *(landed 2026-08-05)*

- **Ports:** `widgets/content.dart`
- `Header`, `Paragraph`, `Bullet`, `TableOfContent`. `TableOfContent` also needs
  named destinations from `obj/names.dart` and `obj/outline.dart` — pull those
  in here rather than deferring to phase 5.
- **Example gate:** `document` (all four).

`Header` selects the matching theme level, supplies upstream's margins and
borders, and records a uniquely named destination when painted. Destinations
are serialized as a sorted `/Names` tree and mirrored by a hierarchical
`/Outlines` tree with page, position, colour and style. `Document` normally
renders once; when a `TableOfContent` appears before its headings, the first
render collects the complete outline and exactly one replay paints the table.
The public page mode can open the viewer outline pane.

`Paragraph` composes the justified paragraph style and `Bullet` preserves the
theme, marker size/margin, colour and circle/rectangle shape. Five tests cover
the API surfaces, PDF navigation dictionaries, forward TOC collection,
single-pass documents and visual operators. The document gate loses four API
occurrences, reducing the global total 37 → 33.
`examples/content-phase-3.8.mjs` currently generates a 26,266-byte proof under
Node and bare V8.

The original destination collision for repeated/child-only headers is recorded
in [ORIGINAL-ISSUES.md](../ORIGINAL-ISSUES.md).

### 3.9 Placeholders ⇒ `certificate` ✅ *(landed 2026-08-05)*

- **Ports:** `widgets/placeholders.dart`
- `PdfLogo`, `Lorem`, `LoremText`. Small, but four examples use them as filler.
- **Example gate:** ⇒ **`certificate` generates end to end here.** Also advances
  `document`, `invoice`, `resume`.

The whole upstream file is public: `Placeholder` paints a finite crossed box,
`PdfLogo` draws the original Bézier mark through the SVG/path pipeline,
`FlutterLogo` retains its vector gradients, and `LoremText` supplies seeded,
host-independent filler. `Lorem` generates its value once in the constructor so
repeated layout and the table-of-content replay cannot mutate page geometry.

Six tests cover API surfaces, exact word counts, access to the complete word
dictionary, repeatable layout, logo operators and placeholder bounds. The four
example gates lose five API occurrences, reducing the total 33 → 28.
`certificate.pdf` currently generates 126,676 bytes in Node and bare V8;
`examples/placeholders-phase-3.9.mjs` is the retained 9,252-byte proof.

The original off-by-one word selection and overlong paragraph defects are
recorded in [ORIGINAL-ISSUES.md](../ORIGINAL-ISSUES.md).

### 3.10 Clipping widgets ✅ *(landed 2026-08-05)*

- **Ports:** `widgets/clip.dart`
- `ClipRect`, `ClipOval`, `ClipRRect`, on top of the phase-2.1 clip operators.
- **Example gate:** `ClipOval` for `resume`.

All three widgets measure their child once, return the same immutable size and
paint inside a scoped `q`/`W n`/`Q` path. `ClipRRect` reuses the validated
corner-radius painter, so oversized elliptical radii scale rather than crossing
themselves. Five tests cover public APIs, operator scopes, ellipse curves,
oversized radii and unchanged layout dimensions. Resume loses its sole phase-3
blocker, reducing the total 28 → 27. `examples/clipping-phase-3.10.mjs`
generates a 2,352-byte proof under Node and bare V8.

---

## Phase 4 — images

**Example gate:** only `resume` needs images (`profile.jpg`), so this phase can
slot in wherever convenient relative to phase 5.

- **4.1** PNG decoder ✅ *(landed 2026-08-05)* (zlib inflate included — no host
  decompression API is available). `pdf/lib/src/pdf/obj/image.dart`,
  `smask.dart`.
- **4.2** JPEG ✅ *(landed 2026-08-05; progressive support corrected
  2026-08-06)*: pass through as `/DCTDecode`, parse SOF for dimensions and TIFF
  orientation, and decode synchronously when DPI resampling is requested. This
  is what `examples/assets/profile.jpg` exercises.
- **4.3** `Image` widget and provider ✅ *(landed 2026-08-05)* —
  `widgets/image.dart`, `image_provider.dart`: `Image`, `ImageProvider`,
  `ImageProxy`, `MemoryImage`, `RawImage`. Bytes are supplied by the caller;
  the port never fetches.

Phase 4.1 implements stored, fixed-Huffman and dynamic-Huffman DEFLATE blocks,
validates zlib and PNG checksums, reverses all five row filters and decodes every
legal PNG colour/depth combination, palette and `tRNS` transparency, plus all
seven Adam7 passes into separate RGB/alpha typed buffers. The PDF resource layer
emits alpha as a grayscale image `/SMask`, caches one indirect image
per identity and registers page-local `/I…` names. `PdfCanvas.drawImage` also
ports all eight upstream orientations.

Seven focused tests cover the compression block types, filters, packed palettes,
16-bit transparency, Adam7, corrupt input and final XObject dictionaries.
`examples/png-phase-4.1.mjs` embeds a complete 12×12 PNG and currently generates
a 2,901-byte proof under both Node and bare V8. No upstream example advances
until the public provider/widget arrives in 4.3.

Phase 4.2 scans the JPEG marker stream through SOS, accepts 8-bit SOF0 baseline,
SOF1 extended sequential and SOF2 progressive frames, derives gray/RGB/CMYK
colour space, honours Adobe direct-CMYK versus YCCK inversion, reads all eight
TIFF/EXIF orientations and embeds the original bytes unchanged behind
`/DCTDecode` when no resampling is requested. A synchronous host-free decoder
is used only for DPI-aware JPEG resizing. Tests exercise the real
200×200 profile, explicit SOF1/SOF2 fixtures, gray and CMYK marker variants,
malformed or unsupported input, byte-for-byte PDF pass-through and the
segment-aware marker replacement used by the phase proof.
`examples/jpeg-phase-4.2.mjs` renders separate SOF0, SOF1 and SOF2 cards from
host-free bytes and runs under Node and bare V8.

Phase 4.3 ports the image widget/provider layer over that object model:
`MemoryImage` detects PNG/JPEG bytes synchronously, `Image` performs BoxFit and
alignment crop geometry in pure layout data, and paint scopes clipping before
drawing the resolved resource. A follow-up fixed contained images being painted
outside their shrink-wrapped layout box, delegated vertical conversion to the
canvas, and made DPI select a cached, proportionally resized raster for decoded
PNG, JPEG and Raw providers. `ImageProxy` resources remain unchanged because
their pixels have already been resolved by the caller. Focused tests cover API
exposure, all corrected geometry, DPI, orientation-aware dimensions,
clipping/crop operators and resource reuse. `examples/image-phase-4.3.mjs` is a
four-page host-free gallery of every `BoxFit`, every alignment, all providers,
DPI and all eight orientations. Its 3:1 corpus is compared at three target
sizes that exercise downscaling, cropping and upscaling, while every alignment
has separate horizontal and vertical crop probes; the gallery generates
70,170 bytes under Node and bare V8.

The upstream early-SOF exit can miss a later legal APP14 marker and invert
direct CMYK incorrectly; the correction and reproduction are recorded in
[ORIGINAL-ISSUES.md](../ORIGINAL-ISSUES.md).

---

## Phase 5 — document features

The remaining five examples land across phases 5.1–5.5. Phase 5.6 adds document
metadata and forms, and phase 5.7 closes the retained widget surface that those
examples did not exercise.

### 5.1 Charts ⇒ `report` ✅

- **Ports:** `widgets/chart/*.dart` (1,989 lines) → `src/widgets/chart/*.ts`
- `Chart`, `ChartGrid`, `CartesianGrid`, `PieGrid`, `RadialGrid`, `GridAxis`,
  `FixedAxis`, `Dataset`, `PointDataSet`, `BarDataSet`, `LineDataSet`,
  `PieDataSet`, `ChartLegend`, `PointChartValue`.
- The port's pure layout meant three deliberate divergences: a grid resolves a
  `ChartFrame` (placement plus value mapping) during layout and hands it to its
  data sets at paint time instead of each widget storing a box; an axis takes
  its direction and incoming positions as arguments rather than as mutable
  fields; and `Chart` scopes itself through the render context, the port's
  stand-in for upstream's `Inherited`.
- Landed alongside three fixes the charts exposed: `{ color, width }` as a
  `BoxDecoration.border` is now `Border.all` instead of a silently dropped
  border, `Container` shrink-wraps unless it is aligned or childless, and text
  aligns inside a tight parent's width.
- **Example gate:** ⇒ **`report` generates end to end here** (nine APIs, its
  last dependency). Also advances `server`.

### 5.2 Barcodes ⇒ `invoice` ✅ *(landed 2026-08-06)*

- **Ports:** `widgets/barcode.dart`
- `Barcode`, `BarcodeWidget`, the Apache-licensed generators exposed by the
  upstream adapter, and PDF417 for the invoice. QR is implemented independently
  inside js_pdf rather than ported from the separate Dart `qr` library.
- Pure layout carries the generated drawing operations to paint; barcode
  widgets do not cache a measured symbol. Header/footer measurement was aligned
  with upstream's width-only `MultiPage` constraints when invoice exposed the
  earlier bounded-height divergence.
- `examples/barcode-phase-5.2.mjs` exercises the independent QR encoder,
  invoice PDF417 and representative one-dimensional generators under both the
  local bundle and the bare V8 harness.
- **Example gate:** ⇒ **`invoice` generates end to end here** (102,664 bytes).
  Also advances `resume`.

### 5.3 Annotations and links ⇒ `document`, `server` ✅ *(landed 2026-08-06)*

- **Ports:** `obj/annotation.dart`, `widgets/annotations.dart`
- `Annotation`, `UrlLink`, `Link`, `Anchor`, `AnnotationUrl` and
  `AnnotationLink`, including transformed widget rectangles and inherited
  inline-span annotations.
- Pages serialize borderless printable `/Link` annotations; the name tree
  resolves both explicit anchors and outline destinations.
- `TableOfContent` rows are internal links to their corresponding headers.
- `examples/annotations-phase-5.3.mjs` is the retained visual proof and runs in
  both the local bundle and the bare V8 harness.
- **Example gate:** ⇒ **`document` (137,164 bytes) and `server` (82,684 bytes)
  generate end to end here.**
  Also advances `resume`.

### 5.4 Icons ✅ *(landed 2026-08-06)*

- **Ports:** `widgets/icon.dart`
- `Icon`, `IconData` and `IconThemeData`, backed by the `MaterialIcons.ttf`
  already in `examples/assets/` and the phase-1 TrueType subsetter.
- `ThemeData.withFont({ icons })` installs the font with upstream's 24-point,
  black, fully opaque defaults; scoped themes and widget options override them.
- Direction-matching icons mirror around their centre only in explicit RTL.
- `examples/icons-phase-5.4.mjs` is the retained visual proof and generates
  9,169 bytes under both the local bundle and bare V8.
- **Example gate:** advances `resume`; only `CircularProgressIndicator` remains.

### 5.5 Progress ✅ *(landed 2026-08-06)* ⇒ `resume`

- **Ports:** `widgets/progress.dart`
- `CircularProgressIndicator` and `LinearProgressIndicator`, including value
  clamping, default colours, custom tracks and configurable thickness.
- `MultiPage.pageTheme` now scopes the build callback and paints page theme
  background/foreground layers on every generated page.
- Header/footer paint is post-processed with global page numbers and the final
  `pagesCount`; vertical flex, stateless content and containers carry immutable
  continuation state.
- `examples/progress-phase-5.5.mjs` is the retained visual proof and generates
  13,624 bytes under the local bundle.
- **Example gate:** ⇒ **`resume` generates end to end here — the whole example
  set now passes (74,273 bytes, 8/8 examples, zero missing APIs).**

### 5.6 Remaining document features ✅ *(landed 2026-08-06)*

- **Ports:** `widgets/forms.dart`, `obj/annotation.dart`, `obj/metadata.dart`,
  `obj/page_label.dart` and the corresponding catalog integration.
- `ChoiceField`, `Checkbox`, `FlatButton` and `TextField` register printable
  `/Widget` annotations under `/AcroForm`. Explicit normal/down/rollover and
  checkbox-state form XObjects keep values stable across readers.
- `Document` accepts keywords and caller-supplied XMP, exposes zero-based page
  label ranges through `PdfPageLabel`, and makes the current label available as
  `RenderContext.pageLabel`.
- `Signature` remains out of scope with encryption and digital signatures.
- `examples/forms-phase-5.6.mjs` is the retained visual proof; metadata, XMP and
  page labels have focused object-serialization tests because they do not alter
  page drawing.
- **Example gate:** none — all eight upstream examples already generated before
  this phase.

### 5.7 Remaining widgets ✅ *(landed 2026-08-06)*

- **Ports:** `widgets/widget.dart`, `multi_page.dart`, `flex.dart`,
  `content.dart`, `text_style.dart`, `grid_paper.dart`, `shape.dart`,
  `image.dart`, `annotations.dart` and geometric support from
  `obj/annotation.dart`.
- `Inseparable` keeps a heading and chart together during `MultiPage` layout;
  `NewPage` adds unconditional or remaining-space page breaks; `ListView`
  supports eager children, builders and separators.
- `Watermark`, `Footer`, `Directionality`, `InheritedWidget`, `DelayedWidget`,
  all five `GridPaper` presets, `Circle`, `Rectangle`, `Polygon`, `InkList` and
  path-data `Shape` complete the remaining visual/composition surface.
- `SquareAnnotation`, `CircleAnnotation`, `PolygonAnnotation`,
  `PolyLineAnnotation`, `InkAnnotation` and `Outline` emit native PDF
  annotation/navigation objects while retaining visible widget content.
- A review follow-up preserves valid two-point open polylines, removes their
  redundant first segment and validates stroke widths, annotation borders,
  grid scale/opacity/offsets and `NewPage.freeSpace` before PDF serialization.
- `examples/widgets-phase-5.7.mjs` is the retained three-page visual proof and
  exercises every widget added by this phase. The English-only
  `examples/production-pagination.mjs` is the production regression proof for
  `Inseparable`.
- `Signature` is not ported: it depends on encryption and digital signatures,
  which remain outside this project's scope.
- **Example gate:** none — all eight upstream examples already generated before
  this phase.

---

## Out of scope

- **Reading existing PDFs** — `pdf/document_parser.dart`.
- **Rasterizing** — `pdf/raster.dart` needs a PDF renderer.
- **Platform shims** — `pdf/io/*.dart` exist to abstract Dart VM vs. web; this
  port has one runtime target by construction.
- **Encryption and digital signatures** — need real crypto primitives, which the
  runtime contract rules out.
- **Full EXIF metadata** — image orientation is implemented; unrelated camera
  metadata is not part of PDF generation.

---

## Working agreement

Every change that moves a checkbox must, in the same commit:

1. Update [PORTING-STATUS.md](PORTING-STATUS.md) — the affected rows and the
   header counts.
2. Update this file — mark the phase, and move the **Next step** callout.
3. Run `npm run examples` and commit the refreshed
   `examples/generation-results.json`. If the phase was marked ⇒, the named
   example must now appear as `generated`; say so in the commit.
4. Pass `npm run verify`.
