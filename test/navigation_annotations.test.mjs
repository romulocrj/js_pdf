/*
 * js_pdf navigation and annotation regression tests.
 * Copyright (C) 2026, Romulo Campos
 * Licensed under the Apache License, Version 2.0.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../src/index.ts';

function page(child) {
  const doc = new P.Document({ compress: false });
  doc.addPage(new P.Page({ pageFormat: { width: 400, height: 400 }, margin: 50, build: () => child }));
  return Buffer.from(doc.save()).toString('latin1');
}

test('URI actions percent-encode Unicode while preserving delimiters and existing escapes', () => {
  const dest = 'https://[::1]/ação/東京?q=%2F 😀#fim';
  const child = new P.Text('link');
  const pdf = page(new P.Column({ children: [
    new P.UrlLink({ destination: dest, child }),
    new P.Link({ destination: '東京', child })
  ] }));
  assert.ok(pdf.includes('/URI (https://[::1]/a%C3%A7%C3%A3o/%E6%9D%B1%E4%BA%AC?q=%2F%20%F0%9F%98%80#fim)'));
  assert.ok(pdf.includes('/GoTo /D <feff67714eac>'));
});

test('bookmarks keep sibling and ancestor relationships when levels start late or skip', () => {
  const pdf = page(new P.Column({ children: [1, 3, 3, 2, 1].map((level, i) =>
    new P.Header({ level, text: 'Section ' + i, margin: 0 })
  ) }));
  const items = [...pdf.matchAll(/(\d+) 0 obj\s*<< \/Title \(Section (\d)\)[^\n]*?\/Parent (\d+) 0 R/g)];
  assert.equal(items.length, 5);
  const parents = items.map(match => match[3]);
  assert.deepEqual(parents, [parents[0], items[0][1], items[0][1], items[0][1], parents[0]]);
});

test('a translated Header bookmark tracks the same point as its enclosing Anchor', () => {
  const pdf = page(new P.Transform({ translate: { x: 0, y: 75 }, child: new P.Anchor({
    name: 'visible', child: new P.Header({ text: 'Heading', margin: 0 })
  }) }));
  assert.equal((pdf.match(/\/XYZ null 275 null/g) ?? []).length, 2);
});

for (const [kind, make] of [
  ['Ink', points => new P.InkAnnotation({ points: [points], border: { width: 8 } })],
  ['PolyLine', points => new P.PolyLineAnnotation({ points, border: { width: 8 } })]
]) {
  test(kind + ' includes stroke thickness in horizontal and vertical selection bounds', () => {
    for (const [end, rect] of [[{ x: 100, y: 40 }, '66 306 154 314'], [{ x: 20, y: 90 }, '66 256 74 314']]) {
      const pdf = page(new P.SizedBox({ width: 150, height: 100, child: make([{ x: 20, y: 40 }, end]) }));
      assert.ok(pdf.includes('/Subtype /' + kind + ' /Rect [' + rect + ']'));
    }
  });
}

test('a rotated text field preserves its appearance orientation, including for editing', () => {
  const pdf = page(new P.Center({ child: new P.Transform({ rotate: Math.PI / 2,
    child: new P.TextField({ name: 'reference', value: 'A B C', width: 120, height: 24 })
  }) }));
  assert.ok(pdf.includes('/Rect [188 140 212 260]'));
  assert.ok(pdf.includes('/Matrix [0 1 -1 0 24 0]'));
  assert.ok(pdf.includes('/MK << /R 90'));
});

test('button interaction states and checkbox states follow a clockwise quarter turn', () => {
  const pdf = page(new P.Transform({ rotate: -Math.PI / 2, child: new P.Column({ children: [
    new P.FlatButton({ name: 'button', child: new P.Text('Press') }),
    new P.Checkbox({ name: 'enabled', value: true })
  ] }) }));
  // Normal, down and rollover appearances for the button, and both checkbox states.
  assert.equal((pdf.match(/\/Matrix \[0 -1 1 0 0 [\d.]+\]/g) ?? []).length, 5);
  assert.equal((pdf.match(/\/R 270\b/g) ?? []).length, 2);
});
