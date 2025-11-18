import React from 'react';


export const meta = {
  "name": "centered-spin",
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

// Two spinning elements side by side in flex container
export default function CenteredSpin({ tw }) {
  return (
    <div style={tw('flex w-full h-full bg-gray-900 items-center justify-center gap-8')}>
      <div style={tw('w-32 h-32 rounded-lg bg-blue-500 animate-spin/90')} />
      <div style={tw('w-32 h-32 rounded-lg bg-red-500 animate-spin/90')} />
    </div>
  );
}
