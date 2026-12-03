// fit() inside real templates: images, video frames, scenes, layouts, embedded templates, morphs, the CLI.
// Each template writes what fit() returned to globalThis.__fit, so the tests can check the sizes it used.
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { renderToPNG } from '../dist/lib/renderer.js';
import { fitRequest, measureFit } from '../dist/lib/fit.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const cli = path.join(root, 'dist/cli.js');
let dir;
let n = 0;

before(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'loopwind-fit-'));
});
after(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});

/** Write a template file (unique name per call) and return its path */
function template(source, name = `t${++n}`) {
  const sub = path.join(dir, name);
  fs.mkdirSync(sub, { recursive: true });
  const file = path.join(sub, 'template.tsx');
  fs.writeFileSync(file, source);
  return file;
}

// The renderer always runs a template once up front to collect images and nested templates, then
// renders it for real: 2 calls. fit() adds one render when it has sizes to measure, and one more
// when a text without width/height needs its container measured first.
const BASE = 2;
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
const log = () => globalThis.__fit;
const renders = () => globalThis.__renders;
function reset() {
  globalThis.__fit = {};
  globalThis.__renders = 0;
}

/** The size measureFit picks for the same request, with the bundled Inter fonts */
async function expectedSize(text, opts, base = { fontFamily: 'Inter', fontWeight: 700 }, canvas = 1200) {
  const fontsDir = path.join(root, 'dist/assets/fonts');
  const fonts = [
    { name: 'Inter', data: fs.readFileSync(path.join(fontsDir, 'Inter-Regular.woff')), weight: 400, style: 'normal' },
    { name: 'Inter', data: fs.readFileSync(path.join(fontsDir, 'Inter-Bold.woff')), weight: 700, style: 'normal' },
  ];
  return (await measureFit(fitRequest(text, opts, base, canvas), fonts)).size;
}

const image = (body, extraMeta = '') => `
export const meta = { name: 'fit-test', type: 'image', size: { width: 1200, height: 630 }, props: { title: 'string?' } ${extraMeta} };
export default function T({ fit, tw, title = 'Designing for Motion' }) {
  globalThis.__renders++;
  ${body}
}`;

