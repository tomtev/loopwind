import React from 'react';

interface ChildProps {
  text: string;
  tw: (classes: string) => any;
  template: (name: string, props: any) => any;
}

export default function Child({ text, tw, template }: ChildProps) {
  return (
    <div
      style={{
        ...tw('bg-blue-500 text-white p-4 rounded-lg'),
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '10px',
      }}
    >
      <div style={tw('text-2xl font-bold')}>Child Template</div>
      <div style={tw('text-lg')}>{text}</div>

      {/* Use parent-relative path to load sibling template */}
      {template('../test-sibling', { message: 'Loaded via ../ path!' })}
    </div>
  );
}
