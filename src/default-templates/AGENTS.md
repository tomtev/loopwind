# loopwind CLI - Quick Reference for AI Agents

> Template-based CLI for generating images and videos using Tailwind CSS + Satori

## Essential Commands

### 1. Initialize Project
```bash
loopwind init
```
Creates `loopwind.json` config file. Run this first in new projects.

### 2. Add Templates
```bash
loopwind add <template>   # From registry ('image' or 'video' default)
```

### 3. List Installed Templates
```bash
loopwind list
```

### 4. Render Images
```bash
# With inline props (JSON string)
loopwind render banner-hero '{"title":"Hello World"}'

# With props file
loopwind render banner-hero props.json

# Specify output path and format
loopwind render banner-hero props.json --out output.png --format png

# Supported formats: png (default), svg, webp, jpg, jpeg
```

### 5. Render Videos
```bash
# Render to MP4 (default)
loopwind render my-video '{"title":"Video Title"}'

# Render to GIF (great for emails, GitHub, Slack)
loopwind render my-video '{"title":"Video Title"}' --format gif

# With quality options
loopwind render my-video props.json --crf 23

# Export frames only
loopwind render my-video props.json --frames-only

# Keep frames after encoding
loopwind render my-video props.json --keep-frames
```

**Formats:** MP4 (default), GIF

### 6. Validate Templates
```bash
loopwind validate [template]  # Validate one or all templates
```

## Project Structure

```
project/
├── loopwind.json           # Config (colors, fonts, paths)
└── _loopwind/
    ├── AGENTS.md       # This file
    ├── templates/      # Installed templates
    └── outputs/        # Generated files
```

## Template Types

### Image Template
```tsx
// template.tsx
export const meta = {
  name: "my-template",
  type: "image",
  size: { width: 1200, height: 630 },
  props: { title: "string" }
};

export default function Template({ title, tw }) {
  return (
    <div style={tw('flex items-center justify-center w-full h-full bg-primary')}>
      <h1 style={tw('text-6xl font-bold text-white')}>{title}</h1>
    </div>
  );
}
```

### Video Template
```tsx
// template.tsx
export const meta = {
  name: "my-video",
  type: "video",
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 3 },
  props: { title: "string" }
};

export default function VideoTemplate({ title, tw, progress }) {
  const opacity = progress < 0.2 ? progress / 0.2 : 1;

  return (
    <div style={tw('flex items-center justify-center w-full h-full bg-black')}>
      <h1 style={{ ...tw('text-8xl font-bold text-white'), opacity }}>
        {title}
      </h1>
    </div>
  );
}
```

## Template Helpers

All templates receive these helper functions:

```tsx
export default function Template({
  // User props
  title,
  subtitle,

  // Built-in helpers
  tw,        // Convert Tailwind classes to inline styles
  qr,        // Generate QR code data URIs
  image,     // Load images as data URIs
  video,     // Load video frames (video templates only)
  template,  // Embed other templates
  config,    // Access loopwind.json config

  // Video template props
  frame,     // Current frame number (0, 1, 2, ...)
  progress,  // Animation progress (0 to 1)
}) {
  return (
    <div style={tw('flex w-full h-full')}>
      {/* Your template code */}
    </div>
  );
}
```

### Helper Examples

**`tw()` - Tailwind to inline styles:**
```tsx
<div style={tw('flex items-center justify-center bg-primary text-white p-8')}>
  <h1 style={tw('text-6xl font-bold')}>Title</h1>
</div>
```

**`qr()` - Generate QR codes:**
```tsx
<img src={qr('https://example.com')} width={200} height={200} />
```

**`image()` - Embed images:**
```tsx
// Props: { background: "./bg.jpg" }
<img src={image('background')} style={tw('w-full h-full')} />
```

**`video()` - Embed videos (auto-syncs to frame):**
```tsx
// Props: { background: "./video.mp4" }
<img src={video('background')} style={tw('absolute inset-0')} />
```

**`template()` - Embed templates:**
```tsx
{template('banner-hero', { title: 'Nested', subtitle: 'Template' })}
```

## Animation Classes (Video Only)

Tailwind-style animation classes for video templates. No manual `progress` calculations needed!

### Format

```
enter-{animation}/{startMs}/{durationMs}
exit-{animation}/{startMs}/{durationMs}
loop-{animation}/{durationMs}
```

- **startMs** - when animation begins (milliseconds)
- **durationMs** - how long it lasts (milliseconds)

### Enter Animations

```tsx
// Fade in: starts at 0ms, lasts 500ms
<h1 style={tw('enter-fade-in/0/500')}>Hello</h1>

// Bounce in from below with easing
<h1 style={tw('ease-out enter-bounce-in-up/0/600')}>Title</h1>

// Staggered animations
<h1 style={tw('ease-out enter-fade-in-up/0/400')}>First</h1>
<p style={tw('ease-out enter-fade-in-up/200/400')}>Second</p>
```