describe('fit() in an image template', () => {
  test('renders a PNG and fits a long title below max', async () => {
    reset();
    const file = template(image(`
      const s = fit(title, { width: 600, max: 200, style: { fontFamily: 'Inter', fontWeight: 700 } });
      globalThis.__fit.title = s;
      return <div style={{ display: 'flex', width: '100%', height: '100%' }}><span style={s}>{title}</span></div>;`));
    const png = await renderToPNG(file, {}, { scale: 1 });
    assert.ok(png.subarray(0, 4).equals(PNG));
    const size = log().title.fontSize;
    assert.ok(size < 200 && size > 12, `size ${size}`);
  });

  test('the size matches measureFit for the same request', async () => {
    reset();
    const file = template(image(`
      globalThis.__fit.a = fit('Consistent sizes', { width: 500, lines: 1, max: 220, style: { fontFamily: 'Inter', fontWeight: 700 } });
      return <div style={{ display: 'flex' }}><span style={globalThis.__fit.a}>Consistent sizes</span></div>;`));
    await renderToPNG(file, {}, { scale: 1 });
    const want = await expectedSize('Consistent sizes', { width: 500, lines: 1, max: 220 });
    assert.equal(log().a.fontSize, want);
  });

  test('className styles are measured and returned', async () => {
    reset();
    const file = template(image(`
      const s = fit(title, { width: 700, className: 'font-bold text-red-500 tracking-tight' });
      globalThis.__fit.s = s;
      return <div style={{ display: 'flex' }}><span style={s}>{title}</span></div>;`));
    await renderToPNG(file, {}, { scale: 1 });
    const s = log().s;
    assert.equal(String(s.fontWeight), '700');
    assert.ok(s.color, 'color from text-red-500');
    assert.ok(s.letterSpacing !== undefined, 'letterSpacing from tracking-tight');
    assert.equal(typeof s.fontSize, 'number');
  });

  test('without width it fits the canvas width', async () => {
    reset();
    const file = template(image(`
      globalThis.__fit.s = fit('Canvas wide headline that is long', { max: 400, style: { fontFamily: 'Inter', fontWeight: 700 } });
      return <div style={{ display: 'flex' }}><span style={globalThis.__fit.s}>x</span></div>;`));
    await renderToPNG(file, {}, { scale: 1 });
    const want = await expectedSize('Canvas wide headline that is long', { max: 400 });
    assert.equal(log().s.fontSize, want);
  });

  test('a short prop gets a bigger size than a long prop', async () => {
    const file = template(image(`
      globalThis.__fit.s = fit(title, { width: 800, lines: 2, max: 180 });
      return <div style={{ display: 'flex' }}><span style={globalThis.__fit.s}>{title}</span></div>;`));
    reset();
    await renderToPNG(file, { title: 'Short' }, { scale: 1 });
    const short = log().s.fontSize;
    reset();
    await renderToPNG(file, { title: 'A much longer title that has to wrap onto two lines to fit' }, { scale: 1 });
    const long = log().s.fontSize;
    assert.equal(short, 180);
    assert.ok(long < short, `${long} < ${short}`);
  });

  test('several fit() calls are measured together: one extra render', async () => {
    reset();
    const file = template(image(`
      const a = fit('First headline here', { width: 400 });
      const b = fit('Second, rather longer headline here', { width: 400 });
      const c = fit('Third', { width: 400 });
      globalThis.__fit = { a, b, c };
      return <div style={{ display: 'flex', flexDirection: 'column' }}><span style={a}>1</span><span style={b}>2</span><span style={c}>3</span></div>;`));
    await renderToPNG(file, {}, { scale: 1 });
    assert.equal(renders(), BASE + 2, 'one render to measure the containers, one with the sizes');
    assert.ok(log().b.fontSize < log().a.fontSize);
    assert.equal(log().c.fontSize, 160);
  });

  test('a cached size needs no extra render', async () => {
    const file = template(image(`
      globalThis.__fit.s = fit('Cached headline', { width: 333 });
      return <div style={{ display: 'flex' }}><span style={globalThis.__fit.s}>x</span></div>;`));
    reset();
    await renderToPNG(file, {}, { scale: 1 });
    assert.equal(renders(), BASE + 2);
    reset();
    await renderToPNG(file, {}, { scale: 1 });
    assert.equal(renders(), BASE);
  });

  test('a template without fit() gets no extra render', async () => {
    reset();
    const file = template(image(`return <div style={{ display: 'flex' }}>No fit here</div>;`));
    await renderToPNG(file, {}, { scale: 1 });
    assert.equal(renders(), BASE);
  });

  test('warns once when the text does not fit even at min', async () => {
    const warnings = [];
    const orig = console.warn;
    console.warn = (...a) => warnings.push(a.join(' '));
    try {
      const file = template(image(`
        globalThis.__fit.s = fit('Far too long for this box', { width: 40, min: 30, max: 60 });
        return <div style={{ display: 'flex' }}><span style={globalThis.__fit.s}>x</span></div>;`));
      reset();
      await renderToPNG(file, {}, { scale: 1 });
      await renderToPNG(file, {}, { scale: 1 });
      assert.equal(log().s.fontSize, 30);
    } finally {
      console.warn = orig;
    }
    const fitWarnings = warnings.filter((w) => w.includes('fit()'));
    assert.equal(fitWarnings.length, 1, fitWarnings.join('\n'));
    assert.match(fitWarnings[0], /Far too long/);
    assert.match(fitWarnings[0], /min 30px/);
  });
});

