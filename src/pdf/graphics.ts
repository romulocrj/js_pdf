/*
 * Ported to JavaScript from https://github.com/DavBfr/dart_pdf
 *
 * Original work:
 * Copyright (C) 2017, David PHAM-VAN <dev.nfet.net@gmail.com>
 *
 * JavaScript port: https://github.com/romulocrj/js_pdf
 * Copyright (C) 2026, Romulo Campos
 *
 * This file has been substantially modified from the original Dart source.
 *
 * Licensed under the Apache License, Version 2.0.
 *
 * Original Dart sources ported into this file:
 *   - pdf/lib/src/pdf/graphics.dart
 *   - pdf/lib/src/pdf/graphic_state.dart
 *
 * Two coordinate systems meet in this file, and mixing them is the easiest bug
 * to write here:
 *
 *   - The **path API** — `moveTo`, `lineTo`, `curveTo`, `drawRect`,
 *     `drawEllipse`, `setTransform` and everything else added in phase 2.1 —
 *     takes PDF user space: y grows *upward* from the bottom of the page. These
 *     are direct ports of upstream and the numbers reach the content stream
 *     unchanged, which is what makes an upstream snippet translate literally and
 *     what lets a CTM compose the way SVG expects.
 *   - The **shape helpers** — `fillRect`, `strokeRect`, `line`, `circle`,
 *     `text` — take the widget layer's top-left, y-down coordinates and flip
 *     them. They predate the path API and are what the widgets call today.
 *
 * A widget reaching for the path API converts with `toPdfY`, and a widget
 * setting a transform conjugates it with `flipMatrix` from `matrix.ts`.
 *
 * Constant alpha follows upstream PR #1980 (Baghdady92): a `PdfColor`'s alpha
 * is painted through an `/ExtGState`, multiplied by the opacity an enclosing
 * `setGraphicState` established, and an opacity state multiplies the one in
 * force instead of replacing it. A fully opaque page writes no `gs` at all.
 */

import { colorOperator, PdfColor } from './color.ts';
import type { ColorInput } from './color.ts';
import type { PdfFont } from './font/font.ts';
import { defaultPdfFont } from './font/type1_fonts.ts';
import { PdfDict } from './format/dict.ts';
import { PdfStream } from './format/stream.ts';
import { PdfSoftMaskReference } from './soft_mask.ts';
import type { PdfSoftMask } from './soft_mask.ts';
import { formatNumber } from './format/num.ts';
import { PdfGraphicState } from './graphic_state.ts';
import type { PdfShadingPattern } from './obj/pattern.ts';
import type { PdfShading } from './obj/shading.ts';
import type { PdfBorderOptions } from './obj/border.ts';
import type { PdfFormXObject } from './obj/formxobject.ts';
import type { PdfImage } from './obj/image.ts';
import type {
  PdfAnnotationSpec,
  PdfFormFieldAnnotation,
  PdfLinkAnnotation
} from './obj/annotation.ts';
import { identityMatrix, multiplyMatrix, transformPoint } from './matrix.ts';
import type { PdfMatrix } from './matrix.ts';
import type { PdfRect } from './rect.ts';

/**
 * What `PdfCanvas.text` needs to write one run of text. Named for the canvas
 * rather than called `TextStyle`, which as of phase 1.4 is the widget-level
 * value type in `widgets/text_style.ts`; this is its resolved, drawable form.
 */
export interface CanvasTextStyle {
  readonly fontSize: number;
  readonly color: ColorInput;
  readonly font?: PdfFont;

  /** `Tc`, extra space per glyph. Omitted from the output when zero. */
  readonly letterSpacing?: number;

  /** Extra space per space character. Omitted when zero. */
  readonly wordSpacing?: number;
}

export interface CircleOptions {
  readonly fill?: ColorInput | null;
  readonly stroke?: ColorInput | null;
  readonly lineWidth?: number;
}

/**
 * The shape drawn at the ends of an open subpath. Upstream is an `enum` whose
 * `index` it writes; an `enum` is not erasable TypeScript, so this is a string
 * union and the operand is looked up.
 */
export type PdfLineCap = 'butt' | 'round' | 'square';

/** The shape drawn where two segments meet. */
export type PdfLineJoin = 'miter' | 'round' | 'bevel';

const LINE_CAP_OPERAND: Readonly<Record<PdfLineCap, number>> = Object.freeze({
  butt: 0,
  round: 1,
  square: 2
});

const LINE_JOIN_OPERAND: Readonly<Record<PdfLineJoin, number>> = Object.freeze({
  miter: 0,
  round: 1,
  bevel: 2
});

/** The ellipse four-spline constant, upstream's `_m4`. */
const M4 = 0.551784;

function operands(values: readonly number[]): string {
  return values.map(formatNumber).join(' ');
}

/**
 * A composite font cannot use `Tw`: PDF applies that operator only to the
 * single-byte code 32. A `TJ` adjustment after each encoded space produces the
 * same displacement for two-byte CIDs without expanding the text into bytes.
 */
