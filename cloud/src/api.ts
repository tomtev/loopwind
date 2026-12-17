/**
 * JSON API at /platform/api, authenticated with team API keys (`Authorization: Bearer lw_...`).
 * Project routes live under /projects/<slug>/...; the unprefixed ones (/templates, /render, ...)
 * use the team's "default" project, so older clients keep working.
 */
import { ASSET_LIMITS, assetJson, assetUsage, createUploadLink, deleteAsset, listAssets, readLimited, storeAsset } from './lib/assets';
import { effectiveFiles, withoutTeamTheme } from './lib/theme';
import { cancelJob, getJob, jobJson, renderAndWait, teamJobs } from './jobs';
import { projectZipResponse } from './lib/zip';
import { createProject, getProject, listProjects, teamForApiKey, createTeam, createApiKey, requireAdmin, membership, teamsForUser, requireRole } from './lib/teams';
import { startLogin, pollLogin, userForCliToken, revokeCliTokenByValue } from './lib/cli-auth';
import { type Env, type Role, type Team, type User, HttpError, json, readJson } from './lib/env';
import { loadLibrary, libraryTemplate, search, summarize } from './lib/library';
import { listTemplates, updateBundle, validateFiles, loadBundle, replaceBundle } from './lib/project';
import { templateInfo } from './lib/template-meta';
import { webhookSecret, webhookUrl } from './lib/webhooks';
import { balance, isMetered, planFor, usage } from './lib/billing';
import {
  type RenderInput, deleteTemplate, describeTemplates, getTemplate, recentRenders, renderJson, saveTemplate, useLibraryTemplate,
} from './render';

const LEGACY = /^\/(project|templates(?:\/[^/]+)?|render|renders)$/;

export const isApiPath = (path: string) =>
  path === '/me' || path === '/teams' || path.startsWith('/assets') || path.startsWith('/cli/') || path.startsWith('/projects') || path.startsWith('/library') || path.startsWith('/webhook-secret') || path.startsWith('/admin/') || LEGACY.test(path);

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

  // `loopwind login` (device sign-in): no key yet.
  if (path === '/cli/login' && method === 'POST') {
    const { name } = await readJson<{ name?: string }>(req).catch(() => ({ name: undefined }));
    return json(await startLogin(env, origin, String(name ?? 'loopwind CLI')));
  }
  if (path === '/cli/token' && method === 'POST') {
    const { deviceCode } = await readJson<{ deviceCode?: string }>(req);
    return json(await pollLogin(env, String(deviceCode ?? '')));
  }

  // Team API keys (lw_…) act as their team. Personal CLI tokens (lwu_…) act as the person, in the team
  // named by the x-loopwind-team header (a slug), with their role there.
  const token = req.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1] ?? '';
  const user = await userForCliToken(env, token, ctx);
  if (user) {
    if (path === '/cli/logout' && method === 'POST') {
      await revokeCliTokenByValue(env, token);
      return json({ ok: true });
    }
    if (path === '/teams' && method === 'POST') {
      const { name } = await readJson<{ name?: string }>(req);
      const t = await createTeam(env, String(name ?? ''), user.id);
      return json({ slug: t.slug, name: t.name, role: 'owner' }, 201);
    }
    if (path === '/teams' && method === 'GET') {
      const teams = await teamsForUser(env, user.id);
      return json({ teams: teams.map((t) => ({ slug: t.slug, name: t.name, role: t.role })) });
    }
    const slug = req.headers.get('x-loopwind-team');
    if (path === '/me' && method === 'GET' && !slug) {
      return json({ user: { email: user.email, name: user.name }, teams: (await teamsForUser(env, user.id)).map((t) => ({ slug: t.slug, name: t.name, role: t.role })) });
    }
    if (!slug) throw new HttpError(400, 'Pick a team: send the x-loopwind-team header (run `loopwind link`).');
    const m = await membership(env, user.id, slug);
    if (!m) throw new HttpError(404, `You're not a member of team "${slug}"`);
    return teamRoutes(req, env, url, origin, m.team, m.role, user);
  }
  const keyTeam = await teamForApiKey(env, token, ctx);
  if (!keyTeam) throw new HttpError(401, 'Missing or invalid API key');
  return teamRoutes(req, env, url, origin, keyTeam, 'owner', null);
}

