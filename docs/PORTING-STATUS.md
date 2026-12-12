# Porting status

Coverage of `DavBfr/dart_pdf` (`pdf/lib/`) by this port.

**Last updated:** 2026-12-11
**Upstream reference:** historical `pdf/lib/` inventory — 136 Dart files, ~31,800 lines
**Latest audit:** 2026-12-11, upstream master still at `277b367`. Issues
[#2032](https://github.com/DavBfr/dart_pdf/issues/2032) and
[#2036](https://github.com/DavBfr/dart_pdf/issues/2036) concern Flutter printing.
PRs [#2033](https://github.com/DavBfr/dart_pdf/pull/2033) and
[#2038](https://github.com/DavBfr/dart_pdf/pull/2038) affect tables and attachments.
The December audit fixes merged in PR #16. The form-field follow-up merged in PR #17. Navigation and annotation fixes merged in PR #18. Compact and shared field fixes are on the review branch.
Image DPI fixes incorporate `e2e3974f32`, `94e93729fc` and `b9b34aebf9`.
**Ported:** 157 `.ts` files, 40,443 lines (TypeScript)

**Phase-6 status:** phases 6.1–6.8, 6.10 and 6.12 are merged (PRs #5–#12).
Phase 6.9 (directional geometry and RTL layout) is in 1.0.0; baseline
alignment was dropped because upstream has none. Phase 6.11 (PDF/A-2 and
PDF/A-3, levels B and U) is in 1.0.0; structural tests cover the feature set,
and its PDF/A-3B example passed veraPDF 1.30.4 during PR #15 review. See the
[sample validation record](../examples/benchmarks/pdfa-review-pr15.json);
production output still needs validation.

**1.0.0:** phases 7.0–7.7 fix the
defects found in the 2026-11-10 audit and pack three static tables. The rows
also cover the December audit and the form-field follow-up. Per-defect details are in
[ORIGINAL-ISSUES.md](../ORIGINAL-ISSUES.md) and the CHANGELOG.

**PR #15 review follow-up (merged in 1.0.0):** colour alpha
no longer leaks into images, patterns, direct shadings or reusable forms;
nested SVG tspans compose their opacity; `Text`/`RichText` and `Flex` margins
resolve directional sides during layout and painting. Seven regression tests
and the shared `review-pr15` browser/Node proof cover these corrections.

Legend: **done** · **partial** — usable but materially narrower than upstream ·
**stub** — placeholder with a known-wrong implementation · **—** — not started

> Update this file in the same change that moves any row. See
> [ARCHITECTURE.md §7](ARCHITECTURE.md#7-adding-a-subsystem).

---

## Example coverage

The ported upstream examples in `examples/` are the end-to-end measure of this
table. Run `npm run examples`; current state, from
`examples/generation-results.json`:

| Example | Status | Missing APIs | Unlocks at |
|---|---|---:|---|
| `hello-world` | ✅ generated (788 bytes) | 0 | — |
| `calendar` | ✅ generated (22,766 bytes) | 0 | 3.6 |
| `certificate` | ✅ generated (44,244 bytes) | 0 | 3.9 |
| `report` | ✅ generated (20,734 bytes) | 0 | 5.1 |
| `invoice` | ✅ generated (40,484 bytes) | 0 | 5.2 |
| `document` | ✅ generated (42,388 bytes) | 0 | 5.3 |
| `server` | ✅ generated (38,775 bytes) | 0 | 5.3 |
| `resume` | ✅ generated (61,126 bytes) | 0 | 5.5 |

**8 of 8**, with the missing-API total down from 124 to 0 — phase 1.4 cleared
`Font`, `TextStyle`, `ThemeData`, `PageTheme`, `Theme` and `DefaultTextStyle`
from every one of the seven, phase 2.7 cleared `SvgImage` from six, and phase
3.1 cleared `TableHelper` from four. Phase 3.3 then cleared the composition
primitives `Transform`, `Opacity`, `FittedBox`, `AspectRatio`, `FullPage`,
`Builder` and `LayoutBuilder` wherever they occurred. Phase 3.4 cleared
`Expanded`/`Flexible` from five examples, phase 3.5 cleared decoration, borders
and radii from six, phase 3.6 cleared stack/grid/partitions from four and made
the calendar generate, phase 3.7 cleared rich text from four, and phase 3.8
cleared all four content widgets from document. Phase 3.9 then supplied the
placeholders used by four examples and made certificate generate; phase 3.10
then removed `ClipOval` from resume; phase 4.3 then removed `Image` and
`MemoryImage` from resume. Phase 5.2 supplied `Barcode` and `BarcodeWidget`,
making invoice generate and advancing resume. Phase 5.3 supplied URL and named
destination links, making document and server generate and leaving resume with
only icons and progress. Phase 5.4 then supplied `Icon`, `IconData` and the
inherited icon theme, leaving only progress. Phase 5.5 supplied both progress
indicators and made resume generate; while exercising the complete example it
also fixed `MultiPage.pageTheme`, so the theme and background/foreground layers
now reach every physical page. See
[ROADMAP.md § Example gates](ROADMAP.md#example-gates) for which phase clears
each one.

---

## Entry points

| Upstream | Lines | Port | Status |
|---|---:|---|---|
| `pdf.dart` + `widgets.dart` | 114 | `src/index.ts` | partial — exports the implemented subset |
| `src/base/exceptions.dart` | 15 | `src/base/assert.ts` | partial — runtime guards, no exception types |

## `src/pdf/format/` — object syntax

| Upstream | Lines | Port | Status |
|---|---:|---|---|
| `format/num.dart` | 96 | `src/pdf/format/num.ts` | done — `PdfNum`, `PdfNumList`; 4-decimal precision vs. upstream's 5; never writes non-finite or exponent numbers (7.1) |
| `format/string.dart` | 204 | `src/pdf/format/string.ts` | done — `PdfString`, WinAnsi literals, UTF-16BE text strings, UTC PDF dates and hex strings for CIDs; text-string literals only for PDFDocEncoding-safe text, UTF-16BE otherwise (7.1), including byte-order marker prefixes (December review) |
| `format/stream.dart` | 83 | `src/pdf/format/stream.ts` | done — public growable `PdfStream`, overridable output destinations, bounded patches and used-byte stream copies |
| `format/base.dart` | 50 | `src/pdf/format/base.ts` | done — `PdfDataType`; `output(stream)` only, no settings or indent |
| `format/object_base.dart` | 118 | `src/pdf/format/object_base.ts` | partial — `PdfObjectBase`, `ref()`, `prepare()`, `PdfSettings.compress`; no encrypt callback, no version selector |
| `format/dict.dart` | 135 | `src/pdf/format/dict.ts` | partial — `PdfDict`, insertion-ordered, recursive `merge`; no type parameter |
| `format/array.dart` | 126 | `src/pdf/format/array.ts` | partial — `PdfArray`, `fromNum`, `fromObjects`; `fromColor` for RGB/gray/CMYK and stable `uniq` |
| `format/dict_stream.dart` | 98 | `src/pdf/format/dict_stream.ts` | partial — repeatable `PdfDictStream` output with derived `/Length`, `/FlateDecode` kept only when smaller; an end-of-line before every `endstream` under PDF/A (6.11); no Ascii85, no encryption |
| `format/name.dart` | 63 | `src/pdf/format/name.ts` | done — escapes delimiters including parentheses, braces and percent; escapes UTF-8 bytes (7.1) |
| `format/indirect.dart` | 44 | `src/pdf/format/indirect.ts` | done — `PdfIndirect` |
| `format/bool.dart`, `null_value.dart` | 78 | `src/pdf/format/bool.ts`, `null_value.ts` | done |
| `format/xref.dart` | 406 | `src/pdf/format/xref.ts` | partial — classic xref table; the trailer `/ID` is written under PDF/A only (6.11); no xref streams, no incremental update |
| `format/ascii85.dart` | 91 | — | — binary streams are written raw, which is legal and smaller |
| `format/diagnostic.dart` | 66 | `src/pdf/diagnostics.ts` | partial — a caller-installed warning sink, falling back to an optional host console; upstream's verbose in-file comments are not reproduced |
| *(no upstream file — upstream takes a `DeflateCallback`)* | — | `src/pdf/format/deflate.ts` | done — RFC 1951/1950 encoder: LZ77 over a 32 KiB window, dynamic Huffman, stored fallback |

## `src/pdf/` — document and graphics

| Upstream | Lines | Port | Status |
|---|---:|---|---|
| `page_format.dart` | 171 | `src/pdf/page_format.ts` | partial — all upstream paper presets and margins; public `PageUnit` including `dp`; `PdfPageFormat` value class, units, orientation, copy/margin/dimension/equality helpers |
| `color.dart` | 725 | `src/pdf/color.ts` | done — `PdfColor`, gray/CMYK/HSV/HSL values, RYB conversion, factories, harmony/shade/luminance helpers; `equals` replaces Dart equality; corrected achromatic/CMYK conversions; `isLight`/`isDark` corrected (7.5) |
| `colors.dart` | 406 | `src/pdf/colors.ts` | done — complete named Material palette, aliases, primaries/accents and deterministic `getColor`; values packed into one string (7.0) |
| `graphics.dart` | 1415 | `src/pdf/graphics.ts`, `src/svg/path.ts` | partial — full path API (`m`/`l`/`c`/`h`/`re`, ellipses, rounded rects, elliptical arcs), SVG path drawing, fill rules, clipping, CTM, cap/join/miter/dash, RGB/DeviceGray/CMYK solid colors, `gs`, image XObjects, shading-pattern paint and direct `sh` shadings; colour alpha painted through `/ExtGState` with the `colorAlpha` opt-out, multiplied opacity, exact and rotated `bezierArc` (7.5); colour alpha isolated from images, patterns, shadings and forms (PR #15 review) |
| `graphic_state.dart` | 194 | `src/pdf/graphic_state.ts`, `src/pdf/soft_mask.ts` | partial — `/ca`, `/CA`, `/BM`, deduplicated per page, and luminosity `/SMask` form groups; no `PdfGraphicStates` document object or `/TR` |
| *(no upstream file — `vector_math`)* | — | `src/pdf/matrix.ts` | done — the 2×3 affine `cm` operand, composition, inversion and the y-down conjugation |
| `document.dart` | 289 | `src/pdf/document.ts` | partial — synchronous `save`/`write`, `PdfDocument` object registry carrying `PdfSettings` (compression/simple TrueType selection); one font/image/soft-mask form object per distinct resource, created on first use; `colorAlpha` setting and widgets sharing a field name grouped under one parent field (7.1, 7.5), with type and value checks before page registration; `pdfa` setting: XMP, output intent, attachments, early checks and a 16-byte content-derived `/ID` instead of upstream's random one (6.11) |
| `point.dart`, `rect.dart` | 159 | `src/pdf/rect.ts` | done — `PdfPoint`, `PdfRect` as interfaces plus factory objects |
| `options.dart` | 8 | — | — |
| `document_parser.dart` | 40 | — | — reading existing PDFs is out of scope |
| `exif.dart` | 785 | `src/pdf/image/jpeg.ts` | partial — SOF0/SOF1/SOF2 dimensions/components, Adobe CMYK transform and TIFF/EXIF orientation; unrelated EXIF metadata remains out of scope; CMYK inverted exactly when an Adobe marker is present (7.5) |
| `raster.dart` | 132 | — | — needs a rasterizer; out of scope |
| `io/*.dart` | 130 | — | n/a — platform shims the port does not need |

## `src/pdf/obj/` — indirect objects

Upstream models each indirect object as a `PdfObject` subclass. **Phase 0.2
reintroduced that hierarchy**, which is what the rest of this section was waiting
on: an object registers itself with the document, hands out references through
`ref()`, and resolves cross-object entries in `prepare()`.

| Upstream | Lines | Port | Status |
|---|---:|---|---|
| `obj/object.dart`, `object_dict.dart` | 93 | `src/pdf/obj/object.ts` | done — `PdfObject`, `PdfObjectDict` |
| `obj/object_stream.dart` | 51 | `src/pdf/obj/object_stream.ts` | partial — per-stream `compress` flag honouring the document setting; no Ascii85 flag |
| `obj/catalog.dart` | 178 | `src/pdf/obj/catalog.ts` | partial — pages, names (destinations and PDF/A-3 `/EmbeddedFiles`), outlines, XML metadata, page labels, `/AcroForm`, PDF/A `/OutputIntents` and `/AF` (6.11); no signature `/Perms` or `/DSS` |
| `obj/page_list.dart` | 46 | `src/pdf/obj/page_list.ts` | done — flat page tree |
| `obj/page.dart` | 164 | `src/pdf/obj/page.ts` | partial — `/Resources` inherited from `PdfGraphicStream`, empty resource dictionary for pages without resources (December review), link, geometric and form `/Annots`; no `/Rotate` |
| `obj/info.dart` | 69 | `src/pdf/obj/info.ts` | done — title, author, subject, keywords, creator, upstream-style producer attribution and UTC `/CreationDate`; caller `creationDate`, and `/ModDate` under PDF/A (6.11) |
| `obj/array.dart` | 30 | — | — |
| `obj/type1_font.dart`, `font.dart` | 397 | `src/pdf/font/font.ts`, `src/pdf/font/type1_fonts.ts` | partial — `PdfFont` seam and all 14 standard Type1 fonts; `resourceDict(registry)` returns a `PdfDict` and may create the objects it references; WinAnsi-aware `isRuneSupported` (7.2) |
| `obj/font_descriptor.dart` | 139 | `src/pdf/obj/font_descriptor.ts` | partial — bbox, flags, ascent/descent, `/FontFile2` and `/FontFile3`; `/ItalicAngle`, `/CapHeight` and `/StemV` are upstream's constants |
| `obj/ttffont.dart`, `unicode_cmap.dart` | 278 | `src/pdf/obj/ttf_font.ts`, `src/pdf/obj/unicode_cmap.ts` | partial — Type0/CIDFontType2, `/Identity-H`, `/ToUnicode`, Arabic isolated-form aliases and zero-advance diacritics; explicit full-program WinAnsi `/TrueType`, CFF1 `/OpenType`/`CIDFontType0` with charset/ROS mapping; CFF ink bounds approximate; ToUnicode always UTF-16BE in sections of at most 100 (7.2); the CFF encoding CMap's `/Type`, `/CMapName` and `/CIDSystemInfo` under PDF/A (6.11) |
| `obj/graphic_stream.dart` | 156 | `src/pdf/obj/graphic_stream.ts` | partial — `/Font`, `/XObject`, `/ExtGState`, `/Pattern` and `/Shading` resources (inline dictionaries, per page); base class rather than a mixin and no deprecated `/ProcSet` |
| `obj/xobject.dart`, `formxobject.dart`, `formxobject_extensions.dart` | 206 | `src/pdf/obj/xobject.ts`, `src/pdf/document.ts`, `src/pdf/soft_mask.ts`, `src/pdf/obj/formxobject.ts` | partial — public reusable/nested `PdfFormXObject` snapshots with resource deduplication, appearance resources and luminosity-mask transparency groups; adapted paint API instead of mutable upstream objects |
| `obj/image.dart`, `smask.dart` | 347 | `src/pdf/obj/image.ts`, `src/pdf/image/png.ts`, `src/pdf/image/jpeg.ts`, `src/pdf/image/jpeg_decoder.ts`, `src/pdf/image/jpeg_encoder.ts` | partial — typed PNG/JPEG decoding and quality-90 JPEG encoding; original JPEG bytes preserved unless genuinely reduced, lazy RGB JPEG writers, CMYK conversion, EXIF orientation, separate alpha channels and image `/SMask` |
| `obj/shading.dart`, `pattern.dart`, `function.dart` | 349 | `src/pdf/obj/shading.ts`, `pattern.ts`, `function.ts` | partial — axial/radial DeviceRGB shadings, type-2 interpolation and type-3 stitching, direct shading-pattern dictionaries; no sampled streams or tiling patterns |
| `obj/names.dart`, `outline.dart` | 296 | `src/pdf/obj/names.ts`, `outline.ts` | done — sorted named destinations and hierarchical outline tree with title, style, colour, siblings and closed descendants; unique byte-ordered destinations and immediate-children `/Count` (7.1), including outlines with skipped levels |
| `obj/annotation.dart`, `border.dart` | 1070 | `src/pdf/obj/annotation.ts`, `border.ts` | partial — ASCII URI actions with UTF-8 percent escapes, text notes, geometric annotations and form fields with transformed `/AP` streams; all five custom border styles and dash arrays; explicit empty text and choice values and password-safe serialization (form review); under PDF/A, a normal-only `/AP` on every non-link annotation (6.11); signatures remain excluded |
| `obj/metadata.dart`, `page_label.dart` | 248 | `src/pdf/obj/metadata.ts`, `page_label.ts` | done — caller-supplied UTF-8 XMP, or the generated PDF/A packet (6.11), and all five page-label styles; page-0 label default (7.1) |
| `obj/encryption.dart`, `signature.dart` | 151 | — | — |
| `obj/pdfa/pdfa_color_profile.dart` | 46 | `src/pdf/obj/pdfa/pdfa_color_profile.ts` | done — ICC `/DestOutputProfile` with `/N` from the header (upstream: always 3), header and tag-table validation, `/GTS_PDFA1` output intent naming the caller's condition (6.11) |
| `obj/pdfa/pdfa_rdf.dart`, `pdfa_date_format.dart` | 86 | `src/pdf/obj/pdfa/pdfa_rdf.ts`, `pdfa_date_format.ts` | done — the XMP packet as a string; escaped values and omitted unset fields (#1980); port `part`, `conformance` and `modificationDate`; UTC dates (6.11) |
| `obj/pdfa/pdfa_facturx_rdf.dart` | 64 | `src/pdf/obj/pdfa/pdfa_facturx_rdf.ts` | done — Factur-X properties and their PDF/A extension schema, values escaped (6.11) |
| `obj/pdfa/pdfa_attached_files.dart` | 146 | `src/pdf/obj/pdfa/pdfa_attached_files.ts` | done — embedded files with byte `/Params /Size`, a sorted and escaped name tree, caller-ordered `/AF` (#1980), MIME `/Subtype`, `/AFRelationship`, `/Desc` and UTC `/ModDate`; string or byte payloads (6.11), shared `/EF` references for `/F` and `/UF` (December review) |

## `src/pdf/font/` — font subsystem

| Upstream | Lines | Port | Status |
|---|---:|---|---|
| `font/font_metrics.dart` | 184 | `src/pdf/font/font_metrics.ts` | done — bounding box, bearings, ascent/descent and advance width |
| `font/type1_fonts.dart` | 304 | `src/pdf/font/type1_fonts.ts` | done — complete AFM widths for the 14 standard fonts; widths packed into strings (7.0) |
| `font/ttf_parser.dart` | 693 | `src/pdf/font/ttf_parser.ts` | done — tables, `cmap` 0/4/6/12, Arabic isolated-form aliases, `loca`/`glyf`, composite glyphs, CFF1 hmtx advances, charset/ROS metadata via `src/pdf/font/cff.ts`, and format-17 `CBLC`/`CBDT` PNG bitmaps; ranked cmap subtables, symbol low-byte aliases, glyph 0 not coverage, clamped glyphs, malformed subtables skipped (7.2) |
| `font/ttf_writer.dart` | 399 | `src/pdf/font/ttf_writer.ts` | partial — TrueType glyph subset, rebuilt `loca`/`glyf`/`hmtx`/`cmap`, recomputed checksums and stable CID-to-glyph identity; CFF1 bypasses subsetting and embeds the full OpenType program; CFF2 and raw Type1 programs are unsupported; keeps `cvt `/`fpgm`/`prep`/`gasp` and writes spec sfnt search fields (7.2) |
| `font/bidi_utils.dart`, `arabic.dart` | 502 | `src/pdf/font/bidi_utils.ts`, `arabic.ts`, `unicode_bidi.ts` | done — Arabic contextual forms/ligatures and full UAX #9 reordering/mirroring with generated Unicode tables; lines are broken in logical order and reordered per line by UAX #9 (7.3) |

## `src/svg/` — SVG subsystem

The `d` grammar landed in phase 2.2. The corpus is the SVG already in
`examples/assets/` — eleven `.svg` files plus the inline markup in
`server-assets.json`, for twelve SVG documents; every `d` attribute in it parses.

Upstream's own `svg/path.dart` holds only the *shapes* — a `<rect>` written out
as a `d` string, and so on — and delegates the grammar to the `path_parsing`
package. The port has no runtime dependencies, so `src/svg/path.ts` carries
both the grammar and the shape factories landed in phase 2.5.

| Upstream | Lines | Port / status |
|---|---:|---|
| `svg/parser.dart` | 219 | `src/svg/parser.ts` — done: `SvgNumeric` and units, attribute helpers, `SvgParser` with intrinsic size, viewBox, colour filter and `findById`; percentages resolved against the viewport, malformed numbers treated as absent (7.4, 7.7) |
| `svg/path.dart` | 320 | `src/svg/path.ts` — done: full `d` grammar, `drawShape`, tight bounding boxes, basic shape factories and fill/stroke paint |
| `svg/painter.dart`, `operation.dart` | 251 | `src/svg/painter.ts`, `operation.ts` — partial: scoped transforms, clipping, opacity/blend states, visibility, text, raster-image and mask dispatch; style `display`/`visibility`, clip and mask in the element's user space, reference cycles skipped (7.4) |
| `svg/transform.dart` | 124 | `src/svg/transform.ts` — done: `matrix translate scale rotate skewX skewY`, composed left to right; invalid functions skipped (7.4) |
| `svg/group.dart`, `use.dart`, `symbol.dart` | 287 | `src/svg/group.ts`, `use.ts` — done: inherited groups, local or namespaced references, nested `<svg>`/`<symbol>` viewports, `<use>` sizing and `preserveAspectRatio` (7.4); `symbol.ts` merged into `group.ts` |
| `svg/brush.dart`, `color.dart`, `colors.dart` | 609 | `src/svg/brush.ts`, `color.ts`, `colors.ts` — partial: complete named table, functional/hex colours, `currentColor`, inherited solid and gradient paint, stroke state; colour alpha folded into opacity, `transparent`, `url()` fallbacks (7.4) |
| `svg/clip_path.dart`, `mask_path.dart` | 148 | `src/svg/clip_path.ts`, `mask_path.ts` — done: `clipPath`, `clip-rule`, user-space/object-bounding-box units, nested scopes and luminosity soft-mask forms; masks applied after the element transform (7.4) |
| `svg/gradient.dart` | 436 | `src/svg/gradient.ts` — done: linear/radial gradients, stops, transforms, units, inherited references, per-stop luminosity masks and bounded repeat/reflect ramps; `href` cycles treated as unresolved, `currentColor` stops (7.4, 7.7) |
| `svg/text.dart` | 221 | `src/svg/text.ts` — partial: positions, anchors, tspans, standard/custom fonts, fill/stroke and clipping; runs in document order on one pen, white-space collapsing, chunk anchors by advance (7.4); nested tspan opacity composes once with outer text/group and fill/stroke opacity (PR #15 review) |
| `svg/image.dart` | 150 | `src/svg/image.ts` — done: host-free base64 data URLs for PNG and JPEG; undecodable payloads skipped (7.4) |
| *(no upstream file — the `xml` package)* | — | `src/svg/xml.ts` — done: elements, attributes, text, CDATA, comments, entities, namespaces; no DTD subset, no validation |

## `src/widgets/` — layout tree

| Upstream | Lines | Port | Status |
|---|---:|---|---|
| `widgets/widget.dart` | 444 | `src/widgets/widget.ts` | done — pure layout protocol, spanning `StatelessWidget`, immutable continuation state, `Inherited`/`InheritedWidget`, `DelayedWidget` and `Inseparable` |
| `widgets/geometry.dart` | 1018 | `src/widgets/geometry.ts` | partial — `BoxConstraints` with factories/transforms and unchanged-enforce reuse, `EdgeInsets`, `Alignment`, `inscribe`; `EdgeInsetsDirectional`, `AlignmentDirectional`, `resolveInsets`/`resolveAlignment` (6.9) |
| `widgets/text.dart`, `text_style.dart` | 1846 | `src/widgets/text.ts`, `src/widgets/text_style.ts`, `src/widgets/directionality.ts` | partial — `InlineSpan`, `TextSpan`, `WidgetSpan`, `RichText`, scoped `Directionality`, font-metric line boxes, inherited per-run styles, annotations and fallback fonts, CBLC/CBDT colour emoji, wrapping, custom `LineSplitter`, printable ASCII single-word fast path, caller-supplied hyphenation, immutable page continuation, UAX #9 RTL/Arabic shaping, justification, backgrounds and combined decorations; logical-order breaking with per-line bidi, ignorable characters, soft hyphen and ZWSP breaks, no-break spaces, letter spacing per glyph (7.3); directional margins through wrapping and pagination (PR #15 review) |
| `widgets/flex.dart` | 727 | `src/widgets/flex.ts` | partial — full `Flex`/`Row`/`Column` allocation and vertical continuation without child sublist copies, all main/cross alignments, `mainAxisSize`, vertical direction, `Expanded`, `Flexible`, proportional `Spacer`, eager/builder/separated `ListView`, plus `gap`/weighted-row extensions; both axes follow the ambient text direction (6.9); directional margins resolved per layout (PR #15 review); no baseline alignment, as upstream |
| `widgets/container.dart`, `decoration.dart`, `box_border.dart` | 881 | `src/widgets/container.ts`, `decoration.ts`, `box_border.ts` | partial — spanning `Container`, `DecoratedBox`, background/foreground `BoxDecoration`, DPI-aware fitted/clipped decoration images, per-side/dashed borders, axial/radial gradients and vector shadows; upstream `color` option (7.7); translucent gradient stops through a luminosity soft mask (1.0.0); directional margin, padding, alignment and gradients (6.9) |
| `widgets/page.dart`, `page_theme.dart` | 395 | `src/widgets/page.ts`, `src/widgets/page_theme.ts` | partial — `PageTheme` with theme, margins, orientation, background and foreground, margin clipping, content-fitted infinite dimensions; **one document may mix orientations and paper sizes**, per section; `textDirection` and directional margins (6.9) |
| `widgets/multi_page.dart` | 678 | `src/widgets/multi_page.ts` | partial — global page totals, post-processed header/footer, `NewPage` with validated remaining-space thresholds, atomic page breaks, intrinsic-first spanning children, `maxPages`, per-section `orientation`, finite-paper validation and clipping across all fragments/layers; `crossAxisAlignment` (6.9); last fragment laid out unbounded (7.7) |
| `widgets/document.dart` | 153 | `src/widgets/document.ts` | partial — synchronous `save()`/`write(output)`, metadata/XMP, page labels, theme and per-document font cache; loading is out of scope; `colorAlpha`; TOC replay until page numbers settle (7.1, 7.5); `creationDate` and the validated `pdfa` option (6.11) |
| `widgets/shape.dart`, `svg.dart` | 400 | `src/widgets/shape.ts`, `src/widgets/svg.ts` | partial — `Circle`, `Rectangle`, two-point open `Polygon`/polyline, `InkList`, validated stroke widths and imperative `Vector`; public `SvgImage` with all `BoxFit` modes, alignment, clipping, colour filter, custom font lookup, text and embedded raster content |
| `widgets/basic.dart` | 1090 | `src/widgets/basic.ts` | done — all upstream public classes, including tight `SizedBox`, `ConstrainedBox`, minimum-preserving `LimitedBox` and aligned `OverflowBox`; dividers paint the equivalent rule directly; `Transform.rotateBox` against rotated constraints (7.6) |
| `widgets/table.dart`, `table_helper.dart` | 834 | `src/widgets/table.ts`, `table_helper.ts` | partial — fixed/flex/intrinsic/fraction tracks, alignment, decorations, borders, `TableHelper`, page spanning and repeatable headers; linear MultiPage pagination, min-content column floors, unbounded intrinsic columns (7.6, 7.7); RTL columns and `textDirection` (6.9), helper direction overrides and alignment of narrow widgets (December review) |
| `widgets/theme.dart`, `font.dart` | 461 | `src/widgets/theme.ts`, `src/widgets/font.ts` | partial — `Font`, `ThemeData`, `Theme`, `DefaultTextStyle.merge` and `iconTheme` |
| `widgets/image.dart`, `image_provider.dart` | 423 | `src/widgets/image.ts`, `src/widgets/image_provider.ts` | partial — `Image`, SVG path-data `Shape`, all seven `BoxFit` modes, alignment, lazy PNG/JPEG decode, DPI downsampling without upscaling, rotated-axis conversion, quality-90 JPEG re-encoding without source EXIF, `ImageProvider`, `ImageProxy`, `MemoryImage`, `RawImage`; bytes are caller-supplied |
| `widgets/border_radius.dart` | 466 | `src/widgets/border_radius.ts` | done — physical/directional circular or elliptical radii, with oversized radii scaled to a valid path |
| `widgets/stack.dart`, `wrap.dart`, `grid_view.dart`, `partitions.dart` | 1376 | `src/widgets/stack.ts`, `wrap.ts`, `grid_view.ts`, `partitions.ts` | done — positioned overlays/clipping, multi-run wrap, fixed-track grid and parallel partitions; immutable continuation for wrap/grid/partitions; `PositionedDirectional`, RTL wrap and grid (6.9); `expand` tightens bounded axes only (7.6) |
| `widgets/clip.dart` | 134 | `src/widgets/clip.ts` | done — rectangular, scaled rounded-rectangle and elliptical clip scopes over immutable child layout |
| `widgets/chart/*.dart` | 1989 | `src/widgets/chart/*.ts` | partial — complete chart rendering through `Chart`, `CartesianGrid`, `PieGrid`, `RadialGrid`, `FixedAxis`, `ChartLegend`, `PointDataSet`, `BarDataSet`, `LineDataSet` and `PieDataSet`, including caller-supplied pie legend widgets and full-circle rounding tolerance; the upstream `ChartValue` base and deprecated `LineChartValue` alias are public; vertical axis reserves label height (7.6) |
| `widgets/annotations.dart`, `forms.dart` | 1244 | `src/widgets/annotations.ts`, `forms.ts` | partial — links, text notes, `Outline`, all five geometric annotation widgets with validated border widths, stroke-aware bounds for polygon, polyline and ink annotations, plus `ChoiceField`, `Checkbox`, `FlatButton` and `TextField`; aligned and editable initial text, font-metric fitting in compact fields, single-line and multiline layout, and empty saved password fields (form review); `Signature` is intentionally out of scope with digital signatures |
| `widgets/barcode.dart` | 298 | `src/widgets/barcode.ts` | done — `Barcode`, `BarcodeWidget`; symbol operations are immutable layout data. The shared decoder preserves valid text after malformed UTF-8 and Code 128 rejects overlong letters (December review) |
| `widgets/content.dart` | 360 | `src/widgets/content.ts` | done — `Header`, `Paragraph`, `Bullet`, `Watermark`, `Footer`, clickable `TableOfContent`, named destinations and conditional two-pass TOC; bookmarks follow transformed headings, and `Header` does not split across pages (7.1) |
| `widgets/placeholders.dart` | 187 | `src/widgets/placeholders.ts` | done — `Placeholder`, vector `PdfLogo`, SVG `FlutterLogo`, deterministic `LoremText` and stable `Lorem` widget |
| `widgets/icon.dart` | 146 | `src/widgets/icon.ts` | done — `Icon`, `IconData`, `IconThemeData`, themed size/color/opacity and RTL mirroring over a caller-supplied font |
| `widgets/progress.dart` | 202 | `src/widgets/progress.ts` | done — `CircularProgressIndicator`, `LinearProgressIndicator`, clamped values, defaults and custom colours/thickness; `fallbackWidth`/`fallbackHeight` on unbounded axes (7.6) |
| `widgets/grid_paper.dart` | 338 | `src/widgets/grid_paper.ts` | done — configurable grid with validated scale, opacity and offsets, plus millimeter, Seyes, college-ruled, quad and engineering presets |

---

## Summary

| Subsystem | Upstream lines | State |
|---|---:|---|
| Object syntax / serialization | ~1,700 | self-serializing values and RFC 1951/1950 stream compression; no Ascii85, encryption or xref streams |
| Graphics | ~1,600 | paths, transforms, clipping, graphic/soft-mask states, shading patterns, direct `sh` resources and raster image XObjects done |
| Indirect objects | ~4,300 | object model in place; catalog, pages, info, compressed content, resources, form masks, embedded fonts and PDF/A output intents, XMP and attachments |
| Fonts | ~2,100 | Type1 AFM metrics and embedded TrueType: parse, subset, Type0/Identity-H, `/ToUnicode`, CBLC/CBDT colour emoji fallback, Arabic shaping and UAX #9 bidi; simple WinAnsi TrueType and full-program CFF1 embedding; no CFF2/raw Type1 support |
| SVG | ~2,800 | public widget, paths, XML, transforms, units, shapes, groups, references, clipping, luminosity masks, gradients, text and embedded raster content |
| Widgets | ~14,000 | the remaining public widget constructors through phase 5.7, plus tables, rich styles, content and themes |

**Roadmap phases 0 through 5.7 are complete.** The WinAnsi ceiling is gone: a
TrueType font is parsed, subset to the glyphs a document used, embedded as a
Type0/CIDFontType2 composite with `/Identity-H`, and selected through `Font`,
`TextStyle` and `ThemeData`. Text outside Latin-1 is no longer replaced with `?`
— it is drawn from the embedded font and stays searchable through the
`/ToUnicode` CMap. The public SVG pipeline now reaches PDF shading patterns.

**Phase 5.7 is complete.** The remaining retained widgets now cover atomic
pagination, list composition, inherited/delayed builds, directionality, vector
shapes, grid paper, watermarks, footers, outlines and geometric annotations.
`Signature` remains intentionally excluded with encryption and digital
signatures. All eight upstream examples still generate with zero missing APIs.
See [ROADMAP.md](ROADMAP.md).

## Post-roadmap image parity (phase 6.1)

DPI now keeps original resources for zero/subpixel targets and targets at or
above source resolution. Reduction still works after the original has been
cached. Orientation is retained on the resource; displayed width is converted
to the unrotated pixel axis before resizing. PNG/Raw reductions retain alpha.

Reduced JPEGs use baseline 4:4:4 encoding at quality 90, matching upstream's
default encoder path. This is lossy and does not guarantee a smaller file for
every tiny input. Original JPEG bytes are preserved when no reduction occurs.
Source EXIF is omitted only on re-encoding; pass-through bytes are untouched.
The synchronous encoder is translated from the MIT-licensed Dart `image`
encoder at `82ae9fc9053a9d9d899a3a353908e4cce3b925f1`; see NOTICE.

Validation includes baseline/progressive/gray/CMYK inputs, all eight
orientations, PNG alpha, DCT serialization, cache reuse, and a 2048x2048
encoder probe under a 64 MB JS heap. A real CMYK fixture also exposed and
closed an out-of-scope helper reference in the existing decoder.

The three-page `examples/image-dpi-phase-6.1.mjs` visual proof is available in
`examples/Browser.html` as **Image DPI & JPEG** and through
`npm run phase-examples` as `examples/out/image-dpi-phase-6.1.pdf`. It compares
original and reduced JPEGs, all orientations, and PNG transparency. Tests
verify page count, image dimensions, DCT encoding, alpha masks and wiring to
both runners. This is an additional phase proof; the upstream gate stays 8/8.

## Post-roadmap chart parity (phase 6.2)

The full-circle predicate incorporates upstream `80daf820cd72d57f8b367cd8e5dab2c70d2fefa6`,
allowing 1e-12 radians of accumulated rounding. A one-category value of 75 now
has the same pie/donut paths and legend layout as an exact full turn; genuine
partial slices keep their offsets. `pie-full-circle-phase-6.2.mjs` is the
focused visual proof in the browser gallery and Node phase runner.
