# Roadmap

## Phase 1: Core Image Generation ✅ (COMPLETE)

- [x] CLI with Commander.js
- [x] Template installer (registry-based)
- [x] Image rendering with Satori (PNG, SVG)
- [x] Template metadata and validation
- [x] dsgn.json config file for design tokens
- [x] Example template (banner-hero)

## Phase 2: Enhanced Rendering (NEXT)

### Satori + Tailwind Config Integration

Integrate actual Tailwind CSS config parsing using the approach from:
https://skyfall.dev/posts/satori-with-tailwind-config/

**Benefits:**
- Direct integration with existing `tailwind.config.js`
- No need to duplicate color/font definitions
- Support for custom Tailwind utilities
- Full design system compatibility

**Implementation:**
```typescript
import tailwindConfig from './tailwind.config.js';
import { tw } from 'satori-tailwind';

// Use Tailwind classes directly in templates
<div className={tw('bg-primary text-white p-8')}>
  {title}
</div>
```

**Tasks:**
- [ ] Add `tailwindcss` config parser
- [ ] Implement `tw()` utility for class conversion
- [ ] Support for custom theme extensions
- [ ] Auto-detect `tailwind.config.js` in project
- [ ] Fallback to `dsgn.json` if no Tailwind config found

### Font Loading

- [ ] Bundle common fonts (Inter, Roboto, etc.)
- [ ] Support for custom font loading
- [ ] Google Fonts integration
- [ ] Local font file support

### Additional Export Formats

- [ ] WEBP support
- [ ] JPEG support
- [ ] Optimized output (compression, quality settings)

## Phase 3: Video Rendering

### Remotion Integration

Use Remotion for video generation:
https://www.remotion.dev/docs/tailwind-v4/overview

**Benefits:**
- Professional video rendering from React
- Native Tailwind v4 support
- Timeline-based animations
- MP4/WebM export
- Audio support (future)

**Architecture:**
```typescript
// Templates work for both images (Satori) and video (Remotion)
export default function Template({ title, frame, progress }) {
  return (
    <div className="animate-fade-in">
      <h1 style={{ opacity: progress }}>{title}</h1>
    </div>
  );
}

// CLI detects capability from meta.video
dsgn render banner-hero --video --out banner.mp4
```

**Tasks:**
- [ ] Add Remotion as optional dependency
- [ ] Implement video renderer using Remotion
- [ ] FFmpeg integration for encoding
- [ ] Frame-based rendering
- [ ] Progress animations
- [ ] Audio track support
- [ ] Video export settings (fps, duration, codec)

### Video Features

- [ ] Transitions between scenes
- [ ] Text animations
- [ ] Image/logo animations
- [ ] Background music support
- [ ] Subtitle/caption support

## Phase 4: Developer Experience

### Preview Server

- [ ] Live preview with hot reload
- [ ] Props editor UI
- [ ] Timeline scrubber for video
- [ ] Export preview as image/video

### Template Marketplace

- [ ] Official template registry
- [ ] Community templates
- [ ] Template versioning
- [ ] Rating and reviews
- [ ] Search and filtering

### CLI Enhancements

- [ ] Interactive mode (prompts for props)
- [ ] Batch rendering
- [ ] Template scaffolding (`dsgn create my-template`)
- [ ] Config validation
- [ ] Better error messages

## Phase 5: AI & Automation

### AI Template Generation

- [ ] Generate templates from description
- [ ] AI-powered props suggestions
- [ ] Smart color palette generation
- [ ] Layout recommendations

### Integrations

- [ ] GitHub Actions for automated rendering
- [ ] Vercel/Netlify build plugins
- [ ] Next.js API route integration
- [ ] Webhook support for dynamic generation

### API

- [ ] Programmatic API
- [ ] REST endpoints (self-hosted)
- [ ] Cloud rendering service
- [ ] Template CDN

## Phase 6: Advanced Features

### Multi-page/Slides

- [ ] Slide deck generation
- [ ] Carousel support
- [ ] Story templates (Instagram/Facebook)

### Data Integration

- [ ] CSV/JSON data sources
- [ ] Database connections
- [ ] API data fetching
- [ ] Dynamic content templates

### Optimization

- [ ] Parallel rendering
- [ ] Caching layer
- [ ] Incremental rendering
- [ ] Edge rendering support

## Community & Ecosystem

- [ ] Documentation site
- [ ] Video tutorials
- [ ] Template contribution guide
- [ ] Discord/Slack community
- [ ] Blog with examples
- [ ] Showcase gallery

## Technical Debt & Maintenance

- [ ] Comprehensive test suite
- [ ] Performance benchmarks
- [ ] TypeScript strict mode
- [ ] Code coverage > 80%
- [ ] Automated releases
- [ ] Security audits

---

## Why This Approach?

### Image Rendering: Satori + Tailwind

**Satori** is perfect for images because:
- Lightweight and fast
- Zero dependencies on browser/headless chrome
- Perfect for OG images, social cards, thumbnails
- Works in edge environments (Vercel Edge, Cloudflare Workers)

Integrating with **Tailwind config** ensures:
- Consistency with existing design systems
- No duplicate token definitions
- Easy migration for existing projects

### Video Rendering: Remotion

**Remotion** is ideal for videos because:
- Built specifically for programmatic video generation
- React-based (same as templates)
- Professional output quality
- Timeline and composition support
- Native Tailwind support

### Best of Both Worlds

- Same template source code
- Different renderers based on output type
- `meta.capabilities` determines what's supported
- Automatic fallback for unsupported features

This creates a unified ecosystem where:
1. Templates are portable
2. Developers write once, render anywhere
3. Images are fast and lightweight
4. Videos are professional quality
5. AI agents can generate both formats

---

**Target Milestones:**

- **v0.2.0** - Tailwind config integration + Font loading
- **v0.3.0** - Video rendering with Remotion
- **v0.4.0** - Preview server + Template marketplace
- **v1.0.0** - Production-ready with full feature set
