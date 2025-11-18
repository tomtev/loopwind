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

Tailwind-style animation classes for video templates. Format: `animate-{type}/{start}/{end}`

### Transition Animations

```tsx
// Fade in from 0% to 50% of video
<h1 style={tw('animate-fade-in/0/0.5')}>Hello</h1>

// Bounce in from below, with easing
<h1 style={tw('ease-out animate-bounce-in-up/0/0.4')}>Title</h1>

// Staggered animations
<h1 style={tw('ease-out animate-fade-in-up/0/0.3')}>First</h1>
<p style={tw('ease-out animate-fade-in-up/0.2/0.5')}>Second</p>
```

**Available animations:**
- **Fade:** `fade-in`, `fade-out`, `fade-in-up`, `fade-in-down`, `fade-in-left`, `fade-in-right`
- **Slide:** `slide-left`, `slide-right`, `slide-up`, `slide-down`
- **Bounce:** `bounce-in`, `bounce-in-up`, `bounce-in-down`, `bounce-in-left`, `bounce-in-right`
- **Scale:** `scale-in`, `scale-out`, `zoom-in`, `zoom-out`
- **Rotate:** `rotate-in`, `rotate-out`, `flip-in-x`, `flip-in-y`

### Loop Animations

Format: `animate-{type}/{frameLength}` (at 30fps: /30 = 1s, /15 = 0.5s)

```tsx
<div style={tw('animate-pulse/15')}>Pulsing</div>
<div style={tw('animate-spin/60')}>Spinning</div>
```

**Available:** `pulse`, `bounce`, `spin`, `ping`, `wiggle`, `float`

### Easing Functions

Add before animation class:

```tsx
<h1 style={tw('ease-out-cubic animate-bounce-in/0/0.5')}>Dramatic</h1>
```

**Available:** `linear`, `ease-in`, `ease-out`, `ease-in-out`, `ease-in-cubic`, `ease-out-cubic`, `ease-in-out-cubic`, `ease-in-quart`, `ease-out-quart`, `ease-in-out-quart`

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
      <h1 style={tw('text-8xl font-bold text-white ease-out animate-bounce-in-up/0/0.4')}>
        {title}
      </h1>
      <p style={tw('text-2xl text-white/80 mt-4 ease-out animate-fade-in-up/0.3/0.6')}>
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
