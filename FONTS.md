# Font Handling in loopwind

loopwind has a two-part font system:
1. **Font Data** (template-specific) - Actual font files loaded by Satori
2. **Font Classes** (project-wide) - CSS font-family applied via `tw()`

## Font Data (Loaded by Satori)

Templates can bundle custom fonts or use the default font.

### Default Font (No Setup Required)

If a template doesn't specify fonts, **Noto Sans** is automatically fetched from jsDelivr CDN.

### Custom Fonts (Template-Bundled)

Templates can bundle their own fonts for:
- **Brand-specific fonts** (e.g., company brand guidelines)
- **Offline rendering** (no CDN dependency)
- **Custom typography** (special display fonts)

**Template Structure with Fonts:**

```
my-template/
├── template.tsx
└── fonts/
    ├── Inter-Regular.woff
    ├── Inter-Bold.woff
    └── Playfair-Bold.woff
```

**Template with Custom Fonts:**

```tsx
export const meta = {
  name: "my-template",
  type: "image",
  size: { width: 1200, height: 630 },
  props: { title: "string" },
  fonts: [
    {
      name: "Inter",
      path: "fonts/Inter-Regular.woff",
      weight: 400,
      style: "normal"
    },
    {
      name: "Inter",
      path: "fonts/Inter-Bold.woff",
      weight: 700,
      style: "normal"
    }
  ]
};

export default function Template({ title, tw }) {
  return (
    <h1 style={tw('font-sans font-bold text-6xl')}>{title}</h1>
  );
}
```

**Supported Formats:**
- ✅ **WOFF** (`.woff`) - Recommended
- ✅ **WOFF2** (`.woff2`) - Best compression
- ✅ **TTF** (`.ttf`) - Also supported
- ✅ **OTF** (`.otf`) - Also supported

## Font Classes (from loopwind.json)

Use Tailwind font-family classes in templates. These reference the font stacks in `loopwind.json`:

**loopwind.json:**
```json
{
  "fonts": {
    "sans": ["Inter", "system-ui", "-apple-system", "sans-serif"],
    "serif": ["Georgia", "serif"],
    "mono": ["JetBrains Mono", "Courier New", "monospace"]
  }
}
```

**Template usage:**
```tsx
export default function({ title, tw }) {
  return (
    <div style={tw('w-full h-full')}>
      {/* Uses fonts.sans from loopwind.json */}
      <h1 style={tw('font-sans text-6xl font-bold')}>
        {title}
      </h1>

      {/* Uses fonts.mono from loopwind.json */}
      <code style={tw('font-mono text-sm')}>
        Hello World
      </code>
    </div>
  );
}
```

**Available classes:**
- `font-sans` - Uses `fonts.sans` from loopwind.json (default: system-ui, -apple-system, sans-serif)
- `font-serif` - Uses `fonts.serif` from loopwind.json (default: Georgia, serif)
- `font-mono` - Uses `fonts.mono` from loopwind.json (default: monospace)

## How It Works Together

1. **Font data** is loaded from template's exported `meta` (or default Noto Sans)
2. **Font classes** (`font-sans`) apply CSS `fontFamily` from `loopwind.json`
3. The font name in CSS must match a loaded font for Satori to use it

**Example:**

```tsx
// template.tsx - Loads the actual font files
export const meta = {
  name: "my-template",
  // ...
  fonts: [
    { name: "Inter", path: "fonts/Inter-Regular.woff", weight: 400, style: "normal" },
    { name: "Inter", path: "fonts/Inter-Bold.woff", weight: 700, style: "normal" }
  ]
};

export default function Template({ title, tw }) {
  return (
    <h1 style={tw('font-sans font-bold')}>
      {/* font-sans → fontFamily: "Inter, system-ui, sans-serif" */}
      {/* Satori uses loaded "Inter" font from meta */}
      {title}
    </h1>
  );
}
```

```json
// loopwind.json - Defines font stacks for CSS
{
  "fonts": {
    "sans": ["Inter", "system-ui", "sans-serif"]
  }
}
```

## Fallback Behavior

- If template fonts fail to load → falls back to Noto Sans from CDN
- If `font-sans` used but no fonts defined → uses system font stack
- If CSS font-family doesn't match loaded fonts → Satori uses fallback

## Best Practices

1. **For most templates:** Use default Noto Sans, no font setup needed
2. **For branded templates:** Bundle custom fonts in template's `fonts/` folder
3. **Use font classes:** `tw('font-sans')` instead of raw `fontFamily: 'Inter'`
4. **Match names:** Ensure `loopwind.json` font names match template's loaded fonts
5. **Include fallbacks:** Always include system fallbacks in font stacks
