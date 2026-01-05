import React from 'react';


export const meta = {
  "name": "static-image",
  "type": "image",
  "size": {
    "width": 1200,
    "height": 630
  },
  "props": {
    "title": "string",
    "subtitle": "string"
  }
};

export default function StaticImage({ tw, title, subtitle }) {
  return (
    <div style={tw('flex flex-col w-full h-full bg-gradient-to-br from-blue-600 to-purple-700 p-12 justify-between')}>
      <div style={tw('flex items-center gap-4')}>
        <div style={tw('w-12 h-12 rounded-full bg-white/20')} />
        <span style={tw('text-white/80 text-2xl')}>loopwind</span>
      </div>

      <div style={tw('flex flex-col')}>
        <h1 style={tw('text-6xl font-bold text-white mb-4')}>{title}</h1>
        <p style={tw('text-2xl text-white/80')}>{subtitle}</p>
      </div>

      <p style={tw('text-white/60')}>Static Image Template Test</p>
    </div>
  );
}
