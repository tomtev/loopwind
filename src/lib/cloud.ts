/**
 * The loopwind platform from the CLI: sign-in, the link between a loopwind folder and a cloud
 * project, and syncing the folder (push/pull) with conflict checks.
 *
 *   ~/.config/loopwind/auth.json          personal CLI token from `loopwind login` (not in ~/.loopwind,
 *                                         which the installer replaces on every update)
 *   <loopwind>/loopwind.json  "cloud"     { team, project }: committed, so teammates are linked too
 *   <loopwind>/.cloud-sync.json           what was last pushed/pulled (version + file hashes); gitignored
 *
 * Env: LOOPWIND_TOKEN (personal token) or LOOPWIND_API_KEY (team key) instead of logging in;
 * LOOPWIND_TEAM / LOOPWIND_PROJECT override the link; LOOPWIND_URL points at another server.
 */
import fs from 'fs/promises';
import { existsSync, readFileSync } from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import readline from 'readline';
import chalk from 'chalk';
import { getLoopwindDir } from './constants.js';

export const CLOUD_URL = (process.env.LOOPWIND_URL ?? 'https://loopwind.dev').replace(/\/$/, '');
const API = `${CLOUD_URL}/platform/api`;

// ── Auth ─────────────────────────────────────────────────────────────────────

const configDir = () => path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'), 'loopwind');
export const authFile = () => path.join(configDir(), 'auth.json');

interface Auth { token: string; email?: string; url?: string }

export function readAuth(): Auth | null {
  if (process.env.LOOPWIND_TOKEN) return { token: process.env.LOOPWIND_TOKEN };
  if (process.env.LOOPWIND_API_KEY) return { token: process.env.LOOPWIND_API_KEY };
  try {
    const auth = JSON.parse(readFileSync(authFile(), 'utf8')) as Auth;
    // A login for another server (LOOPWIND_URL) doesn't apply here
    if (auth.url && auth.url !== CLOUD_URL) return null;
    return auth.token ? auth : null;
  } catch {
    return null;
  }
}

export async function saveAuth(auth: Auth): Promise<void> {
  await fs.mkdir(configDir(), { recursive: true, mode: 0o700 });
  await fs.writeFile(authFile(), JSON.stringify({ ...auth, url: CLOUD_URL }, null, 2) + '\n', { mode: 0o600 });
}

export async function clearAuth(): Promise<void> {
  await fs.rm(authFile(), { force: true });
}

/** Team API keys (lw_…) belong to one team; personal tokens (lwu_…) pick a team per request. */
export const isTeamKey = (token: string) => token.startsWith('lw_');

// ── API ──────────────────────────────────────────────────────────────────────

export class CloudError extends Error {
  constructor(public status: number, message: string, public data: any = {}) {
    super(message);
  }
}

export async function api<T = any>(method: string, route: string, opts: { body?: unknown; team?: string; token?: string | null } = {}): Promise<T> {
  const token = opts.token === undefined ? readAuth()?.token : opts.token;
  const headers: Record<string, string> = { 'content-type': 'application/json', 'user-agent': 'loopwind-cli' };
  if (token) headers.authorization = `Bearer ${token}`;
  if (opts.team && token && !isTeamKey(token)) headers['x-loopwind-team'] = opts.team;
  let res: Response;
  try {
    res = await fetch(API + route, { method, headers, body: opts.body === undefined ? undefined : JSON.stringify(opts.body) });
  } catch (e) {
    throw new CloudError(0, `Can't reach ${CLOUD_URL}: ${(e as Error).message}`);
  }
  const data = (await res.json().catch(() => ({}))) as any;
  if (!res.ok) {
    const message = res.status === 401 ? 'Not signed in, or your login was revoked. Run `loopwind login`.' : data.error ?? `HTTP ${res.status}`;
    throw new CloudError(res.status, message, data);
  }
  return data as T;
}

export function requireAuth(): Auth {
  const auth = readAuth();
  if (!auth) throw new CloudError(401, 'Not signed in. Run `loopwind login` first (or set LOOPWIND_API_KEY).');
  return auth;
}

// ── Link ─────────────────────────────────────────────────────────────────────

export interface Link { team: string; project: string }

const configPath = () => path.join(getLoopwindDir(), 'loopwind.json');

