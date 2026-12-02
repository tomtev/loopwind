/** Rendering and template operations shared by the API, MCP server and dashboard. */
import { getContainer } from '@cloudflare/containers';
import { assertCanRender, chargeRender } from './lib/billing';
import { type Env, type Project, type Team, HttpError, sha256 } from './lib/env';
import { libraryFiles, withDependencies } from './lib/library';
import {
  type Files, assertTemplateName, listTemplates, loadBundle, templateFiles, updateBundle, validateFiles, withoutTemplate,
} from './lib/project';
import { templateInfo } from './lib/template-meta';

export const EXT_TYPES: Record<string, string> = {
  mp4: 'video/mp4', gif: 'image/gif', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml',
};

export interface RenderInput {
  template: string;
  props?: Record<string, unknown>;
  format?: string;
  /** Render these files instead of the project's stored templates (one-off renders). */
  files?: Files;
  source?: 'api' | 'mcp' | 'dashboard';
}

export interface RenderResult {
  url: string;
  cached: boolean;
  bytes: number;
  format: string;
  renderMs?: number | null;
  totalMs?: number;
  /** What this render cost in micro-dollars (0 when cached or self-hosted). */
  costMicros: number;
  log?: string;
}

export async function renderTemplate(env: Env, team: Team, project: Project, origin: string, input: RenderInput): Promise<RenderResult> {
  const { template, props = {}, files: inlineFiles, source = 'api' } = input;
  if (typeof template !== 'string') throw new HttpError(400, '`template` is required');
  assertTemplateName(template);
  if (typeof props !== 'object' || props === null || Array.isArray(props)) throw new HttpError(400, '`props` must be an object');

  // The whole project folder goes along so template('other') imports resolve.
  let filesText: string;
  let files: Files;
  if (inlineFiles !== undefined) {
    files = validateFiles(inlineFiles);
    filesText = JSON.stringify({ files });
  } else {
    const bundle = await loadBundle(env, project.id);
    files = bundle.files;
    filesText = bundle.text;
  }
  const src = files[`templates/${template}/template.tsx`];
  if (!src) throw new HttpError(404, `Template not found: ${template}`);
  const format = input.format ?? (templateInfo(src).type === 'image' ? 'png' : 'mp4');
  if (!EXT_TYPES[format]) throw new HttpError(400, `Unsupported format: ${format}`);

  // Same files + template + props + format => same output. Render once, serve forever.
  const renderKey = await sha256(`${filesText}\n${JSON.stringify({ template, props, format })}`);
  const id = `${renderKey}.${format}`;
  const key = `renders/${id}`;
  const url = `${origin}/platform/v/${id}`;
  const log = (bytes: number | null, renderMs: number | null, cached: boolean, cost: number | null = null) =>
    env.DB.prepare(
      'INSERT INTO renders (team_id, project_id, render_key, template, format, bytes, render_ms, cached, source, cost_micros, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    ).bind(team.id, project.id, id, template, format, bytes, renderMs, cached ? 1 : 0, source, cost, Date.now()).run();

  const existing = await env.RENDERS.head(key);
  if (existing) {
    await log(existing.size, null, true);
    return { url, cached: true, bytes: existing.size, format, costMicros: 0 };
  }

  await assertCanRender(env, team);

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
    const body = (await res.json().catch(() => ({}))) as { error?: string; log?: string };
    throw new HttpError(res.status === 422 ? 422 : 502, body.error ?? `Render failed (${res.status})`, body.log ? { log: body.log } : undefined);
  }

  const bytes = await res.arrayBuffer();
  await env.RENDERS.put(key, bytes, { httpMetadata: { contentType: EXT_TYPES[format] } });
  const renderMs = Number(res.headers.get('x-render-ms')) || null;
  // Billed by render time: the container's own measurement, falling back to the round trip.
  const costMicros = await chargeRender(env, team.id, renderMs ?? Date.now() - started);
  await log(bytes.byteLength, renderMs, false, costMicros || null);
  return {
    url, cached: false, bytes: bytes.byteLength, format, renderMs, totalMs: Date.now() - started, costMicros,
    log: decodeURIComponent(res.headers.get('x-render-log') ?? '') || undefined,
  };
}

export interface RenderRow {
  render_key: string;
  template: string;
  format: string;
  bytes: number | null;
  render_ms: number | null;
  cached: number;
  source: string | null;
  cost_micros: number | null;
  created_at: number;
  project_slug?: string;
}

