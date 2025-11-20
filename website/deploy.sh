#!/bin/bash

# Cloudflare deployment script for loopwind docs
# Based on: https://developers.cloudflare.com/workers/framework-guides/web-apps/astro/

set -e

echo "🚀 Deploying loopwind docs to Cloudflare..."

# Build the Astro site
echo "📦 Building Astro site..."
npm run build

# Deploy to Cloudflare
echo "☁️  Deploying to Cloudflare..."
npx wrangler deploy

echo "✅ Deployment complete!"

