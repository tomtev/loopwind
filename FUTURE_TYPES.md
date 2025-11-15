# Future Template Types

The dsgn CLI is designed to be extensible beyond images and videos. This document outlines the planned architecture for supporting **presentations** and **websites**.

## Current Status

✅ **Implemented:** `image`, `video` (types supported)
⏳ **Future:** `presentation`, `website` (metadata ready, rendering pending)

## Architecture Overview

All template types use the same foundation:
- **React Components** for templates
- **Tailwind CSS** for styling
- **dsgn.json** for design tokens
- **Registry System** for distribution

Only the **rendering pipeline** changes based on type.

---

## 🖼️ Image Templates (Implemented)

**Render Pipeline:** `React → Satori → SVG → PNG`

```tsx
export const meta = {
  type: "image",
  size: { width: 1600, height: 900 },
  props: { title: "string" }
};

export default function({ title, config, tw }) {
  return (
    <div style={tw('w-full h-full flex items-center justify-center bg-primary')}>
      <h1 style={tw('text-6xl font-bold')}>{title}</h1>
    </div>
  );
}
```

**Use Cases:** OG images, social media posts, banners

---

## 🎬 Video Templates (Type Supported, Rendering Pending)

**Render Pipeline:** `React → Remotion → MP4/WebM`

```tsx
export const meta = {
  type: "video",
  size: { width: 1920, height: 1080 },
  video: {
    fps: 30,
    duration: 3
  },
  props: { title: "string" }
};

export default function({ title, frame, progress, config, tw }) {
  const opacity = Math.min(1, progress * 2);

  return (
    <div style={tw('w-full h-full flex items-center justify-center')}>
      <h1 style={{ ...tw('text-8xl font-bold'), opacity }}>
        {title}
      </h1>
    </div>
  );
}
```

**Use Cases:** Animated social media content, video ads, transitions

