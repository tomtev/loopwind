import { Container, getContainer } from '@cloudflare/containers';

export class Renderer extends Container {
  defaultPort = 8080;
  sleepAfter = '10m';
}

interface Env {
  RENDERER: DurableObjectNamespace<Renderer>;
  RENDER_TOKEN?: string;
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);

    if (url.pathname === '/') {
      return Response.json({ service: 'loopwind-render', endpoints: ['POST /render', 'GET /health'] });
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
      return container.fetch(new Request('http://container/render', { method: 'POST', headers: req.headers, body: req.body }));
    }
    return Response.json({ error: 'Not found' }, { status: 404 });
  },
};
