/**
 * Render jobs. A job row in D1 + a message on the RENDER_JOBS queue; the queue consumer runs the render
 * in the team's container, streaming progress into the row. Pages poll the row, so a render keeps going
 * (and stays visible) when you leave the page, and it can be cancelled while queued or running.
 */
import { type Env, type Project, type Team, HttpError, TEAM_SELECT, randomHex } from './lib/env';
import { NotCached, RenderCancelled, type RenderInput, type RenderResult, renderTemplate } from './render';
import type { Files } from './lib/project';
import { WEBHOOK_ATTEMPTS, WEBHOOK_TIMEOUT_MS, signWebhook, webhookSecret } from './lib/webhooks';

export type JobStatus = 'queued' | 'running' | 'done' | 'failed' | 'cancelled';

export interface JobRow {
  id: string;
  team_id: string;
  project_id: string;
  template: string;
  props: string;
  format: string | null;
  optimize: number;
  /** 1: rendered from files sent with the request (kept in R2 at job-files/<id>.json until it finishes). */
  inline: number;
  source: string;
  status: JobStatus;
  cancel_requested: number;
  stage: string | null;
  done: number | null;
  total: number | null;
  render_key: string | null;
  bytes: number | null;
  render_ms: number | null;
  cost_micros: number | null;
  cached: number;
  error: string | null;
  log: string | null;
  created_at: number;
  started_at: number | null;
  updated_at: number;
  finished_at: number | null;
  webhook_url: string | null;
  /** pending (job still running) → sending (queued for delivery) → delivered | failed */
  webhook_status: 'pending' | 'sending' | 'delivered' | 'failed' | null;
  webhook_attempts: number;
  webhook_error: string | null;
  project_slug?: string;
}

/** A render to run, or a finished job's webhook to deliver. */
export type JobMessage = { jobId: string } | { webhook: string };

const ACTIVE: JobStatus[] = ['queued', 'running'];
/** A running job whose progress hasn't moved for this long lost its consumer. */
const STALE_MS = 3 * 60 * 1000;

const now = () => Date.now();

/** 0..1, weighting video frames as most of the work. */
export function jobProgress(j: JobRow): number {
  if (j.status === 'done') return 1;
  if (j.status !== 'running') return 0;
  if (j.total && j.done != null) {
    const frames = j.done / j.total;
    return /encod/i.test(j.stage ?? '') ? 0.9 + frames * 0.1 : 0.05 + frames * 0.85;
  }
  return 0.03;
}

export function stageLabel(j: JobRow): string {
  if (j.status === 'queued') return j.stage === 'Retrying' ? 'Retrying…' : 'Queued';
  if (j.status === 'done') return j.cached ? 'Done (cached)' : 'Done';
  if (j.status === 'failed') return 'Failed';
  if (j.status === 'cancelled') return 'Cancelled';
  if (j.cancel_requested) return 'Cancelling…';
  const stage = (j.stage ?? 'Starting').replace(/^Generating SVGs$/, 'Rendering frames');
  return j.total ? `${stage} ${j.done ?? 0}/${j.total}` : stage;
}

export function jobJson(origin: string, j: JobRow) {
  return {
    id: j.id,
    status: j.status,
    stage: stageLabel(j),
    progress: Math.round(jobProgress(j) * 1000) / 1000,
    frames: j.total ? { done: j.done ?? 0, total: j.total } : null,
    template: j.template,
    project: j.project_slug,
    format: j.format,
    optimize: !!j.optimize,
    props: JSON.parse(j.props || '{}'),
    url: j.render_key ? `${origin}/platform/v/${j.render_key}` : null,
    renderKey: j.render_key,
    cached: !!j.cached,
    bytes: j.bytes,
    renderMs: j.render_ms,
    costUsd: (j.cost_micros ?? 0) / 1e6,
    error: j.error,
    log: j.log,
    cancelRequested: !!j.cancel_requested,
    createdAt: new Date(j.created_at).toISOString(),
    finishedAt: j.finished_at ? new Date(j.finished_at).toISOString() : null,
    webhook: j.webhook_url
      ? { url: j.webhook_url, status: j.webhook_status === 'sending' ? 'pending' : j.webhook_status, attempts: j.webhook_attempts, error: j.webhook_error }
      : null,
  };
}

const SELECT = `SELECT j.*, p.slug AS project_slug FROM jobs j LEFT JOIN projects p ON p.id = j.project_id`;

