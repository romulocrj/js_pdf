# Architecture

How the port is organized, what it guarantees at runtime, and where it
deliberately diverges from `dart_pdf`.

Companion documents: [PORTING-STATUS.md](PORTING-STATUS.md) (what exists today)
and [ROADMAP.md](ROADMAP.md) (what comes next).

---

## 1. Runtime contract

Everything under `src/` must run on a bare ECMAScript engine. Concretely, the
only globals it may touch are:

`Object` `Array` `String` `Number` `Boolean` `BigInt` `Math` `RegExp` `Map`
`Set` `Uint8Array` `DataView` `ArrayBuffer` `Error` `TypeError` `RangeError`
`JSON` `parseInt` `parseFloat` `Infinity`

Typed numeric workspaces (`Int32Array`, `Uint16Array`, `Float32Array` and
`Float64Array`) are also used by the image/font codecs; binary boundaries
remain `Uint8Array`.

Forbidden anywhere in `src/`, without exception:

| Category | Examples |
|---|---|
| Node | `require`, `node:*` imports, `process`, `Buffer`, `__dirname` |
| Browser | `window`, `document`, `Canvas`, `Image`, `Blob`, `FileReader` |
| Both | `fetch`, `XMLHttpRequest`, `setTimeout`, `setInterval`, `queueMicrotask` |
| Encoding | `TextEncoder`, `TextDecoder` — byte conversion is done by hand |

**The compiler enforces this.** `tsconfig.json` sets `"lib": ["ES2020"]` and
`"types": []` — no DOM, no `@types/node`. Every name in that table is an
unresolved identifier inside `src/`, so a violation is a type error rather than
a lint finding. Do not add `"DOM"` to `lib` or `"node"` to `types`.

Two checks cover what the type system cannot:
`tools/check-source.mjs` catches forbidden names in *comments* (they would
survive into the bundle) and asynchrony, and `test/dist.test.mjs` re-greps the
built artifacts. Build tooling, tests and the example *runner* are exempt; they
are Node programs by design.

**Everything is synchronous.** Upstream `Document.save()` returns a
`Future<Uint8List>` because it may await image decode and font load. This port
returns a `Uint8Array` directly. A ClearScript host has no event loop to pump, so
introducing a promise anywhere in the pipeline would break the primary target.
`async`, `await` and `Promise` are rejected in `src/` by the source gate. Any
future subsystem that would want async I/O (loading a TTF, decoding a PNG) takes
bytes the caller already has instead.

## 1b. Language

`src/` is TypeScript, compiled by `tsc` and bundled by rollup. The settings that
matter:

| Setting | Why |
|---|---|
| `lib: ["ES2020"]`, `types: []` | the runtime contract, as a compiler setting (above) |
| `strict`, `noUncheckedIndexedAccess` | indexing returns `T \| undefined`; the byte-level font work ahead is exactly where this pays |
| `erasableSyntaxOnly`, `verbatimModuleSyntax` | no `enum`, no `namespace`, no parameter properties — so Node can run `src/*.ts` directly by stripping types |
| `allowImportingTsExtensions` + `rewriteRelativeImportExtensions` | relative imports are written `./color.ts` and rewritten to `.js` on emit |
| `noImplicitOverride` | every `override` on a widget method is explicit |

Relative imports carry the **`.ts`** extension. That is what lets `node --test`
import `../src/index.ts` and run the real sources with no build step; tsc
rewrites the specifiers when it emits. The source gate enforces it.

Why TypeScript at all, for a port: dart_pdf is statically typed, so translating
typed→typed keeps information that translating typed→untyped throws away and
forces you to re-derive from the Dart on every read.

## 2. Layer map

The main PDF stack has three layers, bottom to top. Barcode generation is a
side subsystem consumed by widgets; it depends only on `base/`.

