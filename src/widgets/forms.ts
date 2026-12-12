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
 *   - pdf/lib/src/widgets/forms.dart
 *
 * Appearance canvases are immutable serialized layout data here rather than
 * state retained by a widget. The same control chrome is painted into page
 * content so empty fields remain visible in readers that hide annotations.
 */

import { normalizePaintColor } from '../pdf/color.ts';
import type { ColorInput, PaintColor } from '../pdf/color.ts';
import type { PdfBorderOptions } from '../pdf/obj/border.ts';
import { PdfCanvas } from '../pdf/graphics.ts';
import type {
  PdfFormAppearance,
  PdfFormFieldAnnotation,
  PdfFormHighlighting,
  PdfTextFieldAlign
} from '../pdf/obj/annotation.ts';
import { Container } from './container.ts';
import type { InsetsInput } from './geometry.ts';
import { BoxConstraints } from './geometry.ts';
import { Text } from './text.ts';
import { TextStyle } from './text_style.ts';
import { DefaultTextStyle } from './theme.ts';
import { Widget } from './widget.ts';
import type {
  AnyLayoutBox,
  AnyWidget,
  Constraints,
  LayoutBox,
  PositionedBox,
  RenderContext
} from './widget.ts';

export type PdfFieldFlag =
  | 'readOnly' | 'mandatory' | 'noExport' | 'multiline' | 'password'
  | 'noToggleToOff' | 'radio' | 'pushButton' | 'combo' | 'edit' | 'sort'
  | 'fileSelect' | 'multiSelect' | 'doNotSpellCheck' | 'doNotScroll' | 'comb'
  | 'radiosInUnison' | 'commitOnSelChange';

const fieldFlagBits: Readonly<Record<PdfFieldFlag, number>> = {
  readOnly: 0,
  mandatory: 1,
  noExport: 2,
  multiline: 12,
  password: 13,
  noToggleToOff: 14,
  radio: 15,
  pushButton: 16,
  combo: 17,
  edit: 18,
  sort: 19,
  fileSelect: 20,
  multiSelect: 21,
  doNotSpellCheck: 22,
  doNotScroll: 23,
  comb: 24,
  radiosInUnison: 25,
  commitOnSelChange: 26
};

function fieldFlagsValue(flags: readonly PdfFieldFlag[]): number {
  let value = 0;
  for (const flag of flags) {
    const bit = fieldFlagBits[flag];
    if (bit === undefined) throw new TypeError(`Unknown form field flag: ${String(flag)}`);
    value |= 1 << bit;
  }
  return value;
}

function requireName(name: string): string {
  const result = String(name);
  if (result.length === 0) throw new RangeError('Form field name cannot be empty');
  return result;
}

interface FormLayoutData {
  readonly childBox: AnyLayoutBox;
}

function captureAppearance(
  context: RenderContext,
  width: number,
  height: number,
  paint: (scoped: RenderContext) => void
): PdfFormAppearance {
  const canvas = new PdfCanvas(height, { colorAlpha: context.canvas.colorAlpha });
  const scoped: RenderContext = {
    ...context,
    canvas,
    pageFormat: { width, height }
  };
  paint(scoped);
  return {
    width,
    height,
    content: canvas.output(),
    fonts: canvas.fonts,
    graphicStates: canvas.graphicStates,
    patterns: canvas.patterns,
    shadings: canvas.shadings,
    images: canvas.images,
    forms: canvas.forms
  };
}

function appearanceFor(context: RenderContext, width: number, height: number, child: AnyWidget): PdfFormAppearance {
  return captureAppearance(context, width, height, scoped => {
    const box = child.layout(scoped, BoxConstraints.tight({ width, height }));
    box.widget.paint(scoped, { ...box, x: 0, y: 0 });
  });
}

