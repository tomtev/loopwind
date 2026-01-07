/**
 * Organization routes
 */

import { Hono } from 'hono';
import type { Env, Organization, User, OrgMember } from '../types/env.js';
import { requireAuth } from '../middleware/auth.js';
import { generateId, slugify } from '../lib/id.js';

export const organizationRoutes = new Hono<{ Bindings: Env }>();

// All routes require authentication
organizationRoutes.use('*', requireAuth);

/**
 * Get current organization
 * GET /organizations/current
 */
organizationRoutes.get('/current', async (c) => {
  const orgId = c.get('orgId');

  const org = await c.env.DB.prepare('SELECT * FROM organizations WHERE id = ?')
    .bind(orgId)
    .first<Organization>();

  if (!org) {
    return c.json({ error: 'Organization not found' }, 404);
  }

  // Get member count
  const countResult = await c.env.DB.prepare(
    'SELECT COUNT(*) as count FROM org_members WHERE org_id = ?'
  )
    .bind(orgId)
    .first<{ count: number }>();

  return c.json({
    ...org,
    member_count: countResult?.count ?? 1,
  });
});

/**
 * List user's organizations
 * GET /organizations
 */
organizationRoutes.get('/', async (c) => {
  const user = c.get('user');

  const orgs = await c.env.DB.prepare(
    `SELECT o.*, m.role
     FROM organizations o
     JOIN org_members m ON o.id = m.org_id
     WHERE m.user_id = ?
     ORDER BY o.created_at DESC`
  )
    .bind(user.sub)
    .all<Organization & { role: string }>();

  return c.json({ organizations: orgs.results });
});

/**
 * Create new organization
 * POST /organizations
 */
organizationRoutes.post('/', async (c) => {
  const user = c.get('user');
  const body = await c.req.json<{ name: string; slug?: string }>();

  if (!body.name || body.name.length < 2) {
    return c.json({ error: 'Name must be at least 2 characters' }, 400);
  }

  let slug = body.slug || slugify(body.name);

  // Check slug availability
  const existing = await c.env.DB.prepare(
    'SELECT id FROM organizations WHERE slug = ?'
  )
    .bind(slug)
    .first();

  if (existing) {
    return c.json({ error: 'Organization slug already taken' }, 400);
  }

  const orgId = generateId();

  await c.env.DB.prepare(
    'INSERT INTO organizations (id, name, slug) VALUES (?, ?, ?)'
  )
    .bind(orgId, body.name, slug)
    .run();

  // Add creator as owner
  await c.env.DB.prepare(
    `INSERT INTO org_members (org_id, user_id, role) VALUES (?, ?, 'owner')`
  )
    .bind(orgId, user.sub)
    .run();

  return c.json({
    id: orgId,
    name: body.name,
    slug,
    created_at: new Date().toISOString(),
  }, 201);
});

/**
 * Update organization
 * PATCH /organizations/:id
 */
organizationRoutes.patch('/:id', async (c) => {
  const orgId = c.get('orgId');
  const paramId = c.req.param('id');
  const user = c.get('user');

  // Verify user has access to this org and is owner/admin
  if (paramId !== orgId) {
    // Check if user is owner/admin of the target org
    const membership = await c.env.DB.prepare(
      `SELECT role FROM org_members WHERE org_id = ? AND user_id = ?`
    )
      .bind(paramId, user.sub)
      .first<{ role: string }>();

    if (!membership || !['owner', 'admin'].includes(membership.role)) {
      return c.json({ error: 'Not authorized' }, 403);
    }
  }

  const body = await c.req.json<{ name?: string }>();

  if (body.name) {
    await c.env.DB.prepare('UPDATE organizations SET name = ? WHERE id = ?')
      .bind(body.name, paramId)
      .run();
  }

  const org = await c.env.DB.prepare('SELECT * FROM organizations WHERE id = ?')
    .bind(paramId)
    .first<Organization>();

  return c.json(org);
});

/**
 * List organization members
 * GET /organizations/:id/members
 */
organizationRoutes.get('/:id/members', async (c) => {
  const user = c.get('user');
  const orgId = c.req.param('id');

  // Verify membership
  const membership = await c.env.DB.prepare(
    'SELECT role FROM org_members WHERE org_id = ? AND user_id = ?'
  )
    .bind(orgId, user.sub)
    .first();

  if (!membership) {
    return c.json({ error: 'Not a member of this organization' }, 403);
  }

  const members = await c.env.DB.prepare(
    `SELECT u.id, u.github_username, u.email, m.role, m.org_id
     FROM users u
     JOIN org_members m ON u.id = m.user_id
     WHERE m.org_id = ?`
  )
    .bind(orgId)
    .all<User & Pick<OrgMember, 'role'>>();

  return c.json({ members: members.results });
});
