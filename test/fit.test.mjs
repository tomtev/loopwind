// Unit tests for fit(): option handling and the measuring itself, with the bundled Inter fonts.
// Run with: npm test (builds first) or node --test test/
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fitRequest, fitKey, fitStyle, measureFit } from '../dist/lib/fit.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const fontsDir = path.join(root, 'dist/assets/fonts');
const fonts = [
  { name: 'Inter', data: fs.readFileSync(path.join(fontsDir, 'Inter-Regular.woff')), weight: 400, style: 'normal' },
  { name: 'Inter', data: fs.readFileSync(path.join(fontsDir, 'Inter-Bold.woff')), weight: 700, style: 'normal' },
];

const BOLD = { fontFamily: 'Inter', fontWeight: 700 };
const REGULAR = { fontFamily: 'Inter', fontWeight: 400 };
const req = (text, opts = {}, base = BOLD) => fitRequest(text, opts, base, 1200);
const fit = async (text, opts = {}, base = BOLD) => measureFit(req(text, opts, base), fonts);

describe('fitRequest: options', () => {
  test('defaults: canvas width, 1 line, 12–160px, step 1, line height 1.2', () => {
    const r = req('Hello');
    assert.equal(r.width, 1200);
    assert.equal(r.lines, 1);
    assert.equal(r.min, 12);
    assert.equal(r.max, 160);
    assert.equal(r.step, 1);
    assert.equal(r.height, undefined);
    assert.equal(r.style.lineHeight, 1.2);
  });

  test('min above max is clamped to max', () => {
    const r = req('Hello', { min: 200, max: 100 });
    assert.equal(r.max, 100);
    assert.equal(r.min, 100);
  });

  test('nonsense numbers fall back to defaults', () => {
    const r = req('Hello', { width: NaN, lines: 'two', max: Infinity, min: -5 });
    assert.equal(r.width, 1200);
    assert.equal(r.lines, 1);
    assert.equal(r.max, 160);
    assert.equal(r.min, 1);
  });

  test('lines are whole numbers, at least 1', () => {
    assert.equal(req('a', { lines: 2.7 }).lines, 2);
    assert.equal(req('a', { lines: 0 }).lines, 1);
  });

  test('a tiny step is raised to 0.25px', () => {
    assert.equal(req('a', { step: 0.01 }).step, 0.25);
  });

  test('zero or negative height means no height limit', () => {
    assert.equal(req('a', { height: 0 }).height, undefined);
    assert.equal(req('a', { height: -10 }).height, undefined);
  });

  test('font size, width and maxWidth from className/style are dropped', () => {
    const r = req('a', { style: { fontSize: 99, width: 10, maxWidth: 20, color: 'red' } });
    assert.equal(r.style.fontSize, undefined);
    assert.equal(r.style.width, undefined);
    assert.equal(r.style.maxWidth, undefined);
    assert.equal(r.style.color, 'red');
  });

  test('lineHeight: option beats className, className beats default', () => {
    assert.equal(req('a', {}, { lineHeight: 1 }).style.lineHeight, 1);
    assert.equal(req('a', { lineHeight: 0.9 }, { lineHeight: 1 }).style.lineHeight, 0.9);
  });

  test('style option overrides the className style', () => {
    assert.equal(req('a', { style: { fontWeight: 400 } }, BOLD).style.fontWeight, 400);
  });

  test('numbers and empty values become text', () => {
    assert.equal(req(12400).text, '12400');
    assert.equal(req(null).text, '');
    assert.equal(req(undefined).text, '');
  });
});

describe('fitKey and fitStyle', () => {
  test('same request, same key; any change, another key', () => {
    const a = fitKey(req('Hello', { width: 500 }));
    assert.equal(a, fitKey(req('Hello', { width: 500 })));
    assert.notEqual(a, fitKey(req('Hello', { width: 501 })));
    assert.notEqual(a, fitKey(req('Hello!', { width: 500 })));
    assert.notEqual(a, fitKey(req('Hello', { width: 500, lines: 2 })));
    assert.notEqual(a, fitKey(req('Hello', { width: 500 }, REGULAR)));
    assert.notEqual(a, fitKey(req('Hello', { width: 500 }), 'other fonts'));
  });

  test('the style is the text style plus fontSize', () => {
    const s = fitStyle(req('Hello', { style: { color: 'red' } }), 42);
    assert.equal(s.fontSize, 42);
    assert.equal(s.color, 'red');
    assert.equal(s.fontWeight, 700);
  });
});

