import type { APIRoute } from 'astro';
import { renderSVG, renderImage, defineTemplate, initWasm, loadFont } from 'loopwind/sdk/workers';
import React from 'react';

export const prerender = false;

// WASM initialization state
let wasmInitialized = false;

// Font cache
let fontsCache: any[] | null = null;

async function getFonts() {
  if (fontsCache) return fontsCache;

  try {
    const [regular, bold] = await Promise.all([
      loadFont('https://cdn.jsdelivr.net/npm/@fontsource/inter@5.0.18/files/inter-latin-400-normal.woff', 'Inter', 400),
      loadFont('https://cdn.jsdelivr.net/npm/@fontsource/inter@5.0.18/files/inter-latin-700-normal.woff', 'Inter', 700),
    ]);
    fontsCache = [regular, bold];
  } catch (e) {
    console.warn('Failed to load fonts:', e);
    fontsCache = [];
  }

  return fontsCache;
}

/**
 * Parse template code and extract meta + render function
 */
function parseTemplate(code: string): { meta: any; renderFn: Function } {
  // Extract meta object
  const metaMatch = code.match(/export\s+const\s+meta\s*=\s*({[\s\S]*?});/);
  if (!metaMatch) {
    throw new Error('Template must export a meta object');
  }

  // Clean and parse meta
  let meta: any;
  try {
    const cleanedMeta = metaMatch[1]
      .replace(/\s+as\s+const/g, '')
      .replace(/:\s*['"]string['"]/g, '')
      .replace(/:\s*['"]number['"]/g, '')
      .replace(/:\s*['"]array['"]/g, '')
      .replace(/:\s*['"]object['"]/g, '')
      .replace(/:\s*['"]boolean['"]/g, '');
    meta = eval(`(${cleanedMeta})`);
  } catch (e: any) {
    throw new Error(`Failed to parse meta: ${e.message}`);
  }

  // Extract the default export function
  // Look for: export default function({ ... }) { return ... }
  // Or: export default ({ ... }) => ...
  const funcMatch = code.match(/export\s+default\s+(?:function\s*)?\(\s*\{([^}]*)\}\s*\)\s*(?::\s*\w+)?\s*(?:=>|{)\s*([\s\S]*?)(?:^}$|$)/m);

  if (!funcMatch) {
    throw new Error('Template must export a default render function');
  }

  // For simplicity, we'll use a different approach - compile JSX to React.createElement
  // But since we can't use esbuild in workers, we need pre-compiled templates or a simpler format

  // For now, throw a helpful error
  throw new Error(
    'JSX compilation is not supported in workers. ' +
    'The playground needs to use pre-compiled templates or React.createElement syntax.'
  );
}

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.text();

    let templateCode: string;
    let props: any;
    let config: any;
    let format = 'svg';
    let isExport = false;

    try {
      const parsed = JSON.parse(body);
      templateCode = parsed.templateCode;
      props = parsed.props || {};
      config = parsed.config;
      format = parsed.format || 'svg';
      isExport = parsed.export || false;
    } catch (e: any) {
      return new Response(JSON.stringify({
        message: 'Invalid JSON in request body',
        details: e.message
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (!templateCode) {
      return new Response(JSON.stringify({ message: 'Template code is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Extract meta from template code
    const metaMatch = templateCode.match(/export\s+const\s+meta\s*=\s*({[\s\S]*?});/);
    if (!metaMatch) {
      return new Response(JSON.stringify({
        message: 'Template must export a meta object'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    let meta: any;
    try {
      const cleanedMeta = metaMatch[1]
        .replace(/\s+as\s+const/g, '')
        .replace(/:\s*['"]string['"]/g, '')
        .replace(/:\s*['"]number['"]/g, '')
        .replace(/:\s*['"]array['"]/g, '')
        .replace(/:\s*['"]object['"]/g, '')
        .replace(/:\s*['"]boolean['"]/g, '');
      meta = eval(`(${cleanedMeta})`);
    } catch (e: any) {
      return new Response(JSON.stringify({
        message: `Failed to parse meta: ${e.message}`
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check if video template - not supported in workers
    if (meta.type === 'video') {
      return new Response(JSON.stringify({
        message: 'Video templates are not supported in the playground on Cloudflare Workers. Use the CLI for video rendering.',
        type: 'video_not_supported'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // For the playground, we need to compile JSX
    // Since esbuild doesn't work in workers, we'll use a simple approach:
    // 1. For preview (SVG), use a basic JSX-to-createElement transform
    // 2. For export (PNG), same approach

    // Simple JSX transform (handles basic cases)
    let jsCode: string;
    try {
      jsCode = transformJSX(templateCode);
    } catch (e: any) {
      return new Response(JSON.stringify({
        message: `JSX transform failed: ${e.message}`,
        details: e.stack
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Extract and evaluate the render function
    let renderFn: Function;
    try {
      // Find the default export
      const defaultMatch = jsCode.match(/export\s+default\s+(function[^{]*\{[\s\S]*\}|[^;]+)/);
      if (!defaultMatch) {
        throw new Error('No default export found');
      }

      // Create the render function
      const fnCode = defaultMatch[1];
      // Wrap in a function that provides React
      renderFn = new Function('React', `return ${fnCode}`)(React);
    } catch (e: any) {
      return new Response(JSON.stringify({
        message: `Failed to create render function: ${e.message}`,
        details: e.stack
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Create template definition
    const template = defineTemplate({
      name: meta.name || 'playground-template',
      type: 'image',
      size: meta.size || { width: 1200, height: 630 },
      config: config || undefined,
      render: renderFn as any,
    });

    // Get fonts
    const fonts = await getFonts();

    try {
      if (format === 'svg' && !isExport) {
        // SVG preview - no WASM needed
        const svg = await renderSVG(template, props, { fonts, config });
        const dataUrl = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`;

        return new Response(JSON.stringify({
          type: 'image',
          data: dataUrl
        }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      } else {
        // PNG export - needs WASM
        if (!wasmInitialized) {
          await initWasm();
          wasmInitialized = true;
        }

        const png = await renderImage(template, props, { fonts, config, format: 'png' });

        if (isExport) {
          return new Response(png, {
            status: 200,
            headers: {
              'Content-Type': 'image/png',
              'Content-Disposition': 'attachment; filename="loopwind-playground.png"'
            }
          });
        } else {
          const base64 = btoa(String.fromCharCode(...png));
          const dataUrl = `data:image/png;base64,${base64}`;

          return new Response(JSON.stringify({
            type: 'image',
            data: dataUrl
          }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
    } catch (e: any) {
      return new Response(JSON.stringify({
        message: `Render failed: ${e.message}`,
        details: e.stack
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  } catch (error: any) {
    return new Response(JSON.stringify({
      message: `Unexpected error: ${error.message}`,
      details: error.stack
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

/**
 * Simple JSX to React.createElement transform
 * Handles basic JSX syntax used in loopwind templates
 */
function transformJSX(code: string): string {
  // This is a simplified transform - handles common patterns
  // For production, consider using a proper parser like @babel/parser

  let result = code;

  // Transform self-closing tags: <div /> -> React.createElement('div')
  result = result.replace(/<(\w+)([^>]*?)\/>/g, (match, tag, attrs) => {
    const props = parseJSXAttributes(attrs);
    return `React.createElement('${tag}'${props ? ', ' + props : ', null'})`;
  });

  // Transform opening/closing tags: <div>...</div> -> React.createElement('div', null, ...)
  // This is recursive and complex - use a simple approach for common patterns

  // Handle nested JSX by processing from innermost to outermost
  let iterations = 0;
  const maxIterations = 100;

  while (result.includes('<') && iterations < maxIterations) {
    iterations++;

    // Find innermost JSX element (one with no JSX children)
    const innerMatch = result.match(/<(\w+)([^>]*)>([^<]*)<\/\1>/);
    if (innerMatch) {
      const [full, tag, attrs, children] = innerMatch;
      const props = parseJSXAttributes(attrs);
      const childrenTrimmed = children.trim();

      let replacement: string;
      if (childrenTrimmed) {
        // Check if children is a JS expression in {}
        if (childrenTrimmed.startsWith('{') && childrenTrimmed.endsWith('}')) {
          const expr = childrenTrimmed.slice(1, -1);
          replacement = `React.createElement('${tag}'${props ? ', ' + props : ', null'}, ${expr})`;
        } else {
          replacement = `React.createElement('${tag}'${props ? ', ' + props : ', null'}, '${childrenTrimmed.replace(/'/g, "\\'")}')`;
        }
      } else {
        replacement = `React.createElement('${tag}'${props ? ', ' + props : ', null'})`;
      }

      result = result.replace(full, replacement);
      continue;
    }

    // Handle elements with JSX children (already transformed to React.createElement)
    const withChildrenMatch = result.match(/<(\w+)([^>]*)>([\s\S]*?)<\/\1>/);
    if (withChildrenMatch) {
      const [full, tag, attrs, children] = withChildrenMatch;
      const props = parseJSXAttributes(attrs);
      const childrenTrimmed = children.trim();

      // Split children by commas outside of parentheses/brackets
      const childElements = splitChildren(childrenTrimmed);
      const childrenStr = childElements.join(', ');

      const replacement = `React.createElement('${tag}'${props ? ', ' + props : ', null'}${childrenStr ? ', ' + childrenStr : ''})`;
      result = result.replace(full, replacement);
      continue;
    }

    break;
  }

  return result;
}

/**
 * Parse JSX attributes into a props object string
 */
function parseJSXAttributes(attrs: string): string | null {
  if (!attrs || !attrs.trim()) return null;

  const attrRegex = /(\w+)=(?:{([^}]+)}|"([^"]+)"|'([^']+)')/g;
  const props: string[] = [];

  let match;
  while ((match = attrRegex.exec(attrs)) !== null) {
    const [, name, jsExpr, doubleQuote, singleQuote] = match;
    const value = jsExpr || (doubleQuote ? `'${doubleQuote}'` : `'${singleQuote}'`);
    props.push(`${name}: ${value}`);
  }

  return props.length > 0 ? `{ ${props.join(', ')} }` : null;
}

/**
 * Split JSX children, handling nested expressions
 */
function splitChildren(children: string): string[] {
  const result: string[] = [];
  let current = '';
  let depth = 0;
  let inString = false;
  let stringChar = '';

  for (let i = 0; i < children.length; i++) {
    const char = children[i];

    if (inString) {
      current += char;
      if (char === stringChar && children[i - 1] !== '\\') {
        inString = false;
      }
      continue;
    }

    if (char === '"' || char === "'" || char === '`') {
      inString = true;
      stringChar = char;
      current += char;
      continue;
    }

    if (char === '(' || char === '{' || char === '[') {
      depth++;
      current += char;
      continue;
    }

    if (char === ')' || char === '}' || char === ']') {
      depth--;
      current += char;
      continue;
    }

    current += char;
  }

  if (current.trim()) {
    result.push(current.trim());
  }

  return result;
}
