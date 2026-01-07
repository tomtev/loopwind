/**
 * Template management routes
 */

import { Hono } from 'hono';
import { z } from 'zod';
import type { Env, Template, RenderToken, RenderTokenConfig } from '../types/env.js';
import { requireAuth, requireApiKey, optionalAuth } from '../middleware/auth.js';
import { generateId, generateRenderToken } from '../lib/id.js';

export const templateRoutes = new Hono<{ Bindings: Env }>();

// Validation schemas
const publishSchema = z.object({
  name: z.string().min(1).max(100),
  bundle: z.string(), // Base64 encoded bundle
  meta: z.object({
    description: z.string().optional(),
    schema: z.record(z.any()).optional(), // JSON Schema for props
    defaults: z.record(z.any()).optional(),
  }).optional(),
});

const tokenConfigSchema = z.object({
  name: z.string().optional(),
  defaultProps: z.record(z.any()).optional(),
  width: z.number().min(1).max(4096).optional(),
  height: z.number().min(1).max(4096).optional(),
  format: z.enum(['png', 'jpg', 'webp', 'svg']).optional(),
  allowedHosts: z.array(z.string()).optional(),
});

/**
 * List templates for current organization
 * GET /templates
 */
templateRoutes.get('/', requireAuth, async (c) => {
  const orgId = c.get('orgId');

  const templates = await c.env.DB.prepare(
    `SELECT id, name, version, created_at, updated_at
     FROM templates
     WHERE org_id = ?
     ORDER BY updated_at DESC`
  )
    .bind(orgId)
    .all<Pick<Template, 'id' | 'name' | 'version' | 'created_at'> & { updated_at: string }>();

  return c.json({ templates: templates.results });
});

/**
 * Get template details
 * GET /templates/:name
 */
templateRoutes.get('/:name', requireAuth, async (c) => {
  const orgId = c.get('orgId');
  const name = c.req.param('name');

  const template = await c.env.DB.prepare(
    `SELECT * FROM templates WHERE org_id = ? AND name = ?`
  )
    .bind(orgId, name)
    .first<Template>();

  if (!template) {
    return c.json({ error: 'Template not found' }, 404);
  }

  // Get render tokens
  const tokens = await c.env.DB.prepare(
    `SELECT id, token, name, config, created_at
     FROM render_tokens
     WHERE template_id = ?`
  )
    .bind(template.id)
    .all<RenderToken>();

  return c.json({
    ...template,
    meta: template.meta ? JSON.parse(template.meta) : null,
    tokens: tokens.results.map((t) => ({
      ...t,
      config: t.config ? JSON.parse(t.config) : null,
    })),
  });
});

/**
 * Publish template (create or update)
 * POST /templates
 */
