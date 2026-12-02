import React from 'react';


export const meta = {
  "name": "qr-code",
  "type": "image",
  "size": {
    "width": 800,
    "height": 800
  },
  "props": {
    "url": "string",
    "title": "string"
  }
};

export default function QRCode({ tw, qr, url, title }) {
  return (
    <div style={tw('flex flex-col items-center justify-center w-full h-full bg-white p-12')}>
      <h1 style={tw('text-4xl font-bold text-gray-900 mb-8')}>{title}</h1>

      <img
        src={qr(url, {
          width: 400,
          margin: 2,
          color: { dark: '#1a1a1a', light: '#ffffff' }
        })}
        style={tw('w-96 h-96')}
      />

      <p style={tw('text-xl text-gray-600 mt-8')}>{url}</p>
    </div>
  );
}