```
  ┌────────────────────────────────────────────────────────────┐
  │  src/index.ts            public API, createPdf()           │
  ├────────────────────────────────────────────────────────────┤
  │  src/widgets/            layout tree: measure, then paint  │
  │    widget · geometry · text · text_style · theme · font    │
  │    flex · stack · wrap · grid · container · decoration     │
  │    page · page_theme · multi_page · document               │
  ├────────────────────────────────────────────────────────────┤
  │  src/barcode/           host-free symbol generators        │
  │    1D · PDF417 · independent QR encoder                    │
  ├────────────────────────────────────────────────────────────┤
  │  src/pdf/                PDF model: operators and objects  │
  │    graphics · document · color · page_format               │
  │    format/… · font/… · obj/…                               │
  ├────────────────────────────────────────────────────────────┤
  │  src/base/               port-level primitives             │
  └────────────────────────────────────────────────────────────┘
```

Except for `src/barcode/`, directory names mirror `dart_pdf`'s own
`pdf/lib/src/` tree so an upstream path maps to a port path by inspection.
`src/barcode/` mirrors the Apache-licensed `dart_barcode` package that
`widgets/barcode.dart` delegates to. Every file header names the Dart sources
it derives from; when one `.ts` merges several `.dart` files, all of them are
listed.

### `src/base/`

Runtime guards that Dart expresses in its type system (`assert`, sound null
safety) and that JavaScript has to check by hand.

### `src/barcode/` — symbol generation

The one- and two-dimensional generators produce rendering-neutral rectangles
and text zones. `BarcodeWidget` measures those operations once and carries them
to paint in immutable layout data. The QR adapter matches `dart_barcode`, but
its byte-mode versions 1–40 encoder is original js_pdf code; the separately
licensed Dart `qr` implementation is neither ported nor distributed.

### `src/pdf/` — the PDF model

- **`format/num.ts`** — number serialization for content-stream operators: no
  exponent form, no trailing zeros, no negative zero.
- **`format/string.ts`** — WinAnsi (CP1252) literals where representable,
  UTF-16BE text strings otherwise, and the hex strings an embedded font's CIDs
  are written as.
- **`format/stream.ts`** — geometrically growing typed byte storage used by
  object serialization and content canvases, with no host encoding API. Public
  destinations subclass `PdfStream` and receive byte/string writes synchronously.
- **`color.ts` / `colors.ts`** — RGB, gray, CMYK, HSV and HSL values,
  conversions and the named Material palette. Solid painting preserves device
  components (`rg`/`RG`, `g`/`G`, `k`/`K`); legacy strings/tuples stay RGB.
  `normalizePaintColor` retains values, while `normalizeColor` explicitly
  converts to RGB for gradients, SVG filters, luminance and outline metadata.
  Form and geometric annotation arrays use `PdfArray.fromColor`. Colour alpha
  is painted through constant-alpha `/ExtGState` entries that `PdfGraphics`
  tracks per saved state and multiplies by the inherited opacity; the
  `colorAlpha` setting turns it off. Patterns select the enclosing opacity;
  images, direct shadings and reusable forms scope that selection so a prior
  solid colour's alpha cannot hide them or change their caller's paint state.
- **`page_format.ts`** — upstream paper presets, margins and public physical-unit constants in PDF points.
- **`font/font_metrics.ts`** — glyph and string bounding metrics, including
  ascent, descent, bearings and advance width.
- **`font/font.ts` / `font/type1_fonts.ts`** — the common font seam and AFM
  widths for all 14 standard Type1 fonts. A document may use any number.
- **`font/ttf_parser.ts` / `font/ttf_writer.ts`** — read a TrueType file, and
  write one back holding only the glyphs a document used.
- **`obj/ttf_font.ts`, `unicode_cmap.ts`, `font_descriptor.ts`** — the embedded
  form of that subset: a Type0/CIDFontType2 composite with `/Identity-H` and a
  `/ToUnicode` CMap.
- **`obj/graphic_stream.ts`** — the `/Resources` dictionary: `/Font`,
  `/XObject`, `/ExtGState` and `/Pattern` registered per page.
- **`obj/page.ts`, `page_list.ts`, `catalog.ts`, `info.ts`, `object.ts`,
  `object_stream.ts`** — the indirect objects a document is made of. Each one
  registers itself with the document on construction and resolves its
  cross-object entries in `prepare()`, so a forward reference is safe.
- **`graphics.ts`** — `PdfCanvas`, the content-stream builder. It owns the
  coordinate flip (see §4) and appends operator strings to a buffer it never
  re-reads. It also allocates the `/F1`, `/F2`, … names it writes, because the
  resource dictionary has to agree with the operators.