function compositeTextOperand(
  font: PdfFont,
  text: string,
  wordSpacing: number,
  fontSize: number
): string {
  const parts: string[] = [];
  let run = '';
  const adjustment = formatNumber((-wordSpacing * 1000) / fontSize);

  for (const character of String(text)) {
    run += character;
    if (character === ' ') {
      parts.push(font.encodeText(run), adjustment);
      run = '';
    }
  }

  if (run !== '' || parts.length === 0) {
    parts.push(font.encodeText(run));
  }
  return `[${parts.join(' ')}]`;
}

export interface FillOptions {
  /** Even-odd rather than the nonzero winding rule: `f*` instead of `f`. */
  readonly evenOdd?: boolean;
}

export interface StrokeOptions {
  /** Close the subpath before stroking: `s` instead of `S`. */
  readonly close?: boolean;
}

export interface FillAndStrokeOptions extends FillOptions, StrokeOptions {}

export interface ClipOptions extends FillOptions {
  /**
   * Emit the `n` that ends the path. Upstream's default; pass `false` to paint
   * the same path as well as clip with it.
   */
  readonly end?: boolean;
}

export interface BezierArcOptions {
  readonly large?: boolean;
  readonly sweep?: boolean;
  /** X-axis rotation, in radians. */
  readonly phi?: number;
}

export interface PdfCanvasOptions {
  /**
   * Paint a `PdfColor`'s alpha as constant alpha. On by default, as upstream;
   * `false` ignores it, as the port did before 1.0. PDF/A-1 forbids
   * transparency. `PdfSettings` carries the same flag for a document.
   */
  readonly colorAlpha?: boolean;
}

/**
 * Content-stream builder for one page.
 *
 * Like upstream `PdfGraphics`, operators are appended to a byte buffer and
 * never re-read. Keeping bytes here avoids retaining one allocation per PDF
 * operator and then duplicating the complete page during string joining.
 */
export class PdfCanvas {
  readonly pageHeight: number;
  private readonly content = new PdfStream();
  private readonly formNames = new Map<PdfFormXObject, string>();
  private commandCount = 0;
  private readonly fontNames = new Map<PdfFont, string>();
  private readonly stateNames = new Map<string, string>();
  private readonly stateDicts = new Map<string, PdfDict>();
  private readonly patternNames = new Map<string, string>();
  private readonly patternDicts = new Map<string, PdfDict>();
  private readonly shadingNames = new Map<string, string>();
  private readonly shadingDicts = new Map<string, PdfDict>();
  private readonly imageNames = new Map<PdfImage, string>();
  private readonly softMaskNames = new Map<PdfSoftMask, string>();
  private readonly pageAnnotations: PdfAnnotationSpec[] = [];
  private currentSoftMask: PdfSoftMask | null = null;
  private readonly softMaskStack: Array<PdfSoftMask | null> = [];

  /**
   * The current transformation matrix, tracked so a widget can ask what space
   * it is drawing in. `q`/`Q` save and restore it, as they do in the reader.
   */
  private currentTransform: PdfMatrix = identityMatrix;
  private readonly transformStack: PdfMatrix[] = [];
  private currentLetterSpacing = 0;
  private currentWordSpacing = 0;
  private readonly textSpacingStack: Array<readonly [number, number]> = [];
  private textSpacingDirty = false;
  readonly colorAlpha: boolean;

  /**
   * Upstream's `_PdfGraphicsContext` alphas: the fill and stroke opacity an
   * enclosing `setGraphicState` established, which a colour's alpha multiplies,
   * then the fill and stroke constant alpha currently in force, so a redundant
   * `gs` is never written. Saved and restored with the CTM.
   */
  private alphas = [1, 1, 1, 1];
  private readonly alphaStack: number[][] = [];

  constructor(pageHeight: number, { colorAlpha = true }: PdfCanvasOptions = {}) {
    this.pageHeight = pageHeight;
    this.colorAlpha = colorAlpha;
  }

  push(command: string): void {
    if (this.commandCount > 0) {
      this.content.putByte(0x0a);
    }
    this.content.putString(command);
    this.commandCount++;
  }

  /** Widget-space (top-left, y-down) to PDF user space. */
  toPdfY(top: number): number {
    return this.pageHeight - top;
  }

  /** A widget-space point after the canvas transformation currently in force. */
  transformWidgetPoint(x: number, top: number): { readonly x: number; readonly y: number } {
    return transformPoint(this.currentTransform, x, this.toPdfY(top));
  }

  /**
   * Register `font` on this page and return the name a `Tf` operator should
   * use. Names are allocated in first-use order — `/F1`, `/F2`, … — and repeat
   * for the same font, so a page's `/Font` dictionary has one entry per font.
   *
   * Upstream derives the name from the font object's serial number instead
   * (`/F$objser`), which it can do because its `PdfFont` is an indirect object
   * from the moment it is created. Here a page is rendered to operators before
   * any document exists, so the name has to be page-local; `PdfDocument.addPage`
   * is what binds it to the font object. Consequence: two pages using the same
   * font both call it `/F1` and share one font object.
   */
  addFont(font: PdfFont): string {
    const existing = this.fontNames.get(font);
    if (existing !== undefined) {
      return existing;
    }

    const name = `/F${this.fontNames.size + 1}`;
    this.fontNames.set(font, name);
    return name;
  }

