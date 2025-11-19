import React, { useState, useEffect, useCallback, useRef } from 'react';
import { tw as twBase, AnimationContext, TailwindConfig } from './tailwind-browser.js';

interface VideoMeta {
  name: string;
  type: string;
  size: { width: number; height: number };
  video: { fps: number; duration: number };
  props?: Record<string, string>;
}

interface VideoPlayerProps {
  Template: React.ComponentType<any>;
  meta: VideoMeta;
  props: Record<string, any>;
  tailwindConfig?: TailwindConfig | null;
  loopwindConfig?: any;
}

export function VideoPlayer({
  Template,
  meta,
  props,
  tailwindConfig = null,
  loopwindConfig = null
}: VideoPlayerProps) {
  const [frame, setFrame] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isLooping, setIsLooping] = useState(true);
  const [scale, setScale] = useState(1);
  const animationRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const { fps, duration } = meta.video;
  const totalFrames = Math.floor(fps * duration);
  const durationMs = duration * 1000;

  // Create tw function bound to current animation context
  const boundTw = useCallback((classes: string) => {
    const context: AnimationContext = {
      frame: Math.floor(frame),
      totalFrames,
      durationMs,
      progress: frame / totalFrames
    };
    return twBase(classes, tailwindConfig, loopwindConfig, context);
  }, [frame, totalFrames, durationMs, tailwindConfig, loopwindConfig]);

  // Image helper - handles both prop keys and local file paths
  const image = useCallback((keyOrPath: string) => {
    // Check if it's a URL
    if (keyOrPath.startsWith('http://') || keyOrPath.startsWith('https://') || keyOrPath.startsWith('data:')) {
      return keyOrPath;
    }
    // Check if it looks like a file path (has image extension)
    if (/\.(jpg|jpeg|png|gif|webp|svg)$/i.test(keyOrPath)) {
      // Serve from the template directory
      return `/template/${keyOrPath}`;
    }
    // Otherwise look it up in props
    return props[keyOrPath] || '';
  }, [props]);

  // Playback loop
  useEffect(() => {
    if (!isPlaying) {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
      return;
    }

    lastTimeRef.current = performance.now();

    const animate = (time: number) => {
      const delta = time - lastTimeRef.current;
      lastTimeRef.current = time;

      setFrame(prev => {
        const increment = (delta / 1000) * fps;
        const next = prev + increment;

        if (next >= totalFrames) {
          if (isLooping) {
            return next % totalFrames;
          } else {
            setIsPlaying(false);
            return totalFrames - 1;
          }
        }
        return next;
      });

      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isPlaying, fps, totalFrames, isLooping]);

  // Calculate scale to fit video in container
  useEffect(() => {
    const calculateScale = () => {
      if (!containerRef.current) return;

      const container = containerRef.current;
      const padding = 64; // 2rem on each side
      const availableWidth = container.clientWidth - padding;
      const availableHeight = container.clientHeight - padding;

      const scaleX = availableWidth / meta.size.width;
      const scaleY = availableHeight / meta.size.height;

      // Use the smaller scale to fit both dimensions, but cap at 1 (don't scale up)
      const newScale = Math.min(scaleX, scaleY, 1);
      setScale(newScale);
    };

    calculateScale();

    window.addEventListener('resize', calculateScale);
    return () => window.removeEventListener('resize', calculateScale);
  }, [meta.size.width, meta.size.height]);

  // Format time as milliseconds (matches animation class format)
  const formatTime = (ms: number) => {
    return `${Math.floor(ms)}ms`;
  };

  const currentMs = (frame / totalFrames) * durationMs;
  const progress = (frame / totalFrames) * 100;

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseFloat(e.target.value);
    setFrame((value / 100) * totalFrames);
  };

  const handlePlayPause = () => {
    if (!isPlaying && frame >= totalFrames - 1) {
      setFrame(0);
    }
    setIsPlaying(!isPlaying);
  };

  const handleRestart = () => {
    setFrame(0);
    setIsPlaying(true);
  };

  const handleStepBackward = () => {
    setIsPlaying(false);
    setFrame(prev => Math.max(0, prev - 1));
  };

  const handleStepForward = () => {
    setIsPlaying(false);
    setFrame(prev => Math.min(totalFrames - 1, prev + 1));
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      background: '#0a0a0a',
      color: '#ffffff',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      {/* Header */}
      <div style={{
        background: '#18181b',
        borderBottom: '1px solid #27272a',
        padding: '1rem 2rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <h1 style={{ fontSize: '1.25rem', fontWeight: 600, margin: 0 }}>
          loopwind preview: {meta.name}
        </h1>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <span style={{
            background: '#7c3aed',
            color: 'white',
            padding: '0.25rem 0.75rem',
            borderRadius: '0.375rem',
            fontSize: '0.875rem',
            fontWeight: 500
          }}>
            VIDEO
          </span>
          <span style={{
            background: '#27272a',
            color: '#a1a1aa',
            padding: '0.25rem 0.75rem',
            borderRadius: '0.375rem',
            fontSize: '0.75rem',
            fontFamily: 'monospace'
          }}>
            {meta.size.width}×{meta.size.height} @ {fps}fps
          </span>
        </div>
      </div>

      {/* Canvas */}
      <div
        ref={containerRef}
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem',
          overflow: 'hidden'
        }}
      >
        <div style={{
          width: meta.size.width,
          height: meta.size.height,
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)',
          borderRadius: '0.5rem',
          overflow: 'hidden',
          flexShrink: 0,
          border: '1px solid #3f3f46',
          transform: `scale(${scale})`,
          transformOrigin: 'center center'
        }}>
          <Template
            tw={boundTw}
            image={image}
            __currentTimeMs={currentMs}
            __isPlaying={isPlaying}
            {...props}
          />
        </div>
      </div>

      {/* Controls */}
      <div style={{
        background: '#18181b',
        borderTop: '1px solid #27272a',
        padding: '1rem 2rem'
      }}>
        {/* Scrubber */}
        <div style={{ marginBottom: '0.75rem' }}>
          <input
            type="range"
            min="0"
            max="100"
            step="0.1"
            value={progress}
            onChange={handleScrub}
            style={{
              width: '100%',
              height: '6px',
              background: `linear-gradient(to right, #7c3aed ${progress}%, #3f3f46 ${progress}%)`,
              borderRadius: '3px',
              cursor: 'pointer',
              WebkitAppearance: 'none',
              appearance: 'none'
            }}
          />
        </div>

        {/* Buttons and time */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {/* Restart */}
            <button
              onClick={handleRestart}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#a1a1aa',
                cursor: 'pointer',
                padding: '0.5rem',
                fontSize: '1rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              title="Restart"
            >
              ⏮
            </button>

            {/* Step backward */}
            <button
              onClick={handleStepBackward}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#a1a1aa',
                cursor: 'pointer',
                padding: '0.5rem',
                fontSize: '1rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              title="Previous frame"
            >
              ⏪
            </button>

            {/* Play/Pause */}
            <button
              onClick={handlePlayPause}
              style={{
                background: '#7c3aed',
                border: 'none',
                color: 'white',
                cursor: 'pointer',
                padding: '0.75rem 1rem',
                borderRadius: '0.375rem',
                fontSize: '1rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minWidth: '3rem'
              }}
            >
              {isPlaying ? '⏸' : '▶'}
            </button>

            {/* Step forward */}
            <button
              onClick={handleStepForward}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#a1a1aa',
                cursor: 'pointer',
                padding: '0.5rem',
                fontSize: '1rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              title="Next frame"
            >
              ⏩
            </button>

            {/* Loop toggle */}
            <button
              onClick={() => setIsLooping(!isLooping)}
              style={{
                background: isLooping ? '#3f3f46' : 'transparent',
                border: '1px solid #3f3f46',
                color: isLooping ? '#ffffff' : '#71717a',
                cursor: 'pointer',
                padding: '0.5rem 0.75rem',
                borderRadius: '0.375rem',
                fontSize: '0.75rem',
                marginLeft: '0.5rem'
              }}
              title={isLooping ? 'Loop enabled' : 'Loop disabled'}
            >
              🔁
            </button>
          </div>

          {/* Time display */}
          <div style={{
            fontFamily: 'monospace',
            fontSize: '0.875rem',
            color: '#a1a1aa'
          }}>
            <span style={{ color: '#ffffff' }}>{formatTime(currentMs)}</span>
            {' / '}
            {formatTime(durationMs)}
            <span style={{ marginLeft: '1rem', color: '#71717a' }}>
              Frame {Math.floor(frame)} / {totalFrames}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default VideoPlayer;
