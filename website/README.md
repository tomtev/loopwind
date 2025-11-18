# loopwind Documentation Website

This is the documentation website for loopwind, built with [Astro](https://astro.build/) and styled with [Tailwind CSS 4](https://tailwindcss.com/) using shadcn/ui design tokens.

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

## Generating Demo Videos

The site includes live video examples. To generate the demo video:

```bash
# In the main loopwind directory
loopwind render video-intro '{"title":"loopwind","subtitle":"Generate videos with React + Tailwind"}' --out website/public/demo-intro.mp4
```

Or create a template file and render it:

```bash
cd website
loopwind init
loopwind add video-intro  # or create a custom template
loopwind render video-intro '{"title":"loopwind","subtitle":"Generate videos with React + Tailwind"}' --out public/demo-intro.mp4
```

The `CodeVideoDemo` component expects videos in `/public/demo-intro.mp4`.

## Deployment

### Netlify

This site is configured to deploy on Netlify. The `netlify.toml` file in the root directory handles the configuration.

**Netlify Settings:**
- Base directory: `website`
- Build command: `npm run build`
- Publish directory: `dist`

Just connect your GitHub repo to Netlify and it will automatically deploy!

### Other Platforms

You can also deploy to:
- **Vercel**: Connect repo, set build settings
- **Cloudflare Pages**: Same as above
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
│   │   └── CodeVideoDemo.astro   # Code + video side-by-side
│   ├── layouts/
│   │   ├── BaseLayout.astro      # Base HTML with meta tags
│   │   └── DocsLayout.astro      # Docs with sidebar
│   ├── pages/
│   │   ├── index.mdx             # Getting Started
│   │   ├── templates.mdx         # Installing Templates
│   │   ├── images.mdx            # Image Rendering
│   │   ├── video.mdx             # Video Rendering
│   │   ├── animation.mdx         # Animation Classes
│   │   ├── helpers.mdx           # QR & Composition
│   │   ├── styling.mdx           # Tailwind & shadcn/ui
│   │   ├── fonts.mdx             # Font Handling
│   │   ├── agents.mdx            # AI Agents & Cursor
│   │   ├── sdk.mdx               # Programmatic SDK
│   │   └── llm.txt.ts            # Combined docs endpoint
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
