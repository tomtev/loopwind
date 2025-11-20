# loopwind Documentation Website

This is the documentation website for loopwind, built with [Astro](https://astro.build/) and styled with [Tailwind CSS 4](https://tailwindcss.com/) using shadcn/ui design tokens.

## Features

- **Dynamic OG Images**: Each page generates its own Open Graph image on-the-fly using the loopwind SDK
- **Dark Theme**: Beautiful dark mode optimized for readability
- **Responsive Design**: Works perfectly on desktop, tablet, and mobile
- **AI-Friendly**: Copy raw markdown for LLM context

## Development

Install dependencies:

```bash
cd website
npm install
```

Start the dev server:

```bash
npm run dev
```

Open http://localhost:4321

## Build

Build for production:

```bash
npm run build
```

Preview the build:

```bash
npm run preview
```

## Dynamic OG Images

Each documentation page automatically gets a custom OG image generated using the loopwind SDK. The images are:

- Generated at build time (pre-rendered)
- Cached indefinitely
- Customized per page with title and description

The OG image API route is at `src/pages/api/og/[...slug].ts`.

## Deployment

### Netlify (Current)

This site is configured to deploy on Netlify. The `netlify.toml` file in the root directory handles the configuration.

**Netlify Settings:**
- Base directory: `website`
- Build command: `npm run build`
- Publish directory: `dist`

Just connect your GitHub repo to Netlify and it will automatically deploy!

### Other Platforms

You can also deploy to:
- **Vercel**: Connect repo, set build settings
- **Cloudflare Pages**: Install `@astrojs/cloudflare` adapter
- **GitHub Pages**: May need additional configuration

## Adding Documentation

Documentation pages are in `src/pages/` as `.mdx` files. They use the `DocsLayout` for consistent styling and navigation.

To add a new page:

1. Create `src/pages/your-page.mdx`
2. Add frontmatter:
```yaml
---
layout: ../layouts/DocsLayout.astro
title: Your Page Title
description: Page description
---
```
3. Add to navigation in `src/layouts/DocsLayout.astro`
4. Add metadata to `src/pages/api/og/[...slug].ts` for OG images

## Styling

The site uses **Tailwind CSS 4** with shadcn/ui-inspired design tokens defined in `src/styles/global.css`:

- Dark theme optimized for readability
- Semantic color names (`background`, `foreground`, `muted`, `accent`, etc.)
- Consistent spacing and typography
- Custom brand gradient for the logo

All styles use Tailwind utility classes and the `@theme` directive for design tokens.

## Structure

```
website/
├── src/
│   ├── components/
│   │   ├── Hero.astro            # Home page hero
│   │   ├── Logo.astro            # loopwind logo
│   │   └── CodeVideoDemo.astro   # Code + video side-by-side
│   ├── layouts/
│   │   ├── BaseLayout.astro      # Base HTML with meta tags
│   │   └── DocsLayout.astro      # Docs with sidebar
│   ├── pages/
│   │   ├── index.mdx             # Getting Started
│   │   ├── getting-started.mdx   # Installation guide
│   │   ├── templates.mdx         # Installing Templates
│   │   ├── images.mdx            # Image Rendering
│   │   ├── video.mdx             # Video Rendering
│   │   ├── animation.mdx         # Animation Classes
│   │   ├── helpers.mdx           # QR & Composition
│   │   ├── styling.mdx           # Tailwind & shadcn/ui
│   │   ├── fonts.mdx             # Font Handling
│   │   ├── config.mdx            # loopwind.json reference
│   │   ├── agents.mdx            # AI Agents & Cursor
│   │   ├── sdk.mdx               # Programmatic SDK
│   │   ├── preview.mdx           # Preview Mode
│   │   ├── llm.txt.ts            # Combined docs endpoint
│   │   └── api/
│   │       ├── og/[...slug].ts   # Dynamic OG image generation
│   │       └── raw-markdown/[...path].ts  # Raw markdown API
│   └── styles/
│       └── global.css            # Tailwind 4 + design tokens
├── public/
│   ├── favicon.svg
│   ├── demo-intro.mp4            # Generated demo video
│   └── robots.txt
├── scripts/
│   └── generate-demo-video.mjs   # Script to generate demo
├── astro.config.mjs               # Includes @tailwindcss/vite
├── package.json
└── tsconfig.json
```

## Technologies

- **[Astro](https://astro.build/)** - Static site generator
- **[Tailwind CSS 4](https://tailwindcss.com/)** - Utility-first CSS
- **[MDX](https://mdxjs.com/)** - Markdown with JSX
- **[loopwind SDK](https://loopwind.dev/sdk)** - Dynamic OG image generation
- **[shadcn/ui](https://ui.shadcn.com/)** - Design system tokens

## Performance

- Fast page loads with Astro's static generation
- Pre-rendered OG images for instant social previews
- Optimized fonts and assets
- Minimal JavaScript bundle
