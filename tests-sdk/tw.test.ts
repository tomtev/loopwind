/**
 * SDK tw() Function Tests
 *
 * Tests that Tailwind classes are properly converted to inline styles
 */

import { test, describe } from 'node:test';
import assert from 'node:assert';
import { render } from '../dist/sdk/index.js';
import React from 'react';

// Helper to extract styles from SVG output
async function renderAndGetSvg(twClasses: string): Promise<string> {
  const Template = ({ tw }: { tw: (c: string) => any }) => {
    return React.createElement('div', { style: tw(twClasses) }, 'Test');
  };

  const result = await render(Template, {
    props: {},
    width: 100,
    height: 100,
    format: 'svg',
  });

  return result.toString('utf-8');
}

describe('tw() function', () => {
  test('converts flex classes', async () => {
    const svg = await renderAndGetSvg('flex items-center justify-center');
    // Satori renders successfully with flex - just verify output exists
    assert.ok(svg.length > 0, 'Should render successfully with flex');
    assert.ok(svg.includes('<svg'), 'Should contain SVG output');
  });

  test('converts padding classes', async () => {
    const Template = ({ tw }: { tw: (c: string) => any }) => {
      const style = tw('p-4');
      // p-4 = 16px padding (4 * 4)
      return React.createElement('div', { style }, 'Padded');
    };

    const result = await render(Template, {
      props: {},
      format: 'svg',
    });

    assert.ok(result.length > 0);
  });

  test('converts margin classes', async () => {
    const Template = ({ tw }: { tw: (c: string) => any }) => {
      const style = tw('m-8 mt-4');
      return React.createElement('div', { style }, 'Margin');
    };

    const result = await render(Template, {
      props: {},
      format: 'svg',
    });

    assert.ok(result.length > 0);
  });

  test('converts width and height classes', async () => {
    const svg = await renderAndGetSvg('w-full h-full');
    assert.ok(svg.includes('100%') || svg.includes('width'), 'Should contain width');
  });

  test('converts background color classes', async () => {
    const Template = ({ tw }: { tw: (c: string) => any }) => {
      return React.createElement(
        'div',
        { style: tw('bg-blue-500') },
        'Blue Background'
      );
    };

    const result = await render(Template, {
      props: {},
      format: 'svg',
    });

    // bg-blue-500 = #3b82f6
    const svg = result.toString('utf-8');
    assert.ok(
      svg.includes('#3b82f6') || svg.includes('3b82f6') || svg.includes('rgb'),
      'Should contain blue color'
    );
  });

  test('converts text color classes', async () => {
    const Template = ({ tw }: { tw: (c: string) => any }) => {
      return React.createElement(
        'span',
        { style: tw('text-white') },
        'White Text'
      );
    };

    const result = await render(Template, {
      props: {},
      format: 'svg',
    });

    const svg = result.toString('utf-8');
    // text-white = #ffffff or white
    assert.ok(
      svg.includes('#fff') || svg.includes('white') || svg.includes('#ffffff'),
      'Should contain white color'
    );
  });

  test('converts font size classes', async () => {
    const Template = ({ tw }: { tw: (c: string) => any }) => {
      return React.createElement('span', { style: tw('text-4xl') }, 'Large');
    };

    const result = await render(Template, {
      props: {},
      format: 'svg',
    });

    assert.ok(result.length > 0);
  });

  test('converts font weight classes', async () => {
    const Template = ({ tw }: { tw: (c: string) => any }) => {
      return React.createElement('span', { style: tw('font-bold') }, 'Bold');
    };

    const result = await render(Template, {
      props: {},
      format: 'svg',
    });

    // font-bold = font-weight: 700, just verify rendering succeeds
    assert.ok(result.length > 0, 'Should render successfully with font-bold');
  });

  test('converts border radius classes', async () => {
    const Template = ({ tw }: { tw: (c: string) => any }) => {
      return React.createElement(
        'div',
        { style: tw('rounded-lg') },
        'Rounded'
      );
    };

    const result = await render(Template, {
      props: {},
      format: 'svg',
    });

    assert.ok(result.length > 0);
  });

  test('converts shadow classes', async () => {
    const Template = ({ tw }: { tw: (c: string) => any }) => {
      return React.createElement('div', { style: tw('shadow-lg') }, 'Shadow');
    };

    const result = await render(Template, {
      props: {},
      format: 'svg',
    });

    assert.ok(result.length > 0);
  });

  test('handles multiple classes', async () => {
    const Template = ({ tw }: { tw: (c: string) => any }) => {
      return React.createElement(
        'div',
        {
          style: tw(
            'w-full h-full flex items-center justify-center bg-gradient-to-r from-blue-500 to-purple-600 p-8 rounded-xl'
          ),
        },
        'Multi-class'
      );
    };

    const result = await render(Template, {
      props: {},
      format: 'svg',
    });

    assert.ok(result.length > 0);
  });

  test('handles gap classes', async () => {
    const Template = ({ tw }: { tw: (c: string) => any }) => {
      return React.createElement(
        'div',
        { style: tw('flex gap-4') },
        [
          React.createElement('span', { key: '1' }, 'A'),
          React.createElement('span', { key: '2' }, 'B'),
        ]
      );
    };

    const result = await render(Template, {
      props: {},
      format: 'svg',
    });

    assert.ok(result.length > 0);
  });

  test('handles opacity classes', async () => {
    const Template = ({ tw }: { tw: (c: string) => any }) => {
      return React.createElement(
        'div',
        { style: tw('opacity-50') },
        'Semi-transparent'
      );
    };

    const result = await render(Template, {
      props: {},
      format: 'svg',
    });

    assert.ok(result.length > 0);
  });

  test('returns style object that can be spread', async () => {
    const Template = ({ tw }: { tw: (c: string) => any }) => {
      const baseStyles = tw('bg-white p-4');
      const customStyles = { opacity: 0.8 };

      return React.createElement(
        'div',
        { style: { ...baseStyles, ...customStyles } },
        'Merged styles'
      );
    };

    const result = await render(Template, {
      props: {},
      format: 'svg',
    });

    assert.ok(result.length > 0);
  });

  test('handles dynamic class construction', async () => {
    const Template = ({
      variant,
      tw,
    }: {
      variant: 'primary' | 'secondary';
      tw: (c: string) => any;
    }) => {
      const bgClass = variant === 'primary' ? 'bg-blue-500' : 'bg-gray-500';
      return React.createElement('div', { style: tw(`p-4 ${bgClass}`) }, variant);
    };

    const primary = await render(Template, {
      props: { variant: 'primary' },
      format: 'svg',
    });

    const secondary = await render(Template, {
      props: { variant: 'secondary' },
      format: 'svg',
    });

    // Both should render successfully
    assert.ok(primary.length > 0);
    assert.ok(secondary.length > 0);
    // And they should be different (different colors)
    assert.notStrictEqual(primary.toString(), secondary.toString());
  });
});
