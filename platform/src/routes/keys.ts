/**
 * API Key management routes
 */

import { Hono } from 'hono';
import type { Env, ApiKey } from '../types/env.js';
import { requireAuth } from '../middleware/auth.js';
import { generateId, generateApiKey } from '../lib/id.js';
import { hashApiKey } from '../lib/jwt.js';

export const keyRoutes = new Hono<{ Bindings: Env }>();

// All routes require authentication
keyRoutes.use('*', requireAuth);

/**
 * List API keys for current organization
 * GET /keys
 */
keyRoutes.get('/', async (c) => {
  const orgId = c.get('orgId');

  const keys = await c.env.DB.prepare(
    `SELECT id, name, last_used_at, created_at
     FROM api_keys
     WHERE org_id = ?
     ORDER BY created_at DESC`
  )
    .bind(orgId)
    .all<Omit<ApiKey, 'key_hash' | 'org_id'>>();

  return c.json({ keys: keys.results });
});

/**
 * Create new API key
 * POST /keys
 */
keyRoutes.post('/', async (c) => {
  const orgId = c.get('orgId');
  const body = await c.req.json<{ name: string }>();

  if (!body.name || body.name.length < 1) {
    return c.json({ error: 'Name is required' }, 400);
  }

  // Generate key and hash
  const apiKey = generateApiKey();
  const keyHash = await hashApiKey(apiKey);
  const keyId = generateId();

  await c.env.DB.prepare(
    `INSERT INTO api_keys (id, org_id, name, key_hash) VALUES (?, ?, ?, ?)`
  )
    .bind(keyId, orgId, body.name, keyHash)
    .run();

  // Return the key - this is the only time it will be shown
  return c.json(
    {
      id: keyId,
      name: body.name,
      key: apiKey, // Only returned on creation
      created_at: new Date().toISOString(),
    },
    201
  );
});

/**
 * Delete API key
 * DELETE /keys/:id
 */
keyRoutes.delete('/:id', async (c) => {
  const orgId = c.get('orgId');
  const keyId = c.req.param('id');

  const result = await c.env.DB.prepare(
    `DELETE FROM api_keys WHERE id = ? AND org_id = ? RETURNING id`
  )
    .bind(keyId, orgId)
    .first();

  if (!result) {
    return c.json({ error: 'API key not found' }, 404);
  }

  return c.json({ success: true });
});

/**
 * Rename API key
 * PATCH /keys/:id
 */
keyRoutes.patch('/:id', async (c) => {
  const orgId = c.get('orgId');
  const keyId = c.req.param('id');
  const body = await c.req.json<{ name: string }>();

  if (!body.name) {
    return c.json({ error: 'Name is required' }, 400);
  }

  const result = await c.env.DB.prepare(
    `UPDATE api_keys SET name = ? WHERE id = ? AND org_id = ? RETURNING id, name, created_at`
  )
    .bind(body.name, keyId, orgId)
    .first<{ id: string; name: string; created_at: string }>();

  if (!result) {
    return c.json({ error: 'API key not found' }, 404);
  }

  return c.json(result);
});
