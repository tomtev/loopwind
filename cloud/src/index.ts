import { Container, getContainer } from '@cloudflare/containers';

export class Renderer extends Container {
  defaultPort = 8080;
  // Memory/disk are billed while the container is awake, so don't idle long.
  sleepAfter = '60s';
}

interface Env {
  RENDERER: DurableObjectNamespace<Renderer>;
  RENDERS: R2Bucket;
  RENDER_TOKEN?: string;
}

const EXT_TYPES: Record<string, string> = {
  mp4: 'video/mp4', gif: 'image/gif', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml',
};

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Serve a stored render, with Range support so <video> can seek.
async function serveRender(req: Request, env: Env, key: string): Promise<Response> {
  const object = await env.RENDERS.get(key, { range: req.headers, onlyIf: req.headers });
  if (!object) return new Response('Not found', { status: 404 });

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('etag', object.httpEtag);
  headers.set('accept-ranges', 'bytes');
  // Keys are content hashes: the bytes behind a URL never change.
  headers.set('cache-control', 'public, max-age=31536000, immutable');

  if (!('body' in object)) return new Response(null, { status: 304, headers });

  const range = object.range as { offset?: number; length?: number } | undefined;
  if (req.headers.has('range') && range) {
    const offset = range.offset ?? 0;
    const length = range.length ?? object.size - offset;
    headers.set('content-range', `bytes ${offset}-${offset + length - 1}/${object.size}`);
    headers.set('content-length', String(length));
    return new Response(object.body, { status: 206, headers });
  }
  headers.set('content-length', String(object.size));
  return new Response(object.body, { headers });
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);

    if (url.pathname === '/') {
      return Response.json({ service: 'loopwind-render', endpoints: ['POST /render', 'GET /v/<id>.<ext>', 'GET /health'] });
    }

    // Public: rendered files.
    const media = url.pathname.match(/^\/v\/([a-f0-9]{64}\.(mp4|gif|png|jpg|webp|svg))$/);
    if (media && (req.method === 'GET' || req.method === 'HEAD')) {
      return serveRender(req, env, `renders/${media[1]}`);
    }

    // Rendering runs user-supplied template code: never expose it without a token.
    if (!env.RENDER_TOKEN || req.headers.get('authorization') !== `Bearer ${env.RENDER_TOKEN}`) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // One container instance per key; later this becomes the team id.
    const container = getContainer(env.RENDERER, url.searchParams.get('instance') ?? 'default');

    if (url.pathname === '/health' && req.method === 'GET') {
      return container.fetch(new Request('http://container/health'));
    }

    if (url.pathname === '/render' && req.method === 'POST') {
      const body = await req.text();
      let format: string;
      try {
        format = (JSON.parse(body) as { format?: string }).format ?? 'mp4';
      } catch {
        return Response.json({ error: 'Invalid JSON' }, { status: 400 });
      }
      if (!EXT_TYPES[format]) return Response.json({ error: `Unsupported format: ${format}` }, { status: 400 });

      // Same template files + props + format => same output. Render once, serve forever.
      const id = `${await sha256(body)}.${format}`;
      const key = `renders/${id}`;
      const fileUrl = `${url.origin}/v/${id}`;

      const existing = await env.RENDERS.head(key);
      if (existing) {
        return Response.json({ url: fileUrl, cached: true, bytes: existing.size });
      }

      const started = Date.now();
      const res = await container.fetch(new Request('http://container/render', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body,
      }));
      if (!res.ok) {
        return new Response(res.body, { status: res.status, headers: { 'content-type': 'application/json' } });
      }

      const bytes = await res.arrayBuffer();
      await env.RENDERS.put(key, bytes, { httpMetadata: { contentType: EXT_TYPES[format] } });
      return Response.json({
        url: fileUrl,
        cached: false,
        bytes: bytes.byteLength,
        renderMs: Number(res.headers.get('x-render-ms')) || undefined,
        log: decodeURIComponent(res.headers.get('x-render-log') ?? '') || undefined,
        totalMs: Date.now() - started,
      });
    }

    return Response.json({ error: 'Not found' }, { status: 404 });
  },
};