async function readConfig(): Promise<Record<string, any>> {
  try {
    return JSON.parse(await fs.readFile(configPath(), 'utf8'));
  } catch {
    return {};
  }
}

export async function readLink(): Promise<Link | null> {
  const cloud = (await readConfig()).cloud ?? {};
  const team = process.env.LOOPWIND_TEAM ?? cloud.team;
  const project = process.env.LOOPWIND_PROJECT ?? cloud.project;
  return project ? { team: team ?? '', project } : null;
}

export async function requireLink(): Promise<Link> {
  const link = await readLink();
  if (!link) throw new CloudError(0, 'This folder isn\'t linked to a cloud project. Run `loopwind link` first.');
  return link;
}

/** Save the link in loopwind.json (creating the loopwind folder if needed), keeping the rest of the file. */
export async function saveLink(link: Link): Promise<string> {
  const file = configPath();
  await fs.mkdir(path.dirname(file), { recursive: true });
  const config = await readConfig();
  config.cloud = { team: link.team, project: link.project };
  await fs.writeFile(file, JSON.stringify(config, null, 2) + '\n');
  return file;
}

// ── Sync ─────────────────────────────────────────────────────────────────────

export type Files = Record<string, string>;

const TEXT = new Set(['.tsx', '.ts', '.jsx', '.js', '.mjs', '.json', '.css', '.svg', '.md', '.txt', '.html']);
const SKIP = new Set(['node_modules', 'out', '.git']);
const SYNC_FILE = '.cloud-sync.json';

