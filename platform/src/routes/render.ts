/**
 * Render routes - public endpoints for rendering templates
 *
 * GET /r/{token}?props=... - Render with URL params
 * POST /r/{token} - Render with JSON body
 */

import { Hono } from 'hono';
import type { Env, RenderToken, Template, RenderTokenConfig } from '../types/env.js';

export const renderRoutes = new Hono<{ Bindings: Env }>();

// Content type mapping
const CONTENT_TYPES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  mp4: 'video/mp4',
  gif: 'image/gif',
};

interface RenderParams {
  props: Record<string, unknown>;
  width?: number;
  height?: number;
  format?: 'png' | 'jpg' | 'webp' | 'svg' | 'mp4' | 'gif';
  quality?: number;
  scale?: number;
  fps?: number;
  duration?: number;
}

/**
 * GET /r/{token}
 * Render template with query params
 */
renderRoutes.get('/:token', async (c) => {
  const token = c.req.param('token');

  // Look up token
  const tokenData = await getTokenData(c.env.DB, token);
  if (!tokenData) {
    return c.json({ error: 'Invalid render token' }, 404);
  }

  // Check allowed hosts if configured
  const referer = c.req.header('Referer');
  if (tokenData.allowed_hosts) {
    const allowedHosts = JSON.parse(tokenData.allowed_hosts) as string[];
    if (allowedHosts.length > 0 && referer) {
      try {
        const refererHost = new URL(referer).hostname;
        const isAllowed = allowedHosts.some((h) =>
          refererHost === h || refererHost.endsWith(`.${h}`)
        );
        if (!isAllowed) {
          return c.json({ error: 'Host not allowed' }, 403);
        }
      } catch {
        // Invalid referer, continue
      }
    }
  }

  // Parse query params into props
  const queryParams = Object.fromEntries(new URL(c.req.url).searchParams);
  const { width, height, format, quality, scale, fps, duration, ...props } = queryParams;

  // Merge with token config defaults
  const config: RenderTokenConfig = tokenData.config
    ? JSON.parse(tokenData.config)
    : {};

  const renderParams: RenderParams = {
    props: { ...config.defaultProps, ...props },
    width: width ? parseInt(width, 10) : config.width,
    height: height ? parseInt(height, 10) : config.height,
    format: (format as RenderParams['format']) || config.format || 'png',
    quality: quality ? parseInt(quality, 10) : undefined,
    scale: scale ? parseInt(scale, 10) : undefined,
    fps: fps ? parseInt(fps, 10) : undefined,
    duration: duration ? parseFloat(duration) : undefined,
  };

  return renderTemplate(c, tokenData, renderParams);
});

/**
 * POST /r/{token}
 * Render template with JSON body
 */
renderRoutes.post('/:token', async (c) => {
  const token = c.req.param('token');

  // Look up token
  const tokenData = await getTokenData(c.env.DB, token);
  if (!tokenData) {
    return c.json({ error: 'Invalid render token' }, 404);
  }

  // Parse body
  const body = await c.req.json<Partial<RenderParams>>();

  // Merge with token config defaults
  const config: RenderTokenConfig = tokenData.config
    ? JSON.parse(tokenData.config)
    : {};

  const renderParams: RenderParams = {
    props: { ...config.defaultProps, ...body.props },
    width: body.width ?? config.width,
    height: body.height ?? config.height,
    format: body.format ?? config.format ?? 'png',
    quality: body.quality,
    scale: body.scale,
    fps: body.fps,
    duration: body.duration,
  };

  return renderTemplate(c, tokenData, renderParams);
});

// Helper: Get token data with template info
interface TokenWithTemplate extends RenderToken {
  bundle_path: string;
  org_id: string;
}

async function getTokenData(
  db: D1Database,
  token: string
): Promise<TokenWithTemplate | null> {
  return db
    .prepare(
      `SELECT rt.*, t.bundle_path, t.org_id
       FROM render_tokens rt
       JOIN templates t ON rt.template_id = t.id
       WHERE rt.token = ?`
    )
    .bind(token)
    .first<TokenWithTemplate>();
}

