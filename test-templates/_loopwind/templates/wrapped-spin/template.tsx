import React from 'react';


export const meta = {
  "name": "wrapped-spin",
  "type": "video",
  "size": {
    "width": 1920,
    "height": 1080
  },
  "video": {
    "fps": 30,
    "duration": 3
  },
  "props": {}
};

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
