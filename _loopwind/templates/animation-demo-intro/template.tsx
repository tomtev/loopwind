/**
 * Animation Demo: Intro Sequence
 * Demonstrates enter animations with staggering, easing, and multiple animation types
 */
import React from 'react';

export const meta = {
  name: 'animation-demo-intro',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 4 },
  props: {
    title: 'string',
    subtitle: 'string',
  },
  defaults: {
    title: 'LOOPWIND',
    subtitle: 'Animations Made Simple',
  },
};

export default function AnimationDemoIntro({ tw, title, subtitle }: any) {
  return (
    <div style={tw('flex flex-col items-center justify-center w-full h-full bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-800')}>
      {/* Main title with bounce entrance */}
      <h1 style={tw('text-9xl font-black text-white tracking-tight ease-out-cubic enter-bounce-in-up/0/800')}>
        {title}
      </h1>

      {/* Subtitle with fade entrance, delayed */}
      <p style={tw('text-3xl text-white/80 mt-6 tracking-widest ease-out enter-fade-in-up/400/600')}>
        {subtitle}
      </p>

      {/* Animated divider line */}
      <div style={tw('mt-8 w-80 h-1 bg-gradient-to-r from-transparent via-white to-transparent ease-out enter-scale-in/700/500')} />

      {/* Feature badges with staggered entrance */}
      <div style={tw('flex gap-6 mt-12')}>
        <div style={tw('px-6 py-3 bg-white/10 rounded-full text-white text-lg ease-out enter-fade-in-up/900/400')}>
          Enter Animations
        </div>
        <div style={tw('px-6 py-3 bg-white/10 rounded-full text-white text-lg ease-out enter-fade-in-up/1050/400')}>
          Exit Animations
        </div>
        <div style={tw('px-6 py-3 bg-white/10 rounded-full text-white text-lg ease-out enter-fade-in-up/1200/400')}>
          Loop Animations
        </div>
      </div>
    </div>
  );
}