describe('measureFit: sizes', () => {
  test('short text in a wide box gets max', async () => {
    const r = await fit('Hi', { width: 1000, max: 120 });
    assert.deepEqual(r, { size: 120, fits: true });
  });

  test('empty or blank text gets max', async () => {
    assert.equal((await fit('', { max: 90 })).size, 90);
    assert.equal((await fit('   ', { max: 90 })).size, 90);
  });

  test('long text on one line shrinks below max', async () => {
    const r = await fit('Designing for Motion', { width: 600, max: 200 });
    assert.equal(r.fits, true);
    assert.ok(r.size < 200 && r.size > 12, `size ${r.size}`);
  });

  test('the size found is the largest: one step up does not fit', async () => {
    const base = { width: 600, max: 200 };
    const r = await fit('Designing for Motion', base);
    const up = await fit('Designing for Motion', { ...base, min: r.size + 1, max: r.size + 1 });
    assert.equal(up.fits, false);
  });

  test('allowing more lines gives a bigger size', async () => {
    const text = 'How small animations make interfaces feel alive';
    const one = await fit(text, { width: 800, lines: 1, max: 200 });
    const two = await fit(text, { width: 800, lines: 2, max: 200 });
    const three = await fit(text, { width: 800, lines: 3, max: 200 });
    assert.ok(two.size > one.size, `${two.size} > ${one.size}`);
    assert.ok(three.size >= two.size, `${three.size} >= ${two.size}`);
  });

  test('a wider box never gives a smaller size', async () => {
    let last = 0;
    for (const width of [300, 500, 800, 1200]) {
      const r = await fit('Ship it today', { width, max: 300 });
      assert.ok(r.size >= last, `width ${width}: ${r.size} >= ${last}`);
      last = r.size;
    }
  });

  test('longer text never gets a bigger size', async () => {
    let last = Infinity;
    for (const text of ['Launch', 'Launch week', 'Launch week is here', 'Launch week is here, again']) {
      const r = await fit(text, { width: 700, max: 250 });
      assert.ok(r.size <= last, `"${text}": ${r.size} <= ${last}`);
      last = r.size;
    }
  });

  test('a height limit makes it smaller', async () => {
    const text = 'Designing for Motion';
    const free = await fit(text, { width: 800, lines: 3, max: 200 });
    const capped = await fit(text, { width: 800, lines: 3, max: 200, height: 100 });
    assert.ok(capped.size < free.size, `${capped.size} < ${free.size}`);
    assert.ok(capped.size * 1.2 <= 100 + 0.5, `one line of ${capped.size}px fits 100px`);
  });

  test('one long word shrinks to the box width, even with lines to spare', async () => {
    const r = await fit('Supercalifragilisticexpialidocious', { width: 600, lines: 3, max: 200 });
    assert.equal(r.fits, true);
    assert.ok(r.size < 60, `size ${r.size}`);
  });

  test('bold text gets a smaller size than regular', async () => {
    const opts = { width: 700, max: 250 };
    const bold = await fit('Wide bold headline', opts, BOLD);
    const regular = await fit('Wide bold headline', opts, REGULAR);
    assert.ok(bold.size <= regular.size, `${bold.size} <= ${regular.size}`);
  });

  test('wider letter spacing gives a smaller size', async () => {
    const opts = { width: 700, max: 250 };
    const tight = await fit('LETTER SPACING', opts, { ...BOLD, letterSpacing: '-0.05em' });
    const wide = await fit('LETTER SPACING', opts, { ...BOLD, letterSpacing: '0.2em' });
    assert.ok(wide.size < tight.size, `${wide.size} < ${tight.size}`);
  });

  test('when nothing fits it returns min and fits: false', async () => {
    const r = await fit('This sentence will never fit in a tiny box', { width: 50, max: 100, min: 20 });
    assert.deepEqual(r, { size: 20, fits: false });
  });

  test('min equal to max returns that size', async () => {
    const r = await fit('Hello', { width: 1000, min: 64, max: 64 });
    assert.deepEqual(r, { size: 64, fits: true });
  });

  test('the size is on the step grid', async () => {
    const r = await fit('Designing for Motion', { width: 600, min: 10, max: 200, step: 4 });
    assert.equal((r.size - 10) % 4, 0, `size ${r.size}`);
  });

  test('a half-pixel step finds a size at least as big as a whole-pixel step', async () => {
    const whole = await fit('Designing for Motion', { width: 600, max: 200, step: 1 });
    const half = await fit('Designing for Motion', { width: 600, max: 200, step: 0.5 });
    assert.ok(half.size >= whole.size, `${half.size} >= ${whole.size}`);
    assert.ok(half.size - whole.size < 1, `${half.size} - ${whole.size} < 1`);
  });

  test('numbers fit like text', async () => {
    const r = await fit(1234567890, { width: 500, max: 300 });
    assert.equal(r.fits, true);
    assert.ok(r.size < 300);
  });

  test('translations: the longer German headline gets a smaller size than English', async () => {
    const opts = { width: 1040, height: 300, lines: 3, max: 110, min: 40, lineHeight: 1.25 };
    const en = await fit('Everything you need for summer, now 30% off', opts);
    const de = await fit('Alles, was Sie für den Sommer brauchen, jetzt 30\u00a0% günstiger', opts);
    const nb = await fit('Alt du trenger til sommeren, nå 30\u00a0% rabatt', opts);
    assert.ok(de.size < en.size, `de ${de.size} < en ${en.size}`);
    for (const r of [en, de, nb]) assert.equal(r.fits, true);
  });

  test('lines is a limit: short text stays on one line at max', async () => {
    const r = await fit('Sale', { width: 1000, lines: 3, max: 120 });
    assert.equal(r.size, 120);
  });

  test('emoji and non-latin text do not throw', async () => {
    const r = await fit('Hej på deg 🚀 — ünïcödé', { width: 700, max: 120 });
    assert.ok(r.size >= 12 && r.size <= 120);
  });

  test('same request twice gives the same size', async () => {
    const a = await fit('Deterministic sizing', { width: 640, lines: 2, max: 180 });
    const b = await fit('Deterministic sizing', { width: 640, lines: 2, max: 180 });
    assert.deepEqual(a, b);
  });

  test('measuring is fast: 20 texts well under 2 seconds', async () => {
    const start = Date.now();
    await Promise.all(Array.from({ length: 20 }, (_, i) => fit(`Headline number ${i} for speed`, { width: 500 + i * 10, lines: 2, max: 200 })));
    assert.ok(Date.now() - start < 2000, `${Date.now() - start}ms`);
  });
});
