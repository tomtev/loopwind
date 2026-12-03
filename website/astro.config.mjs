import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';
import galleryRedirects from './src/data/gallery-redirects.json' with { type: 'json' };

// https://astro.build/config
export default defineConfig({
  site: 'https://loopwind.dev',
  output: 'static',
  // Templates that moved category keep their old links working
  redirects: galleryRedirects,
  integrations: [mdx(), react()],
  vite: {
    plugins: [tailwindcss()],
  },
  markdown: {
    shikiConfig: {
      theme: 'github-dark-default',
    },
  },
});