describe('fit() fits its container', () => {
  const box = (inner, size = '1200, height: 630') => image(inner).replace("size: { width: 1200, height: 630 }", `size: { width: ${size} }`);
  const B = { fontFamily: 'Inter', fontWeight: 700 };

  test('without width it fits the parent, inside its padding', async () => {
    reset();
    const file = template(box(`
      const s = fit('Fits the padded parent', { max: 300, style: { fontFamily: 'Inter', fontWeight: 700 } });
      globalThis.__fit.s = s.fontSize;
      return <div style={{ display: 'flex', width: '100%', height: '100%' }}><div style={{ display: 'flex', width: 800, padding: 50 }}><span style={s}>Fits the padded parent</span></div></div>;`));
    await renderToPNG(file, {}, { scale: 1 });
    assert.equal(log().s, await expectedSize('Fits the padded parent', { width: 700, max: 300 }, B));
  });

  test('borders count too', async () => {
    reset();
    const file = template(box(`
      const s = fit('Inside the border', { max: 300, style: { fontFamily: 'Inter', fontWeight: 700 } });
      globalThis.__fit.s = s.fontSize;
      return <div style={{ display: 'flex' }}><div style={{ display: 'flex', width: 600, padding: 20, border: '10px solid red' }}><span style={s}>Inside the border</span></div></div>;`));
    await renderToPNG(file, {}, { scale: 1 });
    assert.equal(log().s, await expectedSize('Inside the border', { width: 540, max: 300 }, B));
  });

  test('a parent with a fixed height limits the size', async () => {
    reset();
    const file = template(box(`
      const s = fit('Short box', { lines: 3, max: 300, style: { fontFamily: 'Inter', fontWeight: 700 } });
      globalThis.__fit.s = s.fontSize;
      return <div style={{ display: 'flex' }}><div style={{ display: 'flex', width: 900, height: 100 }}><span style={s}>Short box</span></div></div>;`));
    await renderToPNG(file, {}, { scale: 1 });
    assert.equal(log().s, await expectedSize('Short box', { width: 900, height: 100, lines: 3, max: 300 }, B));
    assert.ok(log().s * 1.2 <= 100.5);
  });

  test('a parent whose height grows with its content does not limit the size', async () => {
    reset();
    const file = template(box(`
      const s = fit('Next to an icon', { max: 200, style: { fontFamily: 'Inter', fontWeight: 700 } });
      globalThis.__fit.s = s.fontSize;
      return <div style={{ display: 'flex', flexDirection: 'column' }}><div style={{ display: 'flex', width: 1000, alignItems: 'center', gap: 20 }}><div style={{ display: 'flex', width: 40, height: 40, backgroundColor: 'red' }} /><span style={s}>Next to an icon</span></div></div>;`));
    await renderToPNG(file, {}, { scale: 1 });
    assert.ok(log().s > 40, `not capped at the icon height: ${log().s}`);
    assert.equal(log().s, await expectedSize('Next to an icon', { width: 940, max: 200 }, B));
  });

  test('siblings in a row take their share of the width', async () => {
    reset();
    const file = template(box(`
      const s = fit('Shares the row', { max: 300, style: { fontFamily: 'Inter', fontWeight: 700 } });
      globalThis.__fit.s = s.fontSize;
      return <div style={{ display: 'flex' }}><div style={{ display: 'flex', width: 1000 }}><div style={{ display: 'flex', width: 300, height: 10 }} /><span style={s}>Shares the row</span></div></div>;`));
    await renderToPNG(file, {}, { scale: 1 });
    assert.equal(log().s, await expectedSize('Shares the row', { width: 700, max: 300 }, B));
  });

  test('flex-1 in a fixed-height column: the remaining height is the limit', async () => {
    reset();
    const file = template(box(`
      const s = fit('Fill what is left of the card', { lines: 4, max: 400, style: { fontFamily: 'Inter', fontWeight: 700 } });
      globalThis.__fit.s = s.fontSize;
      return <div style={{ display: 'flex', flexDirection: 'column', width: 1200, height: 630 }}><div style={{ display: 'flex', height: 330 }} /><div style={{ display: 'flex', flex: 1 }}><span style={s}>Fill what is left of the card</span></div></div>;`));
    await renderToPNG(file, {}, { scale: 1 });
    assert.equal(log().s, await expectedSize('Fill what is left of the card', { width: 1200, height: 300, lines: 4, max: 400 }, B));
  });

  test('an explicit width beats the container', async () => {
    reset();
    const file = template(box(`
      const s = fit('Explicit width wins', { width: 300, max: 300, style: { fontFamily: 'Inter', fontWeight: 700 } });
      globalThis.__fit.s = s.fontSize;
      return <div style={{ display: 'flex', flexDirection: 'column' }}><div style={{ display: 'flex', width: 1000 }}><span style={s}>Explicit width wins</span></div></div>;`));
    await renderToPNG(file, {}, { scale: 1 });
    assert.equal(log().s, await expectedSize('Explicit width wins', { width: 300, max: 300 }, B));
  });

  test('the same text in two containers gets two sizes', async () => {
    reset();
    const file = template(box(`
      const a = fit('Same text', { max: 400, style: { fontFamily: 'Inter', fontWeight: 700 } });
      const b = fit('Same text', { max: 400, style: { fontFamily: 'Inter', fontWeight: 700 } });
      globalThis.__fit = { a: a.fontSize, b: b.fontSize };
      return <div style={{ display: 'flex', flexDirection: 'column' }}><div style={{ display: 'flex', width: 800 }}><span style={a}>Same text</span></div><div style={{ display: 'flex', width: 300 }}><span style={b}>Same text</span></div></div>;`));
    await renderToPNG(file, {}, { scale: 1 });
    assert.ok(log().b < log().a, `${log().b} < ${log().a}`);
  });

  test('width and height given: no container measuring, one extra render', async () => {
    reset();
    const file = template(box(`
      const s = fit('Both sizes given', { width: 500, height: 200 });
      return <div style={{ display: 'flex' }}><span style={s}>Both sizes given</span></div>;`));
    await renderToPNG(file, {}, { scale: 1 });
    assert.equal(renders(), BASE + 1);
  });

  test('a container that shrinks to its content falls back to the canvas width', async () => {
    reset();
    const file = template(box(`
      const s = fit('Shrink wrapped parent', { max: 400, style: { fontFamily: 'Inter', fontWeight: 700 } });
      globalThis.__fit.s = s.fontSize;
      return <div style={{ display: 'flex' }}><div style={{ display: 'flex', alignSelf: 'flex-start' }}><span style={s}>Shrink wrapped parent</span></div></div>;`));
    await renderToPNG(file, {}, { scale: 1 });
    assert.ok(log().s > 12 && log().s <= 400, `size ${log().s}`);
  });

  test('balanced wrapping is measured: text-balance never overflows the lines', async () => {
    reset();
    const file = template(box(`
      const s = fit('Everything you need for summer, now 30% off', { lines: 3, max: 200, className: 'font-bold text-balance' });
      globalThis.__fit.s = s;
      return <div style={{ display: 'flex', flexDirection: 'column', width: 1200, height: 630, padding: 80 }}><span style={s}>Everything you need for summer, now 30% off</span></div>;`));
    await renderToPNG(file, {}, { scale: 1 });
    assert.equal(log().s.textWrap, 'balance');
    assert.ok(log().s.fontSize < 200);
  });
});

