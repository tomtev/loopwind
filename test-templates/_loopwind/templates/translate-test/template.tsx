import React from 'react';

export default function TranslateTest({ tw }) {
  return (
    <div style={tw('flex items-center justify-center w-full h-full bg-gray-900')}>
      <div style={tw('w-32 h-32 rounded-lg bg-blue-500 animate-float/60')} />
    </div>
  );
}
