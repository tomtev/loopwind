/**
 * Animation Demo: Utility-Based Animations
 * Demonstrates translate, scale, rotate, opacity, and skew utility animations
 */
import React from 'react';

export const meta = {
  name: 'animation-demo-utilities',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 4 },
  props: {},
};

export default function AnimationDemoUtilities({ tw }: any) {
  return (
    <div style={tw('flex flex-col items-center justify-center w-full h-full bg-gradient-to-br from-emerald-900 to-teal-800')}>
      {/* Title */}
      <h1 style={tw('text-5xl font-bold text-white mb-16 ease-out enter-fade-in/0/400')}>
        Utility-Based Animations
      </h1>

      {/* Animation demonstrations in grid */}
      <div style={tw('flex gap-16')}>
        {/* Translate */}
        <div style={tw('flex flex-col items-center gap-4')}>
          <div style={tw('w-24 h-24 bg-amber-400 rounded-2xl enter-translate-y-20/0/800 ease-out-cubic')} />
          <span style={tw('text-white/80 text-lg enter-fade-in/600/400')}>translate-y</span>
        </div>

        {/* Scale */}
        <div style={tw('flex flex-col items-center gap-4')}>
          <div style={tw('w-24 h-24 bg-rose-400 rounded-2xl enter-scale-100/200/800 ease-out-cubic')} />
          <span style={tw('text-white/80 text-lg enter-fade-in/800/400')}>scale</span>
        </div>

        {/* Rotate */}
        <div style={tw('flex flex-col items-center gap-4')}>
          <div style={tw('w-24 h-24 bg-sky-400 rounded-2xl enter-rotate-180/400/800 ease-out-cubic')} />
          <span style={tw('text-white/80 text-lg enter-fade-in/1000/400')}>rotate</span>
        </div>

        {/* Opacity */}
        <div style={tw('flex flex-col items-center gap-4')}>
          <div style={tw('w-24 h-24 bg-violet-400 rounded-2xl enter-opacity-100/600/800 ease-out')} />
          <span style={tw('text-white/80 text-lg enter-fade-in/1200/400')}>opacity</span>
        </div>

        {/* Skew */}
        <div style={tw('flex flex-col items-center gap-4')}>
          <div style={tw('w-24 h-24 bg-lime-400 rounded-2xl enter-skew-x-12/800/800 ease-out-cubic')} />
          <span style={tw('text-white/80 text-lg enter-fade-in/1400/400')}>skew-x</span>
        </div>
      </div>

      {/* Combined animation example */}
      <div style={tw('flex flex-col items-center mt-20')}>
        <div style={tw('text-xl text-white/60 mb-6 enter-fade-in/1600/400')}>
          Combined: translate + scale + rotate
        </div>
        <div style={tw('w-32 h-32 bg-gradient-to-br from-pink-400 to-orange-400 rounded-3xl enter-translate-y-10/1800/600 enter-scale-100/1800/600 enter-rotate-45/1800/600 ease-out-cubic')} />
      </div>
    </div>
  );
}
