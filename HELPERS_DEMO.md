# Image and Video Helpers - Simple Demo

## ✅ What We Added

Two new helpers for templates:
- `image()` - Embed images (jpg, png, gif, webp, svg)
- `video()` - Embed videos (mp4, mov, etc.) - auto-syncs to current frame

## Usage

### Images

```tsx
export default function Banner({ tw, image }) {
  return (
    <div style={tw('relative w-full h-full')}>
      <img src={image('background.jpg')} />
      <h1 style={tw('absolute top-10 left-10')}>Hello World</h1>
    </div>
  );
}
```

**Props format:**
```json
{
  "background": "./path/to/background.jpg"
}
```

The renderer automatically detects props that end in image extensions and pre-loads them.

### Videos (for video templates)

```tsx
export default function VideoOverlay({ tw, video, frame, title }) {
  return (
    <div style={tw('relative w-full h-full')}>
      <img src={video('background.mp4')} />
      <h1 style={tw('absolute top-10 left-10 text-white')}>{title}</h1>
    </div>
  );
}
```

**How it works:**
1. First render pass: Template calls `video('background.mp4')` → marks video as needed
2. Pre-generation: Extracts all frames from video at template's FPS
3. Actual render: Returns frame matching current template frame number
4. Frames are cached in memory for fast access

**Props format:**
```json
{
  "title": "My Video",
  "background": "./path/to/background.mp4"
}
```

Then use the `video()` helper with the prop value.

## Why This Is Simple

- **No complex API** - Just `image('path')` and `video('path')`
- **Auto-syncing** - Videos automatically match template frame
- **Caching** - Frames extracted once, reused for all renders
- **Works like QR codes** - Same discovery + pre-generation pattern
- **No timeline controls** - Keep it simple, just background videos

## Example: Video with Text Overlay

```tsx
// Template: _loopwind/templates/video-overlay/template.tsx
export const meta = {
  name: "video-overlay",
  type: "video",
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 3 },
  props: { title: "string", background: "string" }
};

export default function VideoOverlay({ tw, video, frame, progress, title }) {
  // Animate title opacity
  const opacity = progress < 0.2 ? progress / 0.2 : 1;

  return (
    <div style={tw('relative w-full h-full flex items-center justify-center')}>
      {/* Background video - auto-syncs to current frame */}
      <img
        src={video('background')}
        style={tw('absolute inset-0 w-full h-full object-cover')}
      />

      {/* Animated title */}
      <h1
        style={{
          ...tw('text-6xl font-bold text-white'),
          opacity
        }}
      >
        {title}
      </h1>
    </div>
  );
}
```

```json
// props.json
{
  "title": "Hello World",
  "background": "./my-video.mp4"
}
```

```bash
# Render
loopwind render video-overlay props.json --out output.mp4
```

This will:
1. Extract frames from `my-video.mp4` at 30fps
2. Render 90 frames (3s × 30fps) with animated title overlay
3. Encode to MP4

**Super fast and simple!** 🚀
