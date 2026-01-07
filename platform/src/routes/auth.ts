/**
 * Authentication routes
 * GitHub OAuth flow for browser and device code flow for CLI
 */

import { Hono } from 'hono';
import type { Env, User, Organization } from '../types/env.js';
import { createToken } from '../lib/jwt.js';
import {
  generateId,
  generateDeviceCode,
  generateDeviceUserCode,
  slugify,
} from '../lib/id.js';

export const authRoutes = new Hono<{ Bindings: Env }>();

// GitHub OAuth URLs
const GITHUB_AUTHORIZE_URL = 'https://github.com/login/oauth/authorize';
const GITHUB_TOKEN_URL = 'https://github.com/login/oauth/access_token';
const GITHUB_USER_URL = 'https://api.github.com/user';

interface GitHubUser {
  id: number;
  login: string;
  email: string | null;
  name: string | null;
}

/**
 * Start GitHub OAuth flow (browser)
 * GET /auth/github
 */
authRoutes.get('/github', async (c) => {
  const state = crypto.randomUUID();
  const redirectUri = `${c.env.API_BASE_URL}/auth/github/callback`;

  // Store state in KV for CSRF protection
  await c.env.SESSIONS.put(`oauth_state:${state}`, '1', { expirationTtl: 600 });

  const url = new URL(GITHUB_AUTHORIZE_URL);
  url.searchParams.set('client_id', c.env.GITHUB_CLIENT_ID);
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('scope', 'user:email');
  url.searchParams.set('state', state);

  return c.redirect(url.toString());
});

/**
 * GitHub OAuth callback (browser)
 * GET /auth/github/callback
 */
authRoutes.get('/github/callback', async (c) => {
  try {
    const code = c.req.query('code');
    const state = c.req.query('state');

    if (!code || !state) {
      return c.json({ error: 'Missing code or state' }, 400);
    }

    // Verify state
    const storedState = await c.env.SESSIONS.get(`oauth_state:${state}`);
    if (!storedState) {
      return c.json({ error: 'Invalid state' }, 400);
    }
    await c.env.SESSIONS.delete(`oauth_state:${state}`);

    // Exchange code for access token
    const tokenResponse = await fetch(GITHUB_TOKEN_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        client_id: c.env.GITHUB_CLIENT_ID,
        client_secret: c.env.GITHUB_CLIENT_SECRET,
        code,
      }),
    });

    const tokenData = (await tokenResponse.json()) as { access_token?: string; error?: string; error_description?: string };
    if (!tokenData.access_token) {
      return c.json({ error: 'Failed to get access token', details: tokenData.error, description: tokenData.error_description }, 400);
    }

    // Get GitHub user info
    const userResponse = await fetch(GITHUB_USER_URL, {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        Accept: 'application/json',
        'User-Agent': 'Loopwind-API',
      },
    });

    const githubUser = (await userResponse.json()) as GitHubUser;

    if (!githubUser.id) {
      return c.json({ error: 'Failed to get GitHub user info', details: githubUser }, 400);
    }

    // Find or create user and organization
    const { user, org } = await findOrCreateUser(c.env.DB, githubUser);

    // Create JWT
    const token = await createToken(
      { sub: user.id, org: org.id },
      c.env.JWT_SECRET
    );

    // Redirect to app with token
    const appUrl = new URL(`${c.env.APP_BASE_URL}/auth/callback`);
    appUrl.searchParams.set('token', token);

    return c.redirect(appUrl.toString());
  } catch (err) {
    console.error('OAuth callback error:', err);
    return c.json({ error: 'OAuth callback failed', message: String(err) }, 500);
  }
});

/**
 * Start device code flow (CLI)
 * POST /auth/device/code
 */
authRoutes.post('/device/code', async (c) => {
  const deviceCode = generateDeviceCode();
  const userCode = generateDeviceUserCode();
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString(); // 15 min

  await c.env.DB.prepare(
    `INSERT INTO device_codes (id, device_code, user_code, status, expires_at)
     VALUES (?, ?, ?, 'pending', ?)`
  )
    .bind(generateId(), deviceCode, userCode, expiresAt)
    .run();

  return c.json({
    device_code: deviceCode,
    user_code: userCode,
    verification_uri: `${c.env.APP_BASE_URL}/device`,
    verification_uri_complete: `${c.env.APP_BASE_URL}/device?code=${userCode}`,
    expires_in: 900, // 15 minutes
    interval: 5, // Poll every 5 seconds
  });
});

/**
 * Poll for device code authorization (CLI)
 * POST /auth/device/token
 */
