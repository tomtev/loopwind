import { defineTemplate } from 'loopwind/sdk';
import React from 'react';

interface OgImageProps {
  title: string;
  description?: string;
}

// Define OG image template using loopwind SDK
export const ogTemplate = defineTemplate<OgImageProps>({
  name: 'loopwind-og',
  size: { width: 1200, height: 630 },
  config: {
    colors: {
      background: '#0a0a0a',
      foreground: '#fafafa',
      muted: '#27272a',
      'muted-foreground': '#a1a1aa',
      accent: '#6366f1',
      border: '#27272a',
      brand: '#6366f1',
    },
    fonts: {
      sans: ['Inter', 'system-ui', 'sans-serif'],
    },
  },
  render: ({ tw, title, description }) => (
    <div style={tw!('flex flex-col w-full h-full bg-background p-16 justify-between')}>
      {/* Header with logo */}
      <div style={tw!('flex items-center gap-3')}>
        <div style={tw!('w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-600 flex items-center justify-center shadow-lg')}>
          <div style={tw!('w-6 h-6 rounded-md bg-background')} />
        </div>
        <span style={tw!('text-muted-foreground text-2xl font-semibold tracking-tight')}>loopwind</span>
      </div>

      {/* Title and description */}
      <div style={tw!('flex flex-col gap-6 max-w-5xl')}>
        <h1 style={tw!('text-7xl font-bold text-foreground leading-tight tracking-tight')}>
          {title}
        </h1>
        {description && (
          <p style={tw!('text-3xl text-muted-foreground leading-relaxed')}>
            {description}
          </p>
        )}
      </div>

      {/* Footer */}
      <div style={tw!('flex items-center justify-between')}>
        <div style={tw!('text-muted-foreground text-xl')}>
          Generate images & videos from React + Tailwind
        </div>
        <div style={tw!('flex items-center gap-2')}>
          <div style={tw!('w-2 h-2 rounded-full bg-brand')} />
          <span style={tw!('text-muted-foreground text-lg font-medium')}>loopwind.dev</span>
        </div>
      </div>
    </div>
  ),
});
