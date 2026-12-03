/**
 * Brand theme for a whole team (colors, fonts…), stored in R2 next to the projects. Every project
 * starts from it; a project's own loopwind.json holds only what it overrides. Renders get the two
 * merged into loopwind.json.
 */
import { type Env, HttpError } from './env';
import type { Files } from './project';

type Config = Record<string, unknown> & { colors?: Record<string, unknown>; fonts?: Record<string, unknown> };

const key = (teamId: string) => `teams/${teamId}/loopwind.json`;

export function parseObject(text: string | undefined | null): Config {
  if (!text) return {};
  try {
    const v = JSON.parse(text);
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}

export async function loadTeamConfig(env: Env, teamId: string): Promise<string | undefined> {
  const obj = await env.RENDERS.get(key(teamId));
  return obj ? obj.text() : undefined;
}

export async function saveTeamConfig(env: Env, teamId: string, text: string): Promise<void> {
  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch (e) { throw new HttpError(400, `Theme is not valid JSON: ${(e as Error).message}`); }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new HttpError(400, 'Theme must be a JSON object');
  if (text.length > 64 * 1024) throw new HttpError(413, 'Theme too large');
  await env.RENDERS.put(key(teamId), JSON.stringify(parsed, null, 2) + '\n', { httpMetadata: { contentType: 'application/json' } });
}

/** Team theme + project overrides: colors and fonts merge by name, anything else the project sets wins. */
export function mergeConfig(teamText: string | undefined, projectText: string | undefined): Config {
  const team = parseObject(teamText);
  const project = parseObject(projectText);
  const merged: Config = { ...team, ...project };
  const colors = { ...(team.colors ?? {}), ...(project.colors ?? {}) };
  const fonts = { ...(team.fonts ?? {}), ...(project.fonts ?? {}) };
  if (Object.keys(colors).length) merged.colors = colors; else delete merged.colors;
  if (Object.keys(fonts).length) merged.fonts = fonts; else delete merged.fonts;
  return merged;
}

/** A project's files as they render: loopwind.json is the team theme with the project's overrides. */
export async function effectiveFiles(env: Env, teamId: string, files: Files): Promise<{ files: Files; changed: boolean }> {
  const teamText = await loadTeamConfig(env, teamId);
  if (!teamText) return { files, changed: false };
  return { files: { ...files, 'loopwind.json': JSON.stringify(mergeConfig(teamText, files['loopwind.json']), null, 2) + '\n' }, changed: true };
}

/**
 * The reverse of effectiveFiles, for `loopwind push`: a pulled folder has the merged theme in
 * loopwind.json, so values equal to the team theme are dropped and only real overrides are kept.
 */
export async function withoutTeamTheme(env: Env, teamId: string, files: Files): Promise<Files> {
  const teamText = await loadTeamConfig(env, teamId);
  if (!teamText || !files['loopwind.json']) return files;
  const team = parseObject(teamText);
  const own = parseObject(files['loopwind.json']);
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  const out: Config = {};
  for (const [k, v] of Object.entries(own)) {
    if (k === 'colors' || k === 'fonts') {
      const base = (team[k] ?? {}) as Record<string, unknown>;
      const kept = Object.fromEntries(Object.entries((v ?? {}) as Record<string, unknown>).filter(([n, x]) => !same(base[n], x)));
      if (Object.keys(kept).length) out[k] = kept;
    } else if (!same(team[k], v)) out[k] = v;
  }
  const next = { ...files };
  if (Object.keys(out).length) next['loopwind.json'] = JSON.stringify(out, null, 2) + '\n'; else delete next['loopwind.json'];
  return next;
}
