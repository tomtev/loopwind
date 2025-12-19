# Loopwind Cloudflare Workers Test

This project tests the loopwind SDK in a Cloudflare Workers environment.

## Quick Start

```bash
# Install dependencies
npm install

# Test locally with Node.js (recommended)
node test-sdk.mjs

# Deploy to Cloudflare production
npm run deploy
```

## Local Development Limitations

**Note:** Local development with `wrangler dev` has WASM limitations that prevent full functionality. This is a known limitation of the local workerd runtime.

For local testing, use:
1. **Node.js test script:** `node test-sdk.mjs` (works fully)
2. **SVG format only:** `http://localhost:8787/?format=svg&title=Hello` (in wrangler dev)

## Production

When deployed to Cloudflare production, all features work:
- SVG rendering
- PNG rendering (with WASM)

## API

### GET /

Generate an image with query parameters:
- `title` - Main title text (default: "Hello from Loopwind!")
- `subtitle` - Subtitle text (default: "Running in Cloudflare Workers")
- `format` - Output format: `svg` or `png` (default: `svg`)

### GET /health

Health check endpoint returning JSON status.

## Example Usage

```bash
# Generate SVG
curl "https://your-worker.workers.dev/?title=Hello&format=svg" > image.svg

# Generate PNG
curl "https://your-worker.workers.dev/?title=Hello&format=png" > image.png
```

## Project Structure

```
test-cloudflare-worker/
├── src/
│   └── index.ts      # Worker entry point
├── test-sdk.mjs      # Node.js test script
├── wrangler.toml     # Wrangler configuration
└── README.md
```
