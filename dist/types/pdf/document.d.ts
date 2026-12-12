import { PdfDataType } from './format/base.ts';
import type { PdfObjectBase, PdfSettings } from './format/object_base.ts';
import { PdfDict } from './format/dict.ts';
import { PdfStream } from './format/stream.ts';
import { PdfXrefTable } from './format/xref.ts';
import type { PdfFont } from './font/font.ts';
import { PdfCatalog } from './obj/catalog.ts';
import { PdfInfo } from './obj/info.ts';
import type { DocumentMetadata } from './obj/info.ts';
import { PdfObject } from './obj/object.ts';
import { PdfPage } from './obj/page.ts';
import { PdfPageList } from './obj/page_list.ts';
import type { PdfOutlineStyle } from './obj/outline.ts';
import type { PageSize } from './page_format.ts';
import type { Rgb } from './color.ts';
import { PdfImageObject } from './obj/image.ts';
import type { PdfImage } from './obj/image.ts';
import type { PdfAnnotationSpec } from './obj/annotation.ts';
import type { PdfPageLabel } from './obj/page_label.ts';
import type { PdfFormXObject } from './obj/formxobject.ts';
export type { DocumentMetadata } from './obj/info.ts';
/** One physical page, with its content stream already rendered to operators. */
export interface SerializedPage {
    readonly format: PageSize;
    readonly content: Uint8Array;
    /**
     * The fonts `content` drew with, mapped to the `/F…` names it wrote for them.
     * `PdfCanvas` chose the names; this is what turns them into `/Resources`.
     */
    readonly fonts: ReadonlyMap<PdfFont, string>;
    /** The `/ExtGState` dictionaries `content` selected, by the name it wrote. */
    readonly graphicStates?: ReadonlyMap<string, PdfDict>;
    /** The direct shading-pattern dictionaries `content` selected. */
    readonly patterns?: ReadonlyMap<string, PdfDict>;
    /** The direct shading dictionaries selected by an `sh` operator. */
    readonly shadings?: ReadonlyMap<string, PdfDict>;
    /** The image resources `content` selected, by their page-local names. */
    readonly images?: ReadonlyMap<PdfImage, string>;
    /** Link and form annotations registered while the page was painted. */
    readonly annotations?: readonly PdfAnnotationSpec[];
    readonly forms?: ReadonlyMap<PdfFormXObject, string>;
}
export interface SerializedOutline {
    readonly title: string;
    readonly level: number;
    readonly anchor: string;
    /** One-based physical page number. */
    readonly page: number;
    /** Destination coordinate in PDF bottom-left space. */
    readonly y: number;
    readonly color?: Rgb | null;
    readonly style?: PdfOutlineStyle;
}
export interface SerializedDestination {
    readonly name: string;
    /** One-based physical page number. */
    readonly page: number;
    readonly x?: number | null;
    readonly y?: number | null;
    readonly zoom?: number | null;
}
export type PdfPageMode = 'none' | 'outlines';
export interface SerializedPageLabel {
    /** Zero-based physical page index where this numbering style begins. */
    readonly pageIndex: number;
    readonly label: PdfPageLabel;
}
/**
 * Owns the objects that make up a file, and writes them.
 *
 * Serial numbers are assigned in creation order, and objects are laid out in
 * serial order, so creation order is what determines the file layout. The
 * catalog is numbered first because it is the document's entry point; the page
 * list gets its serial next even though the catalog needs a reference to it,
 * which works because references are resolved in `prepare()`, after every object
 * exists.
 */
