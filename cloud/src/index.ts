import { Container, getContainer } from '@cloudflare/containers';
import { authenticateTeam, createApiKey, createTeam, requireAdmin } from './lib/auth';
import { type Env, type Team, HttpError, json, readJson, sha256 } from './lib/env';
import {
  type Files, assertTemplateName, listTemplates, loadBundle, templateFiles, updateBundle, validateFiles, withoutTemplate,
} from './lib/project';

export class Renderer extends Container {
  defaultPort = 8080;
  // Memory/disk are billed while the container is awake, so don't idle long.
  sleepAfter = '60s';
}

const EXT_TYPES: Record<string, string> = {
  mp4: 'video/mp4', gif: 'image/gif', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml',
};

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

interface RenderBody {
  template?: string;
  props?: Record<string, unknown>;
  format?: string;
  /** Optional: render these files instead of the team's stored templates (one-off renders). */
  files?: Files;
}

async function render(req: Request, env: Env, team: Team, origin: string): Promise<Response> {
  const { template, props = {}, format = 'mp4', files: inlineFiles } = await readJson<RenderBody>(req);
  if (typeof template !== 'string') throw new HttpError(400, '`template` is required');
  assertTemplateName(template);
  if (!EXT_TYPES[format]) throw new HttpError(400, `Unsupported format: ${format}`);
  if (typeof props !== 'object' || props === null || Array.isArray(props)) throw new HttpError(400, '`props` must be an object');

  // The whole team folder goes along so template('other') imports resolve.
  let filesText: string;
  let files: Files;
  if (inlineFiles !== undefined) {
    files = validateFiles(inlineFiles);
    filesText = JSON.stringify({ files });
  } else {
    const bundle = await loadBundle(env, team.id);
    if (!bundle.files[`templates/${template}/template.tsx`]) throw new HttpError(404, `Template not found: ${template}`);
    files = bundle.files;
    filesText = bundle.text;
  }

  // Same files + template + props + format => same output. Render once, serve forever.
  const renderKey = await sha256(`${filesText}\n${JSON.stringify({ template, props, format })}`);
  const id = `${renderKey}.${format}`;
  const key = `renders/${id}`;
  const url = `${origin}/v/${id}`;
  const log = (bytes: number | null, renderMs: number | null, cached: boolean) =>
    env.DB.prepare('INSERT INTO renders (team_id, render_key, template, format, bytes, render_ms, cached, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(team.id, id, template, format, bytes, renderMs, cached ? 1 : 0, Date.now()).run();

  const existing = await env.RENDERS.head(key);
  if (existing) {
    await log(existing.size, null, true);
    return json({ url, cached: true, bytes: existing.size });
  }

  // One container per team: a team's templates sit side by side, and teams are isolated
  // from each other (the container runs customer code and holds no credentials).
  const container = getContainer(env.RENDERER, `team:${team.id}`);
  const started = Date.now();
  const res = await container.fetch(new Request('http://container/render', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ files, template, props, format }),
  }));
  if (!res.ok) {
    return new Response(res.body, { status: res.status, headers: { 'content-type': 'application/json' } });
  }

  const bytes = await res.arrayBuffer();
  await env.RENDERS.put(key, bytes, { httpMetadata: { contentType: EXT_TYPES[format] } });
  const renderMs = Number(res.headers.get('x-render-ms')) || null;
  await log(bytes.byteLength, renderMs, false);
  return json({
    url,
    cached: false,
    bytes: bytes.byteLength,
    renderMs,
    totalMs: Date.now() - started,
    log: decodeURIComponent(res.headers.get('x-render-log') ?? '') || undefined,
  });
}

