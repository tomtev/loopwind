import React from 'react';

// Exact copy of rotation-corner which worked
export default function MinimalSpin({ tw }) {
  return (
    <div style={tw('flex w-full h-full bg-gray-900')}>
      <div style={{
        ...tw('w-32 h-32 rounded-lg bg-blue-500 animate-spin/90'),
        transformOrigin: '64px 64px'
      }} />
    </div>
  );
}