- **`document.ts`** — the object registry, xref table and trailer. Produces the
  final `Uint8Array` through `save()`, or writes directly to a supplied
  `PdfStream` through `write(output)`.
- **`obj/pdfa/`** — PDF/A objects: the ICC output intent, the XMP packet,
  Factur-X RDF and PDF/A-3 attachments. `document.ts` creates them from
  `PdfSettings.pdfa` and, under PDF/A only, checks fonts and device colour
  against the output intent and writes the trailer `/ID`.

### `src/widgets/` — the layout tree

- **`widget.ts`** — the `Widget` base class and the layout protocol (§3).
- **`geometry.ts`** — `BoxConstraints`, `EdgeInsets`, `Alignment`, and inset
  normalization. Treat constraints as immutable: `enforce` reuses its receiver
  when clamping changes none of its values.
- **`text.ts`** — greedy line breaker, custom segment/hyphenation callbacks,
  `Text` and `RichText` with immutable measured runs. Printable ASCII words
  bypass splitting when no custom splitter is supplied. Text and flex margins
  keep directional values until layout/paint resolves the ambient direction.
- **`text_style.ts` / `theme.ts` / `font.ts`** — `TextStyle` and its four font
  slots, `ThemeData` and the widgets that scope it, and the lazy `Font`
  declaration a style names.
- **`flex.ts`** — full `Flex` allocation, `Column`, `Row`, `Expanded`,
  `Flexible`, proportional `Spacer`, `ListView`, plus `gap` and weighted row
  tracks. Paginated fragments index the original child range without copying
  a sublist or retaining mutable layout state.
- **`stack.ts` / `wrap.ts` / `grid_view.ts` / `partitions.ts`** — overlays,
  positioned children, wrapping runs, fixed-track grids and parallel columns;
  the latter three paginate through immutable continuation cursors.
- **`container.ts` / `decoration.ts` / `box_border.ts` /
  `border_radius.ts`** — `Container` and `DecoratedBox`, background/foreground
  fills, fitted/clipped decoration images, PDF shading gradients, vector
  shadows, per-side rules and rounded rectangle paths.
- **`basic.ts`** — composition, fitting, transforms, opacity, builders,
  custom painting and basic sizing widgets.
- **`shape.ts` / `image.ts` / `grid_paper.ts`** — geometric widgets,
  path-data `Shape`, `Vector`, raster images and configurable paper grids.
- **`table.ts` / `table_helper.ts`** — shared column tracks, table painting and
  the scalar-array convenience builder; tables span pages through immutable
  continuation state.
- **`page.ts` / `page_theme.ts`** — one physical page, and everything about it
  but its body; fixed-height overflow is an error. Infinite paper axes are
  resolved from the body layout before creating the final paint canvas.
- **`multi_page.ts`** — pagination with per-page header and footer.
- **`image.ts` / `image_provider.ts`** — decoded and encoded raster providers,
  fitting, alignment, DPI selection and clipped painting.
- **`content.ts` / `annotations.ts` / `forms.ts`** — headings, table of content,
  links, named destinations and interactive AcroForm controls. Headings register
  their destination in page coordinates after the paint transform. Each field
  appearance carries the linear part of that transform as its PDF form matrix.
  The annotation rectangle supplies its position on the page. Text and choice
  fields fit the first baseline using the font ascent and descent, and share
  the fitted size with the editor through `/DA`. Repeated controls with one
  name represent one field. The writer checks their types and initial values
  before registering the page or its resources.
- **`chart/` / `barcode.ts`** — data visualizations and rendering-neutral
  barcode operations carried through immutable layout data.
- **`placeholders.ts` / `icon.ts` / `progress.ts`** — retained upstream utility
  widgets used by the example suite.
- **`document.ts`** — `Document`, which renders sections and serializes. It owns
  the theme, metadata, page labels and the per-document `Font` → `PdfFont` cache.

## 3. The layout protocol

This is the one structural divergence from upstream worth knowing before
touching any widget.

**dart_pdf:** `layout()` mutates the widget — it assigns `widget.box`. The
widget instance therefore carries the result of its most recent layout.

