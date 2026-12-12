import type { ColorInput } from './color.ts';
import type { PdfFont } from './font/font.ts';
import { PdfDict } from './format/dict.ts';
import type { PdfSoftMask } from './soft_mask.ts';
import { PdfGraphicState } from './graphic_state.ts';
import type { PdfShadingPattern } from './obj/pattern.ts';
import type { PdfShading } from './obj/shading.ts';
import type { PdfBorderOptions } from './obj/border.ts';
import type { PdfFormXObject } from './obj/formxobject.ts';
import type { PdfImage } from './obj/image.ts';
import type { PdfAnnotationSpec, PdfFormFieldAnnotation } from './obj/annotation.ts';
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
export interface FillOptions {
    /** Even-odd rather than the nonzero winding rule: `f*` instead of `f`. */
    readonly evenOdd?: boolean;
}
export interface StrokeOptions {
    /** Close the subpath before stroking: `s` instead of `S`. */
    readonly close?: boolean;
}
export interface FillAndStrokeOptions extends FillOptions, StrokeOptions {
}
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
export declare class PdfCanvas {
    readonly pageHeight: number;
    private readonly content;
    private readonly formNames;
    private commandCount;
    private readonly fontNames;
    private readonly stateNames;
    private readonly stateDicts;
    private readonly patternNames;
    private readonly patternDicts;
    private readonly shadingNames;
    private readonly shadingDicts;
    private readonly imageNames;
    private readonly softMaskNames;
    private readonly pageAnnotations;
    private currentSoftMask;
    private readonly softMaskStack;
    /**
     * The current transformation matrix, tracked so a widget can ask what space
     * it is drawing in. `q`/`Q` save and restore it, as they do in the reader.
     */
    private currentTransform;
    private readonly transformStack;
    private currentLetterSpacing;
    private currentWordSpacing;
    private readonly textSpacingStack;
    private textSpacingDirty;
    readonly colorAlpha: boolean;
    /**
     * Upstream's `_PdfGraphicsContext` alphas: the fill and stroke opacity an
     * enclosing `setGraphicState` established, which a colour's alpha multiplies,
     * then the fill and stroke constant alpha currently in force, so a redundant
     * `gs` is never written. Saved and restored with the CTM.
     */
    private alphas;
    private readonly alphaStack;
    constructor(pageHeight: number, { colorAlpha }?: PdfCanvasOptions);
    push(command: string): void;
    /** Widget-space (top-left, y-down) to PDF user space. */
    toPdfY(top: number): number;
    /** A widget-space point after the canvas transformation currently in force. */
    transformWidgetPoint(x: number, top: number): {
        readonly x: number;
        readonly y: number;
    };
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
    addFont(font: PdfFont): string;
    /** The fonts this page drew with, mapped to the names it wrote for them. */
    get fonts(): ReadonlyMap<PdfFont, string>;
    /** The `/ExtGState` entries this page selected, by the name it wrote. */
    get graphicStates(): ReadonlyMap<string, PdfDict>;
    /** The `/Pattern` entries this page selected, by content-stream name. */
    get patterns(): ReadonlyMap<string, PdfDict>;
    /** The direct `/Shading` entries this page selected, by stream name. */
    get shadings(): ReadonlyMap<string, PdfDict>;
    get forms(): ReadonlyMap<PdfFormXObject, string>;
    /** Place a reusable form in PDF user space, like drawImage. */
    drawForm(form: PdfFormXObject, x: number, y: number, width?: number, height?: number): void;
    /** The images this page drew with, mapped to page-local `/I…` names. */
    get images(): ReadonlyMap<PdfImage, string>;
    /** Clickable rectangles registered while this page was painted. */
    get annotations(): readonly PdfAnnotationSpec[];
    /** Registers an annotation whose coordinates are already in PDF space. */
    addAnnotation(annotation: PdfAnnotationSpec): void;
    addUrlLink(destination: string, x: number, top: number, width: number, height: number, border?: PdfBorderOptions): void;
    addNamedLink(destination: string, x: number, top: number, width: number, height: number, border?: PdfBorderOptions): void;
    private addLink;
    addFormField(field: Omit<PdfFormFieldAnnotation, 'rect' | 'appearanceMatrix'>, x: number, top: number, width: number, height: number): void;
    private addImage;
    /**
     * `q`. Upstream calls this `saveContext`; `save` is kept as the name the
     * port's own widgets have used since before the graphics context existed.
     */
    saveContext(): void;
    /** `Q`, restoring the CTM this canvas last saved. A no-op if nothing was saved. */
    restoreContext(): void;
    save(): void;
    restore(): void;
    /** `cm`, post-multiplied onto the current transform exactly as the reader does. */
    setTransform(matrix: PdfMatrix): void;
    getTransform(): PdfMatrix;
    /**
     * `gs`, selecting an `/ExtGState`. States with equal values share one name,
     * so a page that draws fifty half-transparent boxes writes one dictionary.
     *
     * `gs` sets constant alpha absolutely, so an opacity is multiplied here by
     * the one already established: an `Opacity` inside an `Opacity` composes
     * instead of replacing it (#1980 L56).
     */
    setGraphicState(state: PdfGraphicState): string | null;
    /**
     * Put a colour's alpha in force. PDF carries constant alpha only in an
     * `/ExtGState`, never in `rg`/`k`/`g`, so without this every translucent fill
     * and stroke painted opaque (#1980 L54). Anything that is not a `PdfColor`,
     * including a null from plain JS, counts as opaque.
     */
    private setColorAlpha;
    private emitGraphicState;
    setSoftMask(mask: PdfSoftMask): string;
    getSoftMask(): PdfSoftMask | null;
    private addPattern;
    setFillPattern(pattern: PdfShadingPattern): string;
    setStrokePattern(pattern: PdfShadingPattern): string;
    /** Register and paint a shading directly with PDF's `sh` operator. */
    drawShading(shading: PdfShading): string;
    /** Draw an image in PDF user space, applying its stored EXIF-style orientation. */
    drawImage(image: PdfImage, x: number, y: number, width?: number, height?: number): void;
    moveTo(x: number, y: number): void;
    lineTo(x: number, y: number): void;
    /**
     * A cubic Bézier to `(x3, y3)`, with `(x1, y1)` and `(x2, y2)` as the control
     * points at the start and the end.
     */
    curveTo(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number): void;
    closePath(): void;
    drawLine(x1: number, y1: number, x2: number, y2: number): void;
    drawRect(x: number, y: number, width: number, height: number): void;
    drawBox(box: PdfRect): void;
    /** A rounded rectangle with horizontal radius `rh` and vertical radius `rv`. */
    drawRRect(x: number, y: number, width: number, height: number, rv: number, rh: number): void;
    /** Pass `clockwise: false` to wind the other way, which cuts a hole in a fill. */
    drawEllipse(x: number, y: number, r1: number, r2: number, clockwise?: boolean): void;
    /**
     * An elliptical arc from the current point to `(x2, y2)` with radii
     * `(rx, ry)`, converted to cubic Béziers. This is SVG's `A` command, and the
     * centre is derived from the endpoints per the SVG implementation notes.
     */
    bezierArc(x1: number, y1: number, rx: number, ry: number, x2: number, y2: number, { large, sweep, phi }?: BezierArcOptions): void;
    private vectorAngle;
    private endToCenterParameters;
    private bezierArcFromCentre;
    fillPath({ evenOdd }?: FillOptions): void;
    strokePath({ close }?: StrokeOptions): void;
    fillAndStrokePath({ evenOdd, close }?: FillAndStrokeOptions): void;
    /** `W`/`W*`, optionally followed by the `n` that consumes the path. */
    clipPath({ evenOdd, end }?: ClipOptions): void;
    setLineWidth(width: number): void;
    setLineCap(cap: PdfLineCap): void;
    setLineJoin(join: PdfLineJoin): void;
    setMiterLimit(limit: number): void;
    /**
     * `[2 1] 0 d` alternates 2 units on, 1 off. An empty array restores a solid
     * line, which is what upstream's default argument does.
     */
    setLineDashPattern(array?: readonly number[], phase?: number): void;
    setFillColor(color: ColorInput): void;
    setStrokeColor(color: ColorInput): void;
    setColor(color: ColorInput): void;
    fillRect(x: number, top: number, width: number, height: number, color: ColorInput): void;
    strokeRect(x: number, top: number, width: number, height: number, color: ColorInput, lineWidth?: number): void;
    text(text: string, x: number, baselineFromTop: number, style: CanvasTextStyle): void;
    /** Draw text at a PDF user-space baseline, for vector formats such as SVG. */
    drawString(font: PdfFont, fontSize: number, text: string, x: number, y: number, renderingMode?: 0 | 1 | 2 | 7): void;
    line(x1: number, top1: number, x2: number, top2: number, color?: ColorInput, lineWidth?: number): void;
    circle(cx: number, topCenter: number, radius: number, { fill, stroke, lineWidth }?: CircleOptions): void;
    output(): string;
    /** Content-stream bytes, including the final line break. */
    outputBytes(): Uint8Array;
    /** Finalize the content and release the canvas's growable backing buffer. */
    takeOutputBytes(): Uint8Array;
}
