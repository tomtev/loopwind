/**
 * `loopwind login`: device sign-in and personal CLI tokens.
 *
 *   CLI  POST /platform/api/cli/login        → { deviceCode, userCode, url, interval, expiresIn }
 *   CLI  opens url (/platform/cli?code=…); the person signs in and approves the code shown in their terminal
 *   CLI  POST /platform/api/cli/token        → 428 while pending, then { token, user } once
 *
 * Tokens start with "lwu_" and act as the person: they reach every team the person belongs to, with
 * that person's role. They're listed and revoked on /platform/cli.
 */
import { type Env, HttpError, type User, randomHex, sha256 } from './env';

const LOGIN_TTL = 10 * 60 * 1000;
// No 0/O, 1/I/L, U/V: easy to compare at a glance
const ALPHABET = 'ABCDEFGHJKMNPQRSTWXYZ23456789';

function userCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const chars = [...bytes].map((b) => ALPHABET[b % ALPHABET.length]).join('');
  return `${chars.slice(0, 4)}-${chars.slice(4)}`;
}

export const normalizeCode = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^(.{4})(.{4})$/, '$1-$2');

export async function startLogin(env: Env, origin: string, name: string) {
  const deviceCode = `lwd_${randomHex(32)}`;
  const code = userCode();
  const now = Date.now();
  await env.DB.prepare('DELETE FROM cli_logins WHERE expires_at < ?').bind(now).run();
  await env.DB.prepare('INSERT INTO cli_logins (device_hash, user_code, name, created_at, expires_at) VALUES (?, ?, ?, ?, ?)')
    .bind(await sha256(deviceCode), code, name.slice(0, 80) || 'loopwind CLI', now, now + LOGIN_TTL).run();
  return { deviceCode, userCode: code, url: `${origin}/platform/cli?code=${code}`, interval: 2, expiresIn: LOGIN_TTL / 1000 };
}

export interface PendingLogin {
  user_code: string;
  name: string;
  expires_at: number;
  user_id: string | null;
  denied: number;
}

export async function findLogin(env: Env, code: string): Promise<PendingLogin | null> {
  const row = await env.DB.prepare('SELECT user_code, name, expires_at, user_id, denied FROM cli_logins WHERE user_code = ?')
    .bind(normalizeCode(code)).first<PendingLogin>();
  return row && row.expires_at > Date.now() ? row : null;
}

/** The signed-in person approves (or denies) a pending login. */
export async function decideLogin(env: Env, code: string, userId: string, approve: boolean): Promise<void> {
  const res = await env.DB.prepare(
    'UPDATE cli_logins SET user_id = ?, denied = ? WHERE user_code = ? AND user_id IS NULL AND denied = 0 AND expires_at > ?',
  ).bind(approve ? userId : null, approve ? 0 : 1, normalizeCode(code), Date.now()).run();
  if (!res.meta.changes) throw new HttpError(410, 'This sign-in code has expired or was already used. Run `loopwind login` again.');
}

/** The CLI polls. Once approved, the token is created and handed over exactly once. */
export async function pollLogin(env: Env, deviceCode: string): Promise<{ token: string; user: { email: string; name: string | null } }> {
  const hash = await sha256(String(deviceCode));
  const row = await env.DB.prepare('SELECT name, expires_at, user_id, denied FROM cli_logins WHERE device_hash = ?')
    .bind(hash).first<{ name: string; expires_at: number; user_id: string | null; denied: number }>();
  if (!row || row.expires_at < Date.now()) throw new HttpError(410, 'Sign-in expired. Run `loopwind login` again.');
  if (row.denied) {
    await env.DB.prepare('DELETE FROM cli_logins WHERE device_hash = ?').bind(hash).run();
    throw new HttpError(403, 'Sign-in was denied in the browser.');
  }
  if (!row.user_id) throw new HttpError(428, 'authorization_pending');
  // Claim it: only one poll wins.
  const claimed = await env.DB.prepare('DELETE FROM cli_logins WHERE device_hash = ? AND user_id IS NOT NULL').bind(hash).run();
  if (!claimed.meta.changes) throw new HttpError(410, 'Sign-in was already completed.');
  const token = `lwu_${randomHex(24)}`;
  await env.DB.prepare('INSERT INTO cli_tokens (id, user_id, token_hash, name, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(crypto.randomUUID(), row.user_id, await sha256(token), row.name, Date.now()).run();
  const user = await env.DB.prepare('SELECT email, name FROM users WHERE id = ?').bind(row.user_id).first<{ email: string; name: string | null }>();
  return { token, user: user ?? { email: '', name: null } };
}

export async function userForCliToken(env: Env, token: string, ctx?: ExecutionContext): Promise<User | null> {
  if (!token.startsWith('lwu_')) return null;
  const row = await env.DB.prepare(
    `SELECT t.id AS token_id, u.id, u.email, u.name, u.avatar_url FROM cli_tokens t JOIN users u ON u.id = t.user_id
     WHERE t.token_hash = ? AND t.revoked_at IS NULL`,
  ).bind(await sha256(token)).first<User & { token_id: string }>();
  if (!row) return null;
  const update = env.DB.prepare('UPDATE cli_tokens SET last_used_at = ? WHERE id = ?').bind(Date.now(), row.token_id).run();
  if (ctx) ctx.waitUntil(update);
  const { token_id: _, ...user } = row;
  return user;
}

export async function revokeCliTokenByValue(env: Env, token: string): Promise<void> {
  await env.DB.prepare('UPDATE cli_tokens SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL').bind(Date.now(), await sha256(token)).run();
}

export interface CliToken {
  id: string;
  name: string;
  created_at: number;
  last_used_at: number | null;
}

export async function listCliTokens(env: Env, userId: string): Promise<CliToken[]> {
  const { results } = await env.DB.prepare(
    'SELECT id, name, created_at, last_used_at FROM cli_tokens WHERE user_id = ? AND revoked_at IS NULL ORDER BY created_at DESC',
  ).bind(userId).all<CliToken>();
  return results;
}

export async function revokeCliToken(env: Env, userId: string, id: string): Promise<void> {
  await env.DB.prepare('UPDATE cli_tokens SET revoked_at = ? WHERE id = ? AND user_id = ?').bind(Date.now(), id, userId).run();
}