// The preview and the editor use the same font size. Keep the requested size
// when possible and use the full field height before shrinking a compact line.
function fieldText(
  context: RenderContext, width: number, height: number, value: string | null,
  textStyle: TextStyle | null, rightPadding: number, align: PdfTextFieldAlign | undefined, multiline: boolean
): Pick<PdfFormFieldAnnotation, 'font' | 'fontSize' | 'textColor' | 'appearances'> {
  const style = context.theme.defaultTextStyle.merge(textStyle);
  const font = style.font === null ? context.document.font : context.document.resolveFont(style.font);
  const requested = style.fontSize ?? 12;
  const extent = font.ascent - font.descent;
  const fontSize = extent > 0 ? Math.min(requested, height / extent) : requested;
  const attributes = { font, fontSize, textColor: style.color ?? [0, 0, 0] as const };
  if (value === null) return attributes;

  const normal = captureAppearance(context, width, height, scoped => {
    const { canvas } = scoped;
    const contentWidth = Math.max(0, width - 4 - rightPadding);
    const padding = Math.max(0, Math.min(2, (height - extent * fontSize) / 2));
    const baseline = Math.min(height - padding + font.descent * fontSize,
      Math.max(padding + font.ascent * fontSize, 2 + fontSize));
    const text = new Text(multiline ? value : value.replace(/\r\n|[\r\n\u2028\u2029]/g, ' '), {
      style: textStyle ?? undefined, fontSize, textAlign: align, softWrap: multiline, overflow: 'visible'
    });
    const box = text.layout(scoped, BoxConstraints.tightFor({ width: contentWidth }));
    canvas.push('/Tx BMC');
    canvas.saveContext();
    canvas.drawRect(4, padding, contentWidth, height - 2 * padding);
    canvas.clipPath();
    // Text measures its baseline one em below its top in widget coordinates.
    text.paint(scoped, { ...box, x: 4, y: baseline - fontSize });
    canvas.restoreContext();
    canvas.push('EMC');
  });
  return { ...attributes, appearances: { normal } };
}

export interface ChoiceFieldOptions {
  readonly name: string;
  readonly items: readonly string[];
  readonly value?: string | null;
  readonly width?: number;
  readonly height?: number;
  readonly textStyle?: TextStyle | null;
}

export class ChoiceField extends Widget<FormLayoutData> {
  readonly name: string;
  readonly items: readonly string[];
  readonly value: string | null;
  readonly width: number;
  readonly height: number;
  readonly textStyle: TextStyle | null;

  constructor({ name, items, value = null, width = 120, height = 13, textStyle = null }: ChoiceFieldOptions) {
    super();
    this.name = requireName(name);
    this.items = items.map(String);
    this.value = value;
    this.width = Number(width);
    this.height = Number(height);
    this.textStyle = textStyle;
    if (value !== null && !this.items.includes(value)) {
      throw new RangeError('ChoiceField value must be one of its items');
    }
  }

  private child(): AnyWidget {
    return new Container({
      width: this.width,
      height: this.height,
      padding: { left: 4, right: 16, top: 2, bottom: 2 },
      borderColor: '#777777',
      background: '#ffffff',
      child: null
    });
  }

  override layout(context: RenderContext, constraints: Constraints): LayoutBox<FormLayoutData> {
    const childBox = this.child().layout(context, BoxConstraints.from(constraints));
    return { widget: this, width: childBox.width, height: childBox.height, data: { childBox } };
  }

  override paint(context: RenderContext, box: PositionedBox<FormLayoutData>): void {
    box.data.childBox.widget.paint(context, { ...box.data.childBox, x: box.x, y: box.y });
    context.canvas.addFormField({
      kind: 'form',
      fieldType: 'choice',
      name: this.name,
      items: this.items,
      value: this.value,
      fieldFlags: fieldFlagsValue(['combo']),
      ...fieldText(context, box.width, box.height, this.value, this.textStyle, 16, undefined, false)
    }, box.x, box.y, box.width, box.height);
  }
}

export interface CheckboxOptions {
  readonly name: string;
  readonly value: boolean;
  readonly tristate?: boolean;
  readonly width?: number;
  readonly height?: number;
  readonly activeColor?: ColorInput;
  readonly checkColor?: ColorInput;
  readonly borderColor?: ColorInput;
}

export class Checkbox extends Widget<null> {
  readonly name: string;
  readonly value: boolean;
  readonly tristate: boolean;
  readonly width: number;
  readonly height: number;
  readonly activeColor: PaintColor;
  readonly checkColor: PaintColor;
  readonly borderColor: PaintColor;

  constructor({
    name,
    value,
    tristate = false,
    width = 13,
    height = 13,
    activeColor = '#2196f3',
    checkColor = '#ffffff',
    borderColor = '#757575'
  }: CheckboxOptions) {
    super();
    this.name = requireName(name);
    this.value = Boolean(value);
    this.tristate = Boolean(tristate);
    this.width = Number(width);
    this.height = Number(height);
    this.activeColor = normalizePaintColor(activeColor);
    this.checkColor = normalizePaintColor(checkColor);
    this.borderColor = normalizePaintColor(borderColor);
  }