/** The loopwind folder as { "templates/x/template.tsx": "<text>", "templates/x/logo.png": "base64:…" } */
export async function collectFiles(root = getLoopwindDir()): Promise<Files> {
  const files: Files = {};
  async function walk(rel: string) {
    let entries;
    try {
      entries = await fs.readdir(path.join(root, rel), { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      if (SKIP.has(e.name) || e.name.startsWith('.')) continue;
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) await walk(r);
      else if (e.isFile()) {
        const buf = await fs.readFile(path.join(root, r));
        files[r] = TEXT.has(path.extname(e.name).toLowerCase()) ? buf.toString('utf8') : `base64:${buf.toString('base64')}`;
      }
    }
  }
  await walk('');
  return files;
}

/** The link lives in loopwind.json locally but isn't part of what's synced. */
/** Also normalizes loopwind.json's formatting, so both sides compare equal when only whitespace differs. */
export function withoutLink(files: Files): Files {
  const out = { ...files };
  if (out['loopwind.json']) {
    try {
      const config = JSON.parse(out['loopwind.json']);
      delete config.cloud;
      // A loopwind.json that only holds the link (as `loopwind link` creates it) counts as no file
      if (Object.keys(config).length) out['loopwind.json'] = JSON.stringify(config, null, 2) + '\n';
      else delete out['loopwind.json'];
    } catch {
      // Not JSON: leave it
    }
  }
  return out;
}

export const hashOf = (content: string) => crypto.createHash('sha1').update(content).digest('hex').slice(0, 16);
export const hashFiles = (files: Files) => Object.fromEntries(Object.entries(files).map(([p, c]) => [p, hashOf(c)]));

export interface SyncState { team: string; project: string; version: string | null; files: Record<string, string> }

export async function readSync(link: Link): Promise<SyncState | null> {
  try {
    const s = JSON.parse(await fs.readFile(path.join(getLoopwindDir(), SYNC_FILE), 'utf8')) as SyncState;
    return s.team === link.team && s.project === link.project ? s : null;
  } catch {
    return null;
  }
}

export async function writeSync(state: SyncState): Promise<void> {
  const dir = getLoopwindDir();
  await fs.writeFile(path.join(dir, SYNC_FILE), JSON.stringify(state, null, 2) + '\n');
  // Keep it out of git: it's this checkout's sync state, not project content
  const ignore = path.join(dir, '.gitignore');
  const current = existsSync(ignore) ? await fs.readFile(ignore, 'utf8') : '';
  if (!current.split('\n').includes(SYNC_FILE)) await fs.writeFile(ignore, `${current}${current && !current.endsWith('\n') ? '\n' : ''}${SYNC_FILE}\n`);
}

export interface Diff { added: string[]; changed: string[]; removed: string[] }

export function diffFiles(from: Record<string, string>, to: Record<string, string>): Diff {
  const added = Object.keys(to).filter((p) => !(p in from)).sort();
  const changed = Object.keys(to).filter((p) => p in from && from[p] !== to[p]).sort();
  const removed = Object.keys(from).filter((p) => !(p in to)).sort();
  return { added, changed, removed };
}

export const isEmptyDiff = (d: Diff) => !d.added.length && !d.changed.length && !d.removed.length;

/** "3 added, 1 changed" plus the template names involved */
export function describeDiff(d: Diff): string {
  const parts = [d.added.length && `${d.added.length} added`, d.changed.length && `${d.changed.length} changed`, d.removed.length && `${d.removed.length} removed`].filter(Boolean);
  const templates = new Set([...d.added, ...d.changed, ...d.removed].map((p) => p.match(/^templates\/([^/]+)\//)?.[1] ?? (p === 'loopwind.json' ? 'loopwind.json' : null)).filter(Boolean));
  return `${parts.join(', ')} file${d.added.length + d.changed.length + d.removed.length === 1 ? '' : 's'}${templates.size ? ` (${[...templates].join(', ')})` : ''}`;
}

export async function writeFiles(files: Files, remove: string[] = []): Promise<void> {
  const root = getLoopwindDir();
  for (const [rel, content] of Object.entries(files)) {
    const file = path.join(root, rel);
    if (!file.startsWith(root + path.sep)) continue;
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, content.startsWith('base64:') ? Buffer.from(content.slice(7), 'base64') : content);
  }
  for (const rel of remove) {
    const file = path.join(root, rel);
    if (file.startsWith(root + path.sep)) await fs.rm(file, { force: true });
  }
}

// ── Prompts (no dependencies) ────────────────────────────────────────────────

export const interactive = () => !!process.stdin.isTTY && !!process.stdout.isTTY && !process.env.CI;

/** Arrow-key picker. Returns the chosen index. */
export function select(message: string, choices: { label: string; hint?: string }[], initial = 0): Promise<number> {
  return new Promise((resolve, reject) => {
    let index = Math.min(Math.max(0, initial), choices.length - 1);
    const out = process.stdout;
    const render = (first = false) => {
      if (!first) out.write(`\x1b[${choices.length}A`);
      for (let i = 0; i < choices.length; i++) {
        const c = choices[i];
        const line = i === index ? `${chalk.cyan('❯')} ${chalk.cyan(c.label)}` : `  ${c.label}`;
        out.write(`\x1b[2K${line}${c.hint ? chalk.dim(`  ${c.hint}`) : ''}\n`);
      }
    };
    out.write(`${chalk.bold('?')} ${message} ${chalk.dim('(↑/↓, enter)')}\n\x1b[?25l`);
    render(true);
    readline.emitKeypressEvents(process.stdin);
    process.stdin.setRawMode(true);
    process.stdin.resume();
    const done = (fn: () => void) => {
      process.stdin.off('keypress', onKey);
      process.stdin.setRawMode(false);
      process.stdin.pause();
      out.write(`\x1b[${choices.length}A\x1b[J\x1b[?25h`);
      fn();
    };
    const onKey = (_: string, key: readline.Key) => {
      if (key.ctrl && key.name === 'c') return done(() => reject(new CloudError(0, 'Cancelled')));
      if (key.name === 'up' || key.name === 'k') index = (index - 1 + choices.length) % choices.length;
      else if (key.name === 'down' || key.name === 'j') index = (index + 1) % choices.length;
      else if (key.name === 'return') return done(() => { out.write(`${chalk.dim('  →')} ${choices[index].label}\n`); resolve(index); });
      else return;
      render();
    };
    process.stdin.on('keypress', onKey);
  });
}

export async function ask(message: string, fallback = ''): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await new Promise<string>((resolve) => rl.question(`${chalk.bold('?')} ${message}${fallback ? chalk.dim(` (${fallback})`) : ''} `, resolve));
  rl.close();
  return answer.trim() || fallback;
}

export async function confirm(message: string, fallback = false): Promise<boolean> {
  const answer = (await ask(`${message} ${chalk.dim(fallback ? '[Y/n]' : '[y/N]')}`)).toLowerCase();
  return answer ? answer.startsWith('y') : fallback;
}
