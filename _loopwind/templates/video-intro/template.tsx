import React from 'react';

export const meta = {
    name: 'video-intro',
    type: 'video',
    size: { width: 1200, height: 676 },
    video: { fps: 60, duration: 3 },
    props: {
      title: 'string',
      subtitle: 'string'
    }
  };
  
  export default function VideoIntro({ tw, title, subtitle }) {
    return (
      <div style={tw('flex flex-col items-center justify-center w-full h-full bg-gradient-to-br from-blue-600 to-purple-700 gap-4')}>
        <div style={tw('relative flex flex-row items-center gap-2 ease-out')}>
          {/* loop-ping/500: scale up + fade out every 500ms (radar effect) */}
          <div style={tw('w-3 h-3 bg-white rounded-full loop-ping/500')} />
          <div style={tw('text-white')}>Label</div>
        </div>
        {/* enter-fade-in/0/1200: fade in starting at 0ms, lasting 1200ms */}
        <h1 style={tw('text-7xl font-bold text-white enter-fade-in/0/1200')}>
          {title}
        </h1>
        {/* enter-fade-in/300/1200: fade in starting at 300ms, lasting 1200ms */}
        <p style={tw('text-2xl text-white/80 ease-out enter-fade-in/300/1200')}>
          {subtitle}
        </p>
      </div>
    );
  }