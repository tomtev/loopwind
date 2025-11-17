import React from 'react';

// Template metadata is defined in meta.json

export default function Template({ title, url, subtitle, qr, tw }) {
  return (
    <div style={tw('w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-indigo-600 to-purple-600 p-16')}>
      <div style={tw('bg-white rounded-3xl p-12 flex flex-col items-center shadow-2xl max-w-2xl')}>
        {/* Title */}
        <h1 style={tw('text-5xl font-bold text-gray-900 mb-4 text-center')}>
          {title}
        </h1>

        {/* Subtitle */}
        {subtitle && (
          <p style={tw('text-xl text-gray-600 mb-8 text-center')}>
            {subtitle}
          </p>
        )}

        {/* QR Code - automatically generated from the url prop */}
        <div style={tw('bg-white p-6 rounded-2xl border-4 border-gray-200 mb-8 flex')}>
          <img
            src={qr(url)}
            width={300}
            height={300}
            alt="QR Code"
          />
        </div>

        {/* URL Display */}
        <div style={tw('bg-gray-100 rounded-xl px-6 py-4 flex')}>
          <p style={tw('text-lg text-gray-700 font-mono')}>
            {url}
          </p>
        </div>
      </div>
    </div>
  );
}
