/**
 * Animation Demo: Loop Animations
 * Showcases all loop animation types: bounce, spin, float, pulse, wiggle, shake, fade, ping
 */
import React from 'react';

export const meta = {
  name: 'animation-demo-loops',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 5 },
  props: {},
};

export default function AnimationDemoLoops({ tw }: any) {
  return (
    <div style={tw('flex flex-col items-center justify-center w-full h-full bg-slate-900')}>
      {/* Title */}
      <h1 style={tw('text-6xl font-bold text-white mb-16 ease-out enter-fade-in-up/0/600')}>
        Loop Animations
      </h1>

      {/* Animation grid - Row 1 */}
      <div style={tw('flex gap-16 mb-8')}>
        <div style={tw('flex flex-col items-center gap-4 ease-out enter-fade-in-up/200/400')}>
          <div style={tw('text-7xl loop-bounce/1000')}>🏀</div>
          <span style={tw('text-white/80 text-lg font-medium')}>Bounce</span>
        </div>
        <div style={tw('flex flex-col items-center gap-4 ease-out enter-fade-in-up/300/400')}>
          <div style={tw('text-7xl loop-spin/1000')}>🎡</div>
          <span style={tw('text-white/80 text-lg font-medium')}>Spin</span>
        </div>
        <div style={tw('flex flex-col items-center gap-4 ease-out enter-fade-in-up/400/400')}>
          <div style={tw('text-7xl loop-float/1000')}>🎈</div>
          <span style={tw('text-white/80 text-lg font-medium')}>Float</span>
        </div>
        <div style={tw('flex flex-col items-center gap-4 ease-out enter-fade-in-up/500/400')}>
          <div style={tw('text-7xl loop-pulse/1000')}>💗</div>
          <span style={tw('text-white/80 text-lg font-medium')}>Pulse</span>
        </div>
      </div>

      {/* Animation grid - Row 2 */}
      <div style={tw('flex gap-16')}>
        <div style={tw('flex flex-col items-center gap-4 ease-out enter-fade-in-up/600/400')}>
          <div style={tw('text-7xl loop-wiggle/1000')}>🐛</div>
          <span style={tw('text-white/80 text-lg font-medium')}>Wiggle</span>
        </div>
        <div style={tw('flex flex-col items-center gap-4 ease-out enter-fade-in-up/700/400')}>
          <div style={tw('text-7xl loop-shake/1000')}>📳</div>
          <span style={tw('text-white/80 text-lg font-medium')}>Shake</span>
        </div>
        <div style={tw('flex flex-col items-center gap-4 ease-out enter-fade-in-up/800/400')}>
          <div style={tw('text-7xl loop-fade/1000')}>👻</div>
          <span style={tw('text-white/80 text-lg font-medium')}>Fade</span>
        </div>
        <div style={tw('flex flex-col items-center gap-4 ease-out enter-fade-in-up/900/400')}>
          <div style={tw('text-7xl loop-ping/1000')}>📡</div>
          <span style={tw('text-white/80 text-lg font-medium')}>Ping</span>
        </div>
      </div>

      {/* Footer text */}
      <p style={tw('mt-16 text-white/50 text-xl ease-out enter-fade-in/1200/500')}>
        All animations loop continuously with customizable duration
      </p>
    </div>
  );
}