export async function getJob(env: Env, teamId: string, id: string): Promise<JobRow> {
  const job = await env.DB.prepare(`${SELECT} WHERE j.team_id = ? AND j.id = ?`).bind(teamId, id).first<JobRow>();
  if (!job) throw new HttpError(404, `Job not found: ${id}`);
  return reap(env, job);
}

/** Active jobs plus ones finished in the last `recentMs`, newest first. */
export async function teamJobs(env: Env, teamId: string, opts: { recentMs?: number; limit?: number; projectId?: string; template?: string } = {}): Promise<JobRow[]> {
  const since = now() - (opts.recentMs ?? 0);
  const conds = ['j.team_id = ?', `(j.status IN ('queued','running') OR j.finished_at >= ?)`];
  const binds: unknown[] = [teamId, since];
  if (opts.projectId) conds.push('j.project_id = ?'), binds.push(opts.projectId);
  if (opts.template) conds.push('j.template = ?'), binds.push(opts.template);
  const { results } = await env.DB.prepare(`${SELECT} WHERE ${conds.join(' AND ')} ORDER BY j.created_at DESC LIMIT ?`).bind(...binds, opts.limit ?? 20).all<JobRow>();
  return Promise.all(results.map((j) => reap(env, j)));
}

async function reap(env: Env, job: JobRow): Promise<JobRow> {
  if (job.status === 'running' && now() - job.updated_at > STALE_MS) {
    await finish(env, job.id, { status: 'failed', error: 'The render stopped responding' });
    return { ...job, status: 'failed', error: 'The render stopped responding' };
  }
  return job;
}

const jobFilesKey = (id: string) => `job-files/${id}.json`;

async function finish(env: Env, id: string, f: { status: JobStatus; error?: string; log?: string; result?: RenderResult; costMicros?: number }) {
  const r = f.result;
  const row = await env.DB.prepare(
    `UPDATE jobs SET status = ?, error = ?, log = ?, render_key = ?, bytes = ?, render_ms = ?, cost_micros = ?, cached = ?, finished_at = ?, updated_at = ? WHERE id = ? RETURNING inline`,
  ).bind(
    f.status, f.error ?? null, f.log ?? r?.log ?? null, r ? r.url.split('/').pop()! : null, r?.bytes ?? null, r?.renderMs ?? null,
    r?.costMicros ?? (f.costMicros || null), r?.cached ? 1 : 0, now(), now(), id,
  ).first<{ inline: number }>();
  if (row?.inline) await env.RENDERS.delete(jobFilesKey(id));
  await sendWebhook(env, id);
}

/** Hand a finished job's webhook to the queue, once however many times the job is finished (a reaped job can still finish). */
async function sendWebhook(env: Env, id: string) {
  const hook = await env.DB.prepare(`UPDATE jobs SET webhook_status = 'sending' WHERE id = ? AND webhook_status = 'pending' RETURNING id`).bind(id).first();
  if (hook) await env.RENDER_JOBS.send({ webhook: id } satisfies JobMessage);
}

export type JobInput = Pick<RenderInput, 'template' | 'props' | 'format' | 'source' | 'optimize'> & {
  webhook?: string;
  /** Render these files instead of the project's templates (`loopwind render --cloud`). */
  files?: Files;
};

/**
 * Start a render. Cached renders finish immediately; everything else is queued. Validation and credit
 * errors are thrown here, so callers see them right away.
 */
