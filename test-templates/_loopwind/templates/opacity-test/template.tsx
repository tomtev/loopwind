import React from 'react';

export default function OpacityTest({ tw }) {
  return (
    <div style={tw('flex items-center justify-center w-full h-full bg-gray-900')}>
      <div style={tw('w-32 h-32 rounded-full bg-blue-500 animate-pulse/30')} />
    </div>
  );
}
