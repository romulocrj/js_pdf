import type { PdfMatrix } from '../matrix.ts';
import type { PdfBorderOptions } from './border.ts';
import type { PdfFormXObject } from './formxobject.ts';
import { PdfDict } from '../format/dict.ts';
import type { PaintColor } from '../color.ts';
import type { PdfFont } from '../font/font.ts';
import type { PdfImage } from './image.ts';
import type { PdfXObject } from './xobject.ts';
import type { PdfRect } from '../rect.ts';
import { PdfObject } from './object.ts';
import type { PdfObjectRegistry } from './object.ts';
import type { PdfPage } from './page.ts';
export interface PdfUrlLinkAnnotation {
    readonly border?: PdfBorderOptions | null;
    readonly kind: 'url';
    readonly rect: PdfRect;
    readonly destination: string;
}
export interface PdfNamedLinkAnnotation {
    readonly border?: PdfBorderOptions | null;
    readonly kind: 'destination';
    readonly rect: PdfRect;
    readonly destination: string;
}
export type PdfLinkAnnotation = PdfUrlLinkAnnotation | PdfNamedLinkAnnotation;
export type PdfGeometricAnnotationKind = 'square' | 'circle' | 'polygon' | 'polyline' | 'ink';
export interface PdfGeometricAnnotation {
    readonly border?: PdfBorderOptions | null;
    readonly kind: 'geometric';
    readonly shape: PdfGeometricAnnotationKind;
    readonly rect: PdfRect;
    readonly points?: readonly {
        readonly x: number;
        readonly y: number;
    }[];
    readonly inkList?: readonly (readonly {
        readonly x: number;
        readonly y: number;
    }[])[];
    readonly color?: PaintColor | null;
    readonly interiorColor?: PaintColor | null;
    readonly borderWidth?: number;
    readonly author?: string | null;
    readonly subject?: string | null;
    readonly content?: string | null;
    readonly date?: string | null;
}
export type PdfFormFieldType = 'text' | 'choice' | 'checkbox' | 'button';
export type PdfFormHighlighting = 'none' | 'invert' | 'outline' | 'push' | 'toggle';
export type PdfTextFieldAlign = 'left' | 'center' | 'right';
export interface PdfFormAppearance {
    readonly forms?: ReadonlyMap<PdfFormXObject, string>;
    readonly width: number;
    readonly height: number;
    readonly content: string;
    readonly fonts: ReadonlyMap<PdfFont, string>;
    readonly graphicStates: ReadonlyMap<string, PdfDict>;
    readonly patterns: ReadonlyMap<string, PdfDict>;
    readonly shadings: ReadonlyMap<string, PdfDict>;
    readonly images: ReadonlyMap<PdfImage, string>;
}
export interface PdfFormAppearances {
    readonly normal?: PdfFormAppearance;
    readonly normalStates?: ReadonlyMap<string, PdfFormAppearance>;
    readonly down?: PdfFormAppearance;
    readonly rollover?: PdfFormAppearance;
}
export interface PdfResolvedFormAppearances {
    readonly normal?: PdfXObject;
    readonly normalStates?: ReadonlyMap<string, PdfXObject>;
    readonly down?: PdfXObject;
    readonly rollover?: PdfXObject;
}
export interface PdfFormFieldAnnotation {
    readonly appearanceMatrix?: PdfMatrix;
    readonly border?: PdfBorderOptions | null;
    readonly kind: 'form';
    readonly fieldType: PdfFormFieldType;
    readonly rect: PdfRect;
    readonly name: string;
    readonly value?: string | null;
    readonly defaultValue?: string | null;
    readonly items?: readonly string[];
    readonly fieldFlags?: number;
    readonly maxLength?: number | null;
    readonly alternateName?: string | null;
    readonly mappingName?: string | null;
    readonly textAlign?: PdfTextFieldAlign | null;
    readonly borderColor?: PaintColor | null;
    readonly backgroundColor?: PaintColor | null;
    readonly highlighting?: PdfFormHighlighting | null;
    readonly fontSize?: number;
    readonly font?: PdfFont;
    readonly textColor?: PaintColor;
    readonly appearances?: PdfFormAppearances;
}
export interface PdfTextAnnotation extends Omit<PdfGeometricAnnotation, 'kind' | 'shape'> {
    readonly kind: 'text';
    readonly content: string;
    readonly open?: boolean;
    readonly icon?: string;
}
export type PdfAnnotationSpec = PdfLinkAnnotation | PdfFormFieldAnnotation | PdfGeometricAnnotation | PdfTextAnnotation;
/** One invisible clickable rectangle in a page's `/Annots` array. */
export declare class PdfAnnotation extends PdfObject<PdfDict> {
    readonly page: PdfPage;
    readonly annotation: PdfAnnotationSpec;
    readonly defaultAppearanceName: string | null;
    readonly appearances: PdfResolvedFormAppearances | null;
    /**
     * The field this widget displays when several widgets share its name; set
     * by `PdfDocument`. Null means the widget is its own field, the merged form
     * ISO 32000-1 12.7.3.1 allows only for a single-widget field.
     */
    parent: PdfObject<PdfDict> | null;
    private readonly pdfa;
    constructor(document: PdfObjectRegistry, page: PdfPage, annotation: PdfAnnotationSpec, defaultAppearanceName?: string | null, appearances?: PdfResolvedFormAppearances | null);
    prepare(): void;
    private prepareGeometric;
    private prepareForm;
}
