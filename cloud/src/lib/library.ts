/**
 * The public template library (the loopwind.dev gallery), published to R2 by scripts/build-library.mjs.
 * Agents search it for inspiration and copy templates into their projects.
 */
import { type Env, HttpError } from './env';
import type { Files } from './project';
import { type TemplateInfo, templateInfo } from './template-meta';

export interface LibraryTemplate {
  name: string;
  title: string;
  description: string;
  category: string | null;
  categoryTitle: string | null;
  sub: string | null;
  type: 'image' | 'video';
  preview: string | null;
  exampleProps: Record<string, unknown>;
  uses: string[];
  files: string[];
  source: string;
}

let cache: { etag: string; at: number; templates: LibraryTemplate[] } | null = null;

export async function loadLibrary(env: Env): Promise<LibraryTemplate[]> {
  // Re-check R2 at most once a minute per isolate.
  if (cache && Date.now() - cache.at < 60_000) return cache.templates;
  const head = await env.RENDERS.head('library/index.json');
  if (!head) return [];
  if (cache?.etag === head.etag) {
    cache.at = Date.now();
    return cache.templates;
  }
  const obj = await env.RENDERS.get('library/index.json');
  if (!obj) return [];
  const { templates } = (await obj.json()) as { templates: LibraryTemplate[] };
  cache = { etag: obj.etag, at: Date.now(), templates };
  return templates;
}

export async function libraryTemplate(env: Env, name: string): Promise<LibraryTemplate> {
  const t = (await loadLibrary(env)).find((x) => x.name === name);
  if (!t) throw new HttpError(404, `No library template named "${name}"`);
  return t;
}

let filesCache: { etag: string; files: Record<string, Files> } | null = null;

export async function libraryFiles(env: Env, name: string): Promise<Files> {
  const head = await env.RENDERS.head('library/files.json');
  if (!head) throw new HttpError(404, 'The template library is not published on this server');
  if (filesCache?.etag !== head.etag) {
    const obj = await env.RENDERS.get('library/files.json');
    if (!obj) throw new HttpError(404, 'The template library is not published on this server');
    filesCache = { etag: obj.etag, files: await obj.json() };
  }
  const files = filesCache.files[name];
  if (!files) throw new HttpError(404, `No library template named "${name}"`);
  return files;
}

/** Everything a template needs, itself first: the templates it embeds with template('…'), recursively. */
export async function withDependencies(env: Env, name: string): Promise<string[]> {
  const all = await loadLibrary(env);
  const byName = new Map(all.map((t) => [t.name, t]));
  const out: string[] = [];
  const visit = (n: string) => {
    if (out.includes(n) || !byName.has(n)) return;
    out.push(n);
    byName.get(n)!.uses.forEach(visit);
  };
  visit(name);
  return out;
}

export interface SearchDoc {
  name: string;
  title?: string;
  description?: string;
  category?: string | null;
  type?: string | null;
  source: string;
}

const words = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 1);

/**
 * Rank by how many query words appear, weighted by where: name/title > description/category >
 * source code (so "counter", "morph" or "blur" find templates that use those techniques).
 */
export function search<T extends SearchDoc>(docs: T[], query: string, limit = 10): (T & { score: number })[] {
  const terms = words(query);
  if (!terms.length) return docs.slice(0, limit).map((d) => ({ ...d, score: 0 }));
  const scored = docs.map((d) => {
    const head = `${d.name} ${d.title ?? ''}`.toLowerCase();
    const body = `${d.description ?? ''} ${d.category ?? ''} ${d.type ?? ''}`.toLowerCase();
    const code = d.source.toLowerCase();
    let score = 0;
    let matched = 0;
    for (const t of terms) {
      const s = (head.includes(t) ? 6 : 0) + (body.includes(t) ? 3 : 0) + (code.includes(t) ? 1 : 0);
      if (s) matched++;
      score += s;
    }
    // Prefer documents that match every word.
    return { ...d, score: score * (matched / terms.length) };
  });
  return scored.filter((d) => d.score > 0).sort((a, b) => b.score - a.score).slice(0, limit);
}

export function summarize(t: LibraryTemplate, info: TemplateInfo = templateInfo(t.source)) {
  return {
    name: t.name,
    title: t.title,
    description: t.description,
    category: t.categoryTitle ?? t.category,
    type: t.type,
    size: info.width && info.height ? `${info.width}x${info.height}` : null,
    duration: info.duration,
    preview: t.preview,
    props: info.props.map((p) => p.name),
  };
}
