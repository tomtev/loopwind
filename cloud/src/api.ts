/**
 * JSON API at /platform/api, authenticated with team API keys (`Authorization: Bearer lw_...`).
 * Project routes live under /projects/<slug>/...; the unprefixed ones (/templates, /render, ...)
 * use the team's "default" project, so older clients keep working.
 */
import { projectZipResponse } from './lib/zip';
import { createProject, getProject, listProjects, authenticateApiKey, createTeam, createApiKey, requireAdmin } from './lib/teams';
import { type Env, HttpError, json, readJson } from './lib/env';
import { loadLibrary, libraryTemplate, search, summarize } from './lib/library';
import { listTemplates, updateBundle, validateFiles, loadBundle } from './lib/project';
import { templateInfo } from './lib/template-meta';
import { balance, billingEnabled, planFor, usage } from './lib/billing';
import {
  type RenderInput, deleteTemplate, describeTemplates, getTemplate, recentRenders, renderJson, renderTemplate, saveTemplate, useLibraryTemplate,
} from './render';

const LEGACY = /^\/(project|templates(?:\/[^/]+)?|render|renders)$/;

export const isApiPath = (path: string) =>
  path === '/me' || path.startsWith('/projects') || path.startsWith('/library') || path.startsWith('/admin/') || LEGACY.test(path);

export async function handleApi(req: Request, env: Env, ctx: ExecutionContext, origin: string): Promise<Response> {
  const url = new URL(req.url);
  const { pathname: path } = url;
  const method = req.method;

  // Admin: create teams and keys without the dashboard (scripts, self-hosting).
  if (path === '/admin/teams' && method === 'POST') {
    requireAdmin(req, env);
    const { name } = await readJson<{ name?: string }>(req);
    if (!name || typeof name !== 'string') throw new HttpError(400, '`name` is required');
    const team = await createTeam(env, name);
    const { key } = await createApiKey(env, team.id, 'default');
    return json({ team: { id: team.id, name: team.name, slug: team.slug }, apiKey: key }, 201);
  }
  const adminKey = path.match(/^\/admin\/teams\/([\w-]+)\/keys$/);
  if (adminKey && method === 'POST') {
    requireAdmin(req, env);
    const team = await env.DB.prepare('SELECT id FROM teams WHERE id = ?').bind(adminKey[1]).first();
    if (!team) throw new HttpError(404, 'Team not found');
    const { name } = await readJson<{ name?: string }>(req).catch(() => ({ name: undefined }));
    return json(await createApiKey(env, adminKey[1], name), 201);
  }

  const team = await authenticateApiKey(req, env, ctx);

  if (path === '/me' && method === 'GET') {
    const plan = planFor(team);
    const use = await usage(env, team.id);
    return json({
      team: { id: team.id, name: team.name, slug: team.slug },
      plan: billingEnabled(env) ? { id: plan.id, name: plan.name } : { id: 'self-hosted', name: 'Self-hosted' },
      creditUsd: billingEnabled(env) ? balance(team) / 1e6 : null,
      thisMonth: { renders: use.renders, cached: use.cached, renderSeconds: use.renderSeconds, spentUsd: use.spentMicros / 1e6 },
    });
  }

  // Public library (also needs a key, so usage is attributable).
  if (path === '/library' && method === 'GET') {
    const all = await loadLibrary(env);
    const q = url.searchParams.get('q') ?? '';
    const type = url.searchParams.get('type');
    const docs = all.filter((t) => !type || t.type === type);
    const limit = Math.min(Number(url.searchParams.get('limit')) || 20, 100);
    return json({ templates: search(docs, q, q ? limit : docs.length).map((t) => summarize(t)) });
  }
  const lib = path.match(/^\/library\/([^/]+)$/);
  if (lib && method === 'GET') {
    const t = await libraryTemplate(env, decodeURIComponent(lib[1]));
    return json({ ...summarize(t), info: templateInfo(t.source), exampleProps: t.exampleProps, uses: t.uses, files: t.files, source: t.source });
  }

  if (path === '/projects' && method === 'GET') {
    return json({ projects: (await listProjects(env, team.id)).map((p) => ({ slug: p.slug, name: p.name })) });
  }
  if (path === '/projects' && method === 'POST') {
    const { name } = await readJson<{ name?: string }>(req);
    const p = await createProject(env, team, String(name ?? ''));
    return json({ slug: p.slug, name: p.name }, 201);
  }

  let slug = 'default';
  let rest = path;
  const scoped = path.match(/^\/projects\/([^/]+)(\/.*)$/);
  if (scoped) [, slug, rest] = scoped;
  const project = await getProject(env, team.id, decodeURIComponent(slug));

  if (rest === '/project' && method === 'PUT') {
    // Replace the project's whole loopwind folder (what `loopwind push` does).
    const files = validateFiles((await readJson<{ files?: unknown }>(req)).files);
    const saved = await updateBundle(env, project.id, () => files);
    return json({ templates: listTemplates(saved) });
  }
  if (rest === '/download' && method === 'GET') {
    // The project as a zip of loopwind/… (unzip in a repo, then render locally with the CLI).
    const { files } = await loadBundle(env, project.id);
    return projectZipResponse(files, `${team.slug}-${project.slug}`);
  }
  if (rest === '/templates' && method === 'GET') {
    const { files } = await loadBundle(env, project.id);
    return json({ templates: describeTemplates(files), config: files['loopwind.json'] ?? null });
  }
  if (rest === '/templates' && method === 'POST') {
    // Copy from the library: { from: "countdown", as?: "my-countdown", overwrite?: true }
    const { from, as, overwrite } = await readJson<{ from?: string; as?: string; overwrite?: boolean }>(req);
    if (!from) throw new HttpError(400, '`from` (a library template name) is required');
    return json(await useLibraryTemplate(env, project, from, { as, overwrite }), 201);
  }
  const tpl = rest.match(/^\/templates\/([^/]+)$/);
  if (tpl) {
    const name = decodeURIComponent(tpl[1]);
    if (method === 'GET') return json(await getTemplate(env, project, name));
    if (method === 'PUT') return json(await saveTemplate(env, project, name, (await readJson<{ files?: unknown }>(req)).files));
    if (method === 'DELETE') return json(await deleteTemplate(env, project, name));
  }
  if (rest === '/render' && method === 'POST') {
    const body = await readJson<RenderInput>(req);
    return json(await renderTemplate(env, team, project, origin, { ...body, source: 'api' }));
  }
  if (rest === '/renders' && method === 'GET') {
    const limit = Number(url.searchParams.get('limit')) || 20;
    const rows = await recentRenders(env, { projectId: project.id, template: url.searchParams.get('template') ?? undefined }, limit);
    return json({ renders: rows.map((r) => renderJson(origin, r)) });
  }

  throw new HttpError(404, 'Not found');
}
