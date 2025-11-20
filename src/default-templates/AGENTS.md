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
loopwind add <template>   # From registry ('image-template' or 'video-template' default)
```

### 3. List Installed Templates
```bash
loopwind list
```

### 4. Render Images
```bash
# With inline props (JSON string)
loopwind render banner-hero '{"title":"Hello World"}'
```

### 5. Render Videos
```bash
# Render to MP4 (default)
loopwind render my-video '{"title":"Video Title"}'

# Render to GIF (great for emails, GitHub, Slack)
loopwind render my-video '{"title":"Video Title"}' --format gif

```

**Formats:** MP4 (default), GIF

### 6. Validate Templates
```bash
loopwind validate [template]  # Validate one or all templates
```

## Project Structure

```
project/
└── _loopwind/
    ├── AGENTS.md       # This file
    ├── templates/      # Installed templates
    └── outputs/        # Generated files
    └── loopwind.json           # Config (colors, fonts, paths)
```

## Template Types

### Image Template
```tsx
// template.tsx
export const meta = {
  name: "my-template",
  type: "image",
  size: { width: 1200, height: 630, scale: 2 },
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

Tailwind-style animation classes for video templates.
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

**Available:** Same as enter animations but with "out" suffix (e.g., `exit-fade-out`, `exit-bounce-out-up`)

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

### Utility-Based Animations

Animate any transform or opacity property directly using Tailwind-like utilities:

```tsx
// Translate - numeric (4px per unit)
<div style={tw('enter-translate-x-5/0/500')}>Slide in 20px</div>
<div style={tw('loop-translate-y-10/1000')}>Oscillate 40px</div>

// Translate - keywords, fractions, arbitrary values
<div style={tw('enter-translate-y-full/0/800')}>Slide full height (100%)</div>
<div style={tw('enter-translate-x-1/2/0/600')}>Slide halfway (50%)</div>
<div style={tw('enter-translate-y-[20px]/0/500')}>Exact 20px</div>
<div style={tw('enter-translate-x-[5rem]/0/800')}>5rem (80px)</div>

// Opacity (0-100)
<div style={tw('enter-opacity-100/0/500')}>Fade to 100%</div>
<div style={tw('loop-opacity-50/1000')}>Pulse to 50%</div>

// Scale (0-200)
<div style={tw('enter-scale-100/0/500')}>Scale to 1.0x</div>
<div style={tw('enter-scale-150/0/800')}>Scale to 1.5x</div>

// Rotate (degrees)
<div style={tw('enter-rotate-90/0/500')}>Rotate 90°</div>
<div style={tw('loop-rotate-360/2000')}>Spin continuously</div>

// Skew (degrees)
<div style={tw('enter-skew-x-12/0/500')}>Skew horizontally</div>
<div style={tw('enter-skew-y-6/0/800')}>Skew vertically</div>

// Negative values (prefix with -)
<div style={tw('enter--translate-x-5/0/500')}>Slide left</div>
<div style={tw('exit--rotate-45/2000/500')}>Rotate backwards</div>

// Combine multiple utilities
<div style={tw('enter-translate-y-10/0/500 enter-rotate-45/0/500')}>
  Slide and rotate together
</div>
```

**Available utilities:** `translate-x-{n}`, `translate-y-{n}`, `opacity-{n}`, `scale-{n}`, `rotate-{n}`, `skew-x-{n}`, `skew-y-{n}`

**Works with:** All prefixes (`enter-`, `exit-`, `loop-`, `animate-`), negative values (`-translate-x-5`), timing syntax (`/start/duration`)

### Easing Functions

Add before animation class:

```tsx
<h1 style={tw('ease-out-cubic enter-bounce-in/0/500')}>Dramatic</h1>
```

**Available:** `linear`, `ease-in`, `ease-out`, `ease-in-out`, `ease-in-cubic`, `ease-out-cubic`, `ease-in-out-cubic`, `ease-in-quart`, `ease-out-quart`, `ease-in-out-quart`

### Per-Animation-Type Easing

Apply different easing functions to enter, exit, and loop animations:

```tsx
// Different easing for enter and exit
<h1 style={tw('enter-ease-out-cubic enter-fade-in/0/500 exit-ease-in exit-fade-out/2500/500')}>
  Smooth entrance, sharp exit
</h1>

// Loop with linear easing, enter with bounce
<div style={tw('enter-ease-out enter-bounce-in/0/400 loop-ease-linear loop-fade/1000')}>
  Bouncy entrance, linear loop
</div>

// Default easing still works (applies to all animations)
<div style={tw('ease-in-out enter-fade-in/0/500 exit-fade-out/2500/500')}>
  Same easing for both
</div>
```

**Available:** `enter-ease-*`, `exit-ease-*`, `loop-ease-*` (works with all easing functions including `ease-spring`)

### Spring Easing

Natural, physics-based bouncy animations:

```tsx
// Default spring easing
<h1 style={tw('ease-spring enter-bounce-in/0/500')}>Bouncy spring!</h1>

// Custom spring: ease-spring/mass/stiffness/damping
<h1 style={tw('ease-spring/1/100/10 enter-scale-in/0/800')}>
  Custom spring (mass=1, stiffness=100, damping=10)
</h1>

// Per-animation-type spring
<div style={tw('enter-ease-spring enter-fade-in/0/500 exit-ease-out exit-fade-out/2500/500')}>
  Spring entrance, smooth exit
</div>

// Different springs for enter and exit
<div style={tw('enter-ease-spring/1/150/10 enter-fade-in/0/500 exit-ease-spring/1/100/15 exit-fade-out/2500/500')}>
  Custom springs for each
</div>
```

**Common spring presets:**
- `ease-spring/1/100/10` - Gentle bounce (default)
- `ease-spring/1/170/8` - Extra bouncy
- `ease-spring/1/200/15` - Snappy (no bounce)
- `ease-spring/2/100/8` - Slow and bouncy
- `ease-spring/0.5/300/20` - Fast and tight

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

## SDK vs CLI

**Important:** loopwind has two modes:

### CLI Mode (`loopwind render`)
- Uses `loopwind.json` for project configuration (colors, fonts)
- File-based templates in `_loopwind/templates/`
- Stateful (requires project directory)

### SDK Mode (`import { renderImage } from 'loopwind/sdk'`)
- **No configuration file** - completely stateless
- Templates defined programmatically with `defineTemplate()`
- Perfect for serverless/APIs

**The SDK does NOT use `loopwind.json`** - all config must be embedded in template definitions or passed as props.

## Key Points for Agents

1. Always run `loopwind init` first in new projects (CLI mode only)
2. Check `loopwind list` to see available templates
3. Videos can be rendered to MP4 or GIF (use `--format gif`)
4. Image props are auto-detected (any prop ending in .jpg, .png, etc.)
5. Video props are extracted at template FPS and cached
6. Use `tw()` for all styling - it uses project's Tailwind config (CLI) or default config (SDK)
7. Templates use React/JSX but render to static images/videos
8. Default output: `_loopwind/outputs/<template>.<format>`

## Need Help?

- Documentation: https://github.com/tomtev/loopwind
- Issues: https://github.com/tomtev/loopwind/issues
