import { useEffect, useState, useRef } from 'react';

interface PreviewFrames {
  frames: string[];
  meta: {
    name: string;
    width: number;
    height: number;
    fps: number;
    duration: number;
    totalFrames: number;
  };
}

interface VideoPreviewClientProps {
  frames: PreviewFrames | null;
}

export default function VideoPreviewClient({ frames: initialFrames }: VideoPreviewClientProps) {
  const [frames, setFrames] = useState<PreviewFrames | null>(initialFrames);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const intervalRef = useRef<number>();

  useEffect(() => {
    // Listen for frame updates from the playground
    const handleFramesUpdate = (event: CustomEvent) => {
      setFrames(event.detail);
      setCurrentFrame(0);
      setIsPlaying(true);
    };

    window.addEventListener('frames-updated', handleFramesUpdate as EventListener);

    return () => {
      window.removeEventListener('frames-updated', handleFramesUpdate as EventListener);
    };
  }, []);

  useEffect(() => {
    if (!frames || !isPlaying) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      return;
    }

    const frameDelay = 1000 / frames.meta.fps;
    intervalRef.current = window.setInterval(() => {
      setCurrentFrame((prev) => {
        if (prev >= frames.frames.length - 1) {
          return 0; // Loop back to start
        }
        return prev + 1;
      });
    }, frameDelay);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [frames, isPlaying]);

  if (!frames) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#a1a1aa',
        fontSize: '0.875rem'
      }}>
        Click "Refresh" to render preview...
      </div>
    );
  }

  const formatTime = (frameNum: number) => {
    const seconds = frameNum / frames.meta.fps;
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const totalTime = formatTime(frames.frames.length - 1);
  const currentTime = formatTime(currentFrame);

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '0',
      width: '100%',
      height: '100%'
    }}>
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
          maxWidth: '100%',
          overflow: 'hidden',
          background: '#000'
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <div
            style={{
              maxWidth: '100%',
              maxHeight: '100%',
              width: 'auto',
              height: 'auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            dangerouslySetInnerHTML={{
              __html: frames.frames[currentFrame].replace(
                '<svg',
                '<svg style="max-width: 100%; max-height: 100%; width: auto; height: auto; display: block;"'
              )
            }}
          />
        </div>
      </div>
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        background: 'linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.8) 100%)',
        padding: '0.75rem 1rem',
        gap: '0.5rem',
        flexShrink: 0
      }}>
        {/* Progress bar */}
        <div style={{
          position: 'relative',
          width: '100%',
          height: '4px',
          background: 'rgba(255,255,255,0.2)',
          borderRadius: '2px',
          cursor: 'pointer'
        }}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const percent = x / rect.width;
          const frame = Math.floor(percent * (frames.frames.length - 1));
          setCurrentFrame(frame);
        }}>
          <div style={{
            position: 'absolute',
            left: 0,
            top: 0,
            height: '100%',
            width: `${(currentFrame / (frames.frames.length - 1)) * 100}%`,
            background: '#3b82f6',
            borderRadius: '2px',
            transition: 'width 0.1s ease'
          }} />
        </div>

        {/* Controls */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem'
          }}>
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              style={{
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'transparent',
                color: 'white',
                border: 'none',
                borderRadius: '50%',
                cursor: 'pointer',
                fontSize: '1rem',
                transition: 'background 0.2s',
                padding: 0
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
            >
              {isPlaying ? '⏸' : '▶'}
            </button>
            <span style={{
              color: 'white',
              fontSize: '0.813rem',
              fontFamily: 'monospace',
              userSelect: 'none'
            }}>
              {currentTime} / {totalTime}
            </span>
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <span style={{
              color: 'rgba(255,255,255,0.6)',
              fontSize: '0.75rem',
              userSelect: 'none'
            }}>
              {frames.meta.width}×{frames.meta.height} • {frames.meta.fps}fps
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
