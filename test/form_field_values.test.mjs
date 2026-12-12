/*
 * js_pdf regression tests for interactive field values and appearances.
 * Copyright (C) 2026, Romulo Campos
 * Licensed under the Apache License, Version 2.0.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import * as Pdf from '../src/index.ts';
import { PdfDocument } from '../src/pdf/document.ts';
import { latin1 } from './support/pdf-text.mjs';

function render(...fields) {
  return latin1(Pdf.createPdf({}, () => new Pdf.Page({
    margin: 0, build: () => new Pdf.Column({ crossAxisAlignment: 'start', children: fields })
  })));
}

function widget(pdf, name) {
  const objects = [...pdf.matchAll(/\d+ 0 obj\n([^]*?)\nendobj/g)].map(match => match[1]);
  const result = objects.find(body => body.startsWith('<< /Type /Annot ') && body.includes('/T (' + name + ')'));
  assert.ok(result, name);
  return result;
}

function appearance(pdf, name) {
  const ref = /\/AP << \/N (\d+) 0 R/.exec(widget(pdf, name));
  assert.ok(ref, name + ' normal appearance');
  const start = pdf.indexOf('\n' + ref[1] + ' 0 obj\n');
  assert.ok(start >= 0);
  return /\nstream\n([^]*?)\nendstream/.exec(pdf.slice(start, pdf.indexOf('\nendobj', start)))[1];
}

test('password widgets save an editable empty field and omit current and reset text', () => {
  const pdf = render(new Pdf.TextField({
    name: 'pin', value: 'sample-current', defaultValue: 'sample-reset', fieldFlags: ['mandatory', 'password']
  }), new Pdf.TextField({ name: 'normal', value: 'displayed', defaultValue: 'reset' }));
  const pin = widget(pdf, 'pin');
  assert.match(pin, /\/Ff 8194\b/);
  assert.doesNotMatch(pin, /\/(?:V|DV)\b/);
  assert.doesNotMatch(pdf, /sample-current|sample-reset/);
  assert.match(widget(pdf, 'normal'), /\/V \(displayed\) \/DV \(reset\)/);
});

test('low-level password fields discard supplied values and pre-rendered appearances before registration', () => {
  const doc = new PdfDocument({});
  const raw = {
    width: 100, height: 20, content: 'BT (sample-preview) Tj ET',
    fonts: new Map(), graphicStates: new Map(), patterns: new Map(), shadings: new Map(), images: new Map()
  };
  doc.addPage(Pdf.PageFormat.A4, '', undefined, undefined, undefined, undefined, undefined, [{
    kind: 'form', fieldType: 'text', fieldFlags: 8192, name: 'pin',
    rect: { x: 0, y: 0, width: 100, height: 20 }, value: 'sample-current', defaultValue: 'sample-reset',
    appearances: { normal: raw, down: raw, rollover: raw }
  }]);
  for (let i = 0; i < 2; i++) assert.doesNotMatch(latin1(doc.save()), /sample-current|sample-reset|sample-preview/);
});

test('widgets of one field cannot disagree about password protection', () => {
  for (const passwordFirst of [false, true]) {
    const flags = passwordFirst ? [['password'], []] : [[], ['password']];
    assert.throws(() => render(...flags.map(fieldFlags => new Pdf.TextField({
      name: 'shared', fieldFlags, value: 'sample'
    }))), /shared.*password/i);
  }
});

test('initial text uses the same physical alignment as the field dictionary', () => {
  const alignments = ['left', 'center', 'right'];
  const fields = alignments.map(textAlign => new Pdf.TextField({
    name: textAlign, width: 200, height: 25, textAlign, value: 'Ada'
  }));
  const pdf = render(...fields);
  const width = (667 + 556 + 556) * 12 / 1000; // Helvetica AFM advances for Ada.
  const expected = [4, (200 - width) / 2, 196 - width];
  for (const [i, name] of alignments.entries()) {
    assert.match(widget(pdf, name), new RegExp('/Q ' + i));
    const x = Number(/1 0 0 1 ([\d.]+) [\d.]+ Tm \(Ada\) Tj/.exec(appearance(pdf, name))[1]);
    assert.ok(Math.abs(x - expected[i]) < 0.01, name + ' at ' + x);
  }
});

test('empty strings remain explicit text values and can identify an empty choice item', () => {
  const pdf = render(new Pdf.TextField({ name: 'empty', value: '', defaultValue: '' }),
    new Pdf.ChoiceField({ name: 'pick', items: ['First', ''], value: '' }),
    new Pdf.TextField({ name: 'unset' }));
  assert.match(widget(pdf, 'empty'), /\/V \(\) \/DV \(\)/);
  assert.match(widget(pdf, 'pick'), /\/Opt \[\(First\) \(\)\] \/V \(\)/);
  assert.doesNotMatch(widget(pdf, 'unset'), /\/(V|DV)\b/);
});

test('text and combo box appearances mark the replaceable text for subsequent edits', () => {
  const pdf = render(new Pdf.TextField({ name: 'text', value: 'Ada' }),
    new Pdf.ChoiceField({ name: 'choice', value: 'Ada', items: ['Ada', 'Grace'] }));
  for (const name of ['text', 'choice']) {
    assert.match(appearance(pdf, name), /\/Tx BMC\s+[^]*\(Ada\) Tj[^]*\bEMC\b/);
  }
});

test('only multiline fields wrap long values onto multiple baselines', () => {
  const value = 'First line next word';
  const field = name => new Pdf.TextField({ name, width: 52, height: 80, value,
    fieldFlags: name === 'single' ? [] : ['multiline'] });
  const pdf = render(field('single'), field('multi'));
  const baselines = name => new Set([...appearance(pdf, name).matchAll(/1 0 0 1 [-\d.]+ ([-\d.]+) Tm/g)].map(m => m[1]));
  assert.equal(baselines('single').size, 1);
  assert.ok(baselines('multi').size > 1);
});

test('a rejected password conflict leaves the previous pages usable', () => {
  const doc = new PdfDocument({});
  const append = fieldFlags => doc.addPage(Pdf.PageFormat.A4, '', undefined, undefined, undefined, undefined, undefined, [{
    kind: 'form', fieldType: 'text', name: 'shared', fieldFlags, value: 'sample',
    rect: { x: 0, y: 0, width: 100, height: 20 }
  }]);
  append(8192);
  const before = doc.save();
  assert.throws(() => append(0), /shared.*password/i);
  assert.deepEqual(doc.save(), before);
  append(8192);
  const pdf = latin1(doc.save());
  assert.match(pdf, /\/Type \/Pages \/Count 2\b/);
  assert.doesNotMatch(pdf, /sample/);
});
