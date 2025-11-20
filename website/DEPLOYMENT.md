# Deployment Guide

This documentation website is configured for deployment on **Cloudflare Pages/Workers** with hybrid rendering.

## Quick Deploy

```bash
cd website

# Install dependencies
npm install

# Build and deploy
npm run deploy
```

## What's Included

### 1. Dynamic OG Image Generation

Every documentation page automatically generates its own Open Graph image using **loopwind SDK**.

- **API Route**: `/api/og/[...slug].tsx`
- **Format**: 1200x630 PNG
- **Generation**: Pre-rendered at build time for known pages, generated on-demand for others
- **Caching**: Immutable cache headers for optimal performance

**Example URLs:**
- `/api/og/sdk` → SDK page OG image
- `/api/og/config` → Config page OG image
- `/api/og/getting-started` → Getting Started OG image

### 2. Cloudflare Workers Adapter

- **File**: `astro.config.mjs`
- **Adapter**: `@astrojs/cloudflare`
- **Output**: Hybrid (SSG + SSR)
- **Platform**: Cloudflare Workers with Assets

### 3. Build Configuration

The Vite config externalizes Node.js built-ins for Cloudflare compatibility:

```javascript
vite: {
  ssr: {
    external: ['node:fs', 'fs', 'path', etc.],
    noExternal: ['loopwind'], // Bundle loopwind SDK
  },
}
```

## Deployment Steps

### First Time Setup

1. **Install Wrangler CLI** (if not already installed):
   ```bash
   npm install -g wrangler
   ```

2. **Login to Cloudflare**:
   ```bash
   npx wrangler login
   ```

3. **Build and Deploy**:
   ```bash
   npm run deploy
   ```

### Subsequent Deployments

Just run:

```bash
npm run deploy
```

Or separately:

```bash
npm run build
npm run cf:deploy
```

## Environment

- **Node.js**: 18+ recommended
- **Package Manager**: npm
- **Platform**: Cloudflare Workers + Assets
- **Build Time**: ~2-3 seconds

## Performance

- **Build**: ~2.7s
- **OG Images**: Generated at build time (< 100ms each)
- **Caching**: Immutable cache headers for all OG images
- **CDN**: Cloudflare's global network

## Verify Deployment

After deployment, test:

1. **Home page**: `https://your-domain.com`
2. **OG image**: `https://your-domain.com/api/og/sdk`
3. **API routes**: All `/api/*` routes should work

## Troubleshooting

### Build Fails

- Check Node.js version (18+)
- Run `npm install` to ensure dependencies are up to date
- Check `npm run build` output for errors

### OG Images Not Generating

- Verify loopwind is installed: `npm list loopwind`
- Check `/api/og/[...slug].tsx` is present
- Test locally: `npm run dev` then visit `http://localhost:4321/api/og/sdk`

### Cloudflare Deploy Fails

- Ensure you're logged in: `npx wrangler whoami`
- Check `wrangler.toml` configuration (should not exist for Pages)
- Verify Cloudflare account has Pages enabled

## Local Development

```bash
npm run dev
# Visit: http://localhost:4321
# Test OG: http://localhost:4321/api/og/sdk
```

## Documentation

- [loopwind SDK Docs](/sdk)
- [OG Images Setup](./OG_IMAGES.md)
- [Cloudflare Astro Guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/astro/)


