/** Rendering and template operations shared by the API, MCP server and dashboard. */
import { getContainer } from '@cloudflare/containers';
import { assertCanRender, chargeRender } from './lib/billing';
import { type Env, type Project, type Team, HttpError, randomHex, sha256 } from './lib/env';
import { effectiveFiles } from './lib/theme';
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
  /** Set when running as a job: progress is streamed from the container, and the job can be cancelled. */
  /** Re-compress image output with Cloudflare Images (png, jpg, webp). Part of the cache key. */
  optimize?: boolean;
  /** Return the cached render if there is one, else throw NotCached (after validating and checking credit). */
  cacheOnly?: boolean;
  job?: { id: string; onProgress: (p: RenderProgress) => Promise<boolean | void> | boolean | void };
}

/** From the CLI: a stage name, and frames done/total while rendering video. */
export interface RenderProgress { stage: string; done?: number; total?: number }

export class RenderCancelled extends Error {
  /** What the time it ran before stopping cost (0 when it never started). */
  constructor(message: string, public costMicros = 0) { super(message); }
}
/** Thrown with `cacheOnly` when the render isn't cached yet (after every check that it could run). */
export class NotCached extends Error {}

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
    // The team's brand theme, with this project's overrides, becomes loopwind.json.
    const eff = await effectiveFiles(env, team.id, bundle.files);
    files = eff.files;
    filesText = eff.changed ? JSON.stringify({ files }) : bundle.text;
  }
  const src = files[`templates/${template}/template.tsx`];
  if (!src) throw new HttpError(404, `Template not found: ${template}`);
  const info = templateInfo(src);
  assertWithinLimits(template, info);
  const format = input.format ?? (info.type === 'image' ? 'png' : 'mp4');
  if (!EXT_TYPES[format]) throw new HttpError(400, `Unsupported format: ${format}`);

  // Same files + template + props + format => same output. Render once, serve forever.
  const optimize = !!input.optimize && OPTIMIZABLE.has(format);
  const renderKey = await sha256(`${filesText}\n${JSON.stringify({ template, props, format, ...(optimize ? { optimize } : {}) })}`);
  const id = `${renderKey}.${format}`;
  const key = `renders/${id}`;
  const url = `${origin}/platform/v/${id}`;
  const log = (bytes: number | null, renderMs: number | null, cached: boolean, cost: number | null = null, failed = false) =>
    env.DB.prepare(
      'INSERT INTO renders (team_id, project_id, render_key, template, format, bytes, render_ms, cached, source, cost_micros, props, created_at, failed) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    ).bind(team.id, project.id, id, template, format, bytes, renderMs, cached ? 1 : 0, source, cost, JSON.stringify(props), Date.now(), failed ? 1 : 0).run();

  const existing = await env.RENDERS.head(key);
  if (existing) {
    await log(existing.size, null, true);
    return { url, cached: true, bytes: existing.size, format, costMicros: 0 };
  }

  await assertCanRender(env, team);
  if (input.cacheOnly) throw new NotCached();

  // One container per team: a team's templates sit side by side, and teams are isolated
  // from each other (the container runs customer code and holds no credentials).
  const container = getContainer(env.RENDERER, `team:${team.id}`);
  const started = Date.now();
  // Always streamed: the container reports render time for every outcome (so failures are billed too)
  // and stops the render if this request goes away. Renders are normally jobs (src/jobs.ts).
  const job = input.job ?? { id: `sync_${randomHex(12)}`, onProgress: () => false };
  return finishStreamed(env, team, project, container, job, { files, template, props, format, url, key, id, log, started, optimize });
}

/**
 * Size and length limits, so one render can't run long on our containers. (Every render is also
 * stopped after 5 minutes in the container.) Values the template computes at runtime can't be read
 * here; the timeout still applies to those.
 */
export const LIMITS = { imageMaxSide: 4096, videoMaxSide: 1920, videoMaxSeconds: 60, videoMaxFps: 60 };
function assertWithinLimits(template: string, info: ReturnType<typeof templateInfo>): void {
  const video = info.type === 'video';
  const maxSide = video ? LIMITS.videoMaxSide : LIMITS.imageMaxSide;
  const problems: string[] = [];
  if ((info.width ?? 0) > maxSide || (info.height ?? 0) > maxSide) problems.push(`${info.width}×${info.height} is larger than ${maxSide}px on a side`);
  if (video && (info.duration ?? 0) > LIMITS.videoMaxSeconds) problems.push(`${info.duration}s is longer than ${LIMITS.videoMaxSeconds}s`);
  if (video && (info.fps ?? 0) > LIMITS.videoMaxFps) problems.push(`${info.fps} fps is more than ${LIMITS.videoMaxFps}`);
  if (problems.length) throw new HttpError(422, `${template}: ${problems.join('; ')}. Lower meta.size / meta.video in the template.`);
}

type Stub = ReturnType<typeof getContainer>;

/** Container start failures the platform reports as text (not our server's JSON). */
const NO_INSTANCE = /no Container instance available|max concurrent instance/i;
const START_FAILED = /^Failed to start container|suddenly disconnected/i;

