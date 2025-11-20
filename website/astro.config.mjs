import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import tailwindcss from '@tailwindcss/vite';
import cloudflare from '@astrojs/cloudflare';
import react from '@astrojs/react';

// https://astro.build/config
export default defineConfig({
  site: 'https://loopwind.dev',
  output: 'hybrid',
  adapter: cloudflare({
    platformProxy: {
      enabled: true,
    },
  }),
  integrations: [mdx(), react()],
  vite: {
    plugins: [tailwindcss()],
    ssr: {
      external: [
        'node:fs/promises',
        'node:fs',
        'node:path',
        'fs',
        'fs/promises',
        'path',
        'loopwind',
        '@resvg/resvg-js',
        '@resvg/resvg-js-darwin-arm64',
        '@resvg/resvg-js-darwin-x64',
        '@resvg/resvg-js-linux-arm64-gnu',
        '@resvg/resvg-js-linux-x64-gnu',
        '@resvg/resvg-js-win32-x64-msvc',
      ],
    },
    optimizeDeps: {
      exclude: ['loopwind', '@resvg/resvg-js'],
    },
  },
  markdown: {
    shikiConfig: {
      theme: 'github-dark',
    },
  },
});

