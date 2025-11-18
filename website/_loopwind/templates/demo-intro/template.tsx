import React from 'react';

export const meta = {
  name: 'demo-intro',
  type: 'video',
  size: { width: 1200, height: 676 },
  video: { fps: 30, duration: 3 },
  props: {
    title: 'string',
    subtitle: 'string'
  }
};

export default function DemoIntro({ tw, title, subtitle }) {
  return (
    <div style={tw('flex flex-col items-center justify-center w-full h-full bg-gradient-to-br from-blue-600 to-purple-700 gap-4')}>
      <h1 style={tw('text-7xl font-bold text-white ease-out animate-bounce-in/0/0.4')}>
        {title}
      </h1>
      <p style={tw('text-2xl text-white/80 ease-out animate-fade-in-up/0.3/0.7')}>
        {subtitle}
      </p>
    </div>
  );
}

