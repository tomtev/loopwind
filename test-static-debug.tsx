import React from 'react';

export const meta = {
  name: 'test-static-debug',
  description: 'Simple static image for debug testing',
  type: 'image' as const,
  size: { width: 600, height: 400 },
};

export default function TestStatic({ tw }: { tw: any }) {
  return (
    <div style={tw('flex items-center justify-center w-full h-full bg-gradient-to-br from-blue-500 to-purple-600')}>
      <div style={tw('flex flex-col items-center gap-4 p-8 bg-white rounded-lg')}>
        <h1 style={tw('text-4xl font-bold text-gray-900')}>Debug Test</h1>
        <p style={tw('text-lg text-gray-600')}>Testing Satori debug mode</p>
      </div>
    </div>
  );
}