export declare class PdfDocument {
    private serial;
    readonly xref: PdfXrefTable;
    readonly pageList: PdfPageList;
    readonly catalog: PdfCatalog;
    readonly info: PdfInfo;
    /**
     * One indirect object per distinct font, created on first use. Keyed by
     * identity, matching upstream: two `PdfType1Font.helvetica()` instances are
     * two fonts, and phase 1 will need that — two subsets of the same TTF are not
     * interchangeable either.
     */
    private readonly fontObjects;
    private readonly imageObjects;
    private readonly formObjects;
    private readonly softMaskObjects;
    private readonly formFontNames;
    private readonly formFieldKids;
    readonly settings: PdfSettings;
    constructor(metadata: DocumentMetadata, settings?: PdfSettings);
    get objects(): readonly PdfObjectBase<PdfDataType>[];
    genSerial(): number;
    register(object: PdfObjectBase<PdfDataType>): void;
    /**
     * The indirect object holding `font`'s dictionary, created once per document.
     *
     * An embedded font builds its subset, descriptor and `/ToUnicode` CMap inside
     * `resourceDict`, so this must not run until every page has been rendered —
     * which is exactly when `addPage` is called.
     */
    fontObject(font: PdfFont): PdfObject<PdfDict>;
    imageObject(image: PdfImage): PdfImageObject;
    private softMaskObject;
    private resolveGraphicState;
    private formObject;
    private formAppearanceObject;
    private resolveFormAppearances;
    /** Widgets with one field name share their value, flags and reset value. */
    private checkPasswordFields;
    /**
     * Append a page. Its fonts and content stream are created first so they are
     * numbered before the page that references them, keeping the file in
     * dependency order.
     *
     * `fonts` maps each font the content stream drew with to the resource name it
     * wrote for that font — see `PdfCanvas.addFont`. A page that drew no text
     * passes nothing and gets no `/Resources` at all, as upstream does.
     */
    addPage(format: PageSize, content: string | Uint8Array, fonts?: ReadonlyMap<PdfFont, string>, graphicStates?: ReadonlyMap<string, PdfDict>, patterns?: ReadonlyMap<string, PdfDict>, shadings?: ReadonlyMap<string, PdfDict>, images?: ReadonlyMap<PdfImage, string>, annotations?: readonly PdfAnnotationSpec[], forms?: ReadonlyMap<PdfFormXObject, string>): PdfPage;
    private emptyForm;
    /**
     * One shared, empty appearance stream. A viewer scales its box onto each
     * annotation's `/Rect`, so a unit box serves every size.
     */
    private emptyAppearance;
    /**
     * List a widget in `/AcroForm`, grouping widgets that share a field name.
     *
     * Each widget used to be its own merged field-and-widget dictionary, so a
     * `TextField` in a `MultiPage` header became one root field per page, all
     * named alike with values of their own. ISO 32000-1 12.7.3.1 allows the
     * merged form only for a single widget, so from the second widget on the
     * name gets one parent field with the widgets as `/Kids` - upstream #1980's
     * `prepareAcroForm`, done as pages arrive. A name used once is unchanged.
     */
    private addFormField;
    addNavigation(outlines: readonly SerializedOutline[], pageMode: PdfPageMode, destinations?: readonly SerializedDestination[]): void;
    addPageLabels(labels: readonly SerializedPageLabel[]): void;
    save(): Uint8Array;
    /** Serialize directly to a caller-owned synchronous destination. */
    write(stream: PdfStream): void;
    /**
     * The PDF/A rules that are cheap to check on finished objects: device colour
     * against the output intent (ISO 19005-2 6.2.4.3) and annotation colours
     * (6.3.3), page size and `q` nesting limits (6.1.13).
     */
    private checkPdfa;
    /**
     * The trailer `/ID`: 16 bytes hashed from every object's dictionary and
     * uncompressed data. It need not be cryptographic, only deterministic, so
     * that `save()` stays repeatable, and distinct for distinct documents.
     */
    private documentId;
}
/** Build a document from already-rendered pages and collect its bytes. */
export declare function serializePdf(pages: readonly SerializedPage[], metadata: DocumentMetadata, outlines?: readonly SerializedOutline[], pageMode?: PdfPageMode, destinations?: readonly SerializedDestination[], pageLabels?: readonly SerializedPageLabel[], settings?: PdfSettings): Uint8Array;
/** Write already-rendered pages without collecting a complete serialized copy. */
export declare function writePdf(output: PdfStream, pages: readonly SerializedPage[], metadata: DocumentMetadata, outlines?: readonly SerializedOutline[], pageMode?: PdfPageMode, destinations?: readonly SerializedDestination[], pageLabels?: readonly SerializedPageLabel[], settings?: PdfSettings): void;
