/**
 * Test JSX support in defineTemplateFromSource
 */

import { defineTemplateFromSource, renderImage } from './dist/sdk/index.js';

console.log('Testing JSX Support in defineTemplateFromSource\n');

// Test 1: Simple JSX template
const simpleJSX = `
export const meta = {
  name: 'jsx-test',
  type: 'image',
  size: { width: 400, height: 200 }
};

export default ({ tw, title }) => (
  <div style={tw('flex items-center justify-center w-full h-full bg-blue-500')}>
    <h1 style={tw('text-4xl font-bold text-white')}>{title}</h1>
  </div>
);
`;

try {
  const template1 = defineTemplateFromSource(simpleJSX);
  const png1 = await renderImage(template1, { title: 'JSX Works!' });
  console.log('✓ Simple JSX template works');
  console.log('  PNG size:', png1.length, 'bytes\n');
} catch (error) {
  console.error('✗ Simple JSX template failed:', error.message);
}

// Test 2: Nested JSX
const nestedJSX = `
export const meta = {
  name: 'nested-jsx',
  size: { width: 600, height: 300 }
};

export default ({ tw, title, subtitle, items }) => (
  <div style={tw('flex flex-col w-full h-full bg-white p-8')}>
    <h1 style={tw('text-5xl font-bold text-gray-900 mb-4')}>{title}</h1>
    <p style={tw('text-2xl text-gray-600 mb-6')}>{subtitle}</p>
    <div style={tw('flex gap-4')}>
      {items.map((item, i) => (
        <div style={tw('px-4 py-2 bg-blue-500 text-white rounded')}>
          {item}
        </div>
      ))}
    </div>
  </div>
);
`;

try {
  const template2 = defineTemplateFromSource(nestedJSX);
  const png2 = await renderImage(template2, {
    title: 'Nested JSX',
    subtitle: 'With multiple levels',
    items: ['One', 'Two', 'Three']
  });
  console.log('✓ Nested JSX template works');
  console.log('  PNG size:', png2.length, 'bytes\n');
} catch (error) {
  console.error('✗ Nested JSX template failed:', error.message);
}

// Test 3: Self-closing tags
const selfClosing = `
export const meta = {
  name: 'self-closing',
  size: { width: 400, height: 200 }
};

export default ({ tw }) => (
  <div style={tw('flex flex-col items-center justify-center w-full h-full bg-gray-100 gap-4')}>
    <div style={tw('w-32 h-32 bg-red-500 rounded-full')} />
    <div style={tw('w-32 h-32 bg-blue-500 rounded-lg')} />
    <div style={tw('w-32 h-32 bg-green-500')} />
  </div>
);
`;

try {
  const template3 = defineTemplateFromSource(selfClosing);
  const png3 = await renderImage(template3, {});
  console.log('✓ Self-closing tags work');
  console.log('  PNG size:', png3.length, 'bytes\n');
} catch (error) {
  console.error('✗ Self-closing tags failed:', error.message);
}

// Test 4: Complex attributes
const complexAttrs = `
export const meta = {
  name: 'complex-attrs',
  size: { width: 500, height: 250 }
};

export default ({ tw, title, count }) => (
  <div style={tw('flex flex-col w-full h-full bg-gradient-to-br from-purple-600 to-pink-500 p-8')}>
    <h1 style={tw('text-4xl font-bold text-white mb-4')}>{title}</h1>
    <div style={tw('flex items-center gap-2')}>
      <span style={tw('text-2xl text-white')}>Count:</span>
      <span style={tw('text-3xl font-bold text-yellow-300')}>{count}</span>
    </div>
  </div>
);
`;

try {
  const template4 = defineTemplateFromSource(complexAttrs);
  const png4 = await renderImage(template4, { title: 'Complex JSX', count: 42 });
  console.log('✓ Complex attributes work');
  console.log('  PNG size:', png4.length, 'bytes\n');
} catch (error) {
  console.error('✗ Complex attributes failed:', error.message);
}

console.log('✅ All JSX tests completed!');
