import React from 'react';

interface ParentProps {
  title: string;
  childText: string;
  tw: (classes: string) => any;
  template: (name: string, props: any) => any;
}

export default function Parent({ title, childText, tw, template }: ParentProps) {
  return (
    <div
      style={{
        ...tw('bg-gradient-to-br from-purple-500 to-pink-500 p-8'),
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        height: '100%',
        gap: '20px',
      }}
    >
      <div style={tw('text-4xl font-bold text-white')}>{title}</div>
      <div style={tw('text-lg text-white opacity-80')}>Testing relative template paths</div>

      {/* Use relative path to load child template */}
      {template('./child', { text: childText })}
    </div>
  );
}
