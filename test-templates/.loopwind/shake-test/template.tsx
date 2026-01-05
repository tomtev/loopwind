import React from 'react';


export const meta = {
  "name": "shake-test",
  "type": "video",
  "size": {
    "width": 1920,
    "height": 1080
  },
  "video": {
    "fps": 30,
    "duration": 2
  },
  "props": {}
};

export default function ShakeTest({ tw }) {
  return (
    <div style={tw('flex flex-col items-center justify-center w-full h-full bg-gray-900')}>
      {/* Single element with bounce-in-up */}
      <h1 style={tw('text-8xl font-bold text-white ease-out enter-bounce-in-up/0/2000')}>
        SHAKE TEST
      </h1>
    </div>
  );
}
