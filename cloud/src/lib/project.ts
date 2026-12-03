/**
 * A project's loopwind folder (loopwind.json + templates/<name>/...) is stored in R2 as one JSON
 * bundle: { files: { "<path>": "<text>" | "base64:<data>" } }. One object means one read per
 * render, atomic updates, and a single hash that covers every template (so imports via
 * template('other') always render against the current version).
 */
import { type Env, HttpError } from './env';

export type Files = Record<string, string>;

const MAX_BUNDLE_BYTES = 15 * 1024 * 1024; // the container accepts 20 MB per render request
const NAME = /^[a-z0-9][a-z0-9._-]{0,63}$/i;

const bundleKey = (projectId: string) => `projects/${projectId}/project.json`;

export function assertTemplateName(name: string): void {
  if (!NAME.test(name)) throw new HttpError(400, `Invalid template name: ${name}`);
}

/** Paths are relative, without "..", and at most 200 characters. */
export function validateFiles(files: unknown): Files {
  if (!files || typeof files !== 'object' || Array.isArray(files)) throw new HttpError(400, '`files` must be an object of path → content');
  for (const [path, content] of Object.entries(files)) {
    if (typeof content !== 'string') throw new HttpError(400, `File content must be a string: ${path}`);
    if (!path || path.length > 200 || path.startsWith('/') || path.split('/').some((p) => p === '..' || p === '' || p === '.')) {
      throw new HttpError(400, `Invalid file path: ${path}`);
    }
  }
  return files as Files;
}

export interface Bundle {
  files: Files;
  text: string;
  etag: string | null;
}

export async function loadBundle(env: Env, projectId: string): Promise<Bundle> {
  const object = await env.RENDERS.get(bundleKey(projectId));
  if (!object) return { files: {}, text: '{"files":{}}', etag: null };
  const text = await object.text();
  return { files: (JSON.parse(text) as { files: Files }).files, text, etag: object.etag };
}

async function saveBundle(env: Env, projectId: string, files: Files, etag: string | null): Promise<boolean> {
  const text = JSON.stringify({ files });
  if (text.length > MAX_BUNDLE_BYTES) throw new HttpError(413, `Project too large (max ${MAX_BUNDLE_BYTES / 1024 / 1024} MB)`);
  // Conditional write: fails if someone else changed the bundle since we read it.
  const result = await env.RENDERS.put(bundleKey(projectId), text, {
    httpMetadata: { contentType: 'application/json' },
    onlyIf: etag ? { etagMatches: etag } : undefined,
  });
  return result !== null;
}

/**
 * Replace the whole bundle (`loopwind push`). With `baseVersion`, only if nobody changed the project
 * since that version; returns the new version.
 */
export async function replaceBundle(env: Env, projectId: string, files: Files, baseVersion?: string | null): Promise<string> {
  const text = JSON.stringify({ files });
  if (text.length > MAX_BUNDLE_BYTES) throw new HttpError(413, `Project too large (max ${MAX_BUNDLE_BYTES / 1024 / 1024} MB)`);
  let onlyIf: R2Conditional | undefined;
  if (baseVersion !== undefined) {
    const current = await env.RENDERS.head(bundleKey(projectId));
    if ((current?.etag ?? null) !== (baseVersion || null)) {
      throw new HttpError(409, 'The project changed on the platform since your last pull or push.', { version: current?.etag ?? null });
    }
    if (current) onlyIf = { etagMatches: current.etag };
  }
  const result = await env.RENDERS.put(bundleKey(projectId), text, { httpMetadata: { contentType: 'application/json' }, onlyIf });
  if (!result) throw new HttpError(409, 'The project changed on the platform while pushing. Pull and try again.');
  return result.etag;
}

/** Read-modify-write with optimistic concurrency; retries if another write won the race. */
export async function updateBundle(env: Env, projectId: string, change: (files: Files) => Files): Promise<Files> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const { files, etag } = await loadBundle(env, projectId);
    const next = change({ ...files });
    if (await saveBundle(env, projectId, next, etag)) return next;
  }
  throw new HttpError(409, 'Project was changed concurrently, try again');
}

/** templates/<name>/... → { name: [relative paths] } */
export function listTemplates(files: Files): { name: string; files: string[] }[] {
  const byName = new Map<string, string[]>();
  for (const path of Object.keys(files)) {
    const m = path.match(/^templates\/([^/]+)\/(.+)$/);
    if (m) byName.set(m[1], [...(byName.get(m[1]) ?? []), m[2]]);
  }
  return [...byName].map(([name, list]) => ({ name, files: list.sort() })).sort((a, b) => a.name.localeCompare(b.name));
}

export function templateFiles(files: Files, name: string): Files {
  const prefix = `templates/${name}/`;
  return Object.fromEntries(Object.entries(files).filter(([p]) => p.startsWith(prefix)).map(([p, c]) => [p.slice(prefix.length), c]));
}

export function withoutTemplate(files: Files, name: string): Files {
  const prefix = `templates/${name}/`;
  return Object.fromEntries(Object.entries(files).filter(([p]) => !p.startsWith(prefix)));
}