**js_pdf:** `layout()` is pure and *returns* a box.

```ts
abstract class Widget<TData = unknown> {
  abstract layout(context: RenderContext, constraints: Constraints): LayoutBox<TData>;
  abstract paint(context: RenderContext, box: PositionedBox<TData>): void;
}
```

`TData` is the widget's private hand-off from measure to paint — wrapped lines
for `Text`, child boxes for `Column`, a scale factor for `Vector`. The type
parameter is what makes the hand-off safe: the box `layout()` returns is exactly
the box `paint()` receives, so the two cannot drift. The parent decides `x`/`y`
and passes them in via `PositionedBox`.

`Constraints` is the structural input accepted at the low-level boundary;
parents pass the public `BoxConstraints` value, whose minimum/maximum pairs and
transformations mirror upstream. `BoxConstraints.from()` normalizes historical
layout probes that supply only `maxWidth`/`maxHeight`.

Two consequences:

- A widget instance is reusable. `MultiPage` re-lays the same child against a
  fresh page after a break; with upstream's mutating design that would clobber
  the first result.
- A widget must never cache layout state on `this`. If you find yourself
  writing `this.something = ...` inside `layout()`, it belongs in `TData`.

**Heterogeneous children.** `Column`, `Row` and `Container` hold children of
unrelated data types, typed as `AnyWidget = Widget<unknown>`. That is not an
escape hatch: `paint` is declared with method syntax, which TypeScript relates
bivariantly, so a `Widget<TextLayoutData>` is assignable to `Widget<unknown>`
and no `any` appears in the public types.

**Render context** — the object threaded through both calls:

```ts
interface RenderContext {
  document: Document;
  canvas: PdfCanvas;
  pageFormat: PageSize;
  pageNumber: number;
  theme: ThemeData;
  inherited?: ReadonlyMap<Function, Inherited>;
}
```

A section builds this from a `DocumentContext` (`{ document }`) once it has a
canvas.

Upstream carries inherited values in a context registry a child looks up with
`Context.dependsOn`. The port uses an immutable constructor-keyed map on the
render context: `InheritedWidget` lays out and paints its child with a copied
context carrying the scoped value. Frequently read theme data retains its
direct field, so `Theme.of(context)` remains a field read.

## 4. Coordinates

PDF user space has its origin at the **bottom-left** with **y growing upward**.
The widget layer works in **top-left, y-down** coordinates, like every other
layout system.

The flip happens in exactly one place: `PdfCanvas`. Every method takes top-left
coordinates and converts internally (`bottom = pageHeight - top - height`).

> Widget code must never perform the flip itself. If a widget subtracts from
> `pageHeight`, that is a bug.

## 5. Known divergences

Beyond features that are not implemented, these are current deliberate
divergences or narrower compatibility gaps between the port and upstream.

| Area | dart_pdf | js_pdf |
|---|---|---|
| Embedded TTF | Type0 for `0x00010000` fonts, WinAnsi `/TrueType` otherwise | Default Unicode TrueType subset; explicit simple WinAnsi; CFF1 full OpenType program with charset/ROS mapping and approximate ink bounds |
| Inherited values | Mutable context registry plus dependency lookup | `InheritedWidget` copies an immutable constructor-keyed map; theme keeps a direct context field (§3) |
| Text layout | Full breaker with rich text, Unicode bidi, Arabic shaping, justification and decorations | Rich text, fallback fonts, Unicode bidi/Arabic shaping, justification and decorations over the port's immutable layout protocol |
| Page orientation | Content rotated through the CTM, paper size unchanged | Paper dimensions are swapped per section so `/MediaBox` reports the resolved physical orientation |
| Object serialization | A value consults its owning object for compression, encryption and a verbose pretty-printer | `output(stream)` stays context-free; stream objects consult document compression settings, with no encryption or verbose mode |
| Font naming | `/F$objser`, derived from the font object's serial | Page-local `/F1`, `/F2`, … allocated as the content stream is written |
| Colors | `PdfColor` value types and named palette | Value types plus legacy RGB strings/tuples; DeviceGray operators for `PdfColorGrey`; `equals` method; corrected CMYK/achromatic conversion; RGB gradients |
| Custom line breaks | Word-list callback; implicit spacing follows every token | Ordered source segments retain original whitespace; no synthetic inter-token spaces, consistent with the port's additive `wordSpacing` |
| Page clipping | `Page.paint` scopes a margin clip; `MultiPage._paintChild` omits it | Both section types clip every widget/layer paint when `PageTheme.clip` is true; layer layout remains full-page |
| Pagination | `SpanningWidget` saves mutable widget context between pages | Direct spanning children return immutable continuation state; indivisible widgets or rows taller than a full content area still throw `RangeError` |
| Decoration shadows | Temporary raster images produced by the raster subsystem | Concentric vector fills with scoped opacity; other decoration features are direct ports |
| PDF/A | `PdfaColorProfile`/`PdfaAttachedFiles` attached to `pdf.document`, caller-built `PdfaRdf` metadata, random trailer `/ID` on every file | `Document({ pdfa })`, because each save builds a fresh `PdfDocument`; generated XMP agreeing with `/Info`; content-derived `/ID` under PDF/A only; early checks (fonts, device colour, annotations, limits) |
| Async | `save()` returns a `Future` | `save()` returns `Uint8Array` |

