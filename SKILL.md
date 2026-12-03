---
name: loopwind
description: Use when working with loopwind/ templates (loopwind/templates/), loopwind CLI, OG images, social cards, or animated videos. Helps create, edit, and render image/video templates using React + Tailwind CSS.
allowed-tools: Read, Write, Edit, Bash, Glob, Grep
metadata:
  version: "0.25.11"
---

# loopwind - Template-based image & video generation

Generate images (PNG, WebP, JPEG, SVG) and videos (MP4, GIF) from JSX templates using Tailwind CSS, rendered by Takumi (a fast Rust engine, no browser).

## Installed templates

!`npx loopwind list 2>/dev/null || echo "No templates found. Run: loopwind init && loopwind add <template>"`

## Commands

```bash
loopwind init [dir]                              # Create loopwind/ (or <dir>): loopwind.json, templates/, out/
loopwind add <template>                          # Install template from registry
loopwind list                                    # List installed templates
loopwind render <name> '{"prop":"value"}'        # Render image
loopwind render <name> '{"prop":"value"}' --format gif  # Render as GIF
loopwind render <name> '{"prop":"value"}' --sheet       # Video: contact sheet PNG of 12 frames with timestamps
loopwind render <name> '{"prop":"value"}' --at 1.2s     # Video: the frame at 1.2s as a PNG (also 1200ms, 50%)
loopwind render <name> '{"prop":"value"}' --draft       # Video: half size, half frame rate, quick timing check
loopwind validate [template]                     # Validate template metadata

# loopwind platform (hosted rendering): sign in once, link the folder, then sync and render
loopwind login                                   # Browser sign-in (the person approves a code; ask them to)
loopwind link --team <slug> --project <slug>     # Link this folder (no flags: interactive picker)
loopwind push                                    # Upload templates; stops if the platform changed (pull first)
loopwind pull                                    # Download changes; keeps local edits, stops on real conflicts
loopwind render <name> '{"prop":"value"}' --cloud  # Render on the platform → permanent shareable URL
loopwind whoami                                  # Signed-in user, linked project, credit
```

Templates live in `loopwind/templates/` and renders go to `loopwind/out/` (unless `--out` is given). The loopwind folder is `loopwind/` by default, or whichever top-level folder contains `loopwind.json`. Use `--dir <path>` on any command to point somewhere else.

## Project structure

```
loopwind/
├── loopwind.json          # Config (colors, fonts, tokens)
├── templates/
│   ├── my-template/
│   │   └── template.tsx   # Image template
│   └── my-video/
│       └── template.tsx   # Video template
└── out/                   # Rendered files (default output)
```

## Image template

```tsx
export const meta = {
  name: "my-template",
  type: "image",
  size: { width: 1200, height: 630, scale: 2 },
  props: { title: "string", subtitle: "string?" }
};

export default function Template({ title, subtitle, tw }) {
  return (
    <div style={tw('flex flex-col items-center justify-center w-full h-full bg-primary')}>
      <h1 style={tw('text-6xl font-bold text-white')}>{title}</h1>
      {subtitle && <p style={tw('text-2xl text-white/80 mt-4')}>{subtitle}</p>}
    </div>
  );
}
```

### Props and repeatable lists

`meta.props` values are a type string (`'string'`, `'string?'`, `'number'`, `'boolean'`, `'string[]'`)
or an object: `{ type: 'color' | 'select' | 'text' | 'image' | 'list', label?, optional?, options?, min?, max?, item? }`.
Use `type: 'list'` for repeatable content such as changelog items, features or speakers. The dashboard
shows it as a group of fields per item with add, remove and reorder:

```tsx
props: {
  version: 'string',
  items: { type: 'list', label: 'Changes', min: 1, max: 6, item: { title: 'string', tag: { type: 'select', options: ['new', 'fixed'] } } },
}
```

`loopwind render` validates props against these declarations (item counts, field types, select options).

## Video template

```tsx
export const meta = {
  name: "my-video",
  type: "video",
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 3 },
  props: { title: "string", subtitle: "string?" }
};

export default function Template({ title, subtitle, tw }) {
  return (
    <div style={tw('flex flex-col items-center justify-center w-full h-full bg-black')}>
      <h1 style={tw('text-8xl font-bold text-white ease-out enter-bounce-in-up/0/600')}>
        {title}
      </h1>
      {subtitle && (
        <p style={tw('text-2xl text-white/80 mt-4 ease-out enter-fade-in-up/400/600')}>
          {subtitle}
        </p>
      )}
    </div>
  );
}
```

## Template helpers

All templates receive these props:

