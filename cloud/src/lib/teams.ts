/** Teams, members, invites, projects and API keys. */
import { planFor } from './billing';
import { type Env, type Project, type Role, type Team, HttpError, TEAM_SELECT, randomHex, sha256, slugify } from './env';

// Paths under /platform/ that a team slug would collide with.
const RESERVED_SLUGS = new Set(['app', 'api', 'auth', 'authorize', 'invite', 'login', 'logout', 'mcp', 'new', 'oauth', 'stripe', 'v', 'docs', 'dashboard']);

const RANK: Record<Role, number> = { member: 0, admin: 1, owner: 2 };
export const atLeast = (role: Role, min: Role) => RANK[role] >= RANK[min];

export function requireRole(role: Role, min: Role): void {
  if (!atLeast(role, min)) throw new HttpError(403, min === 'owner' ? 'Only team owners can do that' : 'Only team admins can do that');
}

const bearer = (req: Request) => req.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];

export function requireAdmin(req: Request, env: Env): void {
  if (!env.ADMIN_TOKEN || bearer(req) !== env.ADMIN_TOKEN) throw new HttpError(401, 'Unauthorized');
}

// ── Teams ────────────────────────────────────────────────────────────────────

async function uniqueSlug(env: Env, table: 'teams' | 'projects', base: string, teamId?: string): Promise<string> {
  const scope = table === 'projects' ? ' AND team_id = ?' : '';
  for (let i = 0; i < 20; i++) {
    const slug = i === 0 ? base : `${base}-${i === 1 ? 2 : randomHex(2)}`;
    const stmt = env.DB.prepare(`SELECT 1 FROM ${table} WHERE slug = ?${scope}`);
    const taken = await (teamId ? stmt.bind(slug, teamId) : stmt.bind(slug)).first();
    if (!taken && !(table === 'teams' && RESERVED_SLUGS.has(slug))) return slug;
  }
  throw new HttpError(409, 'Could not find a free name, try another');
}

export async function createTeam(env: Env, name: string, ownerId?: string): Promise<Team> {
  name = name.trim().slice(0, 60);
  if (!name) throw new HttpError(400, 'Team name is required');
  const id = crypto.randomUUID();
  const slug = await uniqueSlug(env, 'teams', slugify(name));
  const now = Date.now();
  const stmts = [
    env.DB.prepare('INSERT INTO teams (id, name, slug, created_at) VALUES (?, ?, ?, ?)').bind(id, name, slug, now),
    env.DB.prepare('INSERT INTO projects (id, team_id, slug, name, created_at) VALUES (?, ?, ?, ?, ?)')
      .bind(crypto.randomUUID(), id, 'default', 'Default', now),
  ];
  if (ownerId) {
    stmts.push(env.DB.prepare('INSERT INTO team_members (team_id, user_id, role, created_at) VALUES (?, ?, ?, ?)').bind(id, ownerId, 'owner', now));
  }
  await env.DB.batch(stmts);
  return (await env.DB.prepare(`${TEAM_SELECT} WHERE id = ?`).bind(id).first<Team>())!;
}

export async function teamsForUser(env: Env, userId: string): Promise<(Team & { role: Role })[]> {
  const { results } = await env.DB.prepare(
    `SELECT t.id, t.name, t.slug, t.plan, t.stripe_customer_id, t.stripe_subscription_id, t.subscription_status,
            t.current_period_end, m.role
     FROM team_members m JOIN teams t ON t.id = m.team_id WHERE m.user_id = ? ORDER BY m.created_at`,
  ).bind(userId).all<Team & { role: Role }>();
  return results;
}

export async function membership(env: Env, userId: string, teamSlug: string): Promise<{ team: Team; role: Role } | null> {
  const row = await env.DB.prepare(
    `SELECT t.id, t.name, t.slug, t.plan, t.stripe_customer_id, t.stripe_subscription_id, t.subscription_status,
            t.current_period_end, m.role
     FROM teams t JOIN team_members m ON m.team_id = t.id WHERE t.slug = ? AND m.user_id = ?`,
  ).bind(teamSlug, userId).first<Team & { role: Role }>();
  if (!row) return null;
  const { role, ...team } = row;
  return { team, role };
}

export async function membershipById(env: Env, userId: string, teamId: string) {
  const team = await env.DB.prepare(`${TEAM_SELECT} WHERE id = ?`).bind(teamId).first<Team>();
  return team ? membership(env, userId, team.slug) : null;
}

export async function renameTeam(env: Env, teamId: string, name: string): Promise<void> {
  name = name.trim().slice(0, 60);
  if (!name) throw new HttpError(400, 'Team name is required');
  await env.DB.prepare('UPDATE teams SET name = ? WHERE id = ?').bind(name, teamId).run();
}

// ── Projects ─────────────────────────────────────────────────────────────────