/**
 * Send a request to the team's container. Starting a container can fail when every instance is busy
 * (max_instances) or while it's provisioning: wait and try again a couple of times before giving up.
 */
async function fetchRender(container: Stub, request: () => Request): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const res = await container.fetch(request());
    if (res.ok || attempt >= 2 || (res.headers.get('content-type') ?? '').includes('json')) return res;
    const text = await res.clone().text().catch(() => '');
    if (!(res.status === 503 && NO_INSTANCE.test(text)) && !START_FAILED.test(text)) return res;
    console.warn(`Container start failed (attempt ${attempt + 1}), retrying: ${text.slice(0, 200)}`);
    await new Promise((r) => setTimeout(r, 3000 * (attempt + 1)));
  }
}

/** A failed container response as an HttpError, keeping the container's own message. */
async function containerError(res: Response): Promise<HttpError> {
  const text = await res.text().catch(() => '');
  let body: { error?: string; log?: string } = {};
  try {
    body = JSON.parse(text);
  } catch {
    // The container runtime answers in plain text
  }
  if (res.status === 503 || NO_INSTANCE.test(text)) {
    return new HttpError(503, 'All render machines are busy right now. Try again in a minute.');
  }
  const message = body.error ?? (text.trim() ? text.trim().split('\n')[0].slice(0, 300) : `Render failed (${res.status})`);
  if (!body.error) console.error(`Container error ${res.status}: ${text.slice(0, 500)}`);
  return new HttpError(res.status === 422 ? 422 : 502, message, body.log ? { log: body.log } : undefined);
}

const OPTIMIZABLE = new Set(['png', 'jpg', 'webp']);

/**
 * Save a render to R2, optionally re-compressed by Cloudflare Images first (smaller PNG/JPEG/WebP
 * at the same size). Keeps the original if the optimized file isn't smaller.
 */
async function storeOutput(env: Env, key: string, bytes: ArrayBuffer, format: string, optimize: boolean): Promise<ArrayBuffer> {
  let out = bytes;
  if (optimize && env.IMAGES) {
    try {
      const result = await env.IMAGES.input(new Blob([bytes]).stream())
        .output({ format: EXT_TYPES[format] as 'image/png' | 'image/jpeg' | 'image/webp', quality: format === 'png' ? undefined : 82 });
      const optimized = await result.response().arrayBuffer();
      if (optimized.byteLength > 0 && optimized.byteLength < bytes.byteLength) out = optimized;
    } catch (e) {
      console.warn('Image optimization failed, keeping the original:', (e as Error).message);
    }
  }
  await env.RENDERS.put(key, out, { httpMetadata: { contentType: EXT_TYPES[format] } });
  return out;
}

/** Render in the container with an NDJSON progress stream; onProgress returning true cancels. */
async function finishStreamed(
  env: Env, team: Team, project: Project, container: Stub, job: NonNullable<RenderInput['job']>,
  r: { files: Files; template: string; props: Record<string, unknown>; format: string; url: string; key: string; id: string; started: number; optimize: boolean;
    log: (bytes: number | null, renderMs: number | null, cached: boolean, cost?: number | null, failed?: boolean) => Promise<unknown> },
): Promise<RenderResult> {
  const res = await fetchRender(container, () => new Request('http://container/render', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ files: r.files, template: r.template, props: r.props, format: r.format, jobId: job.id, stream: true }),
  }));
  if (!res.ok || !res.body) {
    throw await containerError(res);
  }
  if (!(res.headers.get('content-type') ?? '').includes('ndjson')) {
    // A container from before progress streaming (during a deploy rollout): it answered with the file.
    const bytes = await storeOutput(env, r.key, await res.arrayBuffer(), r.format, r.optimize);
    const renderMs = Number(res.headers.get('x-render-ms')) || null;
    const costMicros = await chargeRender(env, team.id, renderMs ?? Date.now() - r.started);
    await r.log(bytes.byteLength, renderMs, false, costMicros || null);
    return { url: r.url, cached: false, bytes: bytes.byteLength, format: r.format, renderMs, totalMs: Date.now() - r.started, costMicros };
  }

  type Event = { type: string; stage?: string; done?: number; total?: number; renderMs?: number; bytes?: number; log?: string; error?: string };
  let final: Event | null = null;
  let cancelRequested = false;
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (!line.trim()) continue;
      const event = JSON.parse(line) as Event;
      if (event.type === 'progress') {
        if (!cancelRequested && (await job.onProgress({ stage: event.stage ?? '', done: event.done, total: event.total })) === true) {
          cancelRequested = true;
          await container.fetch(new Request(`http://container/cancel/${job.id}`, { method: 'POST' })).catch(() => {});
        }
      } else final = event;
    }
  }
  // Failed, timed-out and cancelled renders pay for the time they ran, like finished ones.
  // (No final event means the container went away: nothing is charged for that.)
  const chargeStopped = async () => {
    if (final?.renderMs == null) return 0;
    const cost = await chargeRender(env, team.id, final.renderMs);
    await r.log(null, final.renderMs, false, cost || null, true);
    return cost;
  };
  if (!final || final.type === 'cancelled' || (cancelRequested && final.type !== 'done')) throw new RenderCancelled('Cancelled', await chargeStopped());
  if (final.type === 'error') {
    const costMicros = await chargeStopped();
    throw new HttpError(422, final.error ?? 'Render failed', { ...(final.log ? { log: final.log } : {}), costMicros });
  }

  const out = await container.fetch(new Request(`http://container/result/${job.id}`));
  if (!out.ok) throw new HttpError(502, 'Render finished but the output was lost');
  const bytes = await storeOutput(env, r.key, await out.arrayBuffer(), r.format, r.optimize);
  const renderMs = final.renderMs ?? null;
  const costMicros = await chargeRender(env, team.id, renderMs ?? Date.now() - r.started);
  await r.log(bytes.byteLength, renderMs, false, costMicros || null);
  return { url: r.url, cached: false, bytes: bytes.byteLength, format: r.format, renderMs, totalMs: Date.now() - r.started, costMicros, log: final.log || undefined };
}