Two rows left this table rather than moving: font metrics and text encoding.
Phase 0.1 brought the real AFM tables and phase 1 the embedded-TrueType path, so
line breaks, alignment and encoding now match dart_pdf's own inputs for both the
standard fonts and an embedded one.

## 6. Build

Two stages. `tsc` compiles `src/*.ts` to `build/` and writes declarations
straight to `dist/types/`; rollup then bundles `build/index.js` into single-file
ES modules.

| Artifact | Purpose |
|---|---|
| `dist/js_pdf.mjs` | canonical readable build — what `package.json` `exports` resolves to |
| `dist/js_pdf.min.mjs` | canonical minified build — `exports` `./min`, plus `unpkg`/`jsdelivr` |
| `dist/js_pdf-<version>.mjs` | versioned copy, for vendoring into a host directory |
| `dist/js_pdf-<version>.min.mjs` | versioned minified copy |
| `dist/types/**.d.ts` | declarations, emitted by tsc; `package.json` `types` |

The canonical pair and the declarations are committed; the versioned pair is
gitignored and regenerated per release, so the repository does not accumulate
one file per version. Everything ships in the npm tarball. `build/` is an
intermediate and is gitignored.

**Why rollup consumes tsc's output** rather than transpiling TypeScript itself:
TypeScript 7 ships the native compiler and no longer exposes the old JavaScript
compiler API, so `@rollup/plugin-typescript` and `rollup-plugin-dts` both fail
against it unless a legacy-compiler compatibility package is added back. Routing
through `tsc` keeps the compiler as the single source of truth for both the
emitted JavaScript and the declarations, and costs no extra dependency. The
trade is that declarations ship as a tree under `dist/types/` rather than one
flattened `.d.ts`.

**Comments.** Every artifact carries the attribution banner and *no other
comment*. Terser handles both builds — `compress`/`mangle` off for the readable
one, on for the minified one — with `format.comments: false` plus an explicit
`format.preamble`. A comment filter would be fragile; stripping everything and
re-adding the banner is not.

This is why a comment in `src/` that merely *mentions* a forbidden identifier
fails the build: the source comment is gone from `dist`, but `test/dist.test.mjs`
greps the built output, and the check in `tools/check-source.mjs` only skips a
file's own header. Describe host APIs in prose, not by name.

Consumption targets:

- **Node / bundlers** — `js_pdf` resolves to the readable build with types;
  `js_pdf/min` is exported too.
- **Browser** — one `<script type="importmap">` entry, no build step.
- **ClearScript** — `ModuleCategory.Standard`, loaded from the filesystem.

`test/dist.test.mjs` asserts, for each of the four JavaScript artifacts, that it
opens with the exact banner, contains exactly one block comment and no line
comments, has no imports or host APIs, is minified or readable as intended, and
produces byte-identical PDFs to `src/`. The tests import `src/index.ts` directly
— Node strips the types — so they exercise the sources, not the bundle.

