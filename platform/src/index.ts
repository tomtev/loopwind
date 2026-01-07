/**
 * Loopwind Platform API
 * Cloudflare Workers entry point
 */

import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import type { Env } from './types/env.js';

// Export container class for Cloudflare
export { VideoContainer } from './container.js';

import { authRoutes } from './routes/auth.js';
import { organizationRoutes } from './routes/organizations.js';
import { templateRoutes } from './routes/templates.js';
import { renderRoutes } from './routes/render.js';
import { keyRoutes } from './routes/keys.js';

// Create app with environment bindings
const app = new Hono<{ Bindings: Env }>();

// Middleware
app.use('*', logger());
app.use(
  '*',
  cors({
    origin: (origin) => {
      // Allow requests from loopwind.dev and localhost
      if (!origin) return '*';
      if (origin.endsWith('.loopwind.dev')) return origin;
      if (origin.includes('localhost')) return origin;
      return null;
    },
    credentials: true,
  })
);

// Health check
app.get('/', (c) => {
  return c.json({
    name: 'Loopwind Platform API',
    version: '0.1.0',
    status: 'ok',
  });
});

// Test Workers capabilities for video
app.get('/test/capabilities', (c) => {
  return c.json({
    OffscreenCanvas: typeof OffscreenCanvas !== 'undefined',
    createImageBitmap: typeof createImageBitmap !== 'undefined',
    WebAssembly: typeof WebAssembly !== 'undefined',
  });
});