export interface RenderRow {
  render_key: string;
  detached?: number;
  template: string;
  format: string;
  bytes: number | null;
  render_ms: number | null;
  cached: number;
  source: string | null;
  cost_micros: number | null;
  props: string | null;
  created_at: number;
  project_slug?: string;
}

export async function recentRenders(env: Env, where: { projectId?: string; teamId?: string; template?: string }, limit = 20): Promise<RenderRow[]> {
  const conds: string[] = [];
  const binds: unknown[] = [];
  if (where.projectId) conds.push('r.project_id = ?'), binds.push(where.projectId);
  if (where.teamId) conds.push('r.team_id = ?'), binds.push(where.teamId);
  conds.push('r.failed = 0');
  // A template's history only covers the template as it is now: not one deleted earlier under the same name.
  if (where.template) conds.push('r.template = ? AND r.detached = 0'), binds.push(where.template);
  const { results } = await env.DB.prepare(
    `SELECT r.render_key, r.template, r.format, r.bytes, r.render_ms, r.cached, r.source, r.cost_micros, r.props, r.created_at, r.detached, p.slug AS project_slug
     FROM renders r LEFT JOIN projects p ON p.id = r.project_id
     WHERE ${conds.join(' AND ') || '1'} ORDER BY r.created_at DESC LIMIT ?`,
  ).bind(...binds, Math.min(limit, 100)).all<RenderRow>();
  return results;
}

export const parseProps = (text: string | null): Record<string, unknown> => {
  try { return text ? JSON.parse(text) : {}; } catch { return {}; }
};

export const renderJson = (origin: string, r: RenderRow) => ({
  url: `${origin}/platform/v/${r.render_key}`, template: r.template, format: r.format, bytes: r.bytes, renderMs: r.render_ms,
  cached: !!r.cached, costUsd: (r.cost_micros ?? 0) / 1e6, source: r.source, project: r.project_slug, props: parseProps(r.props), createdAt: new Date(r.created_at).toISOString(),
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
  // Its renders stay in the history, but a new template with this name starts fresh.
  await env.DB.prepare('UPDATE renders SET detached = 1 WHERE project_id = ? AND template = ?').bind(project.id, name).run();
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

/** Copy a template (and the project templates it embeds with template('…')) into another project. */
export async function copyProjectTemplate(env: Env, from: Project, to: Project, name: string, opts: { as?: string; overwrite?: boolean } = {}) {
  const target = opts.as ?? name;
  assertTemplateName(target);
  const { files: source } = await loadBundle(env, from.id);
  if (!source[`templates/${name}/template.tsx`]) throw new HttpError(404, `Template not found: ${name}`);
  const names: string[] = [];
  const visit = (n: string) => {
    const src = source[`templates/${n}/template.tsx`];
    if (names.includes(n) || !src) return;
    names.push(n);
    for (const m of src.matchAll(/\btemplate\(\s*['"`]([\w.-]+)['"`]/g)) visit(m[1]);
  };
  visit(name);
  const added: string[] = [];
  const skipped: string[] = [];
  await updateBundle(env, to.id, (all) => {
    added.length = skipped.length = 0;
    let next = all;
    for (const n of names) {
      const dest = n === name ? target : n;
      if (from.id === to.id && dest === n) { skipped.push(dest); continue; }
      if (all[`templates/${dest}/template.tsx`] && !(opts.overwrite && n === name)) { skipped.push(dest); continue; }
      next = withoutTemplate(next, dest);
      for (const [p, c] of Object.entries(templateFiles(source, n))) next[`templates/${dest}/${p}`] = c;
      added.push(dest);
    }
    return next;
  });
  return { added, skipped };
}

/** loopwind.json of a project (theme colors, fonts…); validated as a JSON object. */
export async function saveProjectConfig(env: Env, project: Project, text: string) {
  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch (e) { throw new HttpError(400, `loopwind.json is not valid JSON: ${(e as Error).message}`); }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new HttpError(400, 'loopwind.json must be a JSON object');
  const pretty = JSON.stringify(parsed, null, 2) + '\n';
  await updateBundle(env, project.id, (all) => ({ ...all, 'loopwind.json': pretty }));
  return parsed;
}
