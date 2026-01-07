/**
 * Loopwind Video Render Container
 *
 * Node.js service for rendering videos using the full loopwind SDK.
 * Runs in a Cloudflare Container with access to h264-mp4-encoder.
 */

import { Hono } from 'hono';
import { render, type Template, type TemplateProps, type RenderResult } from 'loopwind';
import React from 'react';

const app = new Hono();

// Helper to convert render result to Response-compatible format
function toResponseBody(result: RenderResult): Buffer {
  if (Buffer.isBuffer(result)) {
    return result;
  }
  if (result instanceof Uint8Array) {
    return Buffer.from(result);
  }
  return Buffer.from(result as ArrayBuffer);
}

// Health check
app.get('/', (c) => {
  return c.json({
    service: 'loopwind-video-container',
    status: 'ok',
    capabilities: ['mp4', 'gif', 'png', 'svg'],
  });
});

// Video render endpoint
app.post('/render', async (c) => {
  const startTime = Date.now();

  try {
    const body = await c.req.json<{
      // Template as a function string (for dynamic templates)
      templateCode?: string;
      // Or pre-rendered HTML frames
      frames?: string[];
      // Props for template
      props?: Record<string, unknown>;
      // Render options
      width?: number;
      height?: number;
      format?: 'mp4' | 'gif' | 'png' | 'svg';
      fps?: number;
      duration?: number;
      quality?: number;
    }>();

    const {
      templateCode,
      frames,
      props = {},
      width = 1200,
      height = 630,
      format = 'mp4',
      fps = 30,
      duration = 3,
    } = body;

    // Option 1: Render from template code
    if (templateCode) {
      // Create a template function from the code
      // eslint-disable-next-line @typescript-eslint/no-implied-eval
      const templateFn = new Function('React', `return ${templateCode}`);
      const template = templateFn(React) as Template<TemplateProps>;

      const result = await render(template, {
        props: props as TemplateProps,
        width,
        height,
        format,
        fps,
        duration,
      });

      const renderTime = Date.now() - startTime;

      return new Response(toResponseBody(result) as unknown as BodyInit, {
        headers: {
          'Content-Type': getContentType(format),
          'X-Render-Time': String(renderTime),
        },
      });
    }

    // Option 2: Render from pre-generated HTML frames (simpler)
    if (frames && frames.length > 0) {
      // For frames-based rendering, we create a simple template
      const template: Template<{ frame?: { index: number } }> = ({ frame }) => {
        const frameIndex = frame?.index ?? 0;
        const html = frames[Math.min(frameIndex, frames.length - 1)];

        return React.createElement('div', {
          dangerouslySetInnerHTML: { __html: html },
          style: { width: '100%', height: '100%' },
        });
      };

      const result = await render(template, {
        props: {},
        width,
        height,
        format,
        fps,
        duration,
      });

      const renderTime = Date.now() - startTime;

      return new Response(toResponseBody(result) as unknown as BodyInit, {
        headers: {
          'Content-Type': getContentType(format),
          'X-Render-Time': String(renderTime),
        },
      });
    }

    return c.json({ error: 'Either templateCode or frames must be provided' }, 400);

  } catch (error) {
    console.error('Render error:', error);
    return c.json({
      error: 'Render failed',
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
    }, 500);
  }
});

// Simple render endpoint for testing
app.get('/render/test', async (c) => {
  const width = parseInt(c.req.query('width') || '400');
  const height = parseInt(c.req.query('height') || '300');
  const duration = parseFloat(c.req.query('duration') || '2');
  const fps = parseInt(c.req.query('fps') || '30');
  const format = (c.req.query('format') || 'mp4') as 'mp4' | 'gif';

  try {
    // Simple animated template for testing
    const template: Template<Record<string, never>> = ({ frame }) => {
      const progress = frame?.progress ?? 0;
      const hue = Math.floor(progress * 360);

      return React.createElement('div', {
        style: {
          display: 'flex',
          width: '100%',
          height: '100%',
          background: `hsl(${hue}, 70%, 50%)`,
          color: 'white',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'sans-serif',
          fontSize: '48px',
          fontWeight: 'bold',
        },
      }, `${Math.floor(progress * 100)}%`);
    };

    const startTime = Date.now();

    const result = await render(template, {
      props: {},
      width,
      height,
      format,
      fps,
      duration,
    });

    const renderTime = Date.now() - startTime;

    return new Response(toResponseBody(result) as unknown as BodyInit, {
      headers: {
        'Content-Type': getContentType(format),
        'X-Render-Time': String(renderTime),
        'Cache-Control': 'no-cache',
      },
    });

  } catch (error) {
    console.error('Test render error:', error);
    return c.json({
      error: 'Test render failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

function getContentType(format: string): string {
  switch (format) {
    case 'mp4': return 'video/mp4';
    case 'gif': return 'image/gif';
    case 'png': return 'image/png';
    case 'svg': return 'image/svg+xml';
    default: return 'application/octet-stream';
  }
}

// Start server
import { serve } from '@hono/node-server';

const port = parseInt(process.env.PORT || '8080');
console.log(`Loopwind video container starting on port ${port}`);

serve({
  fetch: app.fetch,
  port,
});

console.log(`Loopwind video container listening on port ${port}`);