// Benchmark GIF frame generation
app.get('/test/gif-benchmark', async (c) => {
  const { ImageResponse } = await import('workers-og');
  const { GIFEncoder, quantize, applyPalette } = await import('gifenc');
  const { decode: decodePng } = await import('fast-png');

  const frameCount = parseInt(c.req.query('frames') || '10');
  const width = parseInt(c.req.query('width') || '400');
  const height = parseInt(c.req.query('height') || '300');

  const timings: { frame: number; render: number; decode: number; quantize: number; total: number }[] = [];
  const startTotal = Date.now();

  try {
    const gif = GIFEncoder();

    for (let i = 0; i < frameCount; i++) {
      const frameStart = Date.now();

      // Render PNG
      const html = `<div style="display: flex; width: 100%; height: 100%; background: hsl(${(i * 30) % 360}, 70%, 50%); color: white; align-items: center; justify-content: center; font-family: sans-serif; font-size: 48px;">Frame ${i + 1}</div>`;
      const response = new ImageResponse(html, { width, height });
      const pngBuffer = await response.arrayBuffer();
      const renderTime = Date.now() - frameStart;

      // Decode PNG
      const decodeStart = Date.now();
      const decoded = decodePng(new Uint8Array(pngBuffer));
      const rgba = decoded.channels === 4
        ? new Uint8Array(decoded.data)
        : (() => {
            const r = new Uint8Array(decoded.width * decoded.height * 4);
            for (let j = 0, k = 0; j < decoded.data.length; j += 3, k += 4) {
              r[k] = decoded.data[j]; r[k+1] = decoded.data[j+1]; r[k+2] = decoded.data[j+2]; r[k+3] = 255;
            }
            return r;
          })();
      const decodeTime = Date.now() - decodeStart;

      // Quantize
      const quantizeStart = Date.now();
      const palette = quantize(rgba, 256, { format: 'rgb565' });
      const indexed = applyPalette(rgba, palette, 'rgb565');
      gif.writeFrame(indexed, width, height, { palette, delay: 17 }); // ~60fps
      const quantizeTime = Date.now() - quantizeStart;

      timings.push({
        frame: i + 1,
        render: renderTime,
        decode: decodeTime,
        quantize: quantizeTime,
        total: Date.now() - frameStart,
      });
    }

    gif.finish();
    const totalTime = Date.now() - startTotal;
    const avgPerFrame = totalTime / frameCount;

    return c.json({
      summary: {
        frames: frameCount,
        dimensions: `${width}x${height}`,
        totalTimeMs: totalTime,
        avgPerFrameMs: Math.round(avgPerFrame),
        estimatedFor180Frames: `${Math.round(avgPerFrame * 180 / 1000)}s`,
        gifSizeBytes: gif.bytes().length,
      },
      timings,
    });
  } catch (error) {
    return c.json({
      error: 'Benchmark failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

// Test GIF generation (experimental)
app.get('/test/gif', async (c) => {
  const { ImageResponse } = await import('workers-og');
  const { GIFEncoder, quantize, applyPalette } = await import('gifenc');
  const { decode: decodePng } = await import('fast-png');

  try {
    const width = 200;
    const height = 100;
    const gif = GIFEncoder();

    // Generate 3 simple frames
    const colors = ['#3b82f6', '#8b5cf6', '#ec4899'];
    for (let i = 0; i < colors.length; i++) {
      const html = `<div style="display: flex; width: 100%; height: 100%; background: ${colors[i]}; color: white; align-items: center; justify-content: center; font-family: sans-serif; font-size: 24px;">Frame ${i + 1}</div>`;

      // Render to PNG
      const response = new ImageResponse(html, { width, height });
      const pngBuffer = await response.arrayBuffer();

      // Decode PNG to RGBA
      const decoded = decodePng(new Uint8Array(pngBuffer));
      let rgba: Uint8Array;
      if (decoded.channels === 4) {
        rgba = new Uint8Array(decoded.data);
      } else {
        // Handle RGB
        rgba = new Uint8Array(decoded.width * decoded.height * 4);
        for (let j = 0, k = 0; j < decoded.data.length; j += 3, k += 4) {
          rgba[k] = decoded.data[j];
          rgba[k + 1] = decoded.data[j + 1];
          rgba[k + 2] = decoded.data[j + 2];
          rgba[k + 3] = 255;
        }
      }

      // Quantize and add frame
      const palette = quantize(rgba, 256, { format: 'rgb565' });
      const indexed = applyPalette(rgba, palette, 'rgb565');

      gif.writeFrame(indexed, width, height, {
        palette,
        delay: 500,
      });
    }

    gif.finish();
    const gifBytes = gif.bytes();

    return new Response(gifBytes, {
      headers: {
        'Content-Type': 'image/gif',
        'Cache-Control': 'no-cache',
      },
    });
  } catch (error) {
    return c.json({
      error: 'GIF generation failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

// Test video generation via container
app.get('/test/video', async (c) => {
  const width = parseInt(c.req.query('width') || '400');
  const height = parseInt(c.req.query('height') || '300');
  const duration = parseFloat(c.req.query('duration') || '2');
  const fps = parseInt(c.req.query('fps') || '30');
  const format = c.req.query('format') || 'mp4';

  try {
    // Get container instance
    const containerId = c.env.VIDEO_CONTAINER.idFromName('test');
    const container = c.env.VIDEO_CONTAINER.get(containerId);

    // Route to container's test endpoint
    const containerResponse = await container.fetch(
      `http://container/render/test?width=${width}&height=${height}&duration=${duration}&fps=${fps}&format=${format}`
    );

    if (!containerResponse.ok) {
      const errorData = await containerResponse.json().catch(() => ({}));
      return c.json({
        error: 'Container video render failed',
        message: (errorData as { message?: string }).message || 'Unknown error',
      }, 500);
    }

    const videoBuffer = await containerResponse.arrayBuffer();

    return new Response(videoBuffer, {
      headers: {
        'Content-Type': format === 'gif' ? 'image/gif' : 'video/mp4',
        'Cache-Control': 'no-cache',
        'X-Render-Time': containerResponse.headers.get('X-Render-Time') || '',
      },
    });

  } catch (error) {
    return c.json({
      error: 'Video generation failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    }, 500);
  }
});

// API routes
app.route('/auth', authRoutes);
app.route('/organizations', organizationRoutes);
app.route('/templates', templateRoutes);
app.route('/keys', keyRoutes);

// Render routes (public)
app.route('/r', renderRoutes);

// 404 handler
app.notFound((c) => {
  return c.json({ error: 'Not found' }, 404);
});

// Error handler
app.onError((err, c) => {
  console.error('Unhandled error:', err);
  return c.json(
    {
      error: 'Internal server error',
      message: c.env.ENVIRONMENT === 'development' ? err.message : undefined,
    },
    500
  );
});

export default app;
