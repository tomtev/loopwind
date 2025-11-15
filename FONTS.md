# Font System Design

## Current Implementation

Right now, fonts are hardcoded - we download Noto Sans from jsDelivr CDN on every render.

## Proposed Font System

### Option 1: Template Metadata (Recommended)

Templates specify fonts in `meta.json`:

```json
{
  "name": "banner-hero",
  "fonts": [
    {
      "name": "Inter",
      "weight": 400,
      "style": "normal",
      "source": "https://cdn.jsdelivr.net/npm/@fontsource/inter@5.0.16/files/inter-latin-400-normal.woff"
    },
    {
      "name": "Inter",
      "weight": 700,
      "style": "normal",
      "source": "https://cdn.jsdelivr.net/npm/@fontsource/inter@5.0.16/files/inter-latin-700-normal.woff"
    }
  ]
}
```

**Pros:**
- Templates are self-contained
- No external dependencies
- Version controlled with template
- Easy to share templates

**Cons:**
- Downloads fonts every render (could cache)
- Larger template metadata

### Option 2: Bundled Fonts

Templates include font files in their folder:

```
dsgn/templates/banner-hero/
├── banner-hero.tsx
├── meta.json
└── fonts/
    ├── inter-400.woff
    └── inter-700.woff
```

```json
{
  "name": "banner-hero",
  "fonts": [
    {
      "name": "Inter",
      "weight": 400,
      "style": "normal",
      "path": "fonts/inter-400.woff"
    }
  ]
}
```

**Pros:**
- Works offline
- Fast (no downloads)
- Full control over font files

**Cons:**
- Larger template size
- Font files in git repo
- License considerations

### Option 3: Global Font Library

Common fonts available to all templates:

```
~/.dsgn/fonts/           # Global font cache
├── inter-400.woff
├── inter-700.woff
├── roboto-400.woff
└── ...
```

Templates reference by name:

```json
{
  "fonts": [
    { "family": "Inter", "weight": 400 }
  ]
}
```

**Pros:**
- Shared across templates
- Cached once
- Smaller templates

**Cons:**
- Requires setup
- Not portable
- Version conflicts

### Option 4: Config-Based (Current for colors)

dsgn.json defines project fonts:

```json
{
  "fonts": {
    "sans": {
      "family": "Inter",
      "weights": [400, 700],
      "source": "https://..."
    }
  }
}
```

**Pros:**
- Project-wide consistency
- Works with existing config system

**Cons:**
- Templates can't override
- Not self-contained

## Recommended Hybrid Approach

**Combination of Options 1 + 2:**

1. Templates can bundle fonts (Option 2)
2. Templates can specify URLs (Option 1)
3. Fall back to default font

```json
{
  "name": "banner-hero",
  "fonts": [
    {
      "name": "Inter",
      "weight": 400,
      "style": "normal",
      // Try bundled first
      "path": "fonts/inter-400.woff",
      // Fall back to URL
      "source": "https://cdn.jsdelivr.net/..."
    }
  ]
}
```

**Rendering logic:**
1. Check if `path` exists locally → use it
2. Otherwise, download from `source` → cache it
3. Otherwise, use default font

## Implementation Plan

### Phase 1: URL-based (Now)

```json
{
  "fonts": [
    {
      "name": "Inter",
      "weight": 400,
      "source": "https://cdn.jsdelivr.net/npm/@fontsource/inter@5/files/inter-latin-400-normal.woff"
    }
  ]
}
```

### Phase 2: Add Caching

```
dsgn/.cache/fonts/
└── inter-400-abc123.woff  # Hashed filename
```

### Phase 3: Support Bundled Fonts

```
dsgn/templates/banner-hero/
└── fonts/
    └── inter-400.woff
```

### Phase 4: Font Library

Common fonts available via simple names:

```json
{
  "fonts": ["Inter:400", "Inter:700"]
}
```

Maps to known CDN URLs internally.

## Font Sources

### Recommended CDNs

1. **jsDelivr + Fontsource**
   ```
   https://cdn.jsdelivr.net/npm/@fontsource/{font}/files/{font}-latin-{weight}-{style}.woff
   ```

2. **Google Fonts**
   ```
   https://fonts.googleapis.com/css2?family=Inter:wght@400;700
   ```

3. **Bunny Fonts** (Privacy-friendly)
   ```
   https://fonts.bunny.net/inter/files/inter-latin-400-normal.woff
   ```

## Example Template with Fonts

```tsx
// meta.json
{
  "name": "social-card",
  "size": { "width": 1200, "height": 630 },
  "fonts": [
    {
      "name": "Poppins",
      "weight": 700,
      "source": "https://cdn.jsdelivr.net/npm/@fontsource/poppins@5/files/poppins-latin-700-normal.woff"
    },
    {
      "name": "Poppins",
      "weight": 400,
      "source": "https://cdn.jsdelivr.net/npm/@fontsource/poppins@5/files/poppins-latin-400-normal.woff"
    }
  ]
}

// social-card.tsx
export default function SocialCard({ title, config }) {
  return (
    <div style={{ fontFamily: 'Poppins' }}>
      <h1 style={{ fontWeight: 700 }}>{title}</h1>
      <p style={{ fontWeight: 400 }}>Description</p>
    </div>
  );
}
```

## Next Steps

1. Update `meta.json` schema to include `fonts`
2. Update renderer to load fonts from template metadata
3. Implement font caching
4. Support bundled fonts
5. Create font library with common fonts

This makes templates truly portable and self-contained!