// Helper: Generate cache key
function getCacheKey(token: string, params: RenderParams): string {
  const paramsStr = JSON.stringify({
    props: params.props,
    width: params.width,
    height: params.height,
    format: params.format,
    quality: params.quality,
    scale: params.scale,
  });

  // Use Web Crypto for hashing
  return `${token}/${btoa(paramsStr).replace(/[+/=]/g, '_').slice(0, 64)}`;
}

// Main render function
async function renderTemplate(
  c: { env: Env; header: (name: string, value: string) => void },
  tokenData: TokenWithTemplate,
  params: RenderParams
) {
  const format = params.format || 'svg';
  const cacheKey = `renders/${getCacheKey(tokenData.token, params)}.${format}`;

  // Check cache
  const cached = await c.env.RENDERS.get(cacheKey);
  if (cached) {
    const body = await cached.arrayBuffer();
    return new Response(body, {
      headers: {
        'Content-Type': CONTENT_TYPES[format] || CONTENT_TYPES.svg,
        'Cache-Control': 'public, max-age=31536000',
        'X-Cache': 'HIT',
      },
    });
  }

  // Import render service
  const { renderToSvg, renderToImage } = await import('../services/render.js');

  try {
    // Video formats (mp4, gif) - route to container
    if (format === 'mp4' || format === 'gif') {
      return renderVideo(c.env, tokenData, params, cacheKey);
    }

    // For SVG format, use direct SVG generation
    if (format === 'svg') {
      const svg = await renderToSvg(params.props, {
        width: params.width,
        height: params.height,
      });

      const svgBuffer = new TextEncoder().encode(svg);

      // Cache the result
      await c.env.RENDERS.put(cacheKey, svgBuffer, {
        httpMetadata: { contentType: CONTENT_TYPES.svg },
      });

      return new Response(svgBuffer, {
        headers: {
          'Content-Type': CONTENT_TYPES.svg,
          'Cache-Control': 'public, max-age=31536000',
          'X-Cache': 'MISS',
        },
      });
    }

    // For PNG format, use workers-og
    const imageBuffer = await renderToImage(params.props, {
      width: params.width,
      height: params.height,
    });

    // Cache the result
    await c.env.RENDERS.put(cacheKey, imageBuffer, {
      httpMetadata: { contentType: CONTENT_TYPES.png },
    });

    return new Response(imageBuffer, {
      headers: {
        'Content-Type': CONTENT_TYPES.png,
        'Cache-Control': 'public, max-age=31536000',
        'X-Cache': 'MISS',
      },
    });
  } catch (error) {
    console.error('Render error:', error);
    return new Response(
      JSON.stringify({
        error: 'Rendering failed',
        message: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}

/**
 * Route video rendering to the container
 */
async function renderVideo(
  env: Env,
  tokenData: TokenWithTemplate,
  params: RenderParams,
  cacheKey: string
): Promise<Response> {
  const format = params.format || 'mp4';

  try {
    // Get container instance by token (ensures same token uses same container)
    const containerId = env.VIDEO_CONTAINER.idFromName(tokenData.token);
    const container = env.VIDEO_CONTAINER.get(containerId);

    // Send render request to container
    const containerResponse = await container.fetch('http://container/render', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        props: params.props,
        width: params.width || 1200,
        height: params.height || 630,
        format,
        fps: params.fps || 30,
        duration: params.duration || 3,
        quality: params.quality || 80,
      }),
    });

    if (!containerResponse.ok) {
      const errorData = await containerResponse.json().catch(() => ({}));
      return new Response(
        JSON.stringify({
          error: 'Video rendering failed',
          message: (errorData as { message?: string }).message || 'Container error',
        }),
        {
          status: containerResponse.status,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    // Get the rendered video
    const videoBuffer = await containerResponse.arrayBuffer();

    // Cache the result
    await env.RENDERS.put(cacheKey, videoBuffer, {
      httpMetadata: { contentType: CONTENT_TYPES[format] },
    });

    return new Response(videoBuffer, {
      headers: {
        'Content-Type': CONTENT_TYPES[format],
        'Cache-Control': 'public, max-age=31536000',
        'X-Cache': 'MISS',
        'X-Render-Time': containerResponse.headers.get('X-Render-Time') || '',
      },
    });

  } catch (error) {
    console.error('Container render error:', error);
    return new Response(
      JSON.stringify({
        error: 'Video rendering failed',
        message: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}
