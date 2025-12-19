/**
 * Cloudflare Worker test for loopwind SDK
 *
 * This worker tests that the loopwind SDK works correctly in a Cloudflare Worker environment.
 *
 * NOTE: Local development (wrangler dev) may fail due to WASM restrictions in local workerd.
 * The worker WILL work correctly when deployed to Cloudflare production.
 *
 * Test URLs:
 * - SVG: https://your-worker.workers.dev/?title=Hello&format=svg
 * - PNG: https://your-worker.workers.dev/?title=Hello&format=png
 */

import { renderImage, renderSVG, defineTemplate, initWasm } from 'loopwind/sdk/workers';
import React from 'react';

// Initialize WASM on first request
let wasmInitialized = false;
let wasmError: Error | null = null;

// Define a simple test template
const testTemplate = defineTemplate({
  name: 'test-og-image',
  size: { width: 1200, height: 630 },
  render: ({ tw, title, subtitle }: { tw: (classes: string) => any; title: string; subtitle?: string }) => {
    return React.createElement(
      'div',
      {
        style: tw('flex flex-col items-center justify-center w-full h-full bg-gradient-to-br from-blue-500 to-purple-600 p-12'),
      },
      React.createElement(
        'h1',
        { style: tw('text-7xl font-bold text-white text-center') },
        title
      ),
      subtitle && React.createElement(
        'p',
        { style: tw('text-3xl text-white mt-6') },
        subtitle
      )
    );
  },
});

export default {
  async fetch(request: Request, env: any, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // Health check endpoint
    if (url.pathname === '/health') {
      return new Response(JSON.stringify({
        status: 'ok',
        wasmInitialized,
        wasmError: wasmError?.message || null,
      }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Parse query parameters
    const title = url.searchParams.get('title') || 'Hello from Loopwind!';
    const subtitle = url.searchParams.get('subtitle') || 'Running in Cloudflare Workers';
    const format = url.searchParams.get('format') || 'svg';

    try {
      if (format === 'png') {
        // Initialize WASM if not already done (needed for PNG)
        if (!wasmInitialized && !wasmError) {
          try {
            await initWasm();
            wasmInitialized = true;
          } catch (error) {
            wasmError = error as Error;
            // In local dev, WASM fails - provide helpful message
            return new Response(
              `WASM initialization failed. This is expected in local development (wrangler dev).\n\n` +
              `Error: ${error}\n\n` +
              `Solutions:\n` +
              `1. Deploy to Cloudflare production (wrangler deploy)\n` +
              `2. Use ?format=svg for local testing\n` +
              `3. Test with Node.js: node test-sdk.mjs`,
              { status: 500, headers: { 'Content-Type': 'text/plain' } }
            );
          }
        }

        if (wasmError) {
          return new Response(
            `WASM not available. Use ?format=svg instead.\nError: ${wasmError.message}`,
            { status: 500 }
          );
        }

        // Render PNG
        const png = await renderImage(testTemplate, { title, subtitle }, { format: 'png', scale: 1 });
        return new Response(png, {
          headers: {
            'Content-Type': 'image/png',
            'Cache-Control': 'public, max-age=3600',
          },
        });
      } else {
        // Render SVG
        const svg = await renderSVG(testTemplate, { title, subtitle });
        return new Response(svg, {
          headers: {
            'Content-Type': 'image/svg+xml',
            'Cache-Control': 'public, max-age=3600',
          },
        });
      }
    } catch (error) {
      console.error('Render error:', error);

      // Check if this is a WASM-related error (common in local dev)
      const errorMessage = String(error);
      if (errorMessage.includes('wasm') || errorMessage.includes('WASM') || errorMessage.includes('Aborted')) {
        return new Response(
          `Render failed due to WASM issue (common in local development).\n\n` +
          `Error: ${error}\n\n` +
          `Try: ?format=svg or deploy to Cloudflare production.`,
          { status: 500, headers: { 'Content-Type': 'text/plain' } }
        );
      }

      return new Response(`Render error: ${error}`, { status: 500 });
    }
  },
};