  /** The fonts this page drew with, mapped to the names it wrote for them. */
  get fonts(): ReadonlyMap<PdfFont, string> {
    return this.fontNames;
  }

  /** The `/ExtGState` entries this page selected, by the name it wrote. */
  get graphicStates(): ReadonlyMap<string, PdfDict> {
    return this.stateDicts;
  }

  /** The `/Pattern` entries this page selected, by content-stream name. */
  get patterns(): ReadonlyMap<string, PdfDict> {
    return this.patternDicts;
  }

  /** The direct `/Shading` entries this page selected, by stream name. */
  get shadings(): ReadonlyMap<string, PdfDict> {
    return this.shadingDicts;
  }

  get forms(): ReadonlyMap<PdfFormXObject, string> { return this.formNames; }

  /** Place a reusable form in PDF user space, like drawImage. */
  drawForm(form: PdfFormXObject, x: number, y: number, width = form.width, height = form.height): void {
    if (![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0) throw new RangeError('Invalid form placement');
    let name = this.formNames.get(form);
    if (name === undefined) { name = `/Xf${this.formNames.size + 1}`; this.formNames.set(form, name); }
    const command = `${formatNumber(width / form.width)} 0 0 ${formatNumber(height / form.height)} ${formatNumber(x)} ${formatNumber(y)} cm ${name} Do`;
    if (this.alphas[2] !== this.alphas[0] || this.alphas[3] !== this.alphas[1]) {
      this.saveContext();
      this.setColorAlpha(null, false);
      this.setColorAlpha(null, true);
      this.push(command);
      this.restoreContext();
    } else {
      this.push(`q ${command} Q`);
    }
  }

  /** The images this page drew with, mapped to page-local `/I…` names. */
  get images(): ReadonlyMap<PdfImage, string> {
    return this.imageNames;
  }

  /** Clickable rectangles registered while this page was painted. */
  get annotations(): readonly PdfAnnotationSpec[] {
    return this.pageAnnotations;
  }

  /** Registers an annotation whose coordinates are already in PDF space. */
  addAnnotation(annotation: PdfAnnotationSpec): void {
    this.pageAnnotations.push(annotation);
  }

  addUrlLink(destination: string, x: number, top: number, width: number, height: number, border?: PdfBorderOptions): void {
    this.addLink('url', destination, x, top, width, height, border);
  }

  addNamedLink(destination: string, x: number, top: number, width: number, height: number, border?: PdfBorderOptions): void {
    this.addLink('destination', destination, x, top, width, height, border);
  }

  private addLink(
    kind: PdfLinkAnnotation['kind'],
    destination: string,
    x: number,
    top: number,
    width: number,
    height: number,
    border?: PdfBorderOptions
  ): void {
    if (width <= 0 || height <= 0) return;
    const points = [
      this.transformWidgetPoint(x, top),
      this.transformWidgetPoint(x + width, top),
      this.transformWidgetPoint(x, top + height),
      this.transformWidgetPoint(x + width, top + height)
    ];
    const xs = points.map(point => point.x);
    const ys = points.map(point => point.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    this.pageAnnotations.push({
      kind,
      destination,
      border,
      rect: { x: minX, y: minY, width: maxX - minX, height: maxY - minY }
    });
  }

  addFormField(field: Omit<PdfFormFieldAnnotation, 'rect' | 'appearanceMatrix'>, x: number, top: number, width: number, height: number): void {
    if (width <= 0 || height <= 0) return;
    const points = [
      this.transformWidgetPoint(x, top),
      this.transformWidgetPoint(x + width, top),
      this.transformWidgetPoint(x, top + height),
      this.transformWidgetPoint(x + width, top + height)
    ];
    const xs = points.map(point => point.x);
    const ys = points.map(point => point.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const [a, b, c, d] = this.currentTransform;
    this.pageAnnotations.push({
      ...field,
      appearanceMatrix: a === 1 && b === 0 && c === 0 && d === 1 ? undefined : [a, b, c, d, 0, 0],
      rect: { x: minX, y: minY, width: maxX - minX, height: maxY - minY }
    });
  }

  private addImage(image: PdfImage): string {
    const existing = this.imageNames.get(image);
    if (existing !== undefined) return existing;
    const name = `/I${this.imageNames.size + 1}`;
    this.imageNames.set(image, name);
    return name;
  }

  // ---------------------------------------------------------------- context

  /**
   * `q`. Upstream calls this `saveContext`; `save` is kept as the name the
   * port's own widgets have used since before the graphics context existed.
   */
  saveContext(): void {
    this.push('q');
    this.transformStack.push(this.currentTransform);
    this.textSpacingStack.push([this.currentLetterSpacing, this.currentWordSpacing]);
    this.softMaskStack.push(this.currentSoftMask);
    this.alphaStack.push(this.alphas.slice());
  }

  /** `Q`, restoring the CTM this canvas last saved. A no-op if nothing was saved. */
  restoreContext(): void {
    const restored = this.transformStack.pop();
    const spacing = this.textSpacingStack.pop();
    const softMask = this.softMaskStack.pop();
    const alphas = this.alphaStack.pop();
    if (restored === undefined) {
      return;
    }
    this.push('Q');
    this.currentTransform = restored;
    this.alphas = alphas!;
    if (spacing !== undefined) {
      this.currentLetterSpacing = spacing[0];
      this.currentWordSpacing = spacing[1];
    }
    this.currentSoftMask = softMask ?? null;
  }

  save(): void {
    this.saveContext();
  }

  restore(): void {
    this.restoreContext();
  }

  /** `cm`, post-multiplied onto the current transform exactly as the reader does. */
  setTransform(matrix: PdfMatrix): void {
    this.push(`${operands(matrix)} cm`);
    this.currentTransform = multiplyMatrix(this.currentTransform, matrix);
  }

  getTransform(): PdfMatrix {
    return this.currentTransform;
  }

  /**
   * `gs`, selecting an `/ExtGState`. States with equal values share one name,
   * so a page that draws fifty half-transparent boxes writes one dictionary.
   *
   * `gs` sets constant alpha absolutely, so an opacity is multiplied here by
   * the one already established: an `Opacity` inside an `Opacity` composes
   * instead of replacing it (#1980 L56).
   */
  setGraphicState(state: PdfGraphicState): string | null {
    if (state.isEmpty) {
      return null;
    }

    const alphas = this.alphas;
    const fill = state.fillOpacity === null ? null : alphas[0]! * state.fillOpacity;
    const stroke = state.strokeOpacity === null ? null : alphas[1]! * state.strokeOpacity;
    const name = this.emitGraphicState(fill === state.fillOpacity && stroke === state.strokeOpacity
      ? state
      : new PdfGraphicState({ fillOpacity: fill, strokeOpacity: stroke, blendMode: state.blendMode }));
    if (fill !== null) alphas[0] = alphas[2] = fill;
    if (stroke !== null) alphas[1] = alphas[3] = stroke;
    return name;
  }

  /**
   * Put a colour's alpha in force. PDF carries constant alpha only in an
   * `/ExtGState`, never in `rg`/`k`/`g`, so without this every translucent fill
   * and stroke painted opaque (#1980 L54). Anything that is not a `PdfColor`,
   * including a null from plain JS, counts as opaque.
   */
  private setColorAlpha(color: ColorInput | null | undefined, stroke: boolean): void {
    if (!this.colorAlpha) return;
    const alphas = this.alphas;
    const index = stroke ? 1 : 0;
    const alpha = alphas[index]! * (color instanceof PdfColor ? color.alpha : 1);
    if (Math.abs(alpha - alphas[index + 2]!) < 1e-9) return;
    this.emitGraphicState(new PdfGraphicState(stroke ? { strokeOpacity: alpha } : { fillOpacity: alpha }));
    alphas[index + 2] = alpha;
  }

  private emitGraphicState(state: PdfGraphicState): string {
    const existing = this.stateNames.get(state.key);
    if (existing !== undefined) {
      this.push(`${existing} gs`);
      return existing;
    }

    const name = `/g${this.stateDicts.size + 1}`;
    this.stateNames.set(state.key, name);
    this.stateDicts.set(name, state.output());
    this.push(`${name} gs`);
    return name;
  }

  setSoftMask(mask: PdfSoftMask): string {
    this.currentSoftMask = mask;
    const existing = this.softMaskNames.get(mask);
    if (existing !== undefined) {
      this.push(`${existing} gs`);
      return existing;
    }
    const name = `/g${this.stateDicts.size + 1}`;
    const state = new PdfDict();
    state.set('/SMask', new PdfSoftMaskReference(mask));
    this.softMaskNames.set(mask, name);
    this.stateDicts.set(name, state);
    this.push(`${name} gs`);
    return name;
  }

  getSoftMask(): PdfSoftMask | null {
    return this.currentSoftMask;
  }

  private addPattern(pattern: PdfShadingPattern): string {
    const existing = this.patternNames.get(pattern.key);
    if (existing !== undefined) {
      return existing;
    }

    const name = `/p${this.patternDicts.size + 1}`;
    this.patternNames.set(pattern.key, name);
    this.patternDicts.set(name, pattern.output());
    return name;
  }

  setFillPattern(pattern: PdfShadingPattern): string {
    const name = this.addPattern(pattern);
    this.setColorAlpha(null, false);
    this.push(`/Pattern cs ${name} scn`);
    return name;
  }

  setStrokePattern(pattern: PdfShadingPattern): string {
    const name = this.addPattern(pattern);
    this.setColorAlpha(null, true);
    this.push(`/Pattern CS ${name} SCN`);
    return name;
  }

  /** Register and paint a shading directly with PDF's `sh` operator. */
  drawShading(shading: PdfShading): string {
    const dict = shading.output();
    const key = dict.toString();
    let name = this.shadingNames.get(key);
    if (name === undefined) {
      name = `/s${this.shadingDicts.size + 1}`;
      this.shadingNames.set(key, name);
      this.shadingDicts.set(name, dict);
    }
    // A shading has no solid colour alpha. Keep enclosing opacity and restore
    // the selected colour afterwards, just as placing an image or form does.
    const resetAlpha = this.alphas[2] !== this.alphas[0];
    if (resetAlpha) {
      this.saveContext();
      this.setColorAlpha(null, false);
    }
    this.push(`${name} sh`);
    if (resetAlpha) this.restoreContext();
    return name;
  }

  /** Draw an image in PDF user space, applying its stored EXIF-style orientation. */
  drawImage(image: PdfImage, x: number, y: number, width = image.width, height?: number): void {
    const resolvedHeight = height ?? image.height * width / image.width;
    const name = this.addImage(image);
    let matrix: PdfMatrix;
    switch (image.orientation) {
      case 'topRight':
        matrix = [-width, 0, 0, resolvedHeight, width + x, y];
        break;
      case 'bottomRight':
        matrix = [-width, 0, 0, -resolvedHeight, width + x, resolvedHeight + y];
        break;
      case 'bottomLeft':
        matrix = [width, 0, 0, -resolvedHeight, x, resolvedHeight + y];
        break;
      case 'leftTop':
        matrix = [0, -resolvedHeight, -width, 0, width + x, resolvedHeight + y];
        break;
      case 'rightTop':
        matrix = [0, -resolvedHeight, width, 0, x, resolvedHeight + y];
        break;
      case 'rightBottom':
        matrix = [0, resolvedHeight, width, 0, x, y];
        break;
      case 'leftBottom':
        matrix = [0, resolvedHeight, -width, 0, width + x, y];
        break;
      default:
        matrix = [width, 0, 0, resolvedHeight, x, y];
        break;
    }
    this.saveContext();
    this.setColorAlpha(null, false);
    this.push(`${operands(matrix)} cm`);
    this.push(`${name} Do`);
    this.restoreContext();
  }

  // ------------------------------------------------------------ path building

  moveTo(x: number, y: number): void {
    this.push(`${operands([x, y])} m`);
  }

  lineTo(x: number, y: number): void {
    this.push(`${operands([x, y])} l`);
  }

  /**
   * A cubic Bézier to `(x3, y3)`, with `(x1, y1)` and `(x2, y2)` as the control
   * points at the start and the end.
   */
  curveTo(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number): void {
    this.push(`${operands([x1, y1, x2, y2, x3, y3])} c`);
  }

  closePath(): void {
    this.push('h');
  }

  drawLine(x1: number, y1: number, x2: number, y2: number): void {
    this.moveTo(x1, y1);
    this.lineTo(x2, y2);
  }

  drawRect(x: number, y: number, width: number, height: number): void {
    this.push(`${operands([x, y, width, height])} re`);
  }

  drawBox(box: PdfRect): void {
    this.drawRect(box.x, box.y, box.width, box.height);
  }

  /** A rounded rectangle with horizontal radius `rh` and vertical radius `rv`. */
  drawRRect(x: number, y: number, width: number, height: number, rv: number, rh: number): void {
    this.moveTo(x, y + rv);
    this.curveTo(x, y - M4 * rv + rv, x - M4 * rh + rh, y, x + rh, y);
    this.lineTo(x + width - rh, y);
    this.curveTo(x + M4 * rh + width - rh, y, x + width, y - M4 * rv + rv, x + width, y + rv);
    this.lineTo(x + width, y + height - rv);
    this.curveTo(
      x + width,
      y + M4 * rv + height - rv,
      x + M4 * rh + width - rh,
      y + height,
      x + width - rh,
      y + height
    );
    this.lineTo(x + rh, y + height);
    this.curveTo(x - M4 * rh + rh, y + height, x, y + M4 * rv + height - rv, x, y + height - rv);
    this.lineTo(x, y + rv);
  }

  /** Pass `clockwise: false` to wind the other way, which cuts a hole in a fill. */
  drawEllipse(x: number, y: number, r1: number, r2: number, clockwise = true): void {
    this.moveTo(x, y - r2);
    if (clockwise) {
      this.curveTo(x + M4 * r1, y - r2, x + r1, y - M4 * r2, x + r1, y);
      this.curveTo(x + r1, y + M4 * r2, x + M4 * r1, y + r2, x, y + r2);
      this.curveTo(x - M4 * r1, y + r2, x - r1, y + M4 * r2, x - r1, y);
      this.curveTo(x - r1, y - M4 * r2, x - M4 * r1, y - r2, x, y - r2);
    } else {
      this.curveTo(x - M4 * r1, y - r2, x - r1, y - M4 * r2, x - r1, y);
      this.curveTo(x - r1, y + M4 * r2, x - M4 * r1, y + r2, x, y + r2);
      this.curveTo(x + M4 * r1, y + r2, x + r1, y + M4 * r2, x + r1, y);
      this.curveTo(x + r1, y - M4 * r2, x + M4 * r1, y - r2, x, y - r2);
    }
  }

  /**
   * An elliptical arc from the current point to `(x2, y2)` with radii
   * `(rx, ry)`, converted to cubic Béziers. This is SVG's `A` command, and the
   * centre is derived from the endpoints per the SVG implementation notes.
   */
  bezierArc(
    x1: number,
    y1: number,
    rx: number,
    ry: number,
    x2: number,
    y2: number,
    { large = false, sweep = false, phi = 0 }: BezierArcOptions = {}
  ): void {
    if (x1 === x2 && y1 === y2) {
      // Identical endpoints: the SVG spec says to omit the segment entirely.
      return;
    }

    if (Math.abs(rx) <= 1e-10 || Math.abs(ry) <= 1e-10) {
      this.lineTo(x2, y2);
      return;
    }

    if (phi !== 0) {
      // The centre-parameter form cannot express a rotated ellipse, so solve
      // the arc with both endpoints rotated into the ellipse's own axes and
      // rotate every emitted point back. Upstream moves the start point to the
      // origin and undoes the rotation but never maps the curve back, so a
      // rotated arc was drawn near the origin; the port inherited that.
      const cos = Math.cos(phi);
      const sin = Math.sin(phi);
      this.endToCenterParameters(
        cos * x1 + sin * y1, cos * y1 - sin * x1, cos * x2 + sin * y2, cos * y2 - sin * x2,
        large, sweep, rx, ry, [cos, sin, -sin, cos, 0, 0]
      );
    } else {
      this.endToCenterParameters(x1, y1, x2, y2, large, sweep, rx, ry);
    }
  }

  private vectorAngle(ux: number, uy: number, vx: number, vy: number): number {
    const d = Math.sqrt(ux * ux + uy * uy) * Math.sqrt(vx * vx + vy * vy);
    if (d === 0) {
      return 0;
    }

    let c = (ux * vx + uy * vy) / d;
    if (c < -1) c = -1;
    else if (c > 1) c = 1;

    const s = ux * vy - uy * vx;
    c = Math.acos(c);
    return Math.sign(c) === Math.sign(s) ? c : -c;
  }

  private endToCenterParameters(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    large: boolean,
    sweep: boolean,
    rx: number,
    ry: number,
    rotation?: PdfMatrix
  ): void {
    rx = Math.abs(rx);
    ry = Math.abs(ry);

    const x1d = 0.5 * (x1 - x2);
    const y1d = 0.5 * (y1 - y2);

    let r = (x1d * x1d) / (rx * rx) + (y1d * y1d) / (ry * ry);
    if (r > 1) {
      const rr = Math.sqrt(r);
      rx *= rr;
      ry *= rr;
      // #1980 L94: the scaled ellipse passes through both endpoints, so the
      // centre lies on the chord and its factor is 0. Recomputing the ratio
      // left it at 1 and put the centre a whole radius away, which made every
      // half circle that rounds over 1 miss its end point.
      r = 0;
    } else if (r !== 0) {
      r = 1 / r - 1;
    }

    if (r > -1e-10 && r < 0) {
      r = 0;
    }

    r = Math.sqrt(r);
    if (large === sweep) {
      r = -r;
    }

    const cxd = (r * rx * y1d) / ry;
    const cyd = -(r * ry * x1d) / rx;

    const cx = cxd + 0.5 * (x1 + x2);
    const cy = cyd + 0.5 * (y1 + y2);

    const theta = this.vectorAngle(1, 0, (x1d - cxd) / rx, (y1d - cyd) / ry);
    const tau = Math.PI * 2;
    // Dart's `%` on doubles returns a non-negative remainder; JavaScript's does
    // not, so the sign has to be normalized before the sweep correction below.
    let dTheta =
      this.vectorAngle((x1d - cxd) / rx, (y1d - cyd) / ry, (-x1d - cxd) / rx, (-y1d - cyd) / ry) % tau;
    if (dTheta < 0) {
      dTheta += tau;
    }

    if (!sweep && dTheta > 0) {
      dTheta -= tau;
    } else if (sweep && dTheta < 0) {
      dTheta += tau;
    }

    this.bezierArcFromCentre(cx, cy, rx, ry, -theta, -dTheta, rotation);
  }

  private bezierArcFromCentre(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    startAngle: number,
    extent: number,
    rotation?: PdfMatrix
  ): void {
    let fragmentsCount: number;
    let fragmentsAngle: number;

    if (Math.abs(extent) <= Math.PI / 2) {
      fragmentsCount = 1;
      fragmentsAngle = extent;
    } else {
      fragmentsCount = Math.ceil(Math.abs(extent) / (Math.PI / 2));
      fragmentsAngle = extent / fragmentsCount;
    }

    if (fragmentsAngle === 0) {
      return;
    }

    const halfFragment = fragmentsAngle * 0.5;
    let kappa = Math.abs((4 / 3) * (1 - Math.cos(halfFragment)) / Math.sin(halfFragment));
    if (fragmentsAngle < 0) {
      kappa = -kappa;
    }

    let theta = startAngle;
    const startFragment = theta + fragmentsAngle;

    let c1 = Math.cos(theta);
    let s1 = Math.sin(theta);
    for (let i = 0; i < fragmentsCount; i++) {
      const c0 = c1;
      const s0 = s1;
      theta = startFragment + i * fragmentsAngle;
      c1 = Math.cos(theta);
      s1 = Math.sin(theta);
      const points = [
        cx + rx * (c0 - kappa * s0),
        cy - ry * (s0 + kappa * c0),
        cx + rx * (c1 + kappa * s1),
        cy - ry * (s1 - kappa * c1),
        cx + rx * c1,
        cy - ry * s1
      ];
      if (rotation !== undefined) {
        for (let j = 0; j < 6; j += 2) {
          const point = transformPoint(rotation, points[j]!, points[j + 1]!);
          points[j] = point.x;
          points[j + 1] = point.y;
        }
      }
      this.push(`${operands(points)} c`);
    }
  }

  // ----------------------------------------------------------- path painting

  fillPath({ evenOdd = false }: FillOptions = {}): void {
    this.push(evenOdd ? 'f*' : 'f');
  }

  strokePath({ close = false }: StrokeOptions = {}): void {
    this.push(close ? 's' : 'S');
  }

  fillAndStrokePath({ evenOdd = false, close = false }: FillAndStrokeOptions = {}): void {
    this.push(`${close ? 'b' : 'B'}${evenOdd ? '*' : ''}`);
  }

  /** `W`/`W*`, optionally followed by the `n` that consumes the path. */
  clipPath({ evenOdd = false, end = true }: ClipOptions = {}): void {
    this.push(`W${evenOdd ? '*' : ''}${end ? ' n' : ''}`);
  }

  // -------------------------------------------------------------- pen state

  setLineWidth(width: number): void {
    this.push(`${formatNumber(width)} w`);
  }

  setLineCap(cap: PdfLineCap): void {
    this.push(`${LINE_CAP_OPERAND[cap]} J`);
  }

  setLineJoin(join: PdfLineJoin): void {
    this.push(`${LINE_JOIN_OPERAND[join]} j`);
  }

  setMiterLimit(limit: number): void {
    if (limit < 1) {
      throw new RangeError('miter limit must be at least 1');
    }
    this.push(`${formatNumber(limit)} M`);
  }

  /**
   * `[2 1] 0 d` alternates 2 units on, 1 off. An empty array restores a solid
   * line, which is what upstream's default argument does.
   */
  setLineDashPattern(array: readonly number[] = [], phase = 0): void {
    this.push(`[${operands(array)}] ${formatNumber(phase)} d`);
  }

  setFillColor(color: ColorInput): void {
    this.push(colorOperator(color));
    this.setColorAlpha(color, false);
  }

  setStrokeColor(color: ColorInput): void {
    this.push(colorOperator(color, true));
    this.setColorAlpha(color, true);
  }

  setColor(color: ColorInput): void {
    this.setFillColor(color);
    this.setStrokeColor(color);
  }

  // ---------------------------------------------------- widget-space helpers

  // The one-command helpers put a colour's alpha in force before the command
  // that paints with it; an opaque colour writes nothing extra.

  fillRect(x: number, top: number, width: number, height: number, color: ColorInput): void {
    const bottom = this.pageHeight - top - height;
    this.setColorAlpha(color, false);
    this.push(`${colorOperator(color)} ${formatNumber(x)} ${formatNumber(bottom)} ${formatNumber(width)} ${formatNumber(height)} re f`);
  }

  strokeRect(x: number, top: number, width: number, height: number, color: ColorInput, lineWidth = 1): void {
    const bottom = this.pageHeight - top - height;
    this.setColorAlpha(color, true);
    this.push(`${colorOperator(color, true)} ${formatNumber(lineWidth)} w ${formatNumber(x)} ${formatNumber(bottom)} ${formatNumber(width)} ${formatNumber(height)} re S`);
  }

  text(text: string, x: number, baselineFromTop: number, style: CanvasTextStyle): void {
    const baseline = this.pageHeight - baselineFromTop;
    const fontSize = style.fontSize;
    const font = style.font ?? defaultPdfFont;
    const letterSpacing = style.letterSpacing ?? 0;
    const wordSpacing = style.wordSpacing ?? 0;
    const operatorWordSpacing = font.isComposite === true ? 0 : wordSpacing;

    const spacingOperators: string[] = [];
    if (letterSpacing === 0 && operatorWordSpacing === 0 && this.textSpacingDirty) {
      spacingOperators.push('0', 'Tc', '0', 'Tw');
      this.currentLetterSpacing = 0;
      this.currentWordSpacing = 0;
      this.textSpacingDirty = false;
    } else {
      if (letterSpacing !== this.currentLetterSpacing) {
        spacingOperators.push(formatNumber(letterSpacing), 'Tc');
        this.currentLetterSpacing = letterSpacing;
      }
      if (operatorWordSpacing !== this.currentWordSpacing) {
        spacingOperators.push(formatNumber(operatorWordSpacing), 'Tw');
        this.currentWordSpacing = operatorWordSpacing;
      }
      if (letterSpacing !== 0 || operatorWordSpacing !== 0) {
        this.textSpacingDirty = true;
      }
    }

    const usesTextArray = font.isComposite === true && wordSpacing !== 0;
    const textOperand = usesTextArray
      ? compositeTextOperand(font, text, wordSpacing, fontSize)
      : font.encodeText(text);

    this.setColorAlpha(style.color, false);
    const command = [
      'BT',
      this.addFont(font), formatNumber(fontSize), 'Tf',
      colorOperator(style.color),
      ...spacingOperators,
      '1 0 0 1', formatNumber(x), formatNumber(baseline), 'Tm',
      textOperand, usesTextArray ? 'TJ' : 'Tj',
      'ET'
    ].join(' ');
    this.push(command);
  }

  /** Draw text at a PDF user-space baseline, for vector formats such as SVG. */
  drawString(
    font: PdfFont,
    fontSize: number,
    text: string,
    x: number,
    y: number,
    renderingMode: 0 | 1 | 2 | 7 = 0
  ): void {
    const mode = renderingMode === 0 ? [] : [String(renderingMode), 'Tr'];
    this.push([
      'BT',
      this.addFont(font), formatNumber(fontSize), 'Tf',
      ...mode,
      '1 0 0 -1', formatNumber(x), formatNumber(y), 'Tm',
      font.encodeText(text), 'Tj',
      'ET'
    ].join(' '));
  }

  line(x1: number, top1: number, x2: number, top2: number, color: ColorInput = '#000000', lineWidth = 1): void {
    const y1 = this.pageHeight - top1;
    const y2 = this.pageHeight - top2;
    this.setColorAlpha(color, true);
    this.push(`${colorOperator(color, true)} ${formatNumber(lineWidth)} w ${formatNumber(x1)} ${formatNumber(y1)} m ${formatNumber(x2)} ${formatNumber(y2)} l S`);
  }

  circle(cx: number, topCenter: number, radius: number, { fill = null, stroke = null, lineWidth = 1 }: CircleOptions = {}): void {
    const cy = this.pageHeight - topCenter;
    const k = 0.5522847498;
    const ox = radius * k;
    const oy = radius * k;
    const path = [
      `${formatNumber(cx + radius)} ${formatNumber(cy)} m`,
      `${formatNumber(cx + radius)} ${formatNumber(cy + oy)} ${formatNumber(cx + ox)} ${formatNumber(cy + radius)} ${formatNumber(cx)} ${formatNumber(cy + radius)} c`,
      `${formatNumber(cx - ox)} ${formatNumber(cy + radius)} ${formatNumber(cx - radius)} ${formatNumber(cy + oy)} ${formatNumber(cx - radius)} ${formatNumber(cy)} c`,
      `${formatNumber(cx - radius)} ${formatNumber(cy - oy)} ${formatNumber(cx - ox)} ${formatNumber(cy - radius)} ${formatNumber(cx)} ${formatNumber(cy - radius)} c`,
      `${formatNumber(cx + ox)} ${formatNumber(cy - radius)} ${formatNumber(cx + radius)} ${formatNumber(cy - oy)} ${formatNumber(cx + radius)} ${formatNumber(cy)} c`
    ].join(' ');

    if (fill) this.setColorAlpha(fill, false);
    if (stroke || !fill) this.setColorAlpha(stroke, true);
    if (fill && stroke) {
      this.push(`${colorOperator(fill)} ${colorOperator(stroke, true)} ${formatNumber(lineWidth)} w ${path} B`);
    } else if (fill) {
      this.push(`${colorOperator(fill)} ${path} f`);
    } else {
      this.push(`${colorOperator(stroke ?? '#000000', true)} ${formatNumber(lineWidth)} w ${path} S`);
    }
  }

  output(): string {
    const bytes = this.content.view();
    let result = '';
    const chunkSize = 8192;
    for (let index = 0; index < bytes.length; index += chunkSize) {
      result += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
    }
    return `${result}\n`;
  }

  /** Content-stream bytes, including the final line break. */
  outputBytes(): Uint8Array {
    const bytes = this.content.view();
    const result = new Uint8Array(bytes.length + 1);
    result.set(bytes);
    result[bytes.length] = 0x0a;
    return result;
  }

  /** Finalize the content and release the canvas's growable backing buffer. */
  takeOutputBytes(): Uint8Array {
    return this.content.take(0x0a);
  }
}
