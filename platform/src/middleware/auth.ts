/**
 * Authentication middleware
 */

import { createMiddleware } from 'hono/factory';
import type { Env, JWTPayload } from '../types/env.js';
import { verifyToken, hashApiKey } from '../lib/jwt.js';

// Extend Hono context with auth info
declare module 'hono' {
  interface ContextVariableMap {
    user: JWTPayload;
    orgId: string;
  }
}

/**
 * Require JWT authentication
 * Supports X-Org-Id header to override default org (if user is a member)
 */
export const requireAuth = createMiddleware<{ Bindings: Env }>(async (c, next) => {
  const authHeader = c.req.header('Authorization');

  if (!authHeader?.startsWith('Bearer ')) {
    return c.json({ error: 'Missing or invalid authorization header' }, 401);
  }

  const token = authHeader.slice(7);
  const payload = await verifyToken(token, c.env.JWT_SECRET);

  if (!payload) {
    return c.json({ error: 'Invalid or expired token' }, 401);
  }

  c.set('user', payload);

  // Check for org override header
  const orgOverride = c.req.header('X-Org-Id');
  if (orgOverride && orgOverride !== payload.org) {
    // Verify user is a member of the requested org
    const membership = await c.env.DB.prepare(
      'SELECT org_id FROM org_members WHERE org_id = ? AND user_id = ?'
    )
      .bind(orgOverride, payload.sub)
      .first();

    if (membership) {
      c.set('orgId', orgOverride);
    } else {
      c.set('orgId', payload.org);
    }
  } else {
    c.set('orgId', payload.org);
  }

  await next();
});

/**
 * Require API key authentication
 * Accepts: Authorization: Bearer lw_xxx or X-API-Key: lw_xxx
 */
export const requireApiKey = createMiddleware<{ Bindings: Env }>(async (c, next) => {
  let apiKey: string | undefined;

  // Check Authorization header
  const authHeader = c.req.header('Authorization');
  if (authHeader?.startsWith('Bearer lw_')) {
    apiKey = authHeader.slice(7);
  }

  // Check X-API-Key header
  if (!apiKey) {
    apiKey = c.req.header('X-API-Key');
  }

  if (!apiKey || !apiKey.startsWith('lw_')) {
    return c.json({ error: 'Missing or invalid API key' }, 401);
  }

  // Hash and look up the key
  const keyHash = await hashApiKey(apiKey);
  const result = await c.env.DB.prepare(
    'SELECT org_id FROM api_keys WHERE key_hash = ?'
  )
    .bind(keyHash)
    .first<{ org_id: string }>();

  if (!result) {
    return c.json({ error: 'Invalid API key' }, 401);
  }

  // Update last used timestamp
  await c.env.DB.prepare('UPDATE api_keys SET last_used_at = ? WHERE key_hash = ?')
    .bind(new Date().toISOString(), keyHash)
    .run();

  c.set('orgId', result.org_id);

  await next();
});

/**
 * Optional auth - sets user if token present, continues either way
 */
export const optionalAuth = createMiddleware<{ Bindings: Env }>(async (c, next) => {
  const authHeader = c.req.header('Authorization');

  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7);

    // Try JWT first
    if (!token.startsWith('lw_')) {
      const payload = await verifyToken(token, c.env.JWT_SECRET);
      if (payload) {
        c.set('user', payload);
        c.set('orgId', payload.org);
      }
    } else {
      // Try API key
      const keyHash = await hashApiKey(token);
      const result = await c.env.DB.prepare(
        'SELECT org_id FROM api_keys WHERE key_hash = ?'
      )
        .bind(keyHash)
        .first<{ org_id: string }>();

      if (result) {
        c.set('orgId', result.org_id);
      }
    }
  }

  await next();
});