async function teamRoutes(req: Request, env: Env, url: URL, origin: string, team: Team, role: Role, user: User | null): Promise<Response> {
  const { pathname: path } = url;
  const method = req.method;

  if (path === '/me' && method === 'GET') {
    const plan = planFor(team);
    const use = await usage(env, team.id);
    return json({
      team: { id: team.id, name: team.name, slug: team.slug },
      ...(user ? { user: { email: user.email, name: user.name }, role } : {}),
      plan: isMetered(env, team) ? { id: plan.id, name: plan.name } : { id: 'unmetered', name: 'Unmetered' },
      creditUsd: isMetered(env, team) ? balance(team) / 1e6 : null,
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

  // Render jobs (team-wide).
  if (path === '/jobs' && method === 'GET') {
    const jobs = await teamJobs(env, team.id, { recentMs: 24 * 60 * 60 * 1000, limit: Math.min(Number(url.searchParams.get('limit')) || 20, 100) });
    return json({ jobs: jobs.map((j) => jobJson(origin, j)) });
  }
  const jobPath = path.match(/^\/jobs\/([\w-]+)(\/cancel)?$/);
  if (jobPath && method === 'GET' && !jobPath[2]) return json(jobJson(origin, await getJob(env, team.id, jobPath[1])));
  if (jobPath && method === 'POST' && jobPath[2]) return json(jobJson(origin, await cancelJob(env, team.id, jobPath[1])));

  // Webhook signing secret (whsec_…): GET it, or rotate it. Every render webhook of the team is signed with it.
  if (path === '/webhook-secret' && method === 'GET') {
    requireRole(role, 'admin');
    return json({ secret: await webhookSecret(env, team.id) });
  }
  if (path === '/webhook-secret/rotate' && method === 'POST') {
    requireRole(role, 'admin');
    return json({ secret: await webhookSecret(env, team.id, true) });
  }

  // Assets: upload images/videos to use as props (POST the raw file, ?name=photo.png), list, delete.
  if (path === '/assets' && method === 'GET') return json({ assets: (await listAssets(env, team.id)).map((a) => assetJson(origin, a)), usage: await assetUsage(env, team.id) });
  if (path === '/assets' && method === 'POST') {
    const row = await storeAsset(env, team.id, await readLimited(req.body, ASSET_LIMITS.videoBytes), url.searchParams.get('name'));
    return json(assetJson(origin, row), 201);
  }
  if (path === '/assets/upload-url' && method === 'POST') return json(await createUploadLink(env, team.id, origin, url.searchParams.get('name') ?? undefined));
  const assetDel = path.match(/^\/assets\/([a-f0-9]{64})$/);
  if (assetDel && method === 'DELETE') return json(await deleteAsset(env, team.id, assetDel[1]));

  if (path === '/projects' && method === 'GET') {
    return json({ projects: (await listProjects(env, team.id)).map((p) => ({ slug: p.slug, name: p.name })) });
  }
  if (path === '/projects' && method === 'POST') {
    requireRole(role, 'admin');
    const { name } = await readJson<{ name?: string }>(req);
    const p = await createProject(env, team, String(name ?? ''));
    return json({ slug: p.slug, name: p.name }, 201);
  }

  let slug = 'default';
  let rest = path;
  const scoped = path.match(/^\/projects\/([^/]+)(\/.*)$/);
  if (scoped) [, slug, rest] = scoped;
  const project = await getProject(env, team.id, decodeURIComponent(slug));

  if (rest === '/project' && method === 'GET') {
    // The whole loopwind folder and its version (what `loopwind pull` reads).
    // loopwind.json comes with the team's brand theme merged in, so local renders match the cloud.
    const { files: stored, etag } = await loadBundle(env, project.id);
    const { files } = await effectiveFiles(env, team.id, stored);
    return json({ project: { slug: project.slug, name: project.name }, version: etag, files });
  }
  if (rest === '/project' && method === 'PUT') {
    // Replace the project's whole loopwind folder (what `loopwind push` does). With baseVersion, refuse
    // to overwrite changes made in the cloud since (409 with the current version).
    const body = await readJson<{ files?: unknown; baseVersion?: string | null }>(req);
    // Values the same as the team theme (merged in by pull) are not saved as project overrides.
    const files = await withoutTeamTheme(env, team.id, validateFiles(body.files));
    if ('baseVersion' in body) {
      const version = await replaceBundle(env, project.id, files, body.baseVersion ?? null);
      return json({ templates: listTemplates(files), version });
    }
    const saved = await updateBundle(env, project.id, () => files);
    return json({ templates: listTemplates(saved), version: (await loadBundle(env, project.id)).etag });
  }
  if (rest === '/download' && method === 'GET') {
    // The project as a zip of loopwind/… (unzip in a repo, then render locally with the CLI), team theme included.
    const { files } = await effectiveFiles(env, team.id, (await loadBundle(env, project.id)).files);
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
    // Renders run as jobs. By default this waits for the result (up to 10 minutes); with
    // "wait": false it answers 202 with the job right away: poll GET /jobs/<id>, or cancel it.
    // With "webhook": "https://…" the finished job is POSTed there, and the default is not to wait.
    const body = await readJson<RenderInput & { wait?: boolean; webhook?: string }>(req);
    const webhook = webhookUrl(body.webhook);
    // With inline `files` (render --cloud) it's a job like any other: the same per-team limit, and it is
    // billed even if the caller goes away.
    let files;
    if (body.files !== undefined) {
      if (webhook) throw new HttpError(400, '`webhook` works with the project\'s templates, not with inline `files`');
      files = validateFiles(body.files);
    }
    const wait = body.wait ?? !webhook;
    const r = await renderAndWait(env, team, project, origin, { template: body.template, props: body.props, format: body.format, optimize: body.optimize, source: 'api', webhook, files }, wait ? 10 * 60 * 1000 : 0);
    return r.done ? json(r.result) : json({ job: r.job }, 202);
  }
  if (rest === '/renders' && method === 'GET') {
    const limit = Number(url.searchParams.get('limit')) || 20;
    const rows = await recentRenders(env, { projectId: project.id, template: url.searchParams.get('template') ?? undefined }, limit);
    return json({ renders: rows.map((r) => renderJson(origin, r)) });
  }

  throw new HttpError(404, 'Not found');
}
