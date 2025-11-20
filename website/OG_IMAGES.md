# Dynamic OG Image Generation with loopwind SDK

This website generates Open Graph images dynamically for each documentation page using the **loopwind SDK**.

## How It Works

1. **API Route**: `/src/pages/api/og/[...slug].ts`
   - Uses `loopwind/sdk` to define and render OG image templates
   - Generates 1200x630 PNG images on-the-fly
   - Pre-renders images at build time for all known pages
   - Falls back to runtime generation for unknown pages

2. **Base Layout**: `/src/layouts/BaseLayout.astro`
   - Automatically generates OG image URL from page slug
   - Format: `/api/og/{page-slug}`
   - Falls back to static image if custom image is provided

3. **Docs Layout**: `/src/layouts/DocsLayout.astro`
   - Same dynamic OG image generation
   - Integrated with all MDX documentation pages

## OG Image Template

The template uses:
- **loopwind SDK** with `defineTemplate()` and `renderImage()`
- **shadcn/ui dark theme** colors
- **Responsive design** with title, description, logo, and branding
- **Static rendering** at build time for performance

## Page Metadata

Page metadata is defined in the API route at `/src/pages/api/og/[...slug].ts`:

```typescript
const pageMetadata: Record<string, { title: string; description: string }> = {
  'index': {
    title: 'Getting Started',
    description: 'CLI-based Image & Video Generator',
  },
  'sdk': {
    title: 'SDK',
    description: 'Use loopwind programmatically',
  },
  // ... more pages
};
```

## Adding a New Page

When you add a new MDX page, add its metadata to the `pageMetadata` object:

```typescript
'your-new-page': {
  title: 'Your Page Title',
  description: 'Your page description for OG image',
},
```

The OG image will be automatically generated and available at:
- Build time: `/api/og/your-new-page` (pre-rendered)
- Runtime: Generated on first request if not pre-rendered

## Testing OG Images

**Local development:**
```bash
npm run dev
# Visit: http://localhost:4321/api/og/sdk
```

**Check OG tags:**
```bash
curl -I http://localhost:4321/api/og/sdk
# Should return: Content-Type: image/png
```

**View in browser:**
Open any page and check the `<meta property="og:image">` tag in the HTML source.

## Benefits

✅ **Zero static assets** - No need to generate and commit OG images  
✅ **Auto-updates** - OG images update when content changes  
✅ **Consistent design** - All pages use the same template  
✅ **Fast** - Pre-rendered at build time for production  
✅ **SEO-friendly** - Proper OG tags for social sharing  
✅ **Type-safe** - Full TypeScript support with loopwind SDK

## Performance

- **Build time**: ~50-100ms per image
- **Runtime**: Cached with `immutable` headers
- **Size**: ~50-80KB per PNG
- **Format**: 1200x630 PNG (standard OG size)

## Example Usage

Every MDX page automatically gets an OG image:

```astro
---
layout: ../layouts/DocsLayout.astro
title: My Page Title
description: My page description
---

# My Page

Content here...
```

This automatically generates:
- OG image at `/api/og/my-page`
- Meta tags: `<meta property="og:image" content="https://loopwind.dev/api/og/my-page" />`
- Pre-rendered at build time for Cloudflare deployment

## Customization

To customize the OG image template, edit `/src/pages/api/og/[...slug].ts`:

```typescript
const ogTemplate = defineTemplate({
  name: 'loopwind-og',
  size: { width: 1200, height: 630 },
  config: {
    colors: {
      // Your custom colors
    },
  },
  render: ({ tw, title, description }) => (
    // Your custom JSX
  ),
});
```

## Related Documentation

- [loopwind SDK](/sdk) - Using loopwind programmatically
- [Styling](/styling) - Tailwind CSS styling guide
- [Config](/config) - loopwind.json configuration


