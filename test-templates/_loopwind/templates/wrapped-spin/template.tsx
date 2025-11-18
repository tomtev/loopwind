import React from 'react';

// Wrap rotating element in fixed-size container
export default function WrappedSpin({ tw }) {
  return (
    <div style={tw('flex items-center justify-center w-full h-full bg-gray-900')}>
      {/* Fixed-size wrapper gets centered by flex */}
      <div style={tw('flex w-32 h-32')}>
        {/* Inner element rotates within stable container */}
        <div style={{
          ...tw('w-32 h-32 rounded-lg bg-blue-500 animate-spin/90'),
          transformOrigin: '64px 64px'
        }} />
      </div>
    </div>
  );
}
