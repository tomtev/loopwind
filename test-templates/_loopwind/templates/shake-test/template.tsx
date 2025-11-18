import React from 'react';

export default function ShakeTest({ tw }) {
  return (
    <div style={tw('flex flex-col items-center justify-center w-full h-full bg-gray-900')}>
      {/* Single element with bounce-in-up */}
      <h1 style={tw('text-8xl font-bold text-white ease-out animate-bounce-in-up/0/1')}>
        SHAKE TEST
      </h1>
    </div>
  );
}