| Helper | Description |
|--------|-------------|
| `tw(classes)` | Convert Tailwind classes to inline styles |
| `qr(text)` | Generate QR code as data URI |
| `image(propKey)` | Load image prop as data URI |
| `video(propKey, opts)` | Embed a video clip: returns the frame for the current time (video only, needs ffmpeg). Options: start, speed, loop, width |
| `pointer(stops, opts)` | Animated mouse cursor: glides between `{x, y, at, click}` stops (`type`: 'arrow', 'hand' or 'touch'; `ease`: 'travel' default, 'trip', 'natural', any curve name or a cubic-bezier array), bounces and ripples on click (video only) |
| `split(text, opts)` | Stagger-animate text by chars/words/lines. Presets: fade, fade-up, blur, rise, drop, scale, rotate, typewriter; `exit: { at }` to animate out (video only) |
| `template(name, props)` | Embed another template |
| `count(to, opts)` | Smooth number counter: odometer roll, crossfade, motion blur, no width jitter (video only) |
| `fit(text, opts)` | Largest font size at which `text` fits the element it sits in (its width minus padding, and its height if set), measured with the real fonts. Returns a style (className styles + fontSize). Options: lines, max, min, className, lineHeight; width/height to fit another box |
| `config` | Access loopwind.json config |
| `frame` | Current frame number (video only) |
| `progress` | Animation progress 0-1 (video only) |

### Helper examples

```tsx
// tw() - Tailwind to inline styles
<div style={tw('flex items-center justify-center bg-primary text-white p-8')}>

// qr() - Generate QR codes
<img src={qr('https://example.com')} width={200} height={200} />

// image() - Embed images (prop value: "./bg.jpg")
<img src={image('background')} style={tw('w-full h-full')} />

// video() - Embed a video clip (prop value: "./video.mp4"), no sound
<img src={video('background')} style={{ ...tw('absolute inset-0 w-full h-full'), objectFit: 'cover' }} />

// fit() - Text from props that must fit a box (titles, product names, translations)
<span style={fit(title, { lines: 2, max: 140, min: 40, className: 'font-bold tracking-tight text-balance' })}>{title}</span>

// count() - Smooth counter (use the scene ctx's count inside scenes())
<div style={tw('flex text-8xl font-bold')}>{count(12400, { start: 300, duration: 1800, suffix: '+' })}</div>

// split() - Stagger text in (use the scene ctx's split inside scenes())
<div style={tw('flex text-8xl font-bold')}>{split('Motion matters', { by: 'chars', preset: 'rise', align: 'center' })}</div>

// pointer() - Animated cursor (inside a relative container, last child)
{pointer([{ x: 1100, y: 560 }, { x: 640, y: 320, at: 1200, click: true }, { x: 1100, y: 560, at: 3000 }])}

// template() - Compose templates
{template('banner-hero', { title: 'Nested', subtitle: 'Template' })}
```

## Animation classes (video only)

Format: `enter-{anim}/{startMs}/{durationMs}`, `exit-{anim}/{startMs}/{durationMs}`, `loop-{anim}/{durationMs}`

### Enter animations

```tsx
<h1 style={tw('enter-fade-in/0/500')}>Fade in</h1>
<h1 style={tw('ease-out enter-bounce-in-up/0/600')}>Bounce in</h1>
<h1 style={tw('ease-out enter-fade-in-up/0/400')}>First</h1>
<p style={tw('ease-out enter-fade-in-up/200/400')}>Second (staggered)</p>
```

Available: `fade-in`, `fade-in-up`, `fade-in-down`, `fade-in-left`, `fade-in-right`, `slide-up`, `slide-down`, `slide-left`, `slide-right`, `bounce-in`, `bounce-in-up`, `bounce-in-down`, `bounce-in-left`, `bounce-in-right`, `scale-in`, `zoom-in`, `rotate-in`, `flip-in-x`, `flip-in-y`

### Exit animations

```tsx
<h1 style={tw('exit-fade-out/2500/500')}>Fade out at 2.5s</h1>
<h1 style={tw('enter-fade-in/0/500 exit-fade-out/2500/500')}>Enter and exit</h1>
```

Same names as enter but with "out" suffix (`fade-out`, `bounce-out-up`, etc.)

### Loop animations

```tsx
<div style={tw('loop-fade/500')}>Pulsing</div>
<div style={tw('loop-spin/2000')}>Spinning</div>
```

Available: `loop-fade`, `loop-bounce`, `loop-spin`, `loop-ping`, `loop-wiggle`, `loop-float`, `loop-pulse`, `loop-shake`

### Utility-based animations

Animate any property directly:

```tsx
<div style={tw('enter-translate-x-5/0/500')}>Slide 20px</div>
<div style={tw('enter-translate-y-full/0/800')}>Slide full height</div>
<div style={tw('enter-translate-y-[20px]/0/500')}>Exact 20px</div>
<div style={tw('enter-opacity-100/0/500')}>Fade in</div>
<div style={tw('enter-scale-150/0/800')}>Scale to 1.5x</div>
<div style={tw('enter-rotate-90/0/500')}>Rotate 90deg</div>
<div style={tw('enter--translate-x-5/0/500')}>Negative (slide left)</div>
```

