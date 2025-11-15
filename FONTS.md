# Font Handling in dsgn

Templates can bundle custom fonts or use default fonts from CDN.

## Default Fonts (No Setup Required)

If a template doesn't specify fonts, **Noto Sans** is automatically fetched from jsDelivr CDN.

## Custom Fonts (Template-Bundled)

Templates can bundle their own fonts for:
- **Brand-specific fonts** (e.g., company brand guidelines)
- **Offline rendering** (no CDN dependency)
- **Custom typography** (special display fonts)

### Template Structure with Fonts

```
my-template/
├── my-template.tsx
├── meta.json
└── fonts/
    ├── Inter-Regular.woff
    ├── Inter-Bold.woff
    └── Playfair-Bold.woff
```

### Metadata with Custom Fonts

```json
{
  "name": "my-template",
  "type": "image",
  "size": { "width": 1200, "height": 630 },
  "props": { "title": "string" },
  "fonts": [
    {
      "name": "Inter",
      "path": "fonts/Inter-Regular.woff",
      "weight": 400,
      "style": "normal"
    },
    {
      "name": "Inter",
      "path": "fonts/Inter-Bold.woff",
      "weight": 700,
      "style": "normal"
    }
  ]
}
```

### Using in Template

```tsx
export default function({ title, tw }) {
  return (
    <div style={tw('w-full h-full')}>
      <h1 style={{ fontFamily: 'Inter', fontWeight: 700 }}>
        {title}
      </h1>
    </div>
  );
}
```

## Supported Formats

- ✅ **WOFF** (`.woff`) - Recommended
- ✅ **WOFF2** (`.woff2`) - Best compression
- ✅ **TTF** (`.ttf`) - Also supported
- ✅ **OTF** (`.otf`) - Also supported

## Fallback Behavior

If custom fonts fail to load, dsgn automatically falls back to Noto Sans from CDN.