authRoutes.post('/device/token', async (c) => {
  const body = await c.req.json<{ device_code: string }>();
  const { device_code } = body;

  if (!device_code) {
    return c.json({ error: 'invalid_request', error_description: 'Missing device_code' }, 400);
  }

  const result = await c.env.DB.prepare(
    `SELECT id, user_id, org_id, status, expires_at FROM device_codes WHERE device_code = ?`
  )
    .bind(device_code)
    .first<{ id: string; user_id: string | null; org_id: string | null; status: string; expires_at: string }>();

  if (!result) {
    return c.json({ error: 'invalid_grant', error_description: 'Invalid device code' }, 400);
  }

  // Check expiration
  if (new Date(result.expires_at) < new Date()) {
    await c.env.DB.prepare('DELETE FROM device_codes WHERE id = ?').bind(result.id).run();
    return c.json({ error: 'expired_token', error_description: 'Device code expired' }, 400);
  }

  // Check status
  if (result.status === 'pending') {
    return c.json({ error: 'authorization_pending', error_description: 'User has not yet authorized' }, 400);
  }

  if (result.status !== 'authorized' || !result.user_id || !result.org_id) {
    return c.json({ error: 'access_denied', error_description: 'Authorization denied' }, 400);
  }

  // Success - create token and clean up
  const token = await createToken(
    { sub: result.user_id, org: result.org_id },
    c.env.JWT_SECRET
  );

  await c.env.DB.prepare('DELETE FROM device_codes WHERE id = ?').bind(result.id).run();

  return c.json({
    access_token: token,
    token_type: 'Bearer',
    expires_in: 7 * 24 * 60 * 60, // 7 days
  });
});

/**
 * Authorize device code (browser, after GitHub OAuth)
 * POST /auth/device/authorize
 */
authRoutes.post('/device/authorize', async (c) => {
  const body = await c.req.json<{ user_code: string; user_id: string; org_id: string }>();
  const { user_code, user_id, org_id } = body;

  if (!user_code || !user_id || !org_id) {
    return c.json({ error: 'Missing required fields' }, 400);
  }

  const result = await c.env.DB.prepare(
    `UPDATE device_codes
     SET user_id = ?, org_id = ?, status = 'authorized'
     WHERE user_code = ? AND status = 'pending'
     RETURNING id`
  )
    .bind(user_id, org_id, user_code)
    .first();

  if (!result) {
    return c.json({ error: 'Invalid or expired user code' }, 400);
  }

  return c.json({ success: true });
});

// Helper: Find or create user and organization
async function findOrCreateUser(
  db: D1Database,
  githubUser: GitHubUser
): Promise<{ user: User; org: Organization }> {
  // Try to find existing user
  let user = await db
    .prepare('SELECT * FROM users WHERE github_id = ?')
    .bind(githubUser.id)
    .first<User>();

  let org: Organization | null = null;

  if (user) {
    // Get user's organization
    const membership = await db
      .prepare('SELECT org_id FROM org_members WHERE user_id = ?')
      .bind(user.id)
      .first<{ org_id: string }>();

    if (membership) {
      org = await db
        .prepare('SELECT * FROM organizations WHERE id = ?')
        .bind(membership.org_id)
        .first<Organization>();
    }
  }

  if (!user) {
    // Create new user
    const userId = generateId();
    await db
      .prepare(
        `INSERT INTO users (id, github_id, github_username, email) VALUES (?, ?, ?, ?)`
      )
      .bind(userId, githubUser.id, githubUser.login, githubUser.email)
      .run();

    user = {
      id: userId,
      github_id: githubUser.id,
      github_username: githubUser.login,
      email: githubUser.email,
      created_at: new Date().toISOString(),
    };
  }

  if (!org) {
    // Create personal organization
    const orgId = generateId();
    const orgName = githubUser.name || githubUser.login;
    let slug = slugify(githubUser.login);

    // Ensure unique slug
    const existing = await db
      .prepare('SELECT id FROM organizations WHERE slug = ?')
      .bind(slug)
      .first();
    if (existing) {
      slug = `${slug}-${Date.now().toString(36)}`;
    }

    await db
      .prepare(`INSERT INTO organizations (id, name, slug) VALUES (?, ?, ?)`)
      .bind(orgId, orgName, slug)
      .run();

    // Add user as owner
    await db
      .prepare(`INSERT INTO org_members (org_id, user_id, role) VALUES (?, ?, 'owner')`)
      .bind(orgId, user.id)
      .run();

    org = {
      id: orgId,
      name: orgName,
      slug,
      created_at: new Date().toISOString(),
    };
  }

  return { user, org };
}
