import React from 'react';

export const meta = {
  name: "kitchen-sink",
  description: "Comprehensive example showcasing all supported Tailwind features",
  type: "image",
  size: { width: 1200, height: 630 },
  props: {
    title: "string",
    subtitle: "string?"
  }
};

export default function Template({ title, subtitle, tw }) {
  return (
    <div style={tw('w-full h-full flex flex-col bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 p-8')}>
      {/* Header Card with Shadow */}
      <div style={tw('bg-white rounded-2xl shadow-2xl p-8 mb-4 max-w-5xl flex flex-col')}>
        <h1 style={tw('text-6xl font-extrabold text-indigo-600 mb-3 uppercase tracking-wide')}>
          {title}
        </h1>
        {subtitle && (
          <p style={tw('text-2xl text-gray-600 italic leading-relaxed')}>
            {subtitle}
          </p>
        )}
      </div>

      {/* Feature Cards Grid */}
      <div style={tw('flex flex-wrap gap-4 max-w-6xl flex-1')}>
        {/* Card 1: Gradients & Shadows */}
        <div style={tw('bg-gradient-to-br from-cyan-400 to-blue-500 rounded-xl shadow-lg p-6 flex-1 min-w-0 flex flex-col')}>
          <h2 style={tw('text-2xl font-bold text-white mb-2 tracking-wider')}>
            Gradients
          </h2>
          <p style={tw('text-sm text-white text-opacity-90 leading-normal')}>
            Full gradient support
          </p>
        </div>

        {/* Card 2: Borders & Transforms */}
        <div style={tw('bg-white rounded-lg border-4 border-emerald-500 p-6 flex-1 min-w-0 flex flex-col shadow-md rotate-1')}>
          <h2 style={tw('text-2xl font-semibold text-emerald-700 mb-2')}>
            Transforms
          </h2>
          <p style={tw('text-sm text-gray-600 leading-tight')}>
            Rotation supported!
          </p>
        </div>

        {/* Card 3: Typography */}
        <div style={tw('bg-gray-900 rounded-xl shadow-xl p-6 flex-1 min-w-0 flex flex-col')}>
          <h2 style={tw('text-2xl font-black text-yellow-400 mb-2 uppercase letter-spacing-wide')}>
            TYPOGRAPHY
          </h2>
          <p style={tw('text-xs text-gray-300 tracking-tight leading-loose')}>
            All text styles work
          </p>
        </div>
      </div>

      {/* Bottom Info Bar */}
      <div style={tw('mt-4 bg-white bg-opacity-20 rounded-lg px-6 py-3 max-w-5xl flex flex-row justify-between items-center')}>
        <p style={tw('text-sm font-medium text-white')}>
          Kitchen Sink Template
        </p>
        <p style={tw('text-xs text-white text-opacity-75 tracking-wide')}>
          All features demonstrated
        </p>
      </div>
    </div>
  );
}
