import React from 'react';


export const meta = {
  "name": "easing-test",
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

export default function EasingTest({ tw }) {
  return (
    <div style={tw('flex flex-col w-full h-full bg-gray-900 p-12')}>
      <h1 style={tw('text-4xl font-bold text-white mb-8 text-center')}>Easing Functions Test</h1>

      <div style={tw('flex flex-col gap-4 flex-1 justify-center')}>
        {/* Linear */}
        <div style={tw('flex items-center gap-4')}>
          <span style={tw('w-32 text-white text-sm')}>linear</span>
          <div style={tw('w-12 h-12 rounded bg-red-500 linear enter-slide-right/0/3000')} />
        </div>

        {/* Ease In */}
        <div style={tw('flex items-center gap-4')}>
          <span style={tw('w-32 text-white text-sm')}>ease-in</span>
          <div style={tw('w-12 h-12 rounded bg-orange-500 ease-in enter-slide-right/0/3000')} />
        </div>

        {/* Ease Out */}
        <div style={tw('flex items-center gap-4')}>
          <span style={tw('w-32 text-white text-sm')}>ease-out</span>
          <div style={tw('w-12 h-12 rounded bg-yellow-500 ease-out enter-slide-right/0/3000')} />
        </div>

        {/* Ease In Out */}
        <div style={tw('flex items-center gap-4')}>
          <span style={tw('w-32 text-white text-sm')}>ease-in-out</span>
          <div style={tw('w-12 h-12 rounded bg-green-500 ease-in-out enter-slide-right/0/3000')} />
        </div>

        {/* Ease Out Cubic */}
        <div style={tw('flex items-center gap-4')}>
          <span style={tw('w-32 text-white text-sm')}>ease-out-cubic</span>
          <div style={tw('w-12 h-12 rounded bg-blue-500 ease-out-cubic enter-slide-right/0/3000')} />
        </div>

        {/* Ease In Out Quart */}
        <div style={tw('flex items-center gap-4')}>
          <span style={tw('w-32 text-white text-sm')}>ease-in-out-quart</span>
          <div style={tw('w-12 h-12 rounded bg-purple-500 ease-in-out-quart enter-slide-right/0/3000')} />
        </div>
      </div>
    </div>
  );
}
