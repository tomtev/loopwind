import React from 'react';

// Template metadata is defined in meta.json

export default function Template({ title, subtitle, qrUrl, bannerTitle, bannerSubtitle, template, qr, tw }) {
  return (
    <div style={tw('w-full h-full flex flex-col bg-gradient-to-br from-slate-900 to-slate-800 p-12')}>
      {/* Main Content */}
      <div style={tw('bg-white rounded-3xl p-10 flex flex-col shadow-2xl')}>
        {/* Title */}
        <h1 style={tw('text-5xl font-bold text-gray-900 mb-3')}>
          {title}
        </h1>

        {subtitle && (
          <p style={tw('text-2xl text-gray-600 mb-8')}>
            {subtitle}
          </p>
        )}

        {/* Embedded Template - pass props directly, uses template's own meta.json for size */}
        <div style={tw('mb-8 rounded-xl overflow-hidden flex')}>
          {template('image', { title: bannerTitle, subtitle: bannerSubtitle })}
        </div>

        {/* QR Code if URL provided */}
        {qrUrl && (
          <div style={tw('flex items-center gap-6')}>
            <div style={tw('bg-gray-100 p-4 rounded-xl flex')}>
              <img
                src={qr(qrUrl)}
                width={120}
                height={120}
                alt="QR Code"
              />
            </div>
            <p style={tw('text-lg text-gray-700 font-mono flex-1')}>
              {qrUrl}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