**Available:** `enter-fade-in`, `enter-fade-in-up`, `enter-fade-in-down`, `enter-fade-in-left`, `enter-fade-in-right`, `enter-slide-up`, `enter-slide-down`, `enter-slide-left`, `enter-slide-right`, `enter-bounce-in`, `enter-bounce-in-up`, `enter-bounce-in-down`, `enter-bounce-in-left`, `enter-bounce-in-right`, `enter-scale-in`, `enter-zoom-in`, `enter-rotate-in`, `enter-flip-in-x`, `enter-flip-in-y`

### Exit Animations

```tsx
// Fade out: starts at 2500ms, lasts 500ms
<h1 style={tw('exit-fade-out/2500/500')}>Goodbye</h1>

// Combined enter and exit
<h1 style={tw('enter-fade-in/0/500 exit-fade-out/2500/500')}>
  Hello and Goodbye
</h1>
```

**Available:** Same as enter animations but with "out" suffix (e.g., `fade-out`, `bounce-out-up`)

### Loop Animations

```tsx
// Pulse opacity every 500ms
<div style={tw('loop-fade/500')}>Pulsing</div>

// Continuous rotation every 2000ms
<div style={tw('loop-spin/2000')}>Spinning</div>

// Ping effect (radar) every 500ms
<div style={tw('loop-ping/500')}>Ping</div>
```

**Available:** `loop-fade`, `loop-bounce`, `loop-spin`, `loop-ping`, `loop-wiggle`, `loop-float`, `loop-pulse`, `loop-shake`

### Easing Functions

Add before animation class:

```tsx
<h1 style={tw('ease-out-cubic enter-bounce-in/0/500')}>Dramatic</h1>
```

**Available:** `linear`, `ease-in`, `ease-out`, `ease-in-out`, `ease-in-cubic`, `ease-out-cubic`, `ease-in-out-cubic`, `ease-in-quart`, `ease-out-quart`, `ease-in-out-quart`

### Bracket Notation

For CSS-like syntax:

```tsx
<h1 style={tw('enter-slide-up/[0.6s]/[1.5s]')}>Hello</h1>
<h1 style={tw('enter-fade-in/[300ms]/[800ms]')}>World</h1>
```

### Example: Intro Video

```tsx
export const meta = {
  name: "intro",
  type: "video",
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 3 },
  props: { title: "string", subtitle: "string" }
};

export default function Intro({ tw, title, subtitle }) {
  return (
    <div style={tw('flex flex-col items-center justify-center w-full h-full bg-black')}>
      {/* Bounce in: starts at 0ms, lasts 600ms */}
      <h1 style={tw('text-8xl font-bold text-white ease-out enter-bounce-in-up/0/600')}>
        {title}
      </h1>
      {/* Fade in: starts at 400ms, lasts 600ms */}
      <p style={tw('text-2xl text-white/80 mt-4 ease-out enter-fade-in-up/400/600')}>
        {subtitle}
      </p>
    </div>
  );
}
```

## Common Workflows

### Generate Image
```bash
loopwind init
loopwind add banner-hero
loopwind render banner-hero '{"title":"Hello","subtitle":"World"}'
```

### Generate Video
```bash
loopwind add my-video
loopwind render my-video '{"title":"Amazing Video"}'  # MP4 output
loopwind render my-video '{"title":"Amazing Video"}' --format gif  # GIF output
```

### Use Custom Branding
```bash
loopwind init  # Detects tailwind.config.js automatically
# Edit loopwind.json to customize colors/fonts
loopwind add og-image
loopwind render og-image '{"title":"My Page"}'
```

## Satori Limitations

**Not Supported:**
- Backdrop filters, 3D transforms, calc(), z-index

**Workarounds:**
- Pre-calculate values instead of calc()
- Use DOM order instead of z-index

**Fully Supported:**
- Flexbox, colors, gradients, typography, spacing, borders, opacity, shadows, text-shadow, filters (blur, brightness, contrast, etc.)

## Key Points for Agents

1. Always run `loopwind init` first in new projects
2. Check `loopwind list` to see available templates
3. Videos can be rendered to MP4 or GIF (use `--format gif`)
4. Image props are auto-detected (any prop ending in .jpg, .png, etc.)
5. Video props are extracted at template FPS and cached
6. Use `tw()` for all styling - it uses project's Tailwind config
7. Templates use React/JSX but render to static images/videos
8. Default output: `_loopwind/outputs/<template>.<format>`

## Need Help?

- Documentation: https://github.com/tomtev/loopwind
- Issues: https://github.com/tomtev/loopwind/issues
