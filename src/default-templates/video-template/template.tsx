import React from 'react';

export const meta = {
  "name": "video",
  "description": "Animated video starter template",
  "type": "video",
  "size": {
    "width": 1200,
    "height": 630
  },
  "props": {
    "title": "string",
    "description": "string?"
  },
  "video": {
    "fps": 30,
    "duration": 3
  }
};

export default function Template({ title, description, tw }) {
  return (
    <div style={tw('w-full h-full flex flex-col justify-center items-center bg-background p-16')}>
      <div style={tw('bg-card border rounded-xl p-12 flex flex-col max-w-4xl')}>
        <h1 style={tw('text-7xl font-bold text-foreground mb-4 ease-out enter-fade-in-up/0/500')}>
          {title}
        </h1>
        {description && (
          <p style={tw('text-3xl text-muted-foreground ease-out enter-fade-in-up/300/500')}>
            {description}
          </p>
        )}
      </div>
    </div>
  );
}
