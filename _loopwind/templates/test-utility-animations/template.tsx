import React from 'react';

export const meta = {
  name: 'test-utility-animations',
  type: 'video',
  size: { width: 1200, height: 676, scale: 2 },
  video: { fps: 30, duration: 3 },
  props: {}
};

export default function TestUtilityAnimations({ tw, image }) {
  return (
    <div style={tw('flex flex-col items-center justify-center w-full h-full bg-gradient-to-br from-purple-600 to-indigo-900 gap-6 px-16')}>
      {/* Test translate-x numeric */}
      <div style={tw('flex flex-row items-center gap-4')}>
        <div style={tw('w-16 h-16 bg-white rounded-lg enter-translate-x-10/0/1000')} />
        <p style={tw('text-xl text-white')}>translate-x-10 (40px)</p>
      </div>

      {/* Test translate-y-full */}
      <div style={tw('flex flex-row items-center gap-4')}>
        <div style={tw('w-16 h-16 bg-yellow-400 rounded-lg enter-translate-y-full/200/1000')} />
        <p style={tw('text-xl text-white')}>translate-y-full (100%)</p>
      </div>

      {/* Test translate-x-1/2 */}
      <div style={tw('flex flex-row items-center gap-4')}>
        <div style={tw('w-16 h-16 bg-green-400 rounded-lg enter-translate-x-1/2/400/1000')} />
        <p style={tw('text-xl text-white')}>translate-x-1/2 (50%)</p>
      </div>

      {/* Test translate-y-[20px] */}
      <div style={tw('flex flex-row items-center gap-4')}>
        <div style={tw('w-16 h-16 bg-red-400 rounded-lg enter-translate-y-[20px]/600/1000')} />
        <p style={tw('text-xl text-white')}>translate-y-[20px]</p>
      </div>

      {/* Test translate-x-[5rem] */}
      <div style={tw('flex flex-row items-center gap-4')}>
        <div style={tw('w-16 h-16 bg-pink-400 rounded-lg enter-translate-x-[5rem]/800/1000')} />
        <p style={tw('text-xl text-white')}>translate-x-[5rem] (80px)</p>
      </div>

      {/* Test loop translate with fraction */}
      <div style={tw('flex flex-row items-center gap-4')}>
        <div style={tw('w-16 h-16 bg-cyan-400 rounded-lg loop-translate-y-1/4/1000')} />
        <p style={tw('text-xl text-white')}>loop-translate-y-1/4 (25%)</p>
      </div>
    </div>
  );
}