describe('fit() in video templates', () => {
  const video = (body) => `
export const meta = { name: 'fit-video', type: 'video', size: { width: 1280, height: 720 }, video: { fps: 30, duration: 2 }, props: {} };
export default function V({ fit, tw, scenes, frame }) {
  globalThis.__renders++;
  ${body}
}`;

  test('every frame gets the same size, measured only on the first', async () => {
    const file = template(video(`
      const s = fit('Every frame the same size', { width: 700, className: 'font-bold' });
      globalThis.__fit[frame] = s.fontSize;
      return <div style={tw('flex w-full h-full items-center justify-center bg-black text-white')}><span style={s}>Every frame the same size</span></div>;`));
    reset();
    await renderToPNG(file, { frame: 0, progress: 0 }, { scale: 1 });
    assert.equal(renders(), BASE + 2);
    for (const frame of [10, 30, 59]) {
      reset();
      await renderToPNG(file, { frame, progress: frame / 59 }, { scale: 1 });
      assert.equal(renders(), BASE, `frame ${frame} re-used the size`);
    }
    reset();
    await renderToPNG(file, { frame: 0 }, { scale: 1 });
    const f0 = log()[0];
    reset();
    await renderToPNG(file, { frame: 45 }, { scale: 1 });
    assert.equal(log()[45], f0);
  });

  test('works together with animation classes', async () => {
    reset();
    const file = template(video(`
      const s = fit('Animated and fitted', { width: 600, className: 'font-bold enter-fade-in/0/500' });
      globalThis.__fit.s = s;
      return <div style={tw('flex w-full h-full bg-black text-white')}><span style={s}>Animated and fitted</span></div>;`));
    await renderToPNG(file, { frame: 5, progress: 0.1 }, { scale: 1 });
    assert.ok(log().s.fontSize < 160);
    assert.ok(log().s.opacity !== undefined, 'enter-fade-in applied');
  });

  test('inside scenes()', async () => {
    reset();
    const file = template(video(`
      return scenes([
        { duration: 1200, render: ({ tw }) => {
          const s = fit('Scene one has a long headline', { width: 640, lines: 2, className: 'font-bold' });
          globalThis.__fit.one = s.fontSize;
          return <div style={tw('flex w-full h-full items-center justify-center text-white')}><span style={s}>Scene one has a long headline</span></div>;
        } },
        { duration: 1300, render: ({ tw }) => {
          const s = fit('Two', { width: 640, lines: 2, className: 'font-bold' });
          globalThis.__fit.two = s.fontSize;
          return <div style={tw('flex w-full h-full items-center justify-center text-white')}><span style={s}>Two</span></div>;
        } },
      ], { background: 'bg-black' });`));
    await renderToPNG(file, { frame: 0 }, { scale: 1 });
    await renderToPNG(file, { frame: 50 }, { scale: 1 });
    assert.ok(log().one < 160, `scene one ${log().one}`);
    assert.equal(log().two, 160);
  });

  test('with morphs: the morphing element gets its fitted size', async () => {
    reset();
    const file = template(video(`
      return scenes([
        { duration: 1200, render: ({ tw }) => {
          const s = fit('Morphing fitted title', { width: 500, className: 'font-bold morph-[title]' });
          globalThis.__fit.a = s.fontSize;
          return <div style={tw('flex w-full h-full items-center justify-center text-white')}><span style={s}>Morphing fitted title</span></div>;
        } },
        { duration: 1300, render: ({ tw }) => {
          const s = fit('Morphing fitted title', { width: 300, className: 'font-bold morph-[title]' });
          globalThis.__fit.b = s.fontSize;
          return <div style={tw('flex w-full h-full items-start text-white p-10')}><span style={s}>Morphing fitted title</span></div>;
        } },
      ], { background: 'bg-black', transitionDuration: 500 });`));
    for (const frame of [0, 30, 36, 45, 59]) await renderToPNG(file, { frame }, { scale: 1 });
    assert.ok(log().b < log().a, `${log().b} < ${log().a}`);
  });
});

