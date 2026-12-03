/** Dashboard sign-in: GitHub OAuth (or an email-only form when DEV_LOGIN=1), cookie sessions in D1. */
import { type Env, type User, HttpError, randomHex, sha256 } from './env';

const SESSION_COOKIE = 'lw_session';
const STATE_COOKIE = 'lw_oauth_state';
const SESSION_DAYS = 30;

export function cookies(req: Request): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of (req.headers.get('cookie') ?? '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

export function cookie(req: Request, name: string, value: string, maxAge: number): string {
  const secure = new URL(req.url).protocol === 'https:' ? '; Secure' : '';
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

/** Only same-site paths, so `next` can't send people elsewhere. */
export function safeNext(next: string | null | undefined): string {
  return next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') ? next : '/platform/app';
}

export async function currentUser(req: Request, env: Env): Promise<User | null> {
  const token = cookies(req)[SESSION_COOKIE];
  if (!token) return null;
  return env.DB.prepare(
    `SELECT u.id, u.email, u.name, u.avatar_url FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.id_hash = ? AND s.expires_at > ?`,
  ).bind(await sha256(token), Date.now()).first<User>();
}

export async function startSession(req: Request, env: Env, userId: string): Promise<string> {
  const token = randomHex(32);
  const now = Date.now();
  await env.DB.prepare('INSERT INTO sessions (id_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .bind(await sha256(token), userId, now + SESSION_DAYS * 86400_000, now).run();
  return cookie(req, SESSION_COOKIE, token, SESSION_DAYS * 86400);
}

export async function endSession(req: Request, env: Env): Promise<string> {
  const token = cookies(req)[SESSION_COOKIE];
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE id_hash = ?').bind(await sha256(token)).run();
  return cookie(req, SESSION_COOKIE, '', 0);
}

interface Profile {
  email: string;
  name: string | null;
  avatarUrl: string | null;
  githubId: string | null;
}

/** Find the user by GitHub id, then by email (linking GitHub), or create them. */
export async function upsertUser(env: Env, p: Profile): Promise<string> {
  const email = p.email.toLowerCase();
  const existing = (p.githubId
    ? await env.DB.prepare('SELECT id FROM users WHERE github_id = ?').bind(p.githubId).first<{ id: string }>()
    : null) ?? await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first<{ id: string }>();
  if (existing) {
    await env.DB.prepare(
      'UPDATE users SET name = COALESCE(?, name), avatar_url = COALESCE(?, avatar_url), github_id = COALESCE(github_id, ?) WHERE id = ?',
    ).bind(p.name, p.avatarUrl, p.githubId, existing.id).run();
    return existing.id;
  }
  const id = crypto.randomUUID();
  await env.DB.prepare('INSERT INTO users (id, email, name, avatar_url, github_id, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(id, email, p.name, p.avatarUrl, p.githubId, Date.now()).run();
  return id;
}

export const githubEnabled = (env: Env) => !!(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET);

export function githubRedirect(req: Request, env: Env, next: string): Response {
  if (!githubEnabled(env)) throw new HttpError(503, 'GitHub sign-in is not configured');
  const state = randomHex(16);
  const origin = new URL(req.url).origin;
  const url = new URL('https://github.com/login/oauth/authorize');
  url.searchParams.set('client_id', env.GITHUB_CLIENT_ID!);
  url.searchParams.set('redirect_uri', `${origin}/platform/auth/github/callback`);
  url.searchParams.set('scope', 'read:user user:email');
  url.searchParams.set('state', state);
  return new Response(null, {
    status: 302,
    headers: { location: url.toString(), 'set-cookie': cookie(req, STATE_COOKIE, `${state}|${safeNext(next)}`, 600) },
  });
}

/** Handles /platform/auth/github/callback: returns the user id and where to go next. */
export async function githubCallback(req: Request, env: Env): Promise<{ userId: string; next: string; clearState: string }> {
  const url = new URL(req.url);
  const [state, next] = (cookies(req)[STATE_COOKIE] ?? '').split('|');
  if (!state || url.searchParams.get('state') !== state) throw new HttpError(400, 'Sign-in expired, please try again');
  const code = url.searchParams.get('code');
  if (!code) throw new HttpError(400, 'GitHub did not return a code');

  const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code,
      redirect_uri: `${url.origin}/platform/auth/github/callback`,
    }),
  });
  const { access_token } = (await tokenRes.json()) as { access_token?: string };
  if (!access_token) throw new HttpError(400, 'GitHub sign-in failed');

  const gh = (path: string) =>
    fetch(`https://api.github.com${path}`, {
      headers: { authorization: `Bearer ${access_token}`, accept: 'application/vnd.github+json', 'user-agent': 'loopwind-cloud' },
    }).then((r) => r.json());
  const [profile, emails] = (await Promise.all([gh('/user'), gh('/user/emails')])) as [
    { id: number; login: string; name: string | null; avatar_url: string },
    { email: string; primary: boolean; verified: boolean }[],
  ];
  const email = Array.isArray(emails) ? (emails.find((e) => e.primary && e.verified) ?? emails.find((e) => e.verified))?.email : null;
  if (!email) throw new HttpError(400, 'Your GitHub account needs a verified email address');

  const userId = await upsertUser(env, {
    email, name: profile.name ?? profile.login, avatarUrl: profile.avatar_url, githubId: String(profile.id),
  });
  return { userId, next: safeNext(next), clearState: cookie(req, STATE_COOKIE, '', 0) };
}

/** The team you last had open, so /platform/app (and the consent page) start there. */
export const LAST_TEAM_COOKIE = 'lw_team';
export const lastTeamSlug = (req: Request): string | undefined => cookies(req)[LAST_TEAM_COOKIE] || undefined;
/** Put the last-used team first. */
export function lastTeamFirst<T extends { slug: string }>(req: Request, teams: T[]): T[] {
  const last = lastTeamSlug(req);
  const i = teams.findIndex((t) => t.slug === last);
  return i > 0 ? [teams[i], ...teams.slice(0, i), ...teams.slice(i + 1)] : teams;
}
