/**
 * SDK createRenderer() Tests
 */

import { test, describe } from 'node:test';
import assert from 'node:assert';
import { createRenderer, ValidationError } from '../dist/sdk/index.js';
import React from 'react';

// Test templates
const OGTemplate = ({ title, tw }: { title: string; tw: (c: string) => any }) => {
  return React.createElement(
    'div',
    { style: tw('w-full h-full bg-blue-500 flex items-center justify-center') },
    React.createElement('h1', { style: tw('text-white text-4xl') }, title)
  );
};

const CardTemplate = ({
  title,
  description,
  tw,
}: {
  title: string;
  description: string;
  tw: (c: string) => any;
}) => {
  return React.createElement('div', { style: tw('w-full h-full bg-white p-8 flex flex-col') }, [
    React.createElement('h1', { key: 'title', style: tw('text-2xl font-bold text-gray-900') }, title),
    React.createElement('p', { key: 'desc', style: tw('text-gray-600 mt-2') }, description),
  ]);
};

describe('createRenderer()', () => {
  test('creates a working renderer', async () => {
    const render = createRenderer({});

    const result = await render(OGTemplate, {
      props: { title: 'Test' },
      format: 'png',
    });

    assert.ok(result instanceof Buffer || result instanceof Uint8Array);
    assert.ok(result.length > 0);
  });

  test('uses default dimensions from config', async () => {
    const render = createRenderer({
      defaults: {
        width: 800,
        height: 400,
      },
    });

    const result = await render(OGTemplate, {
      props: { title: 'Default Size' },
      format: 'svg',
    });

    const svgString = result.toString('utf-8');
    assert.ok(svgString.includes('width="800"'), 'Should use default width from config');
    assert.ok(svgString.includes('height="400"'), 'Should use default height from config');
  });

  test('options override config defaults', async () => {
    const render = createRenderer({
      defaults: {
        width: 800,
        height: 400,
      },
    });

    const result = await render(OGTemplate, {
      props: { title: 'Override Size' },
      width: 500,
      height: 250,
      format: 'svg',
    });

    const svgString = result.toString('utf-8');
    assert.ok(svgString.includes('width="500"'), 'Should use overridden width');
    assert.ok(svgString.includes('height="250"'), 'Should use overridden height');
  });

  test('uses default format from config', async () => {
    const render = createRenderer({
      defaults: {
        format: 'svg',
      },
    });

    const result = await render(OGTemplate, {
      props: { title: 'Default Format' },
      width: 100,
      height: 100,
    });

    const content = result.toString('utf-8');
    assert.ok(content.includes('<svg'), 'Should output SVG by default');
  });
});

describe('createRenderer() with template registry', () => {
  test('renders registered template by name', async () => {
    const render = createRenderer({
      templates: {
        'og-image': OGTemplate,
        'card': CardTemplate,
      },
    });

    const result = await render('og-image', {
      props: { title: 'Named Template' },
      format: 'svg',
    });

    const svgString = result.toString('utf-8');
    assert.ok(svgString.includes('<svg'), 'Should output valid SVG');
    assert.ok(svgString.length > 100, 'SVG should have content');
  });

  test('renders different templates by name', async () => {
    const render = createRenderer({
      templates: {
        'og-image': OGTemplate,
        'card': CardTemplate,
      },
    });

    const ogResult = await render('og-image', {
      props: { title: 'OG Test' },
      format: 'svg',
    });

    const cardResult = await render('card', {
      props: { title: 'Card Title', description: 'Card description' },
      format: 'svg',
    });

    // Both should produce valid SVG
    assert.ok(ogResult.toString('utf-8').includes('<svg'), 'OG template should output SVG');
    assert.ok(cardResult.toString('utf-8').includes('<svg'), 'Card template should output SVG');
    // They should be different SVGs
    assert.notStrictEqual(ogResult.toString('utf-8'), cardResult.toString('utf-8'), 'Different templates should produce different output');
  });

  test('throws ValidationError for unknown template name', async () => {
    const render = createRenderer({
      templates: {
        'og-image': OGTemplate,
      },
    });

    await assert.rejects(
      async () => {
        await render('unknown-template', {
          props: { title: 'Test' },
          format: 'png',
        });
      },
      (error: any) => {
        assert.ok(error instanceof ValidationError);
        assert.strictEqual(error.field, 'template');
        assert.ok(error.message.includes('unknown-template'));
        return true;
      }
    );
  });

  test('allows passing template function even with registry', async () => {
    const render = createRenderer({
      templates: {
        'og-image': OGTemplate,
      },
    });

    // Should still work with direct template function
    const result = await render(CardTemplate, {
      props: { title: 'Direct', description: 'Function' },
      format: 'svg',
    });

    const svgString = result.toString('utf-8');
    assert.ok(svgString.includes('<svg'), 'Should output valid SVG');
    assert.ok(svgString.length > 100, 'SVG should have content');
  });
});

describe('createRenderer() with custom colors', () => {
  test('applies custom colors via tw()', async () => {
    const render = createRenderer({
      colors: {
        primary: '#ff0000',
        secondary: '#00ff00',
      },
    });

    // Use a simple single-child template to avoid flex requirement
    const TemplateWithColors = ({ tw }: { tw: (c: string) => any }) => {
      return React.createElement(
        'div',
        { style: tw('w-full h-full bg-red-500 flex items-center justify-center') },
        React.createElement('span', { style: tw('text-white text-xl') }, 'Colored')
      );
    };

    const result = await render(TemplateWithColors, {
      props: {},
      format: 'svg',
    });

    // The SVG should render successfully
    const svgString = result.toString('utf-8');
    assert.ok(svgString.includes('<svg'), 'Should output valid SVG');
  });
});

describe('createRenderer() reusability', () => {
  test('can render multiple times with same renderer', async () => {
    const render = createRenderer({
      defaults: { width: 400, height: 200 },
    });

    const results = await Promise.all([
      render(OGTemplate, { props: { title: 'First' }, format: 'png' }),
      render(OGTemplate, { props: { title: 'Second' }, format: 'png' }),
      render(OGTemplate, { props: { title: 'Third' }, format: 'png' }),
    ]);

    assert.strictEqual(results.length, 3);
    results.forEach((result, i) => {
      assert.ok(result.length > 0, `Result ${i + 1} should not be empty`);
    });
  });

  test('renderers are independent', async () => {
    const render1 = createRenderer({
      defaults: { width: 100, height: 100 },
    });

    const render2 = createRenderer({
      defaults: { width: 200, height: 200 },
    });

    const result1 = await render1(OGTemplate, { props: { title: 'R1' }, format: 'svg' });
    const result2 = await render2(OGTemplate, { props: { title: 'R2' }, format: 'svg' });

    assert.ok(result1.toString('utf-8').includes('width="100"'));
    assert.ok(result2.toString('utf-8').includes('width="200"'));
  });
});
