import type { APIRoute } from 'astro';
import { defineTemplate, renderImage } from 'loopwind/sdk';
import * as ogImageModule from '@templates/og-image';

// Define template from file with custom config
const ogTemplate = defineTemplate(ogImageModule, {
  config: {
    colors: {
      background: '#0a0a0a',
      foreground: '#fafafa',
      muted: '#27272a',
      'muted-foreground': '#a1a1aa',
      accent: '#6366f1',
      border: '#27272a',
      brand: '#6366f1',
    },
    fonts: {
      sans: ['Inter', 'system-ui', 'sans-serif'],
    },
  },
});

// Page metadata mapping
const pageMetadata: Record<string, { title: string; description: string }> = {
  'index': {
    title: 'Getting Started',
    description: 'CLI-based Image & Video Generator for developers and AI Agents',
  },
  'getting-started': {
    title: 'Getting Started',
    description: 'Install and set up loopwind in minutes',
  },
  'templates': {
    title: 'Templates',
    description: 'Create and manage React templates for images and videos',
  },
  'images': {
    title: 'Image Rendering',
    description: 'Generate beautiful images from React components with Satori',
  },
  'video': {
    title: 'Video Rendering',
    description: 'Create animated videos programmatically using React',
  },
  'animation': {
    title: 'Animation',
    description: 'Tailwind-style animation classes for video templates',
  },
  'helpers': {
    title: 'Helpers',
    description: 'QR codes, template composition, and built-in utilities',
  },
  'styling': {
    title: 'Styling',
    description: 'Style templates with Tailwind CSS and shadcn/ui design tokens',
  },
  'fonts': {
    title: 'Fonts',
    description: 'Using custom fonts in templates',
  },
  'config': {
    title: 'loopwind.json',
    description: 'Configuration reference for loopwind.json',
  },
  'sdk': {
    title: 'SDK',
    description: 'Use loopwind programmatically in Next.js and serverless functions',
  },
  'agents': {
    title: 'AI Agents',
    description: 'Using loopwind with AI agents like Cursor and Claude',
  },
  'preview': {
    title: 'Preview Mode',
    description: 'Interactive preview with hot reload for rapid development',
  },
};

export const GET: APIRoute = async ({ params }) => {
  const slug = params.slug || 'index';
  
  // Get metadata for the page
  const metadata = pageMetadata[slug] || {
    title: 'loopwind',
    description: 'Generate images & videos from React + Tailwind',
  };

  try {
    // Render OG image using loopwind SDK
    const pngBuffer = await renderImage(ogTemplate, {
      title: metadata.title,
      description: metadata.description,
    });

    // Convert Buffer to Uint8Array for Astro Response
    const pngArray = new Uint8Array(pngBuffer);

    return new Response(pngArray, {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch (error) {
    console.error('OG image generation failed:', error);
    return new Response('Failed to generate image', { status: 500 });
  }
};

// Pre-render OG images for all known pages at build time
export function getStaticPaths() {
  return Object.keys(pageMetadata).map((slug) => ({
    params: { slug },
  }));
}