  override layout(_context: RenderContext, constraints: Constraints): LayoutBox<null> {
    const size = BoxConstraints.from(constraints).constrain({ width: this.width, height: this.height });
    return { widget: this, width: size.width, height: size.height, data: null };
  }

  override paint(context: RenderContext, box: PositionedBox<null>): void {
    this.paintState(context, box, this.value);
    const on = new CheckboxAppearance(this.activeColor, this.checkColor, this.borderColor, true);
    const off = new CheckboxAppearance(this.activeColor, this.checkColor, this.borderColor, false);
    context.canvas.addFormField({
      kind: 'form',
      fieldType: 'checkbox',
      name: this.name,
      value: this.value ? '/Yes' : null,
      defaultValue: this.value ? '/Yes' : null,
      appearances: {
        normalStates: new Map([
          ['/Yes', appearanceFor(context, box.width, box.height, on)],
          ['/Off', appearanceFor(context, box.width, box.height, off)]
        ])
      }
    }, box.x, box.y, box.width, box.height);
  }

  private paintState(context: RenderContext, box: PositionedBox<null>, selected: boolean): void {
    paintCheckbox(context, box.x, box.y, box.width, box.height, selected,
      this.activeColor, this.checkColor, this.borderColor);
  }
}

function paintCheckbox(
  context: RenderContext,
  x: number,
  y: number,
  width: number,
  height: number,
  selected: boolean,
  activeColor: PaintColor,
  checkColor: PaintColor,
  borderColor: PaintColor
): void {
  context.canvas.fillRect(x, y, width, height, selected ? activeColor : '#ffffff');
  if (selected) {
    context.canvas.line(x + 2, y + height * 0.55, x + width * 0.42, y + height - 3, checkColor, 2);
    context.canvas.line(x + width * 0.42, y + height - 3, x + width - 2, y + 3, checkColor, 2);
  }
  context.canvas.strokeRect(x, y, width, height, borderColor, 1);
}

class CheckboxAppearance extends Widget<null> {
  private readonly activeColor: PaintColor;
  private readonly checkColor: PaintColor;
  private readonly borderColor: PaintColor;
  private readonly selected: boolean;

  constructor(
    activeColor: PaintColor,
    checkColor: PaintColor,
    borderColor: PaintColor,
    selected: boolean
  ) {
    super();
    this.activeColor = activeColor;
    this.checkColor = checkColor;
    this.borderColor = borderColor;
    this.selected = selected;
  }

  override layout(_context: RenderContext, constraints: Constraints): LayoutBox<null> {
    const size = BoxConstraints.from(constraints).biggest;
    return { widget: this, width: size.width, height: size.height, data: null };
  }

  override paint(context: RenderContext, box: PositionedBox<null>): void {
    paintCheckbox(context, box.x, box.y, box.width, box.height, this.selected,
      this.activeColor, this.checkColor, this.borderColor);
  }
}

export interface FlatButtonOptions {
  readonly name: string;
  readonly child: AnyWidget;
  readonly textColor?: ColorInput;
  readonly color?: ColorInput;
  readonly colorDown?: ColorInput;
  readonly colorRollover?: ColorInput;
  readonly padding?: InsetsInput;
  readonly fieldFlags?: readonly PdfFieldFlag[];
}

export class FlatButton extends Widget<FormLayoutData> {
  readonly name: string;
  readonly childWidget: AnyWidget;
  readonly textColor: PaintColor;
  readonly color: PaintColor;
  readonly colorDown: PaintColor;
  readonly colorRollover: PaintColor;
  readonly padding: InsetsInput;
  readonly fieldFlags: readonly PdfFieldFlag[];

  constructor({
    name,
    child,
    textColor = '#ffffff',
    color = '#2196f3',
    colorDown = '#f44336',
    colorRollover = '#448aff',
    padding = { left: 20, right: 20, top: 5, bottom: 5 },
    fieldFlags = ['pushButton']
  }: FlatButtonOptions) {
    super();
    this.name = requireName(name);
    this.childWidget = child;
    this.textColor = normalizePaintColor(textColor);
    this.color = normalizePaintColor(color);
    this.colorDown = normalizePaintColor(colorDown);
    this.colorRollover = normalizePaintColor(colorRollover);
    this.padding = padding;
    this.fieldFlags = fieldFlags;
  }