### Synchronous output destinations

`Document.write(output)` renders the same sections as `save()` and passes them
to the same object/xref serializer. The destination owns its byte offset; the
serializer never asks it for `output()` or an in-memory view. Subclasses of
`PdfStream` override `offset`, `putByte` and `putBytes`; inherited `putString`
converts Latin-1 bytes and dispatches through `putBytes`. Patching is available
on the in-memory stream but is not required by the current serializer.

Lazy RGB JPEG resources carry dimensions, encoded length and a synchronous
writer instead of bytes. The image object's `writeContent` emits its dictionary,
invokes the writer directly on the destination, checks its byte count and emits
the stream terminator. No encoded image array is retained by the library;
source callbacks may still retain bytes if the caller chooses to. Each explicit
serialization invokes the writer again, once per distinct used resource.
Other page/resource data and compression still occupy memory; direct output
removes the complete final-PDF allocation, not the layout phase.

## 7. Adding a subsystem

1. Find the upstream file(s) in `dart_pdf`'s `pdf/lib/src/`.
2. Create the mirror path under `src/`.
3. Copy the attribution header from an existing file, and list every `.dart`
   file the new module draws from.
4. Implement in TypeScript (§1b). Stay inside the runtime contract (§1) and the
   layout protocol (§3). Relative imports end in `.ts`.
5. Add tests under `test/`. Assert on emitted PDF operators, not on rendering.
6. Run `npm run verify`.
7. Run `npm run examples` and commit the refreshed
   `examples/generation-results.json`.
8. **Update [PORTING-STATUS.md](PORTING-STATUS.md) and [ROADMAP.md](ROADMAP.md).**
   This is not optional — those two files are how the next session knows where
   the work stands.

## Image DPI encoding

Providers resolve DPI against displayed width and translate that target back
to the stored pixel axis for rotated resources. Zero/subpixel targets, unknown
source width and targets at or above source resolution retain the original.
The original cache entry never blocks a later reduction.

JPEG reduction decodes into a typed RGB buffer and re-encodes with the
quality-90, baseline 4:4:4 path from Dart's `image` encoder. No EXIF is copied;
orientation stays on the resource rather than being baked into the pixels.
The encoder uses fixed-size typed block workspaces and `PdfStream` for
geometrically growing output. This avoids retaining raw RGB on the resulting
resource, but decoding and encoding still temporarily need pixel buffers.
Omitting DPI preserves original JPEG bytes losslessly.


## Full-program fonts and reusable forms

Phase 6.8 leaves the default TrueType subset path intact. The optional simple
branch embeds the full TrueType file with WinAnsi widths and one-byte text.
The document-level `simpleTrueTypeFonts` setting is applied when a lazy `Font`
is resolved; explicit per-font `unicode` options win and prebuilt font objects
retain their encoding. No setting changes after encoding are required.
CFF1 fonts use a full `/OpenType` stream in `/FontFile3`, a CIDFontType0
descendant, and a code-to-CID CMap. Named CFF uses glyph indices as CIDs;
CID-keyed CFF uses its charset and preserves ROS. Mapping follows
[ISO 32000-1 §9.7.4.2 and Table 126](https://opensource.adobe.com/dc-acrobat-sdk-docs/standards/pdfstandards/pdf/PDF32000_2008.pdf).
The port-specific metadata reader uses the CFF1 INDEX/DICT/charset format;
standard SID names are format data from Adobe Technical Note 5176, Appendix A.
It does not interpret Type2 charstrings. hmtx advances are exact, but glyph ink
bounds use horizontal bearings/advances and the font ascent/descent. CFF2,
variable-font instancing and raw Type1 programs remain unsupported.

`PdfFormXObject` captures a synchronous paint callback and its resources before
serialization. Each `PdfDocument` resolves that snapshot once and references it
from page or nested form `/XObject` dictionaries. Resources include fonts,
images, graphic states, patterns, shadings and nested forms; soft-mask references
in graphic states are resolved by the owning document. The caller treats the
snapshot as immutable and keeps annotations on pages, not inside forms.
`drawForm` uses bottom-left PDF user coordinates, like `drawImage`; a
`CustomPaint` callback already has its local transformation in place.