**Implementation Plan:**
- Use [Remotion](https://www.remotion.dev/) for video rendering
- Support Tailwind via [@remotion/tailwind](https://www.remotion.dev/docs/tailwind)
- Output to MP4, WebM, or GIF

---

## 📊 Presentation Templates (Future)

**Render Pipeline:** `React → react-pdf → PDF` (multi-page)

```tsx
export const meta = {
  type: "presentation",
  size: { width: 1920, height: 1080 },
  presentation: {
    slides: [
      { name: "intro" },
      { name: "content" },
      { name: "conclusion" }
    ],
    transition: "fade"
  },
  props: {
    title: "string",
    sections: "array<string>"
  }
};

// Export multiple slide components
export function IntroSlide({ title, config, tw }) {
  return (
    <div style={tw('w-full h-full flex flex-col justify-center items-center bg-primary text-white')}>
      <h1 style={tw('text-9xl font-bold')}>{title}</h1>
    </div>
  );
}

export function ContentSlide({ section, config, tw }) {
  return (
    <div style={tw('w-full h-full p-20')}>
      <h2 style={tw('text-7xl font-bold mb-10')}>{section}</h2>
      <ul style={tw('text-4xl space-y-4')}>
        <li>Point 1</li>
        <li>Point 2</li>
      </ul>
    </div>
  );
}

export function ConclusionSlide({ config, tw }) {
  return (
    <div style={tw('w-full h-full flex items-center justify-center')}>
      <h1 style={tw('text-8xl font-bold')}>Thank You!</h1>
    </div>
  );
}

// Map slides to components
export const slides = {
  intro: IntroSlide,
  content: ContentSlide,
  conclusion: ConclusionSlide
};
```

**Use Cases:** Pitch decks, reports, documentation, slideshows

**Implementation Plan:**
1. Use [@react-pdf/renderer](https://react-pdf.org/) for PDF generation
2. Extend Tailwind support with custom style mapping
3. Support slide-specific props
4. Output multi-page PDFs

**CLI Usage:**
```bash
dsgn render pitch-deck \
  --props '{"title":"My Startup","sections":["Problem","Solution","Market"]}' \
  --out pitch.pdf
```

**Metadata Validation:**
- Requires `presentation.slides` array
- Each slide must map to an exported component
- Slide-specific sizes optional (defaults to meta.size)

---

## 🌐 Website Templates (Future)

**Render Pipeline:** `React → ReactDOMServer → HTML/CSS` (multi-page)

```tsx
export const meta = {
  type: "website",
  size: { width: 1440, height: 900 }, // Viewport hint
  website: {
    pages: [
      { route: "/", component: "Home" },
      { route: "/about", component: "About" },
      { route: "/contact", component: "Contact" }
    ],
    output: "static" // or "spa" for single-page app
  },
  props: {
    siteName: "string",
    tagline: "string"
  }
};

// Export page components
export function HomePage({ siteName, tagline, config, tw }) {
  return (
    <div style={tw('min-h-screen bg-background')}>
      <header style={tw('p-8 bg-primary text-white')}>
        <h1 style={tw('text-4xl font-bold')}>{siteName}</h1>
      </header>
      <main style={tw('container mx-auto p-20')}>
        <h2 style={tw('text-6xl font-bold mb-6')}>{tagline}</h2>
        <a href="/about" style={tw('text-primary underline')}>Learn More</a>
      </main>
    </div>
  );
}

export function AboutPage({ siteName, config, tw }) {
  return (
    <div style={tw('min-h-screen bg-background')}>
      <header style={tw('p-8 bg-primary text-white')}>
        <h1 style={tw('text-4xl font-bold')}>{siteName}</h1>
      </header>
      <main style={tw('container mx-auto p-20')}>
        <h2 style={tw('text-6xl font-bold mb-6')}>About Us</h2>
        <p style={tw('text-xl')}>We build amazing things.</p>
      </main>
    </div>
  );
}

// Map routes to components
export const pages = {
  Home: HomePage,
  About: AboutPage,
  Contact: ContactPage
};
```

**Use Cases:** Landing pages, documentation sites, portfolios, marketing pages

**Implementation Plan:**
1. Use `ReactDOMServer.renderToString()` for HTML generation
2. Extract and inline Tailwind CSS
3. Support multi-page static exports
4. Generate SPA with routing (optional)

**CLI Usage:**
```bash
dsgn render landing-site \
  --props '{"siteName":"Acme Inc","tagline":"Building the Future"}' \
  --out ./dist

# Outputs:
# ./dist/index.html
# ./dist/about.html
# ./dist/contact.html
# ./dist/styles.css
```

**Metadata Validation:**
- Requires `website.pages` array
- Each page must map to an exported component
- `output` can be "static" (multi-file) or "spa" (single HTML + router)

---

## Implementation Checklist

### Phase 1: Video (Next)
- [ ] Integrate Remotion
- [ ] Add Tailwind support for Remotion
- [ ] Implement frame-based rendering
- [ ] Support MP4, WebM, GIF outputs
- [ ] Add `--video` flag and fps/duration options

### Phase 2: Presentations
- [ ] Integrate @react-pdf/renderer
- [ ] Map Tailwind classes to PDF styles
- [ ] Support multi-slide rendering
- [ ] Add slide transitions
- [ ] Output multi-page PDFs

### Phase 3: Websites
- [ ] Implement ReactDOMServer rendering
- [ ] Extract and bundle Tailwind CSS
- [ ] Support multi-page generation
- [ ] Add SPA mode with routing
- [ ] Generate static HTML/CSS output

---

## Technical Challenges

### Tailwind Compatibility
- **Satori (Images):** ✅ Custom `tw()` function works
- **Remotion (Videos):** ✅ [@remotion/tailwind](https://www.remotion.dev/docs/tailwind) available
- **react-pdf (Presentations):** ⚠️ Requires custom mapping (PDF has limited CSS)
- **HTML (Websites):** ✅ Native Tailwind support

### Output Formats
- **Images:** PNG, SVG, WebP
- **Videos:** MP4, WebM, GIF
- **Presentations:** PDF (multi-page)
- **Websites:** HTML/CSS (static or SPA)

### Performance
- **Images:** Fast (Satori is optimized)
- **Videos:** Slow (frame-by-frame rendering)
- **Presentations:** Medium (PDF generation)
- **Websites:** Fast (server-side rendering)

---

## Migration Path

Templates can be upgraded incrementally:

1. **Add type field:** `type: "image"` (optional, defaults to image)
2. **Use Tailwind:** Migrate to `tw()` function
3. **Test locally:** `dsgn validate my-template`
4. **Publish:** Registry-based distribution

Future types (presentations, websites) will work with existing templates that already use React + Tailwind!

---

## Summary

| Type | Status | Pipeline | Output | Use Case |
|------|--------|----------|--------|----------|
| **image** | ✅ Ready | React → Satori → PNG | Single image | OG images, social posts |
| **video** | ⏳ Planned | React → Remotion → MP4 | Video file | Animated content, ads |
| **presentation** | ⏳ Planned | React → react-pdf → PDF | Multi-page PDF | Pitch decks, reports |
| **website** | ⏳ Planned | React → HTML/CSS | Static site | Landing pages, docs |

**All types:**
- Use React components
- Support Tailwind CSS
- Use dsgn.json design tokens
- Distributed via registry
