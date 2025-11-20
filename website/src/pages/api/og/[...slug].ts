import type { APIRoute } from 'astro';
import { defineTemplate, renderImage } from 'loopwind/sdk';

// Define OG image template using loopwind SDK
const ogTemplate = defineTemplate({
  name: 'loopwind-og',
  size: { width: 1200, height: 630 },
  config: {
    colors: {
      background: '#0a0a0a',
      foreground: '#fafafa',
      muted: '#27272a',
      'muted-foreground': '#a1a1aa',
      accent: '#6366f1',
      border: '#27272a',
    },
    fonts: {
      sans: ['Inter', 'system-ui', 'sans-serif'],
    },
  },
  render: ({ tw, title, description }) => (
    <div style={tw('flex flex-col w-full h-full bg-background p-16 justify-between')}>
      {/* Header with logo */}
      <div style={tw('flex items-center gap-3')}>
        <div style={tw('w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center')}>
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2L2 7V17L12 22L22 17V7L12 2Z" fill="white" opacity="0.9"/>
            <circle cx="12" cy="12" r="4" fill="#0a0a0a"/>
          </svg>
        </div>
        <span style={tw('text-muted-foreground text-2xl font-semibold')}>loopwind</span>
      </div>

      {/* Title and description */}
      <div style={tw('flex flex-col gap-4')}>
        <h1 style={tw('text-6xl font-bold text-foreground leading-tight')}>
          {title}
        </h1>
        {description && (
          <p style={tw('text-2xl text-muted-foreground leading-relaxed')}>
            {description}
          </p>
        )}
      </div>

      {/* Footer */}
      <div style={tw('flex items-center justify-between')}>
        <div style={tw('text-muted-foreground text-xl')}>
          Generate images & videos from React + Tailwind
        </div>
        <div style={tw('flex items-center gap-2')}>
          <div style={tw('w-2 h-2 rounded-full bg-accent')} />
          <span style={tw('text-muted-foreground text-lg')}>loopwind.dev</span>
        </div>
      </div>
    </div>
  ),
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
    const png = await renderImage(ogTemplate, {
      title: metadata.title,
      description: metadata.description,
    });

    return new Response(png, {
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

