<!--
 js_pdf ported examples index.
 Copyright (C) 2026, Romulo Campos
 Licensed under the Apache License, Version 2.0.
-->

# Original dart_pdf examples

These files are JavaScript ports of the examples at upstream commit
`bdb6f81dcb453360c58d6dceb628d95d154a1f13`:

| JavaScript port | Original Dart source |
|---|---|
| `hello-world.mjs` | `pdf/example/main.dart` |
| `calendar.mjs` | `demo/lib/examples/calendar.dart` |
| `certificate.mjs` | `demo/lib/examples/certificate.dart` |
| `document.mjs` | `demo/lib/examples/document.dart` |
| `invoice.mjs` | `demo/lib/examples/invoice.dart` |
| `report.mjs` | `demo/lib/examples/report.dart` |
| `resume.mjs` | `demo/lib/examples/resume.dart` |
| `server.mjs` | `demo/lib/examples/server.dart` |

The ports retain the complete feature surface used by their Dart originals.
They are parity probes, not reduced visual approximations. `requireFeatures()`
validates the required public APIs before each document is built; since phase
5.7, all requirements of the retained example set are satisfied and the
remaining retained widget surface has a dedicated visual proof.

Run all examples:

```sh
npm run examples        # builds first
npm run phase-examples  # retained visual proofs for completed phases
npm run example:production-pagination  # Inseparable production regression
```

Successful PDFs are written to `out/`. Failures are collected in
`generation-results.json`; one failure does not stop the remaining examples.
The assets and fonts are the same resources referenced by the Dart examples.
Both runners place generated PDFs in `out/`.

Licenses, copyright notices and provenance for the bundled fonts and visual
resources are recorded in
[`assets/THIRD-PARTY-NOTICES.md`](assets/THIRD-PARTY-NOTICES.md).

`annotations-phase-5.3.mjs` is the focused visual proof for whole-widget URL
links, inline span annotations and internal named destinations.
`icons-phase-5.4.mjs` proves themed glyph size, colour, opacity and RTL
mirroring using the retained Material Icons font.
`progress-phase-5.5.mjs` compares circular values, track colours, stroke widths,
elliptical constraints and linear values/heights.
`forms-phase-5.6.mjs` covers AcroForm fields and document metadata.
`widgets-phase-5.7.mjs` covers every widget added in phase 5.7, including
atomic pagination, lists, shape/path widgets, grid-paper presets, inherited and
delayed builds, directionality, watermarks, footers, outlines and native
geometric annotations. `production-pagination.mjs` is the English production
case proving that `Inseparable` moves a chart title and chart together.
`directional-layout-phase-6.9.mjs` shows right-to-left rows, tables, grids and
wraps with directional insets and alignment. Its last page includes an explicitly
left-to-right table with two narrow widgets aligned to the outside edges. `pdfa-phase-6.11.mjs` is a
PDF/A-3B invoice with an embedded Factur-X XML and the documents PDF/A refuses;
it needs `assets/OpenSans-*.ttf` and `assets/JsPdfSrgbExample.icc`, a
port-authored test profile (not for production, not verified with veraPDF).
The 1.0-series proofs are
`serialization-phase-7.1.mjs` (text strings, names, outlines, page labels,
shared fields, TOC), `fonts-phase-7.2.mjs` (ToUnicode, WinAnsi coverage,
hinting), `text-bidi-phase-7.3.mjs` (wrapped Arabic in reading order and break
rules; it needs `assets/JsPdfArabicExample.ttf`), `svg-phase-7.4.mjs`
(viewports, hidden layers, tspan runs, alpha, malformed input),
`graphics-phase-7.5.mjs` (colour alpha, nested opacity, arcs) and
`layout-phase-7.6.mjs` (tables, rotated boxes, chart axes, unbounded guards and
split containers).

`npm run examples` now generates the complete 8/8 upstream set.

`review-pr15.mjs`, also in the browser gallery and `npm run phase-examples`,
reproduces the release review corrections: transparent backgrounds before
images/gradients, nested tspan opacity, and directional text/flex margins.

## Roadmap gates

Each example is the acceptance test for a specific roadmap phase: the phase that
lands its *last* missing API. See
[docs/ROADMAP.md § Example gates](../docs/ROADMAP.md#example-gates) for the
per-phase breakdown of which APIs each one is still waiting on.

| Example | Unlocks at | What it proves |
|---|---|---|
| `hello-world` | ✅ init | document, page, text, serializer |
| `calendar` | ✅ **3.6** | TTF + theming + SVG + grid layout |
| `certificate` | ✅ **3.9** | absolute positioning, transforms, rich text |
| `report` | ✅ **5.1** | charts and tables — the only example needing no SVG and no images |
| `invoice` | ✅ **5.2** | tables, decoration, barcodes |
| `document` | ✅ **5.3** | long-form content: headers, paragraphs, TOC, links |
| `server` | ✅ **5.3** | charts + SVG + links together |
| `resume` | ✅ **5.5** | everything: images, icons, clipping, partitions, progress |

When a phase lands, run `npm run examples`, commit the refreshed
`generation-results.json`, and inspect the PDFs the phase was supposed to
unlock.
