import React, { useState, useEffect, useRef } from 'react';
import { renderToSVG } from '../lib/renderer.js';
import type { TemplateDefinition, StyleConfig } from './template.js';
import { templateToMeta } from './template.js';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

/**
 * Pre-rendered video frames
 */
export interface PreviewFrames {
  frames: string[]; // Array of SVG strings or data URLs
  meta: {
    name: string;
    width: number;
    height: number;
    fps: number;
    duration: number;
    totalFrames: number;
  };
}

/**
 * Pre-render all frames of a video template for preview
 * Call this on the server or at build time
 *
 * @example
 * ```typescript
 * const template = defineTemplate({
 *   name: 'intro',
 *   type: 'video',
 *   size: { width: 1920, height: 1080 },
 *   video: { fps: 30, duration: 3 },
 *   render: ({ tw, progress }) => <div style={tw('flex')}>Frame</div>
 * });
 *
 * const frames = await previewVideo(template, { title: 'Hello' });
 * // Pass to <VideoPreview frames={frames} />
 * ```
 */
export async function previewVideo<TProps = any>(
  template: TemplateDefinition<TProps>,
  props: TProps,
  options: { config?: StyleConfig; format?: 'svg' | 'data-url' } = {}
): Promise<PreviewFrames> {
  const { config, format = 'svg' } = options;
  const meta = templateToMeta(template);

  if (meta.type !== 'video') {
    throw new Error('Cannot preview image template. Only video templates are supported.');
  }

  if (!meta.video) {
    throw new Error('Template is missing video metadata (fps, duration)');
  }

  const { fps, duration } = meta.video;
  const totalFrames = Math.floor(fps * duration);
  const frames: string[] = [];

  // Save template to temp file so we can use the existing renderer
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'loopwind-preview-'));
  const templatePath = path.join(tempDir, 'template.tsx');

  try {
    // Write template component with embedded meta
    const templateContent = `import React from 'react';

const h = React.createElement;

export const meta = ${JSON.stringify(meta, null, 2)};

export default ${template.render.toString()};`;
    await fs.writeFile(templatePath, templateContent);

    // Merge configs
    const mergedConfig = {
      ...template.config,
      ...config,
      colors: { ...template.config?.colors, ...config?.colors },
      fonts: { ...template.config?.fonts, ...config?.fonts },
    };

    // Render each frame
    for (let frame = 0; frame < totalFrames; frame++) {
      const progress = frame / totalFrames;
      const svg = await renderToSVG(
        templatePath,
        { ...props, frame, progress } as any,
        { config: mergedConfig }
      );

      if (format === 'data-url') {
        // Convert SVG to data URL for easier browser usage
        const dataUrl = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
        frames.push(dataUrl);
      } else {
        frames.push(svg);
      }
    }

    return {
      frames,
      meta: {
        name: meta.name,
        width: meta.size.width,
        height: meta.size.height,
        fps,
        duration,
        totalFrames,
      },
    };
  } finally {
    // Cleanup temp files
    await fs.rm(tempDir, { recursive: true, force: true });
  }
}

/**
 * Props for VideoPreview component
 */
export interface VideoPreviewProps {
  frames: PreviewFrames;
  autoPlay?: boolean;
  loop?: boolean;
  controls?: boolean;
  className?: string;
  style?: React.CSSProperties;
  onFrameChange?: (frame: number) => void;
}

/**
 * Video preview component that displays pre-rendered frames
 * Works in browser - no Node.js dependencies
 *
 * @example
 * ```tsx
 * // Server-side (Next.js, etc.)
 * const frames = await previewVideo(template, props);
 *
 * // Client-side
 * <VideoPreview frames={frames} autoPlay loop />
 * ```
 */
export function VideoPreview({
  frames: previewFrames,
  autoPlay = true,
  loop = true,
  controls = true,
  className,
  style,
  onFrameChange,
}: VideoPreviewProps) {
  const [frame, setFrame] = useState(0);
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [isLooping, setIsLooping] = useState(loop);
  const animationRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  const { frames, meta } = previewFrames;
  const { fps, duration, totalFrames, width, height } = meta;
  const durationMs = duration * 1000;

  // Notify parent of frame changes
  useEffect(() => {
    if (onFrameChange) {
      onFrameChange(Math.floor(frame));
    }
  }, [frame, onFrameChange]);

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

      setFrame((prev) => {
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

  const currentMs = (frame / totalFrames) * durationMs;
  const progress = (frame / totalFrames) * 100;
  const frameNum = Math.floor(frame);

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
    setFrame((prev) => Math.max(0, prev - 1));
  };

  const handleStepForward = () => {
    setIsPlaying(false);
    setFrame((prev) => Math.min(totalFrames - 1, prev + 1));
  };

  return (
    <div
      className={className}
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        gap: '0.75rem',
        ...style,
      }}
    >
      {/* Video display */}
      <div
        style={{
          position: 'relative',
          width,
          height,
          overflow: 'hidden',
          borderRadius: '0.5rem',
          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
        }}
      >
        {frames[frameNum]?.startsWith('data:') ? (
          <img
            src={frames[frameNum]}
            alt={`Frame ${frameNum}`}
            style={{ display: 'block', width: '100%', height: '100%' }}
          />
        ) : (
          <div
            dangerouslySetInnerHTML={{ __html: frames[frameNum] || '' }}
            style={{ width: '100%', height: '100%' }}
          />
        )}
      </div>

      {/* Controls */}
      {controls && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '0.5rem',
            width,
          }}
        >
          {/* Scrubber */}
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
              background: `linear-gradient(to right, #7c3aed ${progress}%, #d1d5db ${progress}%)`,
              borderRadius: '3px',
              cursor: 'pointer',
              WebkitAppearance: 'none',
              appearance: 'none',
            }}
          />

          {/* Buttons and time */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '0.875rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <button
                onClick={handleRestart}
                title="Restart"
                style={{
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '0.25rem',
                  fontSize: '1.25rem',
                }}
              >
                ⏮
              </button>

              <button
                onClick={handleStepBackward}
                title="Previous frame"
                style={{
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '0.25rem',
                  fontSize: '1.25rem',
                }}
              >
                ⏪
              </button>

              <button
                onClick={handlePlayPause}
                style={{
                  background: '#7c3aed',
                  border: 'none',
                  color: 'white',
                  cursor: 'pointer',
                  padding: '0.5rem 0.75rem',
                  borderRadius: '0.375rem',
                  fontSize: '1rem',
                  minWidth: '3rem',
                }}
              >
                {isPlaying ? '⏸' : '▶'}
              </button>

              <button
                onClick={handleStepForward}
                title="Next frame"
                style={{
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '0.25rem',
                  fontSize: '1.25rem',
                }}
              >
                ⏩
              </button>

              <button
                onClick={() => setIsLooping(!isLooping)}
                title={isLooping ? 'Loop enabled' : 'Loop disabled'}
                style={{
                  background: isLooping ? '#e5e7eb' : 'transparent',
                  border: '1px solid #d1d5db',
                  cursor: 'pointer',
                  padding: '0.25rem 0.5rem',
                  borderRadius: '0.375rem',
                  fontSize: '0.875rem',
                }}
              >
                🔁
              </button>
            </div>

            <div style={{ fontFamily: 'monospace', color: '#6b7280' }}>
              {Math.floor(currentMs)}ms / {Math.floor(durationMs)}ms
              <span style={{ marginLeft: '0.5rem' }}>
                Frame {frameNum} / {totalFrames}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
