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
      // Only external Node.js built-ins that aren't used in workers paths
      external: [
        'node:fs/promises',
        'node:fs',
        'node:path',
        'node:os',
        'fs',
        'fs/promises',
        'path',
        'os',
      ],
    },
    optimizeDeps: {
      exclude: ['@resvg/resvg-wasm'],
    },
  },
  markdown: {
    shikiConfig: {
      theme: 'github-dark',
    },
  },
});