export async function createJob(
  env: Env, team: Team, project: Project, origin: string,
  input: JobInput, userId?: string,
): Promise<JobRow> {
  const id = `job_${randomHex(12)}`;
  const t = now();
  let cached: RenderResult | null = null;
  try {
    cached = await renderTemplate(env, team, project, origin, { ...input, cacheOnly: true });
  } catch (e) {
    if (!(e instanceof NotCached)) throw e;
  }
  if (!cached) {
    // A team can't flood the queue: a few renders at a time (each team has one container anyway).
    const busy = await env.DB.prepare(`SELECT COUNT(*) AS n FROM jobs WHERE team_id = ? AND status IN ('queued', 'running') AND updated_at > ?`)
      .bind(team.id, t - STALE_MS).first<{ n: number }>();
    if ((busy?.n ?? 0) >= MAX_ACTIVE_JOBS) {
      throw new HttpError(429, `${busy!.n} renders are already queued or running for this team. Wait for one to finish (or cancel one), then try again.`);
    }
  }
  const inline = !cached && input.files !== undefined;
  // The queue consumer reads the files from here; finish() deletes them.
  if (inline) await env.RENDERS.put(jobFilesKey(id), JSON.stringify(input.files), { httpMetadata: { contentType: 'application/json' } });
  await env.DB.prepare(
    `INSERT INTO jobs (id, team_id, project_id, template, props, format, optimize, inline, source, created_by, status, created_at, updated_at, started_at, webhook_url, webhook_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).bind(id, team.id, project.id, input.template, JSON.stringify(input.props ?? {}), input.format ?? null, input.optimize ? 1 : 0, inline ? 1 : 0, input.source ?? 'api', userId ?? null,
    cached ? 'done' : 'queued', t, t, cached ? t : null, input.webhook ?? null, input.webhook ? 'pending' : null).run();
  if (cached) await finish(env, id, { status: 'done', result: cached });
  else await env.RENDER_JOBS.send({ jobId: id } satisfies JobMessage);
  return getJob(env, team.id, id);
}

export async function cancelJob(env: Env, teamId: string, id: string): Promise<JobRow> {
  const job = await getJob(env, teamId, id);
  if (job.status === 'queued') {
    const row = await env.DB.prepare(`UPDATE jobs SET status = 'cancelled', finished_at = ?, updated_at = ? WHERE id = ? AND status = 'queued' RETURNING id`).bind(now(), now(), id).first();
    if (row) await sendWebhook(env, id);
  } else if (job.status === 'running') {
    await env.DB.prepare(`UPDATE jobs SET cancel_requested = 1, updated_at = ? WHERE id = ?`).bind(now(), id).run();
  }
  return getJob(env, teamId, id);
}

/** For the API and MCP, which answer with the finished render: wait for the job (or give up). */
export async function waitForJob(env: Env, teamId: string, id: string, timeoutMs = 10 * 60 * 1000): Promise<JobRow> {
  const until = now() + timeoutMs;
  for (let delay = 400; ; delay = Math.min(delay * 1.5, 2000)) {
    const job = await getJob(env, teamId, id);
    if (!ACTIVE.includes(job.status) || now() > until) return job;
    await new Promise((r) => setTimeout(r, delay));
  }
}

/** Container restarts (deploys, evictions) and dropped connections: worth another try. */
const TRANSIENT = /max(imum)? .*instances|no .*instance.* available|reset because its code was updated|network connection lost|container .*(not running|stopped|crashed)|internal error|durable object .*(reset|overloaded)|connection (reset|refused)/i;
export const MAX_ATTEMPTS = 3;
/** Queued + running renders per team. */
export const MAX_ACTIVE_JOBS = 4;

/** Queue consumer: run one job. Returns 'retry' for transient failures (the job goes back to queued). */
export async function runJob(env: Env, jobId: string, origin: string, attempt = 1): Promise<'retry' | void> {
  const claimed = await env.DB.prepare(
    `UPDATE jobs SET status = 'running', started_at = ?, updated_at = ?, stage = 'Starting' WHERE id = ? AND status = 'queued' RETURNING *`,
  ).bind(now(), now(), jobId).first<JobRow>();
  if (!claimed) return; // cancelled while queued, or already handled
  try {
    const team = await env.DB.prepare(`${TEAM_SELECT} WHERE id = ?`).bind(claimed.team_id).first<Team>();
    const project = await env.DB.prepare('SELECT * FROM projects WHERE id = ?').bind(claimed.project_id).first<Project>();
    if (!team || !project) throw new HttpError(404, 'The project no longer exists');

    let files: Files | undefined;
    if (claimed.inline) {
      const stored = await env.RENDERS.get(jobFilesKey(jobId));
      if (!stored) throw new HttpError(410, 'The files sent with this render are gone');
      files = await stored.json<Files>();
    }

    let lastWrite = 0;
    const result = await renderTemplate(env, team, project, origin, {
      files,
      template: claimed.template,
      props: JSON.parse(claimed.props),
      format: claimed.format ?? undefined,
      optimize: !!claimed.optimize,
      source: claimed.source as RenderInput['source'],
      job: {
        id: jobId,
        // Write progress at most once a second; the write also tells us whether a cancel was asked for.
        onProgress: async (p) => {
          const final = p.total != null && p.done === p.total;
          if (now() - lastWrite < 1000 && !final) return false;
          lastWrite = now();
          const row = await env.DB.prepare(
            'UPDATE jobs SET stage = ?, done = ?, total = ?, updated_at = ? WHERE id = ? RETURNING cancel_requested',
          ).bind(p.stage, p.done ?? null, p.total ?? null, now(), jobId).first<{ cancel_requested: number }>();
          return row?.cancel_requested === 1;
        },
      },
    });
    await finish(env, jobId, { status: 'done', result });
  } catch (e) {
    if (e instanceof RenderCancelled) return finish(env, jobId, { status: 'cancelled', costMicros: e.costMicros });
    if (!(e instanceof HttpError) && TRANSIENT.test((e as Error).message) && attempt < MAX_ATTEMPTS) {
      const row = await env.DB.prepare(
        `UPDATE jobs SET status = 'queued', stage = 'Retrying', done = NULL, total = NULL, updated_at = ? WHERE id = ? AND cancel_requested = 0 RETURNING id`,
      ).bind(now(), jobId).first();
      if (row) return 'retry';
      return finish(env, jobId, { status: 'cancelled' });
    }
    const details = e instanceof HttpError ? (e.details as { log?: string; costMicros?: number } | undefined) : undefined;
    await finish(env, jobId, { status: 'failed', error: (e as Error).message, log: details?.log, costMicros: details?.costMicros });
  }
}

/**
 * Queue a render and wait for it (API and MCP). Returns the finished render, or the job while it is
 * still running after `waitMs` (poll GET /jobs/:id). Failures and cancellation are thrown.
 */
export async function renderAndWait(
  env: Env, team: Team, project: Project, origin: string,
  input: JobInput, waitMs: number,
) {
  const created = await createJob(env, team, project, origin, input);
  const job = waitMs > 0 ? await waitForJob(env, team.id, created.id, waitMs) : created;
  if (job.status === 'failed') throw new HttpError(422, job.error ?? 'Render failed', { log: job.log ?? undefined, job: job.id });
  if (job.status === 'cancelled') throw new HttpError(409, 'Render was cancelled', { job: job.id });
  const j = jobJson(origin, job);
  if (job.status !== 'done') return { done: false as const, job: j };
  return {
    done: true as const,
    job: j,
    result: { url: j.url!, cached: j.cached, bytes: j.bytes ?? 0, format: job.format ?? j.url!.split('.').pop()!, renderMs: j.renderMs, costMicros: job.cost_micros ?? 0, job: job.id },
  };
}

/**
 * Queue consumer: POST a finished job to its webhook. Returns 'retry' while attempts are left; the
 * outcome is recorded on the job (GET /jobs/:id shows it).
 */
export async function deliverWebhook(env: Env, jobId: string, origin: string, attempt = 1): Promise<'retry' | void> {
  const job = await env.DB.prepare(`${SELECT} WHERE j.id = ?`).bind(jobId).first<JobRow>();
  if (!job?.webhook_url || job.webhook_status !== 'sending') return;

  const { log: _log, ...data } = jobJson(origin, job);
  const body = JSON.stringify({ type: `render.${job.status}`, timestamp: new Date().toISOString(), data });
  const timestamp = Math.floor(now() / 1000);
  let error: string | null = null;
  try {
    const res = await fetch(job.webhook_url, {
      method: 'POST',
      redirect: 'manual',
      signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
      headers: {
        'content-type': 'application/json',
        'user-agent': 'loopwind-webhooks/1',
        'webhook-id': job.id,
        'webhook-timestamp': String(timestamp),
        'webhook-signature': await signWebhook(await webhookSecret(env, job.team_id), job.id, timestamp, body),
      },
      body,
    });
    await res.body?.cancel();
    if (res.status < 200 || res.status > 299) error = `Answered HTTP ${res.status}`;
  } catch (e) {
    error = (e as Error).name === 'TimeoutError' ? `No answer within ${WEBHOOK_TIMEOUT_MS / 1000}s` : (e as Error).message;
  }
  const retry = error !== null && attempt < WEBHOOK_ATTEMPTS;
  await env.DB.prepare('UPDATE jobs SET webhook_status = ?, webhook_attempts = ?, webhook_error = ? WHERE id = ?')
    .bind(error === null ? 'delivered' : retry ? 'sending' : 'failed', attempt, error, jobId).run();
  if (retry) return 'retry';
}