async function handle(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const url = new URL(req.url);
  const { pathname: path } = url;
  const method = req.method;

  if (path === '/') {
    return json({
      service: 'loopwind cloud',
      endpoints: [
        'GET /me', 'PUT /project', 'GET /templates', 'GET|PUT|DELETE /templates/:name',
        'POST /render', 'GET /renders', 'GET /v/:id', 'POST /admin/teams', 'POST /admin/teams/:id/keys',
      ],
    });
  }

  // Public: rendered files.
  const media = path.match(/^\/v\/([a-f0-9]{64}\.(mp4|gif|png|jpg|webp|svg))$/);
  if (media && (method === 'GET' || method === 'HEAD')) return serveRender(req, env, `renders/${media[1]}`);

  // Admin: create teams and keys (no signup yet).
  if (path === '/admin/teams' && method === 'POST') {
    requireAdmin(req, env);
    const { name } = await readJson<{ name?: string }>(req);
    if (!name || typeof name !== 'string') throw new HttpError(400, '`name` is required');
    return json(await createTeam(env, name), 201);
  }
  const adminKey = path.match(/^\/admin\/teams\/([\w-]+)\/keys$/);
  if (adminKey && method === 'POST') {
    requireAdmin(req, env);
    const team = await env.DB.prepare('SELECT id FROM teams WHERE id = ?').bind(adminKey[1]).first();
    if (!team) throw new HttpError(404, 'Team not found');
    const { name } = await readJson<{ name?: string }>(req).catch(() => ({ name: undefined }));
    return json(await createApiKey(env, adminKey[1], name), 201);
  }

  // Everything else belongs to a team.
  const team = await authenticateTeam(req, env, ctx);

  if (path === '/me' && method === 'GET') return json({ team });

  if (path === '/project' && method === 'PUT') {
    // Replace the team's whole loopwind folder (what `loopwind push` does).
    const files = validateFiles((await readJson<{ files?: unknown }>(req)).files);
    const saved = await updateBundle(env, team.id, () => files);
    return json({ templates: listTemplates(saved) });
  }

  if (path === '/templates' && method === 'GET') {
    const { files } = await loadBundle(env, team.id);
    return json({ templates: listTemplates(files), config: files['loopwind.json'] ?? null });
  }

  const tpl = path.match(/^\/templates\/([^/]+)$/);
  if (tpl) {
    const name = decodeURIComponent(tpl[1]);
    assertTemplateName(name);

    if (method === 'GET') {
      const files = templateFiles((await loadBundle(env, team.id)).files, name);
      if (!files['template.tsx']) throw new HttpError(404, `Template not found: ${name}`);
      return json({ name, files });
    }
    if (method === 'PUT') {
      // Replace one template folder (what an MCP save_template does). Paths are relative to it.
      const files = validateFiles((await readJson<{ files?: unknown }>(req)).files);
      if (!files['template.tsx']) throw new HttpError(400, '`files` must include template.tsx');
      const saved = await updateBundle(env, team.id, (all) => {
        const next = withoutTemplate(all, name);
        for (const [p, c] of Object.entries(files)) next[`templates/${name}/${p}`] = c;
        return next;
      });
      return json({ name, files: Object.keys(templateFiles(saved, name)) });
    }
    if (method === 'DELETE') {
      let found = false;
      await updateBundle(env, team.id, (all) => {
        const next = withoutTemplate(all, name);
        found = Object.keys(next).length !== Object.keys(all).length;
        return next;
      });
      if (!found) throw new HttpError(404, `Template not found: ${name}`);
      return json({ deleted: name });
    }
  }

  if (path === '/render' && method === 'POST') return render(req, env, team, url.origin);

  if (path === '/renders' && method === 'GET') {
    const limit = Math.min(Number(url.searchParams.get('limit')) || 20, 100);
    const { results } = await env.DB.prepare(
      'SELECT render_key, template, format, bytes, render_ms, cached, created_at FROM renders WHERE team_id = ? ORDER BY created_at DESC LIMIT ?',
    ).bind(team.id, limit).all<{ render_key: string; template: string; format: string; bytes: number | null; render_ms: number | null; cached: number; created_at: number }>();
    return json({
      renders: results.map((r) => ({
        url: `${url.origin}/v/${r.render_key}`, template: r.template, format: r.format, bytes: r.bytes,
        renderMs: r.render_ms, cached: !!r.cached, createdAt: new Date(r.created_at).toISOString(),
      })),
    });
  }

  throw new HttpError(404, 'Not found');
}

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    try {
      return await handle(req, env, ctx);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      console.error(e);
      return json({ error: 'Internal error' }, 500);
    }
  },
};
