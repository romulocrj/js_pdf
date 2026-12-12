# AI code-generation guide

This document is written for language models that generate JavaScript using
`js_pdf`. The library is a JavaScript port of [dart_pdf](https://github.com/DavBfr/dart_pdf)
by David PHAM-VAN (version 3.13.0), so knowledge of
the original Dart package is useful for choosing widgets and composing a
document. Use that knowledge as a design guide, then apply the JavaScript rules
below.

## Version scope

This guide covers version 1.0.1, including phases 6.1–6.8, 6.10 and 6.12 (released
in 0.2.0), directional layout (6.9), PDF/A output (6.11) and the phase-7 fixes.
Additions marked *1.0.0* are not in 0.2.0 or earlier; check the installed
package version and declarations before using them. From 1.0.0 the exports of
the package entry point follow semantic versioning; deep imports are internal.

## Install and import specifier

```sh
npm install @romulocrj/js_pdf
```

The published package is **`@romulocrj/js_pdf`** on npm
([package](https://www.npmjs.com/package/@romulocrj/js_pdf),
[repository](https://github.com/romulocrj/js_pdf)). It is ESM-only, has no
runtime dependencies, and ships its own type declarations.

Use the specifier that matches the host, and do not mix them up:

| Host | Specifier |
|---|---|
| Node, or any bundler | `import * as pw from '@romulocrj/js_pdf';` |
| Minified build | `import * as pw from '@romulocrj/js_pdf/min';` |
| Browser importmap | whatever the importmap maps — the examples map `@romulocrj/js_pdf` |
| Browser, no install | `import * as pw from 'https://cdn.jsdelivr.net/npm/@romulocrj/js_pdf@1.0.1/dist/js_pdf.min.mjs';` |
| ClearScript | the module file resolved from `SearchPath` or customLoader with `import * as pw from 'https://cdn.jsdelivr.net/npm/@romulocrj/js_pdf@1.0.1/dist/js_pdf.min.mjs';` |
| Deno | `import * as pw from 'https://cdn.jsdelivr.net/npm/@romulocrj/js_pdf@1.0.1/dist/js_pdf.min.mjs';` |

A bare `'js_pdf'` only resolves where a host maps it. For an installed package
it is always the scoped name.

## Primary instruction

Generate code through the original [dart_pdf](https://github.com/DavBfr/dart_pdf)  document model:

1. Import the library as the `pw` namespace.
2. Construct a `pw.Document`.
3. Add `pw.Page` or `pw.MultiPage` sections with `document.addPage(...)`.
4. Build a declarative tree of widgets.
5. Call `document.save()` and return its `Uint8Array`.

Do not generate code around the port-specific `createPdf` convenience helper.
It is not part of the original `dart_pdf` API and prevents a model from applying
the much larger body of learned `dart_pdf` composition patterns directly.

## Source priority

When producing code, resolve uncertainty in this order:

1. The installed TypeScript declarations under
   `node_modules/@romulocrj/js_pdf/dist/types/`.
2. The public exports in
   [`src/index.ts`](https://github.com/romulocrj/js_pdf/blob/main/src/index.ts).
   Sources are not part of the npm tarball, so read them in the repository.
3. [PORTING-STATUS.md](https://github.com/romulocrj/js_pdf/blob/main/docs/PORTING-STATUS.md) for implemented gaps.
4. Knowledge of [dart_pdf](https://github.com/DavBfr/dart_pdf) for document structure and widget selection.

Do not invent an API merely because it exists in Flutter, React, another PDF
library, or a newer version of [dart_pdf](https://github.com/DavBfr/dart_pdf).

## Canonical JavaScript shape

```js
import * as pw from '@romulocrj/js_pdf';

export function generateReport(model) {
  const document = new pw.Document({
    title: model.title,
    author: model.author
  });

  document.addPage(
    new pw.MultiPage({
      pageFormat: pw.PageFormat.A4,
      margin: 40,

      header: context => new pw.Text(model.title, {
        fontSize: 9,
        color: '#64748b'
      }),

      footer: context => new pw.Text(
        `Page ${context.pageNumber} of ${context.pagesCount}`,
        { align: 'center', fontSize: 9, color: '#64748b' }
      ),

      build: context => [
        new pw.Header({ text: model.title, level: 0 }),
        new pw.Paragraph({ text: model.summary }),
        pw.TableHelper.fromTextArray({
          context,
          headers: ['Item', 'Quantity', 'Price'],
          data: model.items.map(item => [
            item.name,
            item.quantity,
            item.price
          ])
        })
      ]
    })
  );

  return document.save();
}
```

`document.save()` is synchronous. Do not add `await`; the result is already a
`Uint8Array`.

## Example catalog

Use these files as executable references. The upstream ports preserve the
composition style of the original [dart_pdf](https://github.com/DavBfr/dart_pdf) examples; the phase examples
isolate one feature family at a time.

| Example | Kind | What it demonstrates |
|---|---|---|
| [hello-world.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/hello-world.mjs) | Upstream | Minimal `Document`, `Page`, `Text` and synchronous `save()` |
| [calendar.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/calendar.mjs) | Upstream | Grid layout, TrueType fonts, SVG and themed text |
| [certificate.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/certificate.mjs) | Upstream | Stack/positioned layout, transformations, clipping, rich text and decorative SVG |
| [document.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/document.mjs) | Upstream | Long-form multipage document, headers, paragraphs, table of content, outlines and links |
| [invoice.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/invoice.mjs) | Upstream | Business invoice, repeated table headers, SVG, barcode, totals, header and footer |
| [report.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/report.mjs) | Upstream | Cartesian and pie charts, legends, tables and embedded fonts |
| [resume.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/resume.mjs) | Upstream | Images, icons, progress indicators, partitions, QR code and two-page layout |
| [server.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/server.mjs) | Upstream | Charts, SVG, feature cards, pricing table and external links |
| [Browser.html](https://github.com/romulocrj/js_pdf/blob/main/examples/Browser.html) | Project | Browser-only PDF generation, live preview, download and opening the result in a new tab |
| [create-sales-report.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/create-sales-report.mjs) | Project | Small data-driven report using `Document`, `MultiPage`, cards, vector drawing and rows |
| [svg-gradients-phase-2.8.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/svg-gradients-phase-2.8.mjs) | Focused | Linear/radial SVG gradients, per-stop alpha and reflected spread |
| [table-phase-3.1.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/table-phase-3.1.mjs) | Focused | Table tracks, borders, decoration and `TableHelper` |
| [table-spanning-phase-3.2.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/table-spanning-phase-3.2.mjs) | Focused | Multipage tables, continuation and repeated headers |
| [basic-widgets-phase-3.3.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/basic-widgets-phase-3.3.mjs) | Focused | Transforms, opacity, fitting, aspect ratio and custom painting |
| [flex-layout-phase-3.4.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/flex-layout-phase-3.4.mjs) | Focused | Row/column allocation, expanded/flexible children, constraints and overflow |
| [decoration-phase-3.5.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/decoration-phase-3.5.mjs) | Focused | Borders, radii, gradients, images, shadows and foreground/background decoration |
| [layout-phase-3.6.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/layout-phase-3.6.mjs) | Focused | Stack, positioned children, wrap, grid and partitions |
| [rich-text-phase-3.7.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/rich-text-phase-3.7.mjs) | Focused | Text spans, inline widgets, styles, justification and decorations |
| [content-phase-3.8.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/content-phase-3.8.mjs) | Focused | Headers, paragraphs, bullets, outlines and table of content |
| [placeholders-phase-3.9.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/placeholders-phase-3.9.mjs) | Focused | Placeholder, PDF/Flutter logos and deterministic lorem text |
| [clipping-phase-3.10.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/clipping-phase-3.10.mjs) | Focused | Rectangular, rounded and elliptical clipping |
| [png-phase-4.1.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/png-phase-4.1.mjs) | Focused | PNG decoding, transparency and image XObjects |
| [jpeg-phase-4.2.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/jpeg-phase-4.2.mjs) | Focused | Baseline JPEG pass-through and color models |
| [image-phase-4.3.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/image-phase-4.3.mjs) | Focused | Image providers, all `BoxFit` modes, alignment, DPI and orientation |
| [charts-phase-5.1.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/charts-phase-5.1.mjs) | Focused | Bar, line, point and pie charts with axes and legends |
| [barcode-phase-5.2.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/barcode-phase-5.2.mjs) | Focused | QR, PDF417 and one-dimensional barcodes |
| [annotations-phase-5.3.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/annotations-phase-5.3.mjs) | Focused | URL links, named destinations and transformed annotation rectangles |
| [icons-phase-5.4.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/icons-phase-5.4.mjs) | Focused | Material icon font, inherited icon theme and RTL mirroring |
| [progress-phase-5.5.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/progress-phase-5.5.mjs) | Focused | Circular and linear progress indicators |
| [forms-phase-5.6.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/forms-phase-5.6.mjs) | Focused | Text, choice, checkbox and button AcroForm fields plus metadata/page labels |
| [widgets-phase-5.7.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/widgets-phase-5.7.mjs) | Focused | Atomic pagination, lists, shapes, grid paper, context, watermarks/footers, outlines and geometric annotations |
| [production-pagination.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/production-pagination.mjs) | Project | Report proving a chart title and chart stay together with `Inseparable` |

Runners:

- [run-example.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/run-example.mjs) generates the project sales report.
- [run-upstream-examples.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/run-upstream-examples.mjs) generates all
  eight retained upstream examples independently.
- [run-phase-examples.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/run-phase-examples.mjs) generates all
  focused phase examples.
- [run-production-pagination.mjs](https://github.com/romulocrj/js_pdf/blob/main/examples/run-production-pagination.mjs)
  generates the production pagination proof; run it with
  `node examples/run-production-pagination.mjs`.

## Translating familiar dart_pdf patterns

| dart_pdf concept | js_pdf form |
|---|---|
| `import ... as pw` | `import * as pw from '@romulocrj/js_pdf'` |
| `pw.Document()` | `new pw.Document()` |
| `pdf.addPage(...)` | `document.addPage(...)` |
| `pw.Page(build: ...)` | `new pw.Page({ build: ... })` |
| `pw.MultiPage(build: ...)` | `new pw.MultiPage({ build: ... })` |
| Dart named arguments | one JavaScript options object |
| `pw.Text('value', style: ...)` | `new pw.Text('value', { style: ... })` |
| `pw.TextStyle(...)` | `new pw.TextStyle({...})` |
| `pw.Column(children: [...])` | `new pw.Column({ children: [...] })` |
| `pw.Row(children: [...])` | `new pw.Row({ children: [...] })` |
| `pw.Container(...)` | `new pw.Container({...})` |
| `pw.SizedBox(...)` | `new pw.SizedBox({...})` |
| `pw.EdgeInsets.all(8)` | `8`, `{ top: 8, right: 8, bottom: 8, left: 8 }`, or `pw.EdgeInsets.all(8)` |
| `PdfPageFormat.a4` | `pw.PageFormat.A4` |
| `PdfColors.blue` | a CSS-style color such as `'#2196f3'` |
| Dart enum values | strings such as `'center'`, `'contain'`, `'bold'` or `'landscape'` |
| `await pdf.save()` | `document.save()` |

Every widget class is constructed with `new`. Static factories such as
`pw.TableHelper.fromTextArray(...)`, `pw.Border.all(...)`,
`pw.BorderRadius.circular(...)` and `pw.Font.ttf(...)` are exceptions.

## Page selection

Use `Page` when the content is known to fit on exactly one physical page. Its
`build` callback returns one widget:

```js
document.addPage(new pw.Page({
  build: () => new pw.Center({
    child: new pw.Text('One page')
  })
}));
```

Use `MultiPage` for reports, invoices, tables, long text, lists or any dynamic
content. Its `build` callback returns an array of widgets:

```js
document.addPage(new pw.MultiPage({
  build: () => model.sections.map(section =>
    new pw.Paragraph({ text: section })
  )
}));
```

Paper presets are `PageFormat.A3`, `A4`, `A5`, `A6`, `LETTER`, `LEGAL`,
`ROLL57`, `ROLL80`, `UNDEFINED` and `STANDARD` (A4). They include upstream
margins; override `margin` explicitly when needed. `PageUnit.mm`, `.cm`,
`.inch`, `.point`, `.pica` and `.dp` convert dimensions to PDF points.

Use `Page` for a receipt on `ROLL57` or `ROLL80`: its height follows the
measured content plus margins. `UNDEFINED` fits both axes and has zero margins;
provide content with a finite intrinsic size (for example, a fixed-width
container with a shrink-wrapped column). Build/layout see the declared infinite
axes; paint and layer builders see the resolved finite format. `MultiPage`
requires finite width and height, so use a custom finite roll format if the
receipt must paginate.

Set `pageTheme: new pw.PageTheme({ clip: true, ... })` to clip painting to the
margin rectangle, including background/foreground widgets and MultiPage
headers/footers. This does not shrink layout or fix overflowing content, and
PDF annotations are not graphics clipped. The separate solid `background`
option still fills the paper. Clipping is disabled by default. Compare the
controls in [the phase 6.3 example](examples/page-formats-phase-6.3.mjs).

Headers and footers belong to `MultiPage.header` and `MultiPage.footer`. The
render context exposes `pageNumber`, `pagesCount`, `pageLabel`, `pageFormat` and
the active theme.

Wrap content that must move as one unit in `Inseparable`. This is the correct
parent for a heading and chart that must never be split across pages:

```js
new pw.Inseparable({
  child: new pw.Column({
    children: [
      new pw.Text('Area chart'),
      new pw.SizedBox({ height: 8 }),
      new pw.Container({ height: 210, child: chart })
    ]
  })
})
```

The complete block must fit within one page's content area. Use `NewPage()` for
an unconditional break, or `NewPage({ freeSpace: 200 })` to break only when
less than 200 points remain.

## Layout vocabulary

Prefer the same composition strategy used by [dart_pdf](https://github.com/DavBfr/dart_pdf):

- `Column` for vertical flow.
- `Row` for horizontal flow.
- `Expanded`, `Flexible` and `Spacer` for proportional space.
- `Container`, `Padding`, `Align`, `Center`, `SizedBox` and `ConstrainedBox` for
  sizing and decoration.
- `Stack` and `Positioned` for overlays.
- `Wrap`, `GridView`, `ListView` and `Partitions` for repeated or parallel layouts.
- `Table` for widget cells, or `TableHelper.fromTextArray` for scalar data.
  Since PR #16, `tableDirection` sets the helper's column
  order and cell text direction. `headerDirection` overrides header text only.
- `Header`, `Paragraph`, `Bullet` and `TableOfContent` for long documents.

Insets accept a single number or a structural object such as
`{ top: 8, right: 12, bottom: 8, left: 12 }`. Colors accept hexadecimal strings
or normalized RGB arrays.

`Container` takes upstream's `color` for a solid background (*1.0.0*;
`background` is the older alias and still works). Do not combine either with
`decoration`.

## Directional layout

*1.0.0.* Layout follows the ambient text direction, as in dart_pdf.
Set it with `Directionality`, or with `textDirection` on `PageTheme`, `Page`
or `MultiPage`; it defaults to left-to-right.

- `EdgeInsetsDirectional.only({ start, top, end, bottom })`, `.all`,
  `.symmetric`, `.fromSTEB(start, top, end, bottom)` and `.zero` are accepted
  by widget insets: `Padding`, `Container` margin/padding, `Text`/`RichText`
  and `Row`/`Column`/`Flex` margins, `GridView` padding, page margins and more.
  Raw `BoxConstraints.deflate` takes physical insets; use `resolveInsets` first.
- `AlignmentDirectional.topStart` … `bottomEnd` (or the names `'topStart'`,
  `'centerEnd'`, …) are accepted wherever alignments are, including gradients
  and images.
- `PositionedDirectional({ start, end, top, bottom })` places a `Stack` child
  by start/end edges.
- `Row`/`Flex`, `Wrap`, `GridView` and `Table` run right to left under RTL.
  `Table` also takes its own `textDirection`; pass `'ltr'` to keep a table's
  column order on an RTL page.
- `MultiPage({ crossAxisAlignment })` accepts `'start'`, `'end'`, `'center'`
  and `'stretch'`.
- `resolveInsets(value, direction)` and `resolveAlignment(value, direction)`
  turn directional values into physical ones in custom widgets.

There is no baseline cross-axis alignment, as in dart_pdf. See the
[directional example](examples/directional-layout-phase-6.9.mjs).

## Text and fonts

The default theme uses the standard Helvetica family. Simple text options can
be passed directly:

```js
new pw.Text('Total', {
  fontSize: 14,
  color: '#0f172a',
  align: 'right'
});
```

Use `TextStyle` for reusable or rich styling:

```js
const emphasis = new pw.TextStyle({
  fontSize: 12,
  fontWeight: 'bold',
  color: '#1d4ed8'
});
```

The host must load TrueType files and pass their bytes into the generator:

```js
const theme = pw.ThemeData.withFont({
  base: pw.Font.ttf(regularFontBytes),
  bold: pw.Font.ttf(boldFontBytes),
  italic: pw.Font.ttf(italicFontBytes),
  boldItalic: pw.Font.ttf(boldItalicFontBytes)
});

const document = new pw.Document({ theme });
```

Do not generate file, network or browser-resource loading inside library code.
The host performs I/O and supplies `Uint8Array` values.

### Loading fonts in a browser

Loading is asynchronous at the host boundary; PDF generation remains
synchronous after the bytes arrive:

```js
import * as pw from '@romulocrj/js_pdf';

async function loadBytes(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Unable to load ${url}: ${response.status}`);
  }
  return new Uint8Array(await response.arrayBuffer());
}

const [regularBytes, boldBytes] = await Promise.all([
  loadBytes('/fonts/OpenSans-Regular.ttf'),
  loadBytes('/fonts/OpenSans-Bold.ttf')
]);

const theme = pw.ThemeData.withFont({
  base: pw.Font.ttf(regularBytes),
  bold: pw.Font.ttf(boldBytes)
});

const document = new pw.Document({ theme });
document.addPage(new pw.Page({
  build: () => new pw.Text('Browser font', {
    style: new pw.TextStyle({ fontWeight: 'bold' })
  })
}));

const pdfBytes = document.save();
```

### Loading fonts in Node.js

```js
import { readFile } from 'node:fs/promises';
import * as pw from '@romulocrj/js_pdf';

const [regularFile, boldFile] = await Promise.all([
  readFile(new URL('./fonts/OpenSans-Regular.ttf', import.meta.url)),
  readFile(new URL('./fonts/OpenSans-Bold.ttf', import.meta.url))
]);

const theme = pw.ThemeData.withFont({
  base: pw.Font.ttf(new Uint8Array(regularFile)),
  bold: pw.Font.ttf(new Uint8Array(boldFile))
});

const document = new pw.Document({ theme });
document.addPage(new pw.Page({
  build: () => new pw.Text('Node.js font')
}));

const pdfBytes = document.save();
```

### Loading fonts in ClearScript

A .NET byte array is a host object, not a JavaScript typed array. Allocate the
`Uint8Array` inside the V8 engine and copy the bytes through ClearScript's
`ITypedArray<byte>` interface.

```csharp
using System.IO;
using Microsoft.ClearScript;
using Microsoft.ClearScript.JavaScript;
using Microsoft.ClearScript.V8;

var modulesDirectory = Path.GetFullPath("modules");
var fontDirectory = Path.GetFullPath("fonts");

using var engine = new V8ScriptEngine();
engine.DocumentSettings.AccessFlags = DocumentAccessFlags.EnableFileLoading;
engine.DocumentSettings.SearchPath = modulesDirectory;
engine.AddHostObject("fonts", new FontHost(engine, fontDirectory));

public sealed class FontHost
{
    private readonly V8ScriptEngine engine;
    private readonly string fontDirectory;

    public FontHost(V8ScriptEngine engine, string fontDirectory)
    {
        this.engine = engine;
        this.fontDirectory = fontDirectory;
    }

    [ScriptMember("readFont")]
    public object ReadFont(string name)
    {
        // Validate the resolved path against fontDirectory in production code.
        var bytes = File.ReadAllBytes(Path.Combine(fontDirectory, name));
        var array = (ITypedArray<byte>)engine.Evaluate(
            $"new Uint8Array({bytes.Length})"
        );
        array.WriteBytes(bytes, 0, (ulong)bytes.Length, 0);
        return array;
    }
}
```

The standard-module JavaScript can then receive a real `Uint8Array`:

```js
import * as pw from 'js_pdf';

const theme = pw.ThemeData.withFont({
  base: pw.Font.ttf(fonts.readFont('OpenSans-Regular.ttf')),
  bold: pw.Font.ttf(fonts.readFont('OpenSans-Bold.ttf'))
});

export function generate() {
  const document = new pw.Document({ theme });
  document.addPage(new pw.Page({
    build: () => new pw.Text('ClearScript font')
  }));
  return document.save();
}
```



## Images and SVG

Encoded PNG or baseline/progressive JPEG bytes use `MemoryImage`, then `Image`:

```js
const provider = new pw.MemoryImage(imageBytes, { dpi: 150 });
const image = new pw.Image(provider, {
  width: 160,
  height: 100,
  fit: 'cover',
  alignment: 'center'
});
```

**Pass a `dpi` whenever the source may be larger than the box that draws it.**
Without one, the provider embeds every source pixel: a 4096×3515 logo drawn into
a 30×30 pt square still puts 14 megapixels into the file. With `dpi: 150` the
provider resamples to what the page actually shows, which is the difference
between a 59 MB document and a 24 KB one. 150 is right for screen and ordinary
print; use 300 for a photograph meant to be printed large.

DPI never enlarges the source. JPEG bytes remain unchanged when no reduction
is needed, including zero/subpixel targets. Reduced JPEGs stay JPEG-compressed
at quality 90 (lossy), omit source EXIF and retain image orientation. PNG/raw
reductions preserve alpha. File size depends on content; a smaller pixel count
does not guarantee fewer encoded bytes for every image. See
[the DPI gallery](examples/image-dpi-phase-6.1.mjs).

The library warns about oversized sources on the host console by default, so on
Node or in a browser nothing is needed to see them. Under ClearScript the
console exists but its output goes wherever the host wired it, which is often
nowhere — so route the warnings somewhere you control:

```js
pw.setPdfDiagnosticHandler(message => myLogger.warn(message));
```

Pass `null` to go back to the console. A handler that does nothing is how you
silence them.

SVG markup is supplied directly:

```js
new pw.SvgImage({
  svg: svgMarkup,
  width: 120,
  fit: 'contain',
  customFontLookup: family => loadedFonts.get(family) ?? null
});
```

SVG text, `tspan`, embedded PNG/JPEG data URLs, clipping and luminosity masks
are rendered without host I/O. Supply `customFontLookup` when the SVG names a
font beyond the standard PDF families.

The library does not fetch assets. Fonts, images and SVG strings must be passed
into the generator by its caller.

## Synchronous output and lazy JPEG sources

`document.save()` returns a complete `Uint8Array`. Use `document.write(output)`
when the host can consume PDF chunks synchronously. Both use the same serializer;
`write` returns no bytes and does not close or flush a caller-owned destination.

```js
class HostOutput extends pw.PdfStream {
  constructor(consume) { super(); this.consume = consume; this.count = 0; }
  get offset() { return this.count; }
  putByte(byte) { this.putBytes(Uint8Array.of(byte)); }
  putBytes(bytes) { this.consume(bytes); this.count += bytes.length; }
  output() { throw new Error('No collected output'); }
}
document.write(new HostOutput(bytes => host.writeBytes(bytes)));
```

The injected host function must consume or copy each chunk before returning;
chunks may be reused by the source. Override **all three** members shown:
`offset`, `putByte` and `putBytes`. Inherited `putString` forwards through
`putBytes`. Use a fresh destination at byte offset zero. This API has no
asynchronous backpressure: asynchronous file/network sinks need a host-side
adapter or the collected bytes from `save()`. Errors propagate; discard any
partial output and retry with a fresh destination. The host owns cleanup.
`PdfStream.setBytes` patches an in-memory stream without moving its offset;
`putStream` copies another stream's written bytes, excluding unused capacity.

```js
const image = pw.PdfImage.jpegStream({
  width: 320, height: 160, length: encodedLength,
  write: output => host.copyJpegChunksTo(output),
  orientation: 'topLeft'
});
const widget = new pw.Image(new pw.ImageProxy(image), { width: 160 });
```

The callback supplies **already encoded RGB JPEG** bytes synchronously. Width,
height, byte length and orientation come from the caller; this path does not
parse the JPEG, infer EXIF, decode/resample it, or support gray/CMYK metadata.
Use `MemoryImage`/`PdfImage.fromJpeg` when those automatic inspections are
needed. The callback is not invoked during layout; serialization calls it once
per reused image resource and again on each explicit save/write. It must emit
exactly the declared positive integer length. To avoid retaining the JPEG,
read chunks inside the callback rather than closing over its complete bytes.

Direct output avoids the final PDF collection; it does not remove page layout,
font processing or compression allocations. The gallery preview deliberately
collects bytes to display them. For a working host adapter and lazy file source,
run `node examples/run-synchronous-output.mjs` after building; see also the
[shared example](examples/synchronous-output-phase-6.5.mjs).

## Custom line breaking and hyphenation

`Text` and `RichText` accept synchronous `lineSplitter` and `hyphenation`
callbacks. Both are optional: leaving them null keeps whitespace wrapping and
character-level fallback for overlong words. No language dictionary or full
Unicode line-breaking algorithm is bundled.

```js
new pw.Text('你好，世界', {
  style: new pw.TextStyle({ font: cjkFont }),
  lineSplitter: line => [...line]
});
new pw.Text('internationalization', {
  hyphenation: word => word === 'internationalization'
    ? ['in', 'ter', 'na', 'tion', 'al', 'iza', 'tion']
    : [word]
});
```

`lineSplitter` sees each newline-delimited span line after bidi conversion,
before fallback-font selection. Return ordered source segments; omitted
whitespace is recovered from the original line, so `line.split(/\s/u)` keeps
the default behavior and `[...line]` adds no spaces. Empty segments are allowed.
Do not replace, reorder or discard non-whitespace characters. Keep closing
punctuation in the preceding segment when needed; character splitting alone
does not enforce punctuation rules. A segment wider than the available line
still uses hard splitting. Use a font that covers the required characters.

`hyphenation` runs only when wrapping an overflowing word. Return nonempty
syllables which concatenate exactly to that word; an empty or one-item array
disables hyphenation. The fitter includes the hyphen's width and may call the
callback again with a suffix, so handle suffixes too when repeated hyphenation
is desired. If no syllable fits, normal wrapping/hard splitting applies.
`softWrap: false` disables hyphenation. Both callbacks should be deterministic
and free of side effects: pagination/repeated layout may call them again.

The port retains additive `wordSpacing`; unlike upstream, these callbacks do
not synthesize spaces between segments. Returned arrays may be readonly and
are never mutated. Invalid multi-syllable results or invalid source segments
raise `RangeError`. The `LineSplitter` and `Hyphenation` exports are TypeScript
types, not constructors. See [the comparison example](examples/text-breaking-phase-6.4.mjs).

## Font compatibility and CFF

Default `Font.ttf(bytes)` still subsets Unicode TrueType. To request the
single-byte compatibility path for lazy TrueType declarations in one document,
use `new Document({ simpleTrueTypeFonts: true })`. Explicit per-font options
win: `Font.ttf(bytes, { unicode: false })` selects simple mode and
`{ unicode: true }` keeps Unicode. Existing, already-built `PdfFont` instances
wrapped with `Font.fromPdfFont` keep their chosen encoding. The low-level
`PdfTtfFont` constructor accepts the same options; choose them before encoding
text, not when serializing already-rendered pages.

Simple mode embeds the entire TrueType program, uses WinAnsi (CP1252), and
cannot represent arbitrary Unicode. Unsupported characters follow normal
fallback selection; low-level encoding substitutes `?`. Use the default subset
for normal Unicode documents and smaller PDF font payloads. Font declarations
are resolved separately per document, including the mode choice.

CFF1 OpenType bytes also use `Font.ttf(bytes)`. Named and CID-keyed CFF fonts
embed the full OpenType program as `/FontFile3`, with searchable text and
explicit glyph/CID mapping. CFF remains composite even when the document's
simple-TrueType setting is enabled; explicit `{ unicode: false }` for CFF
throws. CFF advances are read from hmtx; exact charstring ink bounds are not
computed. No CFF subsetting, CFF2, variable-font instancing, font collections
or raw Type1/PFB support is added. Supply a static OTF/TTF face. Full embedding
may increase PDF size; font bytes are supplied by the host and are not inside
the library bundle.

## Reusable forms, notes and annotation borders

```js
const stamp = new pw.PdfFormXObject({
  width: 120, height: 40,
  paint: canvas => {
    canvas.fillRect(0, 0, 120, 40, '#dbeafe');
    canvas.text('APPROVED', 8, 12, { fontSize: 12, color: '#1e40af' });
  }
});
const child = new pw.CustomPaint({
  size: { x: 240, y: 40 },
  painter: canvas => {
    canvas.drawForm(stamp, 0, 0);
    canvas.drawForm(stamp, 120, 0);
  }
});
new pw.TextAnnotation({ child, content: 'Please review', author: 'Reviewer' });
```

`drawForm(form, x, y, width?, height?)` uses PDF user coordinates (bottom-left,
y-up), like `drawImage`. `CustomPaint` supplies its local transformation.
The form's paint callback runs once on construction. Reuse the same form
instance across pages to share one PDF resource; nested forms, fonts, images
and shading/state resources are retained. Treat its resource snapshot as
immutable. Page annotations inside a form are rejected; wrap the placed form
with an annotation widget instead.

`AnnotationText` is the builder spelling for use with `Annotation`/text spans;
`TextAnnotation` wraps a child. Notes support content, author, subject, date,
color, icon and initial `open` state. Reader support determines how note icons
and borders are displayed. `PdfBorder({ width, style, dash })` supports
`solid`, `dashed`, `beveled`, `inset`, `underlined`. Plain border options still
work on geometric annotations; link builders accept an optional second
`{ border }` argument and `TextField` accepts `border`. This is annotation
metadata, separate from the painted widget's `Border`/`BorderSide`.

On the form-field review branch, `TextField({ fieldFlags: ['password'], ... })`
opens as an empty, editable password control. Saving discards its `value` and
`defaultValue`. Give all widgets of a shared field the same password setting.
For ordinary text fields, `textAlign` controls the initial appearance and
`fieldFlags: ['multiline']` enables line wrapping.

## Compatibility conveniences

`DefaultTextStyle.merge({ style, child, ... })` resolves and merges the inherited
style at layout/paint time; omitted text defaults remain inherited. It does
not mutate the parent theme. `PdfPageFormat` adds `a4`/other presets, units,
`copyWith`, `landscape`, `portrait`, available dimensions and `applyMargin`;
existing uppercase `PageFormat` presets remain valid. Its `marginAll` overrides
individual margins as upstream does. `equals` compares values; the numeric
hash is JavaScript-specific. `LineChartValue` aliases `PointChartValue`, now a
`ChartValue`. Low-level dictionaries support recursive `merge`, with stable
scalar/reference deduplication through `PdfArray.uniq`.

The [three gallery proofs](examples/fonts-objects-api-phases.mjs) cover these
features; [bundle measurements](docs/BUNDLE-SIZE.md) distinguish code size from
font assets and generated PDF size.

## Color values and device spaces

Use `PdfColors.blue` (the upstream Material palette) or construct `PdfColor`,
`PdfColorGrey`, `PdfColorCmyk`, `PdfColorHsv` or `PdfColorHsl`. Existing
`'#RRGGBB'` strings and normalized `[r, g, b]` tuples still work. Each normalized
component, including alpha, must be finite and in 0..1. Hue is in degrees,
0 inclusive to 360 exclusive.

```js
const cyan = new pw.PdfColorCmyk(1, 0, 0, 0);
const gray = new pw.PdfColorGrey(0.25);
const translucent = pw.PdfColor.fromHex('#ff000080');
const opaquePink = translucent.flatten(); // over white by default
const green = new pw.PdfColorHsv(120, 1, 1);
new pw.Text('CMYK text', { style: new pw.TextStyle({ color: cyan }) });
```

`fromHex` accepts 3, 6 or 8 hexadecimal digits, with optional `#`; 8 digits
mean RRGGBBAA. `fromInt`/`toInt` use unsigned AARRGGBB; `toHex` includes alpha.
Use `toCmyk`, `toHsv`, `toHsl`, `fromRYB` and copy methods as needed.
`withValues(alpha, red, green, blue)` uses positional arguments; null keeps
that component. Treat values as immutable and compare with `equals`, not `===`.
Inherited RGB copy methods return an RGB value even for gray/CMYK inputs;
construct a new gray/CMYK value to preserve that device space.

Solid paints and form/annotation arrays preserve gray and CMYK. Gradients,
SVG filters and outline metadata use RGB. Since phase 7.5 a color's alpha is
painted: fills and strokes emit a constant-alpha `/ExtGState`, multiplied by any
enclosing `Opacity`, and nested `Opacity` widgets multiply. Pass
`colorAlpha: false` to `Document`/`createPdf` (or `PdfDocument`) to ignore color
alpha. Gradient stops paint their alpha too, through a luminosity soft mask.
An image, pattern, direct shading or reusable form keeps its enclosing opacity
without inheriting the previous solid colour's alpha. Nested SVG `tspan`
opacity multiplies once with its text/group and fill/stroke opacity.
DeviceCMYK paint embeds no ICC profile; under [PDF/A](#pdfa) it needs a CMYK
output intent profile.
Upstream's `isLight`/`isDark` threshold and harmony offsets are retained, with
the swapped getters corrected (white is light). `shade` and `monochromatic`
return opaque colors as upstream does.
See the [color gallery](examples/colors-phase-6.7.mjs).

## Layout performance

Treat `BoxConstraints` values as immutable. `enforce()` may return the same
instance when no value changes; do not depend on a fresh identity or mutate
its fields from JavaScript. Flex pagination and ASCII text optimizations need
no caller configuration. Custom line splitters are still called for ASCII
words, and hyphenation and Unicode whitespace retain their behavior.

Use the [layout example](examples/layout-performance-phase-6.6.mjs) and
[benchmark instructions](docs/PERFORMANCE.md) for comparisons. Local Node/V8
timings do not establish ClearScript or whole-document performance.

## Other implemented document features

Models may use their learned [dart_pdf](https://github.com/DavBfr/dart_pdf) structure to compose these available
features, while checking the TypeScript declarations for exact constructors:

- Charts: `Chart`, cartesian/radial/pie grids and bar/line/point/pie data sets.
  A single positive `PieDataSet` fills the whole pie, regardless of its value
  (for example, 1 or 75). Set `innerRadius` for a donut. Complete circles
  ignore slice `offset`; partial slices retain it. Do not add a dummy slice or
  adjust values to work around floating-point seams. See
  [the full-circle example](examples/pie-full-circle-phase-6.2.mjs).
- Barcodes: `Barcode`, `BarcodeWidget`, including QR and PDF417.
- Navigation: `UrlLink`, `Link`, `Anchor`, headers, outlines and table of content.
- Forms: `TextField`, `ChoiceField`, `Checkbox` and `FlatButton`.
- Decorations: borders, radii, gradients, opacity, clipping, fitted images and
  vector shadows.
- Utility widgets: icons, progress indicators, placeholders, logos,
  `Watermark`, `Footer`, `GridPaper`, shapes and geometric annotations.
- Metadata: title, author, subject, keywords, `creationDate`, caller-supplied XMP and page labels.

### Stream compression

Streams are deflated by default, which usually matters more than anything else
about the file's size: decoded PNG/Raw images are embedded as compressed sample
streams, while JPEG sources keep their existing `/DCTDecode` bytes. A logo or a
flat background can collapse by one to two orders of magnitude. Nothing is
needed to turn it on.

```js
new pw.Document({ compress: false });   // trade file size back for speed
```

Turn it off only when generation time is the binding constraint — the compressor
is JavaScript, so a document dominated by large images spends real milliseconds
in it. Data that already carries its own filter, such as a JPEG, is never
recompressed, and the XMP metadata packet is always left plain.

## PDF/A

*1.0.0.* Pass `pdfa` to `Document` (or to `createPdf`'s options) to write
PDF/A-2 or PDF/A-3, level B or U:

```js
const doc = new pw.Document({
  title: 'Invoice 2026-001', author: 'Acme', creationDate: new Date(),
  // PDF/A forbids fonts that are not embedded: never leave the Helvetica default.
  theme: pw.ThemeData.withFont({
    base: pw.Font.ttf(regularBytes), bold: pw.Font.ttf(boldBytes),
    italic: pw.Font.ttf(italicBytes), boldItalic: pw.Font.ttf(boldItalicBytes)
  }),
  pdfa: {
    part: 3,                      // 2 or 3 (default 3)
    conformance: 'B',             // 'B' (default) or 'U'
    colorProfile: iccBytes,       // required: the caller's ICC profile, e.g. sRGB2014.icc
    outputCondition: 'sRGB IEC61966-2.1',
    attachments: [{               // PDF/A-3 only
      name: 'factur-x.xml', data: invoiceXml, mimeType: 'text/xml',
      relationship: 'Alternative', description: 'Factur-X invoice'
    }],
    extensionRdf: new pw.PdfaFacturxRdf().create({ conformanceLevel: 'EN 16931' })
  }
});
```

- The library writes the `/GTS_PDFA1` output intent (`/N` from the profile),
  an XMP packet generated from the document metadata that agrees with `/Info`,
  a trailer `/ID` derived from the content (so `save()` is repeatable for a
  fixed `creationDate`), PDF/A-3 `/EmbeddedFiles` with `/AF`, and a normal
  appearance on every annotation except links.
- Supply a real ICC profile as bytes; the library ships none.
  `examples/assets/JsPdfSrgbExample.icc` is a port-authored test profile, not
  for production. RGB, CMYK and gray monitor or output profiles are accepted.
- Do not pass `xmpMetadata` with `pdfa`; it throws. Add custom XMP properties
  through `extensionRdf`, which must be valid RDF that declares any
  non-standard schema with a PDF/A extension schema, as `PdfaFacturxRdf` does.
- `new Document()` throws for `part: 1` (it forbids transparency), level `'A'`,
  a malformed or unsuitable ICC profile, and attachments outside part 3.
  `save()` throws for a standard Type1 font anywhere (theme defaults, a
  `Font.helvetica()`, a `Font.zapfDingbats()`), `PdfColorCmyk` or CMYK JPEGs
  under an RGB profile (and RGB paint, images, gradients or soft masks under a
  CMYK or gray profile), annotation colours without an RGB profile, a font
  with `protect: true` under level U, pages outside 3–14,400 points and `q`
  nesting deeper than 28. Gray paint is always allowed.
- Not checked: characters a font cannot draw (they reference `.notdef`; give
  `fontFallback` fonts that cover the text), Arabic marks with zero advance,
  simple-TrueType `cmap` requirements and the content of `extensionRdf`.
- The PDF/A-3B example passed veraPDF 1.30.4 during PR #15 review; see the
  [sample validation record](examples/benchmarks/pdfa-review-pr15.json).
  This covers that sample. Validate production output with a PDF/A validator.

`PdfaRdf({ title, …, part, conformance }).create()` returns an XMP packet
string and `PdfaFacturxRdf().create()` the Factur-X RDF; both escape their
values. See the [PDF/A example](examples/pdfa-phase-6.11.mjs).

## Important differences and limits

- Library code is synchronous and host-neutral.
- `Page.build` returns one widget; `MultiPage.build` returns an array.
- Widget layout uses top-left coordinates with the y-axis pointing down.
  Low-level `PdfCanvas` operations, including `drawForm`, use PDF user
  coordinates (bottom-left, y-up); respect transforms installed by widgets.
- Text uses UAX #9 bidi per line and shapes Arabic through the font's
  presentation-form code points; OpenType GSUB/GPOS tables are not read, so
  fonts that join only through GSUB are unsupported.
- Progress indicators on an unbounded axis need `fallbackWidth` (and
  `fallbackHeight` for the circular one) or they throw a `RangeError`
  (*1.0.0*).
- PDF/A output is limited to parts 2 and 3, levels B and U; the PDF/A-3B
  example passed veraPDF 1.30.4. Supplying your own XMP or using CMYK without `pdfa`
  does not establish conformance. See [PDF/A](#pdfa).
- Reading or rasterizing existing PDFs is not supported.
- Encryption, digital signatures and `Signature` are out of scope.
- An indivisible widget or table row taller than a complete page cannot paginate.

## Output handling

Keep generation independent from the host:

```js
export function generate(model) {
  const document = new pw.Document();
  document.addPage(new pw.Page({
    build: () => new pw.Text(model.message)
  }));
  return document.save();
}
```

Node, a browser or a V8 host may then write, download, transmit or store the
returned bytes using its own APIs.

## Final checklist for generated code

Before returning code, verify that it:

- imports `js_pdf` as `pw` or imports actual named exports;
- creates a `Document` and adds `Page`/`MultiPage` sections;
- uses `new` for widget constructors;
- converts Dart named parameters into JavaScript options objects;
- returns one widget from `Page.build` and an array from `MultiPage.build`;
- calls synchronous `document.save()` without `await`;
- receives external assets as bytes or strings instead of loading them internally;
- passes a `dpi` to every image provider whose source may exceed its drawn size;
- uses only APIs exported by the installed version;
- does not emit Dart syntax, Flutter widgets, React components or JSX;
- does not use the port-specific `createPdf` helper.
