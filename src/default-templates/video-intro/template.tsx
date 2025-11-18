import React from 'react';

export const meta = {
  "name": "video-intro",
  "description": "Animated video intro with title reveal",
  "type": "video",
  "size": {
    "width": 1920,
    "height": 1080
  },
  "props": {
    "title": "string",
    "subtitle": "string?"
  },
  "video": {
    "fps": 60,
    "duration": 3
  }
};

export default function Template({ title, subtitle, tw }) {
  return (
    <div style={tw('w-full h-full flex flex-col justify-center items-center bg-background')}>
      <h1 style={tw('text-8xl font-black text-foreground tracking-tight ease-out enter-slide-left/0/400')}>
        {title}
      </h1>

      <div style={tw('h-1 w-96 bg-primary mt-6 rounded-full ease-out enter-scale-in/200/500')} />

      {subtitle && (
        <p style={tw('text-2xl text-muted-foreground mt-6 font-light tracking-wide ease-out enter-fade-in-up/400/600')}>
          {subtitle}
        </p>
      )}
    </div>
  );
}
