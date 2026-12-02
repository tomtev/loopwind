import { type Env, type Team, HttpError, randomHex, sha256 } from './env';

const bearer = (req: Request) => req.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];

/** Resolve a team from `Authorization: Bearer lw_...`. */
export async function authenticateTeam(req: Request, env: Env, ctx: ExecutionContext): Promise<Team> {
  const key = bearer(req);
  if (!key?.startsWith('lw_')) throw new HttpError(401, 'Missing or invalid API key');

  const row = await env.DB.prepare(
    `SELECT k.id AS key_id, t.id, t.name FROM api_keys k JOIN teams t ON t.id = k.team_id
     WHERE k.key_hash = ? AND k.revoked_at IS NULL`,
  ).bind(await sha256(key)).first<{ key_id: string; id: string; name: string }>();
  if (!row) throw new HttpError(401, 'Missing or invalid API key');

  ctx.waitUntil(env.DB.prepare('UPDATE api_keys SET last_used_at = ? WHERE id = ?').bind(Date.now(), row.key_id).run());
  return { id: row.id, name: row.name };
}

export function requireAdmin(req: Request, env: Env): void {
  if (!env.ADMIN_TOKEN || bearer(req) !== env.ADMIN_TOKEN) throw new HttpError(401, 'Unauthorized');
}

/** Create an API key for a team. The plain key is returned once and never stored. */
export async function createApiKey(env: Env, teamId: string, name?: string): Promise<{ id: string; key: string }> {
  const key = `lw_${randomHex(24)}`;
  const id = crypto.randomUUID();
  await env.DB.prepare('INSERT INTO api_keys (id, team_id, key_hash, prefix, name, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(id, teamId, await sha256(key), key.slice(0, 10), name ?? null, Date.now())
    .run();
  return { id, key };
}

export async function createTeam(env: Env, name: string): Promise<{ team: Team; apiKey: string }> {
  const team = { id: crypto.randomUUID(), name };
  await env.DB.prepare('INSERT INTO teams (id, name, created_at) VALUES (?, ?, ?)').bind(team.id, name, Date.now()).run();
  const { key } = await createApiKey(env, team.id, 'default');
  return { team, apiKey: key };
}
