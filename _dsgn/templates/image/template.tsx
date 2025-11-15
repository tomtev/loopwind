import React from 'react';

export const meta = {
  name: "image",
  description: "Simple image starter template",
  type: "image",
  size: { width: 1200, height: 630 },
  props: {
    title: "string",
    description: "string?"
  }
};

export default function Template({ title, description, tw }) {
  return (
    <div style={tw('w-full h-full flex flex-col justify-center items-center bg-gradient-to-br from-gray-900 to-gray-950 p-16')}>
      <div style={tw('bg-white border rounded-xl p-12 flex flex-col max-w-4xl')}>
        <h1 style={tw('text-7xl font-bold text-gray-900 mb-4')}>
          {title}
        </h1>
        {description && (
          <p style={tw('text-3xl text-gray-600')}>
            {description}
          </p>
        )}
      </div>
    </div>
  );
}
