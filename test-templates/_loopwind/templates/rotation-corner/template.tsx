import React from 'react';


export const meta = {
  "name": "rotation-corner",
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

export default function RotationCorner({ tw }) {
  return (
    <div style={tw('flex w-full h-full bg-gray-900')}>
      <div style={{
        ...tw('w-32 h-32 rounded-lg bg-blue-500 animate-spin/90'),
        transformOrigin: '64px 64px'
      }} />
    </div>
  );
}