export async function recentRenders(env: Env, where: { projectId?: string; teamId?: string; template?: string }, limit = 20): Promise<RenderRow[]> {
  const conds: string[] = [];
  const binds: unknown[] = [];
  if (where.projectId) conds.push('r.project_id = ?'), binds.push(where.projectId);
  if (where.teamId) conds.push('r.team_id = ?'), binds.push(where.teamId);
  if (where.template) conds.push('r.template = ?'), binds.push(where.template);
  const { results } = await env.DB.prepare(
    `SELECT r.render_key, r.template, r.format, r.bytes, r.render_ms, r.cached, r.source, r.cost_micros, r.created_at, p.slug AS project_slug
     FROM renders r LEFT JOIN projects p ON p.id = r.project_id
     WHERE ${conds.join(' AND ') || '1'} ORDER BY r.created_at DESC LIMIT ?`,
  ).bind(...binds, Math.min(limit, 100)).all<RenderRow>();
  return results;
}

export const renderJson = (origin: string, r: RenderRow) => ({
  url: `${origin}/platform/v/${r.render_key}`, template: r.template, format: r.format, bytes: r.bytes, renderMs: r.render_ms,
  cached: !!r.cached, costUsd: (r.cost_micros ?? 0) / 1e6, source: r.source, project: r.project_slug, createdAt: new Date(r.created_at).toISOString(),
});

// ── Templates in a project ──────────────────────────────────────────────────

export function describeTemplates(files: Files) {
  return listTemplates(files).map((t) => {
    const info = templateInfo(files[`templates/${t.name}/template.tsx`] ?? '');
    return { name: t.name, files: t.files, ...info };
  });
}

export async function getTemplate(env: Env, project: Project, name: string) {
  assertTemplateName(name);
  const files = templateFiles((await loadBundle(env, project.id)).files, name);
  if (!files['template.tsx']) throw new HttpError(404, `Template not found: ${name}`);
  return { name, ...templateInfo(files['template.tsx']), files };
}

/** Replace one template folder. Paths are relative to it. */
export async function saveTemplate(env: Env, project: Project, name: string, rawFiles: unknown) {
  assertTemplateName(name);
  const files = validateFiles(rawFiles);
  if (!files['template.tsx']) throw new HttpError(400, '`files` must include template.tsx');
  const saved = await updateBundle(env, project.id, (all) => {
    const next = withoutTemplate(all, name);
    for (const [p, c] of Object.entries(files)) next[`templates/${name}/${p}`] = c;
    return next;
  });
  return { name, files: Object.keys(templateFiles(saved, name)), ...templateInfo(files['template.tsx']) };
}

export async function deleteTemplate(env: Env, project: Project, name: string) {
  assertTemplateName(name);
  let found = false;
  await updateBundle(env, project.id, (all) => {
    const next = withoutTemplate(all, name);
    found = Object.keys(next).length !== Object.keys(all).length;
    return next;
  });
  if (!found) throw new HttpError(404, `Template not found: ${name}`);
  return { deleted: name };
}

/**
 * Copy a library template (and the templates it embeds) into a project. Existing templates with
 * the same name are kept unless `overwrite` is set; `as` renames the main template.
 */
export async function useLibraryTemplate(env: Env, project: Project, name: string, opts: { as?: string; overwrite?: boolean } = {}) {
  const target = opts.as ?? name;
  assertTemplateName(target);
  const names = await withDependencies(env, name);
  if (!names.length) throw new HttpError(404, `No library template named "${name}"`);
  const copies = await Promise.all(names.map(async (n) => [n, await libraryFiles(env, n)] as const));
  const added: string[] = [];
  const skipped: string[] = [];
  await updateBundle(env, project.id, (all) => {
    added.length = skipped.length = 0;
    let next = all;
    for (const [n, files] of copies) {
      const dest = n === name ? target : n;
      if (all[`templates/${dest}/template.tsx`] && !(opts.overwrite && n === name)) {
        skipped.push(dest);
        continue;
      }
      next = withoutTemplate(next, dest);
      for (const [p, c] of Object.entries(files)) next[`templates/${dest}/${p}`] = c;
      added.push(dest);
    }
    return next;
  });
  return { added, skipped };
}