Utilities: `translate-x-{n}`, `translate-y-{n}`, `opacity-{n}`, `scale-{n}`, `rotate-{n}`, `skew-x-{n}`, `skew-y-{n}`

### Easing

Defaults are tuned, so usually leave easing out: `enter-*` arrives (fast in, long soft settle) and `exit-*` leaves (gathers speed and goes). Scene transitions, morphs, `pointer()`, `split()` and `count()` also have tuned curves.

```tsx
<h1 style={tw('enter-fade-in-up/0/900')}>Arrives and settles</h1>
<div style={tw('ease-in-out enter-slide-left/0/1000')}>Travels to its place</div>
<div style={tw('ease-[0.3,0.75,0.1,1] enter-scale-in/0/500')}>Custom cubic-bezier</div>
<h1 style={tw('ease-spring enter-bounce-in/0/500')}>Spring physics</h1>
```

Motion curves (from stageshow): `ease-arrive` = `ease-out`, `ease-travel` = `ease-in-out`, `ease-leave` = `ease-in`, `ease-settle`, `ease-through`, `ease-house`, `ease-quick`, `ease-trip`, `ease-fade`, custom `ease-[x1,y1,x2,y2]`

Classic: `linear`, `ease-in-cubic`, `ease-out-cubic`, `ease-in-out-cubic`, `ease-in-quart`, `ease-out-quart`, `ease-in-out-quart`

Per-type: `enter-ease-*`, `exit-ease-*`, `loop-ease-*`

Spring: `ease-spring`, `ease-spring/mass/stiffness/damping`

Motion that looks good: arrivals take 0.8–1 s, stagger 40–80 ms, things arrive by moving (not only fading), no bounce unless it's playful, exits are quicker than entrances.

## Scenes (video only)

Split a video into scenes with transitions. Inside a scene, use the scene's own `tw`: its animation classes count from the scene start.

```tsx
export default function Video({ scenes }) {
  return scenes([
    { duration: 2000, render: ({ tw }) => <div style={tw('flex w-full h-full bg-background enter-fade-in/0/500')}>Intro</div> },
    { duration: 3000, transition: 'push-left', render: ({ tw }) => <div style={tw('flex w-full h-full bg-background')}>…</div> },
  ], { transition: 'fade', transitionDuration: 500, loop: true });
}
```

Transitions: `fade`, `slide-{left|right|up|down}`, `push-{left|right|up|down}`, `zoom`, `blur`, `none`. Total length = sum of durations − sum of transition durations; set `meta.video.duration` to match. `render` also gets `frame`, `progress`, `durationMs`, `index` (all scene-relative).

- **Morph:** give an element the same `morph-[name]` class in two consecutive scenes and it flies/resizes from one to the other with a crossfade (like View Transitions). Duration = the incoming scene's transition (override with `morphDuration`); curve `travel` (override with `morphEase`). Transitions pick a curve per type; override with `transitionEase`.
- **Overlapping exits:** a scene stays until its last `exit-*` finishes, even past `duration`, drawn above the next scene.
- **Shared background:** `scenes(list, { background: 'bg-black' })`. Keep scenes transparent so morphs and overlapping exits aren't covered.

## Rendering engine

Templates render with Takumi (Rust, no browser). Every element is a flex container by default (`display: flex`, border-box, `position: relative`), so absolute children sit inside their parent and elements paint in DOM order unless `z-index` says otherwise.

**Supported:** flexbox, colors, gradients, typography, spacing, borders, opacity, shadows, text-shadow, filters (blur, brightness, contrast, etc.), `backdrop-filter`, `z-index`, `calc()`, `background-clip: text`, 2D transforms

**Not supported:** 3D transforms (`perspective`, `rotateX/Y`)

## Key rules

1. Run `loopwind init` first in new projects
2. Elements are flex containers by default (row direction); use `tw('flex flex-col ...')` to make layout explicit
3. Use `tw()` for all styling - it uses the project's Tailwind config. Arbitrary values work, including colors: `bg-[#f5f5f4]`, `text-[#0a0a0a]`, `border-[#e5e5e5]`, `bg-[#ff0000]/50`, `text-[120px]`
4. Image props auto-detected by file extension (.jpg, .png, etc.)
5. Default output: `loopwind/out/` (`loopwind/out/my-template.png` or `loopwind/out/my-video.mp4`); use `--out` to write elsewhere
6. Templates use React/JSX but render to static images/videos (no browser, no React DOM)
7. Check your work before you finish: open the rendered PNG, and for videos render `--sheet` (and `--at <time>` for moments that matter) and look at it. Fix overlaps, cut-off text, empty frames and animations that end too early, then render the final video
8. Text that comes from props (titles, product names, translations) can be any length: size it with `fit(text, { lines, max, min, className })` instead of a fixed `text-*` size, so long text shrinks and short text stays big. It fits the element the text sits in, so give that element the size you want the text to fill