templateRoutes.post('/', requireAuth, async (c) => {
  const orgId = c.get('orgId');
  const body = await c.req.json();

  const parsed = publishSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
  }

  const { name, bundle, meta } = parsed.data;

  // Check if template exists
  const existing = await c.env.DB.prepare(
    `SELECT id, version FROM templates WHERE org_id = ? AND name = ?`
  )
    .bind(orgId, name)
    .first<{ id: string; version: number }>();

  const bundleData = Uint8Array.from(atob(bundle), (c) => c.charCodeAt(0));
  const templateId = existing?.id || generateId();
  const version = existing ? existing.version + 1 : 1;
  const bundlePath = `${orgId}/${name}/v${version}.js`;

  // Upload bundle to R2
  await c.env.ASSETS.put(bundlePath, bundleData, {
    httpMetadata: { contentType: 'application/javascript' },
  });

  if (existing) {
    // Update existing template
    await c.env.DB.prepare(
      `UPDATE templates
       SET version = ?, bundle_path = ?, meta = ?, updated_at = ?
       WHERE id = ?`
    )
      .bind(version, bundlePath, meta ? JSON.stringify(meta) : null, new Date().toISOString(), templateId)
      .run();
  } else {
    // Create new template
    await c.env.DB.prepare(
      `INSERT INTO templates (id, org_id, name, version, bundle_path, meta)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
      .bind(templateId, orgId, name, version, bundlePath, meta ? JSON.stringify(meta) : null)
      .run();
  }

  // Get or create default render token
  let defaultToken = await c.env.DB.prepare(
    `SELECT token FROM render_tokens WHERE template_id = ? AND name IS NULL`
  )
    .bind(templateId)
    .first<{ token: string }>();

  if (!defaultToken) {
    const token = generateRenderToken();
    await c.env.DB.prepare(
      `INSERT INTO render_tokens (id, template_id, token) VALUES (?, ?, ?)`
    )
      .bind(generateId(), templateId, token)
      .run();
    defaultToken = { token };
  }

  return c.json({
    id: templateId,
    name,
    version,
    token: defaultToken.token,
    render_url: `${c.env.API_BASE_URL}/r/${defaultToken.token}`,
    created: !existing,
  }, existing ? 200 : 201);
});

/**
 * Delete template
 * DELETE /templates/:name
 */
templateRoutes.delete('/:name', requireAuth, async (c) => {
  const orgId = c.get('orgId');
  const name = c.req.param('name');

  const template = await c.env.DB.prepare(
    `SELECT id, bundle_path FROM templates WHERE org_id = ? AND name = ?`
  )
    .bind(orgId, name)
    .first<{ id: string; bundle_path: string }>();

  if (!template) {
    return c.json({ error: 'Template not found' }, 404);
  }

  // Delete from R2
  await c.env.ASSETS.delete(template.bundle_path);

  // Delete from DB (cascades to render_tokens)
  await c.env.DB.prepare('DELETE FROM templates WHERE id = ?')
    .bind(template.id)
    .run();

  return c.json({ success: true });
});

/**
 * Create render token for template
 * POST /templates/:name/tokens
 */
templateRoutes.post('/:name/tokens', requireAuth, async (c) => {
  const orgId = c.get('orgId');
  const name = c.req.param('name');
  const body = await c.req.json();

  const template = await c.env.DB.prepare(
    `SELECT id FROM templates WHERE org_id = ? AND name = ?`
  )
    .bind(orgId, name)
    .first<{ id: string }>();

  if (!template) {
    return c.json({ error: 'Template not found' }, 404);
  }

  const parsed = tokenConfigSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
  }

  const { name: tokenName, allowedHosts, ...config } = parsed.data;
  const token = generateRenderToken();
  const tokenId = generateId();

  await c.env.DB.prepare(
    `INSERT INTO render_tokens (id, template_id, token, name, config, allowed_hosts)
     VALUES (?, ?, ?, ?, ?, ?)`
  )
    .bind(
      tokenId,
      template.id,
      token,
      tokenName || null,
      Object.keys(config).length > 0 ? JSON.stringify(config) : null,
      allowedHosts ? JSON.stringify(allowedHosts) : null
    )
    .run();

  return c.json({
    id: tokenId,
    token,
    name: tokenName,
    config,
    render_url: `${c.env.API_BASE_URL}/r/${token}`,
  }, 201);
});

/**
 * Delete render token
 * DELETE /templates/:name/tokens/:tokenId
 */
templateRoutes.delete('/:name/tokens/:tokenId', requireAuth, async (c) => {
  const orgId = c.get('orgId');
  const name = c.req.param('name');
  const tokenId = c.req.param('tokenId');

  // Verify template ownership
  const template = await c.env.DB.prepare(
    `SELECT id FROM templates WHERE org_id = ? AND name = ?`
  )
    .bind(orgId, name)
    .first<{ id: string }>();

  if (!template) {
    return c.json({ error: 'Template not found' }, 404);
  }

  const result = await c.env.DB.prepare(
    `DELETE FROM render_tokens WHERE id = ? AND template_id = ? RETURNING id`
  )
    .bind(tokenId, template.id)
    .first();

  if (!result) {
    return c.json({ error: 'Token not found' }, 404);
  }

  return c.json({ success: true });
});