describe('fit() in layouts and embedded templates', () => {
  test('a layout can use fit()', async () => {
    reset();
    const sub = `layout${++n}`;
    template(`
export const meta = { name: 'fit-layout', type: 'image', size: { width: 1000, height: 500 }, props: {} };
export default function L({ fit, children }) {
  const s = fit('Layout header that is quite long', { width: 400, className: 'font-bold' });
  globalThis.__fit.layout = s.fontSize;
  return <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%' }}><span style={s}>Layout header that is quite long</span>{children}</div>;
}`, sub);
    const child = template(`
export const meta = { name: 'fit-child', type: 'image', layout: '../${sub}', props: {} };
export default function C({ fit }) {
  globalThis.__renders++;
  const s = fit('Child body', { width: 300 });
  globalThis.__fit.child = s.fontSize;
  return <div style={{ display: 'flex' }}><span style={s}>Child body</span></div>;
}`);
    await renderToPNG(child, {}, { scale: 1 });
    assert.ok(log().layout < 160, `layout ${log().layout}`);
    assert.ok(log().child < 160, `child ${log().child}`);
  });

  test('an embedded template() can use fit(), defaulting to its own width', async () => {
    reset();
    const embedded = `embedded${++n}`;
    template(`
export const meta = { name: 'fit-embedded', type: 'image', size: { width: 300, height: 200 }, props: { label: 'string' } };
export default function E({ fit, label }) {
  const s = fit(label, { max: 300, style: { fontFamily: 'Inter', fontWeight: 700 } });
  globalThis.__fit.embedded = s.fontSize;
  return <div style={{ display: 'flex' }}><span style={s}>{label}</span></div>;
}`, embedded);
    const parent = template(image(`return <div style={{ display: 'flex' }}>{template('../${embedded}', { label: 'Embedded label' })}</div>;`).replace('{ fit, tw,', '{ fit, tw, template,'));
    await renderToPNG(parent, {}, { scale: 1 });
    const want = await expectedSize('Embedded label', { max: 300 }, { fontFamily: 'Inter', fontWeight: 700 }, 300);
    assert.equal(log().embedded, want);
  });
});

