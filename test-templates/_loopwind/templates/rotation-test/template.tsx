import React from 'react';

export default function RotationTest({ tw }) {
  return (
    <div style={tw('flex items-center justify-center w-full h-full bg-gray-900')}>
      <div style={{
        ...tw('w-32 h-32 rounded-lg bg-blue-500 animate-spin/90'),
        transformOrigin: '64px 64px'
      }} />
    </div>
  );
}
