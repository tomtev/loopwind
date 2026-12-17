import { type JobMessage, deliverWebhook, runJob } from './jobs';
import { WEBHOOK_RETRY_DELAYS } from './lib/webhooks';
import { Container, type OutboundHandler } from '@cloudflare/containers';
import { OAuthProvider } from '@cloudflare/workers-oauth-provider';
import { handleApi, isApiPath } from './api';
import { handleDashboard, isDashboardPath } from './dashboard';
import { stripeWebhook } from './lib/billing';
import { receiveUpload } from './lib/assets';
import { containerEgress } from './lib/egress';
import { type Env, HttpError, json } from './lib/env';
import { teamForApiKey } from './lib/teams';
import { type McpProps, handleMcp } from './mcp';

// Outbound interception (Renderer.outbound) runs through this entrypoint.
export { ContainerProxy } from '@cloudflare/containers';

export class Renderer extends Container<Env> {
  defaultPort = 8080;
  // Templates run customer code: no direct internet. Every HTTP(S) request goes through
  // containerEgress (downloads only, size-capped), so the container can't run up egress.
  // HTTPS is intercepted too; the image trusts Cloudflare's CA (NODE_EXTRA_CA_CERTS in the Dockerfile).
  enableInternet = false;
  interceptHttps = true;
  // Memory/disk are billed while the container is awake: after a render, idling costs more than
  // rendering did, so sleep soon (the next render after a pause pays a few seconds of cold start).
  sleepAfter = '15s';
}

// Assigned, not declared as a static field: the library registers the handler in its static setter,
// which a class field (define semantics) would shadow without calling.
const egress: OutboundHandler<Env> = (req, env) => containerEgress(req, env);
Renderer.outbound = egress as OutboundHandler;