describe('fit() from the CLI', () => {
  test('loopwind render works and prints the warning for text that cannot fit', () => {
    const file = template(image(`
      const s = fit('Cannot possibly fit here', { width: 30, min: 40, max: 50 });
      return <div style={{ display: 'flex', width: '100%', height: '100%', backgroundColor: 'white' }}><span style={s}>Cannot possibly fit here</span></div>;`).replace('globalThis.__renders++;', ''));
    const out = path.join(dir, 'cli.png');
    const run = spawnSync('node', [cli, 'render', file, '--out', out], { cwd: dir, encoding: 'utf8' });
    assert.equal(run.status, 0, run.stderr);
    assert.ok(fs.readFileSync(out).subarray(0, 4).equals(PNG));
    assert.match(run.stdout + run.stderr, /fit\(\): "Cannot possibly fit here" doesn't fit 30px/);
  });

  test('loopwind render of a video with fit() makes an mp4', () => {
    const file = template(`
export const meta = { name: 'fit-cli-video', type: 'video', size: { width: 640, height: 360 }, video: { fps: 10, duration: 1 }, props: { title: 'string?' } };
export default function V({ fit, tw, title = 'Fitted video title' }) {
  const s = fit(title, { width: 500, lines: 2, className: 'font-bold enter-fade-in-up/0/500' });
  return <div style={tw('flex w-full h-full items-center justify-center bg-black text-white')}><span style={s}>{title}</span></div>;
}`);
    const out = path.join(dir, 'cli.mp4');
    execFileSync('node', [cli, 'render', file, '--out', out], { cwd: dir, stdio: 'pipe' });
    assert.ok(fs.statSync(out).size > 1000);
  });

  test('--sheet works with fit()', () => {
    const file = template(`
export const meta = { name: 'fit-cli-sheet', type: 'video', size: { width: 640, height: 360 }, video: { fps: 10, duration: 1 }, props: {} };
export default function V({ fit, tw }) {
  return <div style={tw('flex w-full h-full items-center justify-center bg-black text-white')}><span style={fit('Sheet', { width: 300 })}>Sheet</span></div>;
}`);
    const out = path.join(dir, 'sheet.png');
    execFileSync('node', [cli, 'render', file, '--sheet', '4', '--out', out], { cwd: dir, stdio: 'pipe' });
    assert.ok(fs.readFileSync(out).subarray(0, 4).equals(PNG));
  });
});
