import React from 'react';

export const meta = {
    name: 'video-intro',
    type: 'video',
    size: { width: 1200, height: 676, scale: 2 },
    video: { fps: 30, duration: 3 },
    props: {
      version: 'string',
      changes: 'array'
    }
  };
  
  export default function VideoIntro({ tw, version, logo, changes, image }) {
    const defaultChanges = [
      'Added dark mode support',
      'Improved performance by 50%',
      'Fixed navigation bug',
      'New dashboard layout'
    ];
    
    const changeList = changes || defaultChanges;
    
    return (
      <div style={tw('text-[16px] flex flex-row items-center justify-between w-full h-full bg-gradient-to-br from-primary to-indigo-900 px-16')}>
        {/* Left side - Changelog */}
        <div style={tw('flex flex-col justify-center gap-6 flex-1 h-full')}>
          <div style={tw('flex flex-row items-center gap-4 animate-fade-in/0ms/800ms')}>
            <div style={tw('w-3 h-3 bg-white rounded-full animate-ping/600ms')} />
            <h2 style={tw('text-[100px] font-bold text-white')}>v{version || '1.0.0'}</h2>
          </div>
          
          <div style={tw('flex flex-col justify-center gap-4')}>
            {changeList.map((change, index) => {
              const startMs = 200 + index * 150;
              return (
                <div
                  key={index}
                  style={tw(`flex flex-row items-center gap-4 animate-fade-in/${startMs}ms/800ms`)}
                >
                  <img
                    src={image('check.svg')}
                    style={tw('w-6 h-6 flex-shrink-0')}
                  />
                  <p style={tw('text-3xl text-white/90')}>{change}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right side - Logo */}
        <div style={tw('flex items-center justify-center animate-fade-in/400ms/1000ms h-full')}>
          <img 
            src={image('flatsome.svg')} 
            style={tw('w-64 h-64 object-contain')}
          />
        </div>
      </div>
    );
  }