// Serve a stored render, with Range support so <video> can seek.
async function serveRender(req: Request, env: Env, key: string, extra: Record<string, string> = {}): Promise<Response> {
  const object = await env.RENDERS.get(key, { range: req.headers, onlyIf: req.headers });
  if (!object) return new Response('Not found', { status: 404 });

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('etag', object.httpEtag);
  headers.set('accept-ranges', 'bytes');
  headers.set('access-control-allow-origin', '*');
  // Keys are content hashes: the bytes behind a URL never change.
  headers.set('cache-control', 'public, max-age=31536000, immutable');
  for (const [k, v] of Object.entries(extra)) headers.set(k, v);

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

const errorResponse = (e: unknown) => {
  if (e instanceof HttpError) return json({ error: e.message, ...e.details }, e.status);
  console.error(e);
  return json({ error: 'Internal error' }, 500);
};

// Everything except /platform/mcp: media, the JSON API (API keys), the dashboard (cookies), Stripe webhooks.
const defaultHandler = {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url);
    const path = url.pathname;
    try {
      // Media: /platform/v/<sha>.<ext> (and /v/… for links from before the move to /platform).
      const media = path.match(/^(?:\/platform)?\/v\/([a-f0-9]{64}\.(mp4|gif|png|jpg|webp|svg))$/);
      if (media && (req.method === 'GET' || req.method === 'HEAD')) return await serveRender(req, env, `renders/${media[1]}`);
      // Uploaded assets: only images and MP4s are stored, and browsers are told never to treat them as anything else.
      const asset = path.match(/^\/platform\/a\/([a-f0-9]{64}\.(mp4|gif|png|jpg|webp))$/);
      if (asset && (req.method === 'GET' || req.method === 'HEAD')) {
        return await serveRender(req, env, `assets/${asset[1]}`, { 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox" });
      }
      const upload = path.match(/^\/platform\/upload\/([a-f0-9]{48})$/);
      if (upload && req.method === 'PUT') return await receiveUpload(req, env, upload[1], publicOrigin(env, req));
      if (path === '/platform/stripe/webhook' && req.method === 'POST') return await stripeWebhook(req, env);
      if (isDashboardPath(path)) return await handleDashboard(req, env, ctx);
      // JSON API: /platform/api/… (the unprefixed paths still work on the workers.dev URL).
      if (path.startsWith('/platform/api/')) {
        const inner = new URL(req.url);
        inner.pathname = path.slice('/platform/api'.length);
        return await handleApi(new Request(inner, req), env, ctx, publicOrigin(env, req));
      }
      if (isApiPath(path)) return await handleApi(req, env, ctx, publicOrigin(env, req));
      if (path === '/' || path === '/platform') {
        if (req.headers.get('accept')?.includes('text/html')) return Response.redirect(`${publicOrigin(env, req)}/platform/app`, 302);
        const o = publicOrigin(env, req);
        return json({ service: 'loopwind cloud', dashboard: `${o}/platform/app`, api: `${o}/platform/api`, mcp: `${o}/platform/mcp` });
      }
      throw new HttpError(404, 'Not found');
    } catch (e) {
      return errorResponse(e);
    }
  },
};

const mcpHandler = {
  async fetch(req: Request, env: Env, ctx: ExecutionContext & { props: McpProps }): Promise<Response> {
    try {
      return await handleMcp(req, env, ctx.props);
    } catch (e) {
      return errorResponse(e);
    }
  },
};

// One provider for the server's public address (PUBLIC_URL, e.g. https://loopwind.dev): OAuth
// resources and issuers are absolute URLs, so the cloud has exactly one canonical origin.
let provider: OAuthProvider<Env> | null = null;

function providerFor(origin: string): OAuthProvider<Env> {
  if (provider) return provider;
  const resource = `${origin}/platform/mcp`;
  provider = new OAuthProvider<Env>({
    apiRoute: '/platform/mcp',
    apiHandler: mcpHandler as any,
    defaultHandler: defaultHandler as any,
    authorizeEndpoint: '/platform/authorize',
    tokenEndpoint: '/platform/oauth/token',
    clientRegistrationEndpoint: '/platform/oauth/register',
    clientIdMetadataDocumentEnabled: true,
    resourceMetadata: { resource, authorization_servers: [origin], resource_name: 'loopwind' },
    // Headless agents can send a team API key instead of going through OAuth.
    resolveExternalToken: async ({ token, env }) => {
      const team = await teamForApiKey(env, token);
      if (!team) return null;
      return { props: { teamId: team.id } satisfies McpProps, audience: resource };
    },
  });
  return provider;
}

export const publicOrigin = (env: Env, req: Request) => env.PUBLIC_URL?.replace(/\/$/, '') ?? new URL(req.url).origin;

/**
 * Per-IP limits on the endpoints anyone can call without signing in, which write to D1 or KV
 * (sign-in, `loopwind login`, OAuth client registration). Requests Cloudflare doesn't block are billed.
 */
async function rateLimited(req: Request, env: Env, path: string): Promise<boolean> {
  const p = path.replace(/^\/platform\/api(?=\/cli\/)/, '');
  const limiter = p === '/cli/token' ? env.POLL_LIMIT
    : (p === '/cli/login' || p === '/platform/oauth/register' || p.startsWith('/platform/auth/')) ? env.AUTH_LIMIT
    : null;
  if (!limiter) return false;
  const ip = req.headers.get('cf-connecting-ip') ?? 'unknown';
  const { success } = await limiter.limit({ key: `${p}:${ip}` });
  return !success;
}

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const origin = publicOrigin(env, req);
    const url = new URL(req.url);
    if (await rateLimited(req, env, url.pathname)) return json({ error: 'Too many requests. Wait a minute and try again.' }, 429, { 'retry-after': '60' });
    // The dashboard, MCP and OAuth only live at the public address; send browsers there.
    if (url.origin !== origin && (req.method === 'GET' || req.method === 'HEAD') && isDashboardPath(url.pathname)) {
      return Response.redirect(origin + url.pathname + url.search, 302);
    }
    return providerFor(origin).fetch(req, env, ctx);
  },

  /** Render jobs and their webhooks (src/jobs.ts). Transient failures retry; the outcome is recorded on the job. */
  async queue(batch: MessageBatch<JobMessage>, env: Env): Promise<void> {
    const origin = env.PUBLIC_URL ?? 'https://loopwind.dev';
    await Promise.all(batch.messages.map(async (m) => {
      if ('webhook' in m.body) {
        if ((await deliverWebhook(env, m.body.webhook, origin, m.attempts)) === 'retry') m.retry({ delaySeconds: WEBHOOK_RETRY_DELAYS[m.attempts - 1] ?? 600 });
        else m.ack();
        return;
      }
      if ((await runJob(env, m.body.jobId, origin, m.attempts)) === 'retry') m.retry({ delaySeconds: 10 * m.attempts }) // waits longer each time (e.g. for a free container);
      else m.ack();
    }));
  },
};
