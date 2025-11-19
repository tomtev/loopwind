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
  const [activeTab, setActiveTab] = useState<'preview' | 'render'>('preview');
  const [renderedVideo, setRenderedVideo] = useState<string | null>(null);
  const [isRendering, setIsRendering] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const animationRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Get default font family from loopwindConfig (for template content)
  const getTemplateFontFamily = () => {
    if (loopwindConfig?.fonts?.sans) {
      const sansDef = loopwindConfig.fonts.sans;
      // Could be array format or object with family
      if (Array.isArray(sansDef)) {
        return sansDef.map((f: string) => f.includes(' ') ? `'${f}'` : f).join(', ');
      } else if (sansDef.family) {
        return sansDef.family.map((f: string) => f.includes(' ') ? `'${f}'` : f).join(', ');
      }
    }
    // Default to Noto Sans to match Satori
    return "'Noto Sans', system-ui, sans-serif";
  };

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

  const handleRenderVideo = async () => {
    setIsRendering(true);
    setRenderError(null);
    try {
      const response = await fetch('/api/render-video');
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Render failed');
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      // Clean up previous URL
      if (renderedVideo) {
        URL.revokeObjectURL(renderedVideo);
      }
      setRenderedVideo(url);
    } catch (error: any) {
      setRenderError(error.message);
    } finally {
      setIsRendering(false);
    }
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 600, margin: 0 }}>
            loopwind preview: {meta.name}
          </h1>
          {/* Tabs */}
          <div style={{ display: 'flex', gap: '0.25rem' }}>
            <button
              onClick={() => setActiveTab('preview')}
              style={{
                background: activeTab === 'preview' ? '#3f3f46' : 'transparent',
                border: '1px solid #3f3f46',
                color: activeTab === 'preview' ? '#ffffff' : '#71717a',
                cursor: 'pointer',
                padding: '0.375rem 0.75rem',
                borderRadius: '0.375rem 0 0 0.375rem',
                fontSize: '0.75rem',
                fontWeight: 500
              }}
            >
              Preview
            </button>
            <button
              onClick={() => setActiveTab('render')}
              style={{
                background: activeTab === 'render' ? '#3f3f46' : 'transparent',
                border: '1px solid #3f3f46',
                borderLeft: 'none',
                color: activeTab === 'render' ? '#ffffff' : '#71717a',
                cursor: 'pointer',
                padding: '0.375rem 0.75rem',
                borderRadius: '0 0.375rem 0.375rem 0',
                fontSize: '0.75rem',
                fontWeight: 500
              }}
            >
              Render
            </button>
          </div>
        </div>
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
        {activeTab === 'preview' ? (
          <div style={{
            width: meta.size.width,
            height: meta.size.height,
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)',
            borderRadius: '0.5rem',
            overflow: 'hidden',
            flexShrink: 0,
            border: '1px solid #3f3f46',
            transform: `scale(${scale})`,
            transformOrigin: 'center center',
            fontFamily: getTemplateFontFamily()
          }}>
            <Template
              tw={boundTw}
              image={image}
              __currentTimeMs={currentMs}
              __isPlaying={isPlaying}
              {...props}
            />
          </div>
        ) : (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '1rem'
          }}>
            {renderError ? (
              <div style={{
                background: '#7f1d1d',
                border: '1px solid #991b1b',
                color: '#fecaca',
                padding: '1rem 1.5rem',
                borderRadius: '0.5rem',
                fontFamily: 'monospace',
                fontSize: '0.875rem',
                maxWidth: '600px',
                whiteSpace: 'pre-wrap'
              }}>
                {renderError}
              </div>
            ) : renderedVideo ? (
              <div style={{
                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)',
                borderRadius: '0.5rem',
                overflow: 'hidden',
                border: '1px solid #3f3f46',
                transform: `scale(${scale})`,
                transformOrigin: 'center center'
              }}>
                <video
                  src={renderedVideo}
                  controls
                  autoPlay
                  loop
                  style={{
                    display: 'block',
                    width: meta.size.width,
                    height: meta.size.height
                  }}
                />
              </div>
            ) : (
              <div style={{
                width: meta.size.width * scale,
                height: meta.size.height * scale,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '2px dashed #3f3f46',
                borderRadius: '0.5rem',
                color: '#71717a',
                fontSize: '0.875rem'
              }}>
                Click "Render Video" to see SDK output
              </div>
            )}
            <button
              onClick={handleRenderVideo}
              disabled={isRendering}
              style={{
                background: isRendering ? '#3f3f46' : '#7c3aed',
                border: 'none',
                color: 'white',
                cursor: isRendering ? 'wait' : 'pointer',
                padding: '0.75rem 1.5rem',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                fontWeight: 500,
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              {isRendering ? 'Rendering...' : 'Render Video'}
            </button>
          </div>
        )}
      </div>

      {/* Controls - only show on Preview tab */}
      {activeTab === 'preview' && (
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
      )}
    </div>
  );
}

export default VideoPlayer;