export async function listProjects(env: Env, teamId: string): Promise<Project[]> {
  const { results } = await env.DB.prepare(
    "SELECT * FROM projects WHERE team_id = ? ORDER BY slug = 'default' DESC, created_at",
  ).bind(teamId).all<Project>();
  return results;
}

export async function getProject(env: Env, teamId: string, slug: string): Promise<Project> {
  const project = await env.DB.prepare('SELECT * FROM projects WHERE team_id = ? AND slug = ?').bind(teamId, slug).first<Project>();
  if (!project) throw new HttpError(404, `Project not found: ${slug}`);
  return project;
}

export async function createProject(env: Env, team: Team, name: string): Promise<Project> {
  name = name.trim().slice(0, 60);
  if (!name) throw new HttpError(400, 'Project name is required');
  const plan = planFor(env, team);
  const count = (await env.DB.prepare('SELECT COUNT(*) AS n FROM projects WHERE team_id = ?').bind(team.id).first<{ n: number }>())!.n;
  if (count >= plan.projects) throw new HttpError(402, `The ${plan.name} plan includes ${plan.projects} projects. Upgrade for more.`);
  const project: Project = {
    id: crypto.randomUUID(), team_id: team.id, slug: await uniqueSlug(env, 'projects', slugify(name), team.id), name, created_at: Date.now(),
  };
  await env.DB.prepare('INSERT INTO projects (id, team_id, slug, name, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(project.id, project.team_id, project.slug, project.name, project.created_at).run();
  return project;
}

export async function deleteProject(env: Env, project: Project): Promise<void> {
  if (project.slug === 'default') throw new HttpError(400, 'The default project cannot be deleted');
  await env.DB.prepare('DELETE FROM projects WHERE id = ?').bind(project.id).run();
  await env.RENDERS.delete(`projects/${project.id}/project.json`);
}

// ── Members and invites ──────────────────────────────────────────────────────

export interface Member {
  user_id: string;
  email: string;
  name: string | null;
  avatar_url: string | null;
  role: Role;
  created_at: number;
}

export async function listMembers(env: Env, teamId: string): Promise<Member[]> {
  const { results } = await env.DB.prepare(
    `SELECT m.user_id, u.email, u.name, u.avatar_url, m.role, m.created_at
     FROM team_members m JOIN users u ON u.id = m.user_id WHERE m.team_id = ? ORDER BY m.created_at`,
  ).bind(teamId).all<Member>();
  return results;
}

export async function removeMember(env: Env, teamId: string, userId: string): Promise<void> {
  const owners = await env.DB.prepare("SELECT user_id FROM team_members WHERE team_id = ? AND role = 'owner'").bind(teamId).all<{ user_id: string }>();
  if (owners.results.length === 1 && owners.results[0].user_id === userId) throw new HttpError(400, 'A team needs at least one owner');
  await env.DB.prepare('DELETE FROM team_members WHERE team_id = ? AND user_id = ?').bind(teamId, userId).run();
}

export async function setRole(env: Env, teamId: string, userId: string, role: Role): Promise<void> {
  if (!(role in RANK)) throw new HttpError(400, 'Invalid role');
  if (role !== 'owner') {
    const owners = await env.DB.prepare("SELECT user_id FROM team_members WHERE team_id = ? AND role = 'owner'").bind(teamId).all<{ user_id: string }>();
    if (owners.results.length === 1 && owners.results[0].user_id === userId) throw new HttpError(400, 'A team needs at least one owner');
  }
  await env.DB.prepare('UPDATE team_members SET role = ? WHERE team_id = ? AND user_id = ?').bind(role, teamId, userId).run();
}

export interface Invite {
  id: string;
  email: string | null;
  role: Role;
  created_at: number;
  expires_at: number;
}

async function assertSeat(env: Env, team: Team): Promise<void> {
  const plan = planFor(env, team);
  const n = (await env.DB.prepare('SELECT COUNT(*) AS n FROM team_members WHERE team_id = ?').bind(team.id).first<{ n: number }>())!.n;
  if (n >= plan.members) throw new HttpError(402, `The ${plan.name} plan includes ${plan.members} members. Upgrade for more.`);
}

/** Returns the invite token, shown once as a link. */
export async function createInvite(env: Env, team: Team, role: Role, email: string | null, invitedBy: string): Promise<string> {
  if (role !== 'admin' && role !== 'member') throw new HttpError(400, 'Invite as admin or member');
  await assertSeat(env, team);
  const token = randomHex(24);
  const now = Date.now();
  await env.DB.prepare(
    'INSERT INTO invites (id, team_id, email, role, token_hash, invited_by, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
  ).bind(crypto.randomUUID(), team.id, email?.trim().toLowerCase() || null, role, await sha256(token), invitedBy, now, now + 7 * 86400_000).run();
  return token;
}

export async function listInvites(env: Env, teamId: string): Promise<Invite[]> {
  const { results } = await env.DB.prepare(
    'SELECT id, email, role, created_at, expires_at FROM invites WHERE team_id = ? AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at > ? ORDER BY created_at DESC',
  ).bind(teamId, Date.now()).all<Invite>();
  return results;
}

export async function revokeInvite(env: Env, teamId: string, inviteId: string): Promise<void> {
  await env.DB.prepare('UPDATE invites SET revoked_at = ? WHERE id = ? AND team_id = ?').bind(Date.now(), inviteId, teamId).run();
}

export async function findInvite(env: Env, token: string) {
  return env.DB.prepare(
    `SELECT i.id, i.team_id, i.role, i.email, t.name AS team_name, t.slug AS team_slug FROM invites i JOIN teams t ON t.id = i.team_id
     WHERE i.token_hash = ? AND i.accepted_at IS NULL AND i.revoked_at IS NULL AND i.expires_at > ?`,
  ).bind(await sha256(token), Date.now()).first<{ id: string; team_id: string; role: Role; email: string | null; team_name: string; team_slug: string }>();
}

export async function acceptInvite(env: Env, token: string, userId: string, userEmail: string): Promise<string> {
  const invite = await findInvite(env, token);
  if (!invite) throw new HttpError(404, 'This invite link is invalid or has expired');
  if (invite.email && invite.email !== userEmail.toLowerCase()) {
    throw new HttpError(403, `This invite is for ${invite.email}. Sign in with that account to accept it.`);
  }
  const existing = await env.DB.prepare('SELECT role FROM team_members WHERE team_id = ? AND user_id = ?').bind(invite.team_id, userId).first();
  const team = (await env.DB.prepare(`${TEAM_SELECT} WHERE id = ?`).bind(invite.team_id).first<Team>())!;
  if (!existing) await assertSeat(env, team);
  await env.DB.batch([
    env.DB.prepare('INSERT OR IGNORE INTO team_members (team_id, user_id, role, created_at) VALUES (?, ?, ?, ?)')
      .bind(invite.team_id, userId, invite.role, Date.now()),
    env.DB.prepare('UPDATE invites SET accepted_at = ? WHERE id = ?').bind(Date.now(), invite.id),
  ]);
  return invite.team_slug;
}

// ── API keys ─────────────────────────────────────────────────────────────────

export interface ApiKey {
  id: string;
  prefix: string;
  name: string | null;
  created_at: number;
  last_used_at: number | null;
  created_by_email: string | null;
}

/** The plain key is returned once and never stored. */
export async function createApiKey(env: Env, teamId: string, name?: string | null, createdBy?: string): Promise<{ id: string; key: string }> {
  const key = `lw_${randomHex(24)}`;
  const id = crypto.randomUUID();
  await env.DB.prepare('INSERT INTO api_keys (id, team_id, key_hash, prefix, name, created_at, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(id, teamId, await sha256(key), key.slice(0, 10), name?.trim() || null, Date.now(), createdBy ?? null).run();
  return { id, key };
}

export async function listApiKeys(env: Env, teamId: string): Promise<ApiKey[]> {
  const { results } = await env.DB.prepare(
    `SELECT k.id, k.prefix, k.name, k.created_at, k.last_used_at, u.email AS created_by_email
     FROM api_keys k LEFT JOIN users u ON u.id = k.created_by WHERE k.team_id = ? AND k.revoked_at IS NULL ORDER BY k.created_at DESC`,
  ).bind(teamId).all<ApiKey>();
  return results;
}

export async function revokeApiKey(env: Env, teamId: string, keyId: string): Promise<void> {
  await env.DB.prepare('UPDATE api_keys SET revoked_at = ? WHERE id = ? AND team_id = ?').bind(Date.now(), keyId, teamId).run();
}

/** Resolve a team from `Authorization: Bearer lw_...`, or null if the key is unknown. */
export async function teamForApiKey(env: Env, key: string, ctx?: ExecutionContext): Promise<Team | null> {
  if (!key.startsWith('lw_')) return null;
  const row = await env.DB.prepare(
    `SELECT k.id AS key_id, t.id, t.name, t.slug, t.plan, t.stripe_customer_id, t.stripe_subscription_id,
            t.subscription_status, t.current_period_end
     FROM api_keys k JOIN teams t ON t.id = k.team_id WHERE k.key_hash = ? AND k.revoked_at IS NULL`,
  ).bind(await sha256(key)).first<Team & { key_id: string }>();
  if (!row) return null;
  const update = env.DB.prepare('UPDATE api_keys SET last_used_at = ? WHERE id = ?').bind(Date.now(), row.key_id).run();
  if (ctx) ctx.waitUntil(update);
  const { key_id: _, ...team } = row;
  return team;
}

export async function authenticateApiKey(req: Request, env: Env, ctx: ExecutionContext): Promise<Team> {
  const team = await teamForApiKey(env, bearer(req) ?? '', ctx);
  if (!team) throw new HttpError(401, 'Missing or invalid API key');
  return team;
}
