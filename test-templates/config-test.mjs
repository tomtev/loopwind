import React from 'react';
const { createElement: h } = React;

export const meta = {
  name: 'test-config-template',
  type: 'image',
  size: { width: 400, height: 400 },
  props: {
    title: 'string',
  },
};

export default function ConfigTest({ tw, title }) {
  return h('div', { style: tw('flex items-center justify-center w-full h-full bg-background') },
    h('h1', { style: tw('text-4xl font-bold text-primary') }, title)
  );
}
