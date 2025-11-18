import React from 'react';


export const meta = {
  "name": "animated-intro",
  "type": "video",
  "size": {
    "width": 1920,
    "height": 1080
  },
  "video": {
    "fps": 30,
    "duration": 3
  },
  "props": {
    "title": "string",
    "subtitle": "string"
  }
};

export default function AnimatedIntro({ tw, title, subtitle }) {
  return (
    <div style={tw('flex flex-col items-center justify-center w-full h-full bg-gradient-to-br from-black to-gray-900')}>
      {/* Logo/icon bounces in first */}
      <div style={tw('w-24 h-24 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 mb-8 ease-out animate-bounce-in/0/0.3')} />

      {/* Title slides up with bounce */}
      <h1 style={tw('text-8xl font-bold text-white ease-out animate-bounce-in-up/0.15/0.5')}>
        {title}
      </h1>

      {/* Subtitle fades in from below */}
      <p style={tw('text-3xl text-white/70 mt-6 ease-out animate-fade-in-up/0.4/0.7')}>
        {subtitle}
      </p>

      {/* Decorative line scales in */}
      <div style={tw('w-32 h-1 bg-gradient-to-r from-blue-500 to-purple-600 mt-8 ease-out animate-scale-in/0.6/0.9')} />
    </div>
  );
}