  private child(color: PaintColor = this.color): AnyWidget {
    return new Container({
      background: color,
      padding: this.padding,
      child: new DefaultTextStyle({
        style: new TextStyle({ color: this.textColor }),
        child: this.childWidget
      })
    });
  }

  override layout(context: RenderContext, constraints: Constraints): LayoutBox<FormLayoutData> {
    const childBox = this.child().layout(context, constraints);
    return { widget: this, width: childBox.width, height: childBox.height, data: { childBox } };
  }

  override paint(context: RenderContext, box: PositionedBox<FormLayoutData>): void {
    box.data.childBox.widget.paint(context, { ...box.data.childBox, x: box.x, y: box.y });
    context.canvas.addFormField({
      kind: 'form',
      fieldType: 'button',
      name: this.name,
      fieldFlags: fieldFlagsValue(this.fieldFlags),
      highlighting: 'push',
      appearances: {
        normal: appearanceFor(context, box.width, box.height, this.child()),
        down: appearanceFor(context, box.width, box.height, this.child(this.colorDown)),
        rollover: appearanceFor(context, box.width, box.height, this.child(this.colorRollover))
      }
    }, box.x, box.y, box.width, box.height);
  }
}

export interface TextFieldOptions {
  readonly border?: PdfBorderOptions;
  readonly name: string;
  readonly child?: AnyWidget | null;
  readonly width?: number;
  readonly height?: number;
  /** Prefilled and default values are omitted when saving a password field. */
  readonly value?: string | null;
  readonly defaultValue?: string | null;
  readonly textStyle?: TextStyle | null;
  readonly maxLength?: number | null;
  readonly alternateName?: string | null;
  readonly mappingName?: string | null;
  readonly fieldFlags?: readonly PdfFieldFlag[];
  readonly textAlign?: PdfTextFieldAlign | null;
  readonly color?: ColorInput | null;
  readonly backgroundColor?: ColorInput | null;
  readonly highlighting?: PdfFormHighlighting | null;
}

export class TextField extends Widget<FormLayoutData> {
  readonly options: TextFieldOptions;
  readonly name: string;

  constructor(options: TextFieldOptions) {
    super();
    this.options = options;
    this.name = requireName(options.name);
    if (options.maxLength !== null && options.maxLength !== undefined
      && (!Number.isInteger(options.maxLength) || options.maxLength < 0)) {
      throw new RangeError('TextField maxLength must be a non-negative integer');
    }
  }

  private child(): AnyWidget {
    if (this.options.child !== null && this.options.child !== undefined) return this.options.child;
    return new Container({
      width: this.options.width ?? 120,
      height: this.options.height ?? 13,
      padding: { left: 4, right: 4, top: 2, bottom: 2 },
      borderColor: this.options.color ?? '#777777',
      background: this.options.backgroundColor ?? '#ffffff',
      child: null
    });
  }

  override layout(context: RenderContext, constraints: Constraints): LayoutBox<FormLayoutData> {
    const childBox = this.child().layout(context, constraints);
    return { widget: this, width: childBox.width, height: childBox.height, data: { childBox } };
  }

  override paint(context: RenderContext, box: PositionedBox<FormLayoutData>): void {
    box.data.childBox.widget.paint(context, { ...box.data.childBox, x: box.x, y: box.y });
    const flags = this.options.fieldFlags ?? [];
    const password = flags.includes('password');
    const value = password ? null : this.options.value ?? null;
    const multiline = flags.includes('multiline');
    context.canvas.addFormField({
      kind: 'form',
      fieldType: 'text',
      border: this.options.border,
      name: this.name,
      value,
      defaultValue: password ? null : this.options.defaultValue ?? null,
      maxLength: this.options.maxLength ?? null,
      alternateName: this.options.alternateName ?? null,
      mappingName: this.options.mappingName ?? null,
      fieldFlags: fieldFlagsValue(flags),
      textAlign: this.options.textAlign ?? null,
      borderColor: this.options.color == null ? null : normalizePaintColor(this.options.color),
      backgroundColor: this.options.backgroundColor == null
        ? null
        : normalizePaintColor(this.options.backgroundColor),
      highlighting: this.options.highlighting ?? null,
      ...fieldText(context, box.width, box.height, value, this.options.textStyle ?? null,
        4, this.options.textAlign ?? 'left', multiline)
    }, box.x, box.y, box.width, box.height);
  }
}
