# Loopwind API Service - Implementation Plan

> **Note**: This implements the architecture described in [PLATFORM.md](./PLATFORM.md).

## Overview

This document outlines the step-by-step implementation plan for the Loopwind API service using a 100% Cloudflare stack with organization-based user management.

### Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              Domains                                         │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│   loopwind.dev              api.loopwind.dev           app.loopwind.dev     │
│   ─────────────             ────────────────           ─────────────────    │
│   Marketing site            REST API                   Dashboard UI         │
│   Documentation             GET /r/{token}             User settings        │
│   Blog                      POST /r/{token}            Template management  │
│                             Authentication             Analytics            │
│                                                                             │
│   └── website/              └── platform/              └── website/src/app/ │
│       (Astro)                   (Workers)                  (Astro)          │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         Shared Cloudflare Resources                          │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│   D1 Database          KV Namespaces           R2 Buckets     Analytics    │
│   ───────────          ──────────────          ──────────     Engine       │
│   • users              • SESSIONS              • assets       ─────────    │
│   • organizations      • RATE_LIMIT            • renders      • renders    │
│   • render_tokens      • RENDER_TOKENS                        • hits       │
│   • custom_domains     (cache)                                             │
│   • allowed_hosts                                                          │
│                                                                             │
│   Org DOs (SQLite)                                                        │
│   ─────────────────                                                        │
│   • templates                                                              │
│   • template_files                                                         │
│   • render_jobs                                                            │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Tech Stack

| Component | Technology |
|-----------|------------|
| Marketing & Docs | Astro (website/) |
| Dashboard UI | Astro (website/src/pages/app/) |
| API | Cloudflare Workers (platform/) |
| Global Database | Cloudflare D1 (users, organizations, tokens) |
| Org Data | Durable Objects w/ SQLite (templates, files) |
| Auth | GitHub OAuth + JWT |
| Sessions | Workers KV |
| File Storage | Cloudflare R2 |
| Render Cache | Cloudflare R2 |
| Analytics | Cloudflare Analytics Engine |
| Video Rendering | Cloudflare Containers |
| Image Rendering | Workers (WASM) |
| CDN | Cloudflare (automatic) |

### User Model

```
Organization
  └── Users (members)
       └── API Keys
       └── Templates (owned by organization, created by user)
            └── Render Tokens (random IDs for URLs)
```

### Key Concepts from PLATFORM.md

- **Render tokens**: Random IDs like `x7k9m2p4` used in URLs (prevents enumeration)
- **R2 caching**: Rendered images cached by hash of inputs
- **Analytics Engine**: Track renders vs hits per template
- **Allowed hosts**: Security for external image URLs
- **Version pinning**: `?v=1.0.0` to pin to specific template version
- **Custom domains**: `og.mysite.com` instead of `api.loopwind.dev/r/...`

---

## Phase 1: Project Setup & Database Schema

### 1.1 Initialize Cloudflare Project

```bash
# Create platform directory
mkdir platform
cd platform

# Initialize Workers project
npm create cloudflare@latest . -- --template worker-typescript

# Install dependencies
npm install hono                    # Lightweight web framework
npm install @cloudflare/workers-types
npm install bcryptjs                # Password hashing (works in Workers)
npm install jose                    # JWT handling (edge-compatible)
npm install zod                     # Validation
npm install nanoid                  # ID generation
```

### 1.2 Project Structure

```
loopwind/
├── src/                            # CLI source (existing)
├── dist/                           # CLI build (existing)
├── website/                        # loopwind.dev website (existing)
├── platform/                       # Cloudflare Workers API
│   ├── src/
│   │   ├── index.ts                # Main worker entry
│   │   ├── routes/
│   │   │   ├── auth.ts             # GitHub OAuth login/logout
│   │   │   ├── organizations.ts            # Organization management
│   │   │   ├── templates.ts        # Template CRUD & publish
│   │   │   ├── render.ts           # Public render API (GET/POST /r/{token})
│   │   │   ├── keys.ts             # API key management
│   │   │   └── analytics.ts        # Render/hit stats
│   │   ├── middleware/
│   │   │   ├── auth.ts             # JWT validation + organization access
│   │   │   └── rateLimit.ts        # Rate limiting per organization
│   │   ├── services/
│   │   │   ├── auth.ts             # Auth logic
│   │   │   ├── render.ts           # Render orchestration
│   │   │   └── storage.ts          # R2 operations
│   │   ├── db/
│   │   │   ├── schema.sql          # D1 schema
│   │   │   └── queries.ts          # Typed queries
│   │   ├── lib/
│   │   │   ├── jwt.ts              # JWT helpers
│   │   │   ├── password.ts         # Password hashing
│   │   │   └── id.ts               # ID generation
│   │   └── types/
│   │       └── env.ts              # Environment bindings
│   ├── container/
│   │   ├── Dockerfile              # Video renderer container
│   │   ├── render-server.ts        # Container render service
│   │   └── package.json
│   ├── migrations/
│   │   └── 0001_initial.sql        # Database migrations
│   ├── wrangler.toml               # Cloudflare config
│   ├── package.json
│   └── tsconfig.json
└── package.json                    # Root package (CLI)
```

### 1.3 Local Development

```bash
# From project root
cd platform

# Install dependencies
npm install

# Run D1 migrations locally
npm run db:migrate:local
# → wrangler d1 execute loopwind --local --file=migrations/0001_initial.sql

# Start local dev server
npm run dev
# → wrangler dev --local

# Deploy to Cloudflare
npm run deploy
# → wrangler deploy
```

### 1.4 Wrangler Configuration

```toml
# platform/wrangler.toml
name = "loopwind-api"
main = "src/index.ts"
compatibility_date = "2025-01-01"
node_compat = true

# Custom domain
routes = [
  { pattern = "api.loopwind.dev", custom_domain = true }
]

[limits]
cpu_ms = 300000  # 5 minutes for complex renders

# D1 Database
[[d1_databases]]
binding = "DB"
database_name = "loopwind"
database_id = "xxxxx"  # Created via `wrangler d1 create loopwind`

# R2 Storage
[[r2_buckets]]
binding = "STORAGE"
bucket_name = "loopwind-assets"

[[r2_buckets]]
binding = "RENDERS"
bucket_name = "loopwind-renders"

# KV for sessions and rate limiting
[[kv_namespaces]]
binding = "SESSIONS"
id = "xxxxx"

[[kv_namespaces]]
binding = "RATE_LIMIT"
id = "xxxxx"

[[kv_namespaces]]
binding = "CACHE"
id = "xxxxx"

# Containers for video rendering
[[containers]]
binding = "VIDEO_RENDERER"
class_name = "VideoRenderer"
image = "./container"

# Durable Objects for organization data (templates, versions, files)
[[durable_objects.bindings]]
name = "ORG_DO"
class_name = "OrgDurableObject"

[[migrations]]
tag = "v1"
new_classes = ["OrgDurableObject"]

# Analytics Engine for render/hit tracking
[[analytics_engine_datasets]]
binding = "ANALYTICS"
dataset = "loopwind_analytics"

# Environment variables
[vars]
JWT_ISSUER = "loopwind.dev"
JWT_AUDIENCE = "loopwind-api"
CORS_ORIGINS = "https://loopwind.dev,https://app.loopwind.dev"

# Secrets (set via `wrangler secret put`)
# JWT_SECRET
# GITHUB_CLIENT_ID
# GITHUB_CLIENT_SECRET
```

### 1.5 CORS Configuration

Since the API runs on a separate subdomain, CORS must be configured:

```typescript
// platform/src/index.ts
import { cors } from 'hono/cors';

app.use('*', cors({
  origin: (origin) => {
    const allowed = [
      'https://loopwind.dev',
      'https://app.loopwind.dev',
      'http://localhost:4321',  // Astro dev
      'http://localhost:3000',
    ];
    return allowed.includes(origin) ? origin : null;
  },
  credentials: true,
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
  exposeHeaders: ['X-RateLimit-Limit', 'X-RateLimit-Remaining', 'X-Render-Duration'],
  maxAge: 86400,
}));
```

### 1.6 Custom Domains Setup

```bash
# In Cloudflare Dashboard or via CLI:

# 1. Add api.loopwind.dev to your zone
# 2. Deploy platform worker
cd platform
wrangler deploy

# 3. The custom_domain in wrangler.toml will automatically:
#    - Create DNS record
#    - Provision SSL certificate
#    - Route traffic to the worker

# For app.loopwind.dev (dashboard), configure in website deployment
# This can be a separate Cloudflare Pages project or route
```

### 1.7 Database Schema

```sql
-- migrations/0001_initial.sql

-- Organizations
CREATE TABLE organizations (
  id TEXT PRIMARY KEY,                    -- org_xxxxx
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,              -- URL-safe name
  plan TEXT DEFAULT 'free',               -- free, pro, business

  -- Limits based on plan
  image_renders_limit INTEGER DEFAULT 100,
  video_renders_limit INTEGER DEFAULT 10,
  templates_limit INTEGER DEFAULT 5,
  members_limit INTEGER DEFAULT 1,

  -- Usage counters (reset monthly)
  image_renders_used INTEGER DEFAULT 0,
  video_renders_used INTEGER DEFAULT 0,
  usage_reset_at TEXT,                    -- ISO date of next reset

  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Users
CREATE TABLE users (
  id TEXT PRIMARY KEY,                    -- usr_xxxxx

  -- GitHub OAuth
  github_id TEXT UNIQUE,
  github_username TEXT,

  email TEXT UNIQUE NOT NULL,
  name TEXT,
  avatar_url TEXT,

  last_login_at TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_github ON users(github_id);

-- Organization Members (join table)
CREATE TABLE org_members (
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member',             -- owner, admin, member

  created_at TEXT DEFAULT (datetime('now')),
  PRIMARY KEY (org_id, user_id)
);

CREATE INDEX idx_org_members_user ON org_members(user_id);

-- API Keys
CREATE TABLE api_keys (
  id TEXT PRIMARY KEY,                    -- key_xxxxx
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  name TEXT NOT NULL,
  key_hash TEXT NOT NULL,                 -- bcrypt hash
  key_prefix TEXT NOT NULL,               -- lw_live_xxxx (for display)

  scopes TEXT DEFAULT '[]',               -- JSON array: ["render:read", "render:write"]

  last_used_at TEXT,
  expires_at TEXT,                        -- Optional expiration

  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_api_keys_org ON api_keys(org_id);
CREATE INDEX idx_api_keys_prefix ON api_keys(key_prefix);

-- Templates (stored in Organization Durable Objects, this is just for global lookups)
CREATE TABLE templates (
  id TEXT PRIMARY KEY,                    -- tpl_xxxxx
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  created_by TEXT NOT NULL REFERENCES users(id),

  name TEXT NOT NULL,
  slug TEXT NOT NULL,                     -- org-slug/template-name
  description TEXT,

  type TEXT NOT NULL,                     -- image, video
  current_version TEXT,                   -- "1.0.0"

  is_private INTEGER DEFAULT 0,
  tags TEXT DEFAULT '[]',                 -- JSON array

  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),

  UNIQUE(org_id, name)
);

CREATE INDEX idx_templates_org ON templates(org_id);
CREATE INDEX idx_templates_slug ON templates(slug);
CREATE INDEX idx_templates_type ON templates(type);

-- Render Tokens (random IDs for URLs - prevents enumeration)
CREATE TABLE render_tokens (
  token TEXT PRIMARY KEY,                 -- x7k9m2p4 (8 char random)
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  template_id TEXT NOT NULL REFERENCES templates(id) ON DELETE CASCADE,

  name TEXT,                              -- Optional friendly name
  allowed_props TEXT,                     -- JSON: null = all, or ["title", "image"]

  revoked_at TEXT,                        -- Soft delete
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_render_tokens_org ON render_tokens(org_id);
CREATE INDEX idx_render_tokens_template ON render_tokens(template_id);

-- Custom Domains (og.mysite.com → api.loopwind.dev/r/...)
CREATE TABLE custom_domains (
  id TEXT PRIMARY KEY,                    -- dom_xxxxx
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  domain TEXT UNIQUE NOT NULL,            -- og.mysite.com
  verified_at TEXT,                       -- NULL until DNS verified

  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_custom_domains_org ON custom_domains(org_id);
CREATE INDEX idx_custom_domains_domain ON custom_domains(domain);

-- Allowed Hosts (security for external image URLs)
CREATE TABLE allowed_hosts (
  id TEXT PRIMARY KEY,                    -- ah_xxxxx
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  pattern TEXT NOT NULL,                  -- *.example.com or cdn.example.com

  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE(org_id, pattern)
);

CREATE INDEX idx_allowed_hosts_org ON allowed_hosts(org_id);

-- Invitations (for adding users to organizations)
CREATE TABLE invitations (
  id TEXT PRIMARY KEY,                    -- inv_xxxxx
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  invited_by TEXT NOT NULL REFERENCES users(id),

  email TEXT NOT NULL,
  role TEXT DEFAULT 'member',

  token TEXT UNIQUE NOT NULL,             -- Random token for invite link

  expires_at TEXT NOT NULL,
  accepted_at TEXT,

  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_invitations_token ON invitations(token);
CREATE INDEX idx_invitations_email ON invitations(email);

-- Audit Log
CREATE TABLE audit_log (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  user_id TEXT,

  action TEXT NOT NULL,                   -- user.login, template.publish, render.create
  resource_type TEXT,                     -- user, template, api_key, render_token
  resource_id TEXT,

  metadata TEXT,                          -- JSON
  ip_address TEXT,
  user_agent TEXT,

  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_audit_org ON audit_log(org_id);
CREATE INDEX idx_audit_created ON audit_log(created_at);
```

### 1.8 Create D1 Database

```bash
# From platform directory
cd platform

# Create database
wrangler d1 create loopwind
# Copy the database_id to wrangler.toml

# Run migrations
wrangler d1 execute loopwind --file=./migrations/0001_initial.sql

# Create KV namespaces
wrangler kv:namespace create SESSIONS
wrangler kv:namespace create RATE_LIMIT
wrangler kv:namespace create CACHE
# Copy the IDs to wrangler.toml

# Create R2 buckets
wrangler r2 bucket create loopwind-assets
wrangler r2 bucket create loopwind-renders

# Set secrets
wrangler secret put JWT_SECRET
# Enter a secure random string (64+ chars)
```

---

## Phase 2: Authentication System

### 2.1 Environment Types

```typescript
// src/types/env.ts
export interface Env {
  // D1
  DB: D1Database;

  // R2
  STORAGE: R2Bucket;
  RENDERS: R2Bucket;

  // KV
  SESSIONS: KVNamespace;
  RATE_LIMIT: KVNamespace;
  CACHE: KVNamespace;

  // Containers
  VIDEO_RENDERER: Container;

  // Durable Objects
  ORG_DO: DurableObjectNamespace;

  // Analytics Engine
  ANALYTICS: AnalyticsEngineDataset;

  // Secrets
  JWT_SECRET: string;
  GITHUB_CLIENT_ID: string;
  GITHUB_CLIENT_SECRET: string;

  // Vars
  JWT_ISSUER: string;
  JWT_AUDIENCE: string;
}

export interface User {
  id: string;
  github_id: string;
  github_username: string;
  email: string;
  name: string | null;
  avatar_url: string | null;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  plan: 'free' | 'pro' | 'business';
}

export interface OrgMember {
  org_id: string;
  user_id: string;
  role: 'owner' | 'admin' | 'member';
}

export interface RenderToken {
  token: string;
  org_id: string;
  template_id: string;
  name: string | null;
  allowed_props: string[] | null;
}

export interface JWTPayload {
  sub: string;        // user_id
  iss: string;
  aud: string;
  iat: number;
  exp: number;
}
```

### 2.2 Password Utilities

```typescript
// src/lib/password.ts
import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 12;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function validatePasswordStrength(password: string): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (password.length < 8) {
    errors.push('Password must be at least 8 characters');
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain an uppercase letter');
  }
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain a lowercase letter');
  }
  if (!/[0-9]/.test(password)) {
    errors.push('Password must contain a number');
  }

  return { valid: errors.length === 0, errors };
}
```

### 2.3 JWT Utilities

```typescript
// src/lib/jwt.ts
import { SignJWT, jwtVerify } from 'jose';
import type { JWTPayload, Env } from '../types/env';

const ACCESS_TOKEN_TTL = '15m';
const REFRESH_TOKEN_TTL = '7d';

export async function signAccessToken(
  payload: Omit<JWTPayload, 'iss' | 'aud' | 'iat' | 'exp'>,
  env: Env
): Promise<string> {
  const secret = new TextEncoder().encode(env.JWT_SECRET);

  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer(env.JWT_ISSUER)
    .setAudience(env.JWT_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(ACCESS_TOKEN_TTL)
    .sign(secret);
}

export async function signRefreshToken(
  userId: string,
  env: Env
): Promise<string> {
  const secret = new TextEncoder().encode(env.JWT_SECRET);

  return new SignJWT({ sub: userId, type: 'refresh' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer(env.JWT_ISSUER)
    .setIssuedAt()
    .setExpirationTime(REFRESH_TOKEN_TTL)
    .sign(secret);
}

export async function verifyToken(token: string, env: Env): Promise<JWTPayload | null> {
  try {
    const secret = new TextEncoder().encode(env.JWT_SECRET);
    const { payload } = await jwtVerify(token, secret, {
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
    });
    return payload as JWTPayload;
  } catch {
    return null;
  }
}
```

### 2.4 ID Generation

```typescript
// src/lib/id.ts
import { nanoid } from 'nanoid';

export const generateId = {
  org: () => `org_${nanoid(16)}`,
  user: () => `usr_${nanoid(16)}`,
  key: () => `key_${nanoid(16)}`,
  template: () => `tpl_${nanoid(16)}`,
  version: () => `ver_${nanoid(16)}`,
  job: () => `job_${nanoid(16)}`,
  invitation: () => `inv_${nanoid(16)}`,
  domain: () => `dom_${nanoid(16)}`,
  allowedHost: () => `ah_${nanoid(16)}`,
};

export function generateApiKey(): { key: string; prefix: string } {
  const key = `lw_live_${nanoid(32)}`;
  const prefix = key.substring(0, 12);
  return { key, prefix };
}

export function generateRenderToken(): string {
  // Short random token for URLs: x7k9m2p4
  return nanoid(8);
}

export function generateInviteToken(): string {
  return nanoid(32);
}
```

### 2.5 Auth Routes (GitHub OAuth)

```typescript
// src/routes/auth.ts
import { Hono } from 'hono';
import type { Env } from '../types/env';
import { signAccessToken, signRefreshToken, verifyToken } from '../lib/jwt';
import { generateId } from '../lib/id';

const auth = new Hono<{ Bindings: Env }>();

// GET /auth/github - Redirect to GitHub OAuth
auth.get('/github', async (c) => {
  const state = crypto.randomUUID();

  // Store state in KV for CSRF protection
  await c.env.SESSIONS.put(`oauth_state:${state}`, '1', { expirationTtl: 600 });

  const params = new URLSearchParams({
    client_id: c.env.GITHUB_CLIENT_ID,
    redirect_uri: 'https://api.loopwind.dev/auth/github/callback',
    scope: 'read:user user:email',
    state,
  });

  return c.redirect(`https://github.com/login/oauth/authorize?${params}`);
});

// GET /auth/github/callback - Handle OAuth callback
auth.get('/github/callback', async (c) => {
  const code = c.req.query('code');
  const state = c.req.query('state');

  if (!code || !state) {
    return c.redirect('https://app.loopwind.dev/login?error=missing_params');
  }

  // Verify state
  const storedState = await c.env.SESSIONS.get(`oauth_state:${state}`);
  if (!storedState) {
    return c.redirect('https://app.loopwind.dev/login?error=invalid_state');
  }
  await c.env.SESSIONS.delete(`oauth_state:${state}`);

  // Exchange code for access token
  const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      client_id: c.env.GITHUB_CLIENT_ID,
      client_secret: c.env.GITHUB_CLIENT_SECRET,
      code,
    }),
  });

  const tokenData = await tokenResponse.json<{ access_token?: string; error?: string }>();

  if (tokenData.error || !tokenData.access_token) {
    return c.redirect('https://app.loopwind.dev/login?error=oauth_failed');
  }

  // Fetch user info from GitHub
  const [userResponse, emailsResponse] = await Promise.all([
    fetch('https://api.github.com/user', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    }),
    fetch('https://api.github.com/user/emails', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    }),
  ]);

  const githubUser = await userResponse.json<{
    id: number;
    login: string;
    name: string | null;
    avatar_url: string;
  }>();

  const emails = await emailsResponse.json<Array<{
    email: string;
    primary: boolean;
    verified: boolean;
  }>>();

  const primaryEmail = emails.find(e => e.primary && e.verified)?.email;
  if (!primaryEmail) {
    return c.redirect('https://app.loopwind.dev/login?error=no_verified_email');
  }

  // Find or create user
  let user = await c.env.DB.prepare(`
    SELECT id, github_id, email, name, avatar_url FROM users WHERE github_id = ?
  `).bind(String(githubUser.id)).first<any>();

  if (!user) {
    // Create new user
    const userId = generateId.user();

    await c.env.DB.prepare(`
      INSERT INTO users (id, github_id, github_username, email, name, avatar_url)
      VALUES (?, ?, ?, ?, ?, ?)
    `).bind(
      userId,
      String(githubUser.id),
      githubUser.login,
      primaryEmail,
      githubUser.name,
      githubUser.avatar_url
    ).run();

    // Create default personal organization
    const orgId = generateId.org();
    const orgSlug = githubUser.login.toLowerCase();

    await c.env.DB.batch([
      c.env.DB.prepare(`
        INSERT INTO organizations (id, name, slug, usage_reset_at)
        VALUES (?, ?, ?, ?)
      `).bind(orgId, `${githubUser.login}'s Organization`, orgSlug, getNextMonthReset()),

      c.env.DB.prepare(`
        INSERT INTO org_members (org_id, user_id, role)
        VALUES (?, ?, 'owner')
      `).bind(orgId, userId),
    ]);

    user = { id: userId, github_id: String(githubUser.id), email: primaryEmail, name: githubUser.name, avatar_url: githubUser.avatar_url };
  } else {
    // Update user info
    await c.env.DB.prepare(`
      UPDATE users SET github_username = ?, name = ?, avatar_url = ?, last_login_at = ?
      WHERE id = ?
    `).bind(githubUser.login, githubUser.name, githubUser.avatar_url, new Date().toISOString(), user.id).run();
  }

  // Generate tokens
  const accessToken = await signAccessToken({ sub: user.id }, c.env);
  const refreshToken = await signRefreshToken(user.id, c.env);

  // Store refresh token in KV
  await c.env.SESSIONS.put(`refresh:${user.id}`, refreshToken, { expirationTtl: 7 * 24 * 60 * 60 });

  // Redirect to app with tokens (using fragment to keep them out of server logs)
  return c.redirect(
    `https://app.loopwind.dev/auth/callback#access_token=${accessToken}&refresh_token=${refreshToken}`
  );
});

// POST /auth/refresh
auth.post('/refresh', async (c) => {
  const { refreshToken } = await c.req.json();

  if (!refreshToken) {
    return c.json({ error: 'Refresh token required' }, 400);
  }

  // Verify refresh token
  const payload = await verifyToken(refreshToken, c.env);
  if (!payload || (payload as any).type !== 'refresh') {
    return c.json({ error: 'Invalid refresh token' }, 401);
  }

  // Check if token is still valid in KV
  const storedToken = await c.env.SESSIONS.get(`refresh:${payload.sub}`);
  if (storedToken !== refreshToken) {
    return c.json({ error: 'Refresh token revoked' }, 401);
  }

  // Get user
  const user = await c.env.DB.prepare(`
    SELECT id FROM users WHERE id = ?
  `).bind(payload.sub).first<any>();

  if (!user) {
    return c.json({ error: 'User not found' }, 401);
  }

  // Generate new tokens
  const newAccessToken = await signAccessToken({ sub: user.id }, c.env);
  const newRefreshToken = await signRefreshToken(user.id, c.env);

  // Update refresh token in KV
  await c.env.SESSIONS.put(`refresh:${user.id}`, newRefreshToken, { expirationTtl: 7 * 24 * 60 * 60 });

  return c.json({
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
  });
});

// GET /auth/me - Get current user with organizations
auth.get('/me', async (c) => {
  const authHeader = c.req.header('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const token = authHeader.slice(7);
  const payload = await verifyToken(token, c.env);
  if (!payload) {
    return c.json({ error: 'Invalid token' }, 401);
  }

  const user = await c.env.DB.prepare(`
    SELECT id, email, name, avatar_url, github_username FROM users WHERE id = ?
  `).bind(payload.sub).first<any>();

  if (!user) {
    return c.json({ error: 'User not found' }, 404);
  }

  // Get user's organizations
  const { results: organizations } = await c.env.DB.prepare(`
    SELECT t.id, t.name, t.slug, t.plan, tm.role
    FROM organizations o
    JOIN org_members tm ON t.id = tm.org_id
    WHERE tm.user_id = ?
  `).bind(user.id).all<any>();

  return c.json({ user, organizations });
});

// POST /auth/logout
auth.post('/logout', async (c) => {
  const authHeader = c.req.header('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const token = authHeader.slice(7);
  const payload = await verifyToken(token, c.env);

  if (payload) {
    // Delete refresh token
    await c.env.SESSIONS.delete(`refresh:${payload.sub}`);
  }

  return c.json({ success: true });
});

// Helper function
function getNextMonthReset(): string {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return next.toISOString();
}

export default auth;
```

### 2.6 Auth Middleware

```typescript
// src/middleware/auth.ts
import { Context, Next } from 'hono';
import { verifyToken } from '../lib/jwt';
import type { Env, JWTPayload } from '../types/env';

// Extend Hono context
declare module 'hono' {
  interface ContextVariableMap {
    user: JWTPayload;
    orgId?: string;  // Set when accessing organization-specific routes
    apiKey?: { id: string; scopes: string[]; org_id: string };
  }
}

export async function authMiddleware(c: Context<{ Bindings: Env }>, next: Next) {
  const authHeader = c.req.header('Authorization');

  if (!authHeader) {
    return c.json({ error: 'Authorization required' }, 401);
  }

  // Check for Bearer token (JWT)
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    const payload = await verifyToken(token, c.env);

    if (!payload) {
      return c.json({ error: 'Invalid or expired token' }, 401);
    }

    c.set('user', payload);
    return next();
  }

  // Check for API key
  if (authHeader.startsWith('ApiKey ')) {
    const apiKey = authHeader.slice(7);
    const keyPrefix = apiKey.substring(0, 12);

    // Find API key by prefix
    const key = await c.env.DB.prepare(`
      SELECT ak.id, ak.key_hash, ak.scopes, ak.org_id, ak.user_id
      FROM api_keys ak
      WHERE ak.key_prefix = ?
        AND (ak.expires_at IS NULL OR ak.expires_at > datetime('now'))
    `).bind(keyPrefix).first<any>();

    if (!key) {
      return c.json({ error: 'Invalid API key' }, 401);
    }

    // Verify full key hash
    const bcrypt = await import('bcryptjs');
    const valid = await bcrypt.compare(apiKey, key.key_hash);

    if (!valid) {
      return c.json({ error: 'Invalid API key' }, 401);
    }

    // Update last used
    await c.env.DB.prepare(
      'UPDATE api_keys SET last_used_at = ? WHERE id = ?'
    ).bind(new Date().toISOString(), key.id).run();

    // Set context
    c.set('user', { sub: key.user_id } as JWTPayload);
    c.set('orgId', key.org_id);
    c.set('apiKey', { id: key.id, scopes: JSON.parse(key.scopes), org_id: key.org_id });

    return next();
  }

  return c.json({ error: 'Invalid authorization format' }, 401);
}

// Scope checking middleware
export function requireScopes(...scopes: string[]) {
  return async (c: Context<{ Bindings: Env }>, next: Next) => {
    const apiKey = c.get('apiKey');

    // JWT auth has all scopes
    if (!apiKey) {
      return next();
    }

    // Check API key scopes
    const hasScope = scopes.every(s => apiKey.scopes.includes(s));
    if (!hasScope) {
      return c.json({ error: 'Insufficient permissions', required: scopes }, 403);
    }

    return next();
  };
}

// Organization access middleware - validates user has access to the organization
export function requireOrgAccess(roleRequired?: 'owner' | 'admin' | 'member') {
  return async (c: Context<{ Bindings: Env }>, next: Next) => {
    const user = c.get('user');
    const orgId = c.req.param('orgId') || c.get('orgId');

    if (!orgId) {
      return c.json({ error: 'Organization ID required' }, 400);
    }

    // Check organization membership
    const member = await c.env.DB.prepare(`
      SELECT role FROM org_members WHERE org_id = ? AND user_id = ?
    `).bind(orgId, user.sub).first<{ role: string }>();

    if (!member) {
      return c.json({ error: 'Not a member of this organization' }, 403);
    }

    // Check role if required
    if (roleRequired) {
      const roleHierarchy = ['member', 'admin', 'owner'];
      const userLevel = roleHierarchy.indexOf(member.role);
      const requiredLevel = roleHierarchy.indexOf(roleRequired);

      if (userLevel < requiredLevel) {
        return c.json({ error: 'Insufficient permissions', required: roleRequired }, 403);
      }
    }

    c.set('orgId', orgId);
    return next();
  };
}
```

### 2.7 Rate Limiting Middleware

```typescript
// src/middleware/rateLimit.ts
import { Context, Next } from 'hono';
import type { Env } from '../types/env';

interface RateLimitConfig {
  windowMs: number;    // Time window in ms
  maxRequests: number; // Max requests per window
}

const PLAN_LIMITS: Record<string, RateLimitConfig> = {
  free: { windowMs: 60000, maxRequests: 10 },
  pro: { windowMs: 60000, maxRequests: 100 },
  business: { windowMs: 60000, maxRequests: 500 },
};

export async function rateLimitMiddleware(c: Context<{ Bindings: Env }>, next: Next) {
  const orgId = c.get('orgId');
  if (!orgId) return next();

  // Get organization plan
  const org = await c.env.DB.prepare(
    'SELECT plan FROM organizations WHERE id = ?'
  ).bind(orgId).first<{ plan: string }>();

  const limits = PLAN_LIMITS[org?.plan || 'free'];
  const key = `rate:${orgId}:${Math.floor(Date.now() / limits.windowMs)}`;

  // Get current count
  const current = await c.env.RATE_LIMIT.get(key);
  const count = current ? parseInt(current, 10) : 0;

  if (count >= limits.maxRequests) {
    return c.json({
      error: 'Rate limit exceeded',
      retryAfter: Math.ceil(limits.windowMs / 1000),
    }, 429);
  }

  // Increment counter
  await c.env.RATE_LIMIT.put(key, String(count + 1), {
    expirationTtl: Math.ceil(limits.windowMs / 1000),
  });

  // Set rate limit headers
  c.header('X-RateLimit-Limit', String(limits.maxRequests));
  c.header('X-RateLimit-Remaining', String(limits.maxRequests - count - 1));

  return next();
}
```

---

## Phase 3: Template Publishing

### 3.1 Template Routes

```typescript
// src/routes/templates.ts
import { Hono } from 'hono';
import { z } from 'zod';
import type { Env } from '../types/env';
import { authMiddleware, requireScopes, requireOrgAccess } from '../middleware/auth';
import { generateId, generateRenderToken } from '../lib/id';

const templates = new Hono<{ Bindings: Env }>();

// Apply auth to all routes
templates.use('*', authMiddleware);

const publishSchema = z.object({
  name: z.string().min(1).max(50).regex(/^[a-z0-9-]+$/),
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  description: z.string().optional(),
  isPrivate: z.boolean().default(false),
  tags: z.array(z.string()).default([]),
  meta: z.object({
    type: z.enum(['image', 'video']),
    size: z.object({ width: z.number(), height: z.number() }),
    video: z.object({ fps: z.number(), duration: z.number() }).optional(),
    props: z.record(z.string()),
  }),
  files: z.array(z.object({
    path: z.string(),
    content: z.string(), // Base64 encoded
  })),
});

// POST /organizations/:orgId/templates/publish
templates.post('/:orgId/publish', requireOrgAccess('member'), requireScopes('templates:write'), async (c) => {
  const user = c.get('user');
  const orgId = c.get('orgId')!;
  const body = await c.req.json();

  const parsed = publishSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
  }

  const { name, version, description, isPrivate, tags, meta, files } = parsed.data;

  // Get organization for slug and limits
  const org = await c.env.DB.prepare(
    'SELECT slug, templates_limit FROM organizations WHERE id = ?'
  ).bind(orgId).first<any>();

  // Check template limit
  const templateCount = await c.env.DB.prepare(
    'SELECT COUNT(*) as count FROM templates WHERE org_id = ?'
  ).bind(orgId).first<{ count: number }>();

  if (templateCount!.count >= org.templates_limit) {
    return c.json({ error: 'Template limit reached', limit: org.templates_limit }, 403);
  }

  const slug = `${org.slug}/${name}`;

  // Check if template exists
  let template = await c.env.DB.prepare(
    'SELECT id FROM templates WHERE org_id = ? AND name = ?'
  ).bind(orgId, name).first<{ id: string }>();

  const templateId = template?.id || generateId.template();

  // Check version doesn't exist
  if (template) {
    const existingVersion = await c.env.DB.prepare(
      'SELECT id FROM template_versions WHERE template_id = ? AND version = ?'
    ).bind(templateId, version).first();

    if (existingVersion) {
      return c.json({ error: 'Version already exists' }, 409);
    }
  }

  // Upload files to R2
  const uploadedFiles: { path: string; r2Key: string; checksum: string }[] = [];

  for (const file of files) {
    const content = Buffer.from(file.content, 'base64');
    const checksum = await crypto.subtle.digest('SHA-256', content);
    const checksumHex = Array.from(new Uint8Array(checksum))
      .map(b => b.toString(16).padStart(2, '0')).join('');

    const r2Key = `templates/${templateId}/${version}/${file.path}`;

    await c.env.STORAGE.put(r2Key, content, {
      customMetadata: { checksum: checksumHex },
    });

    uploadedFiles.push({ path: file.path, r2Key, checksum: checksumHex });
  }

  // Create or update template + create render token
  const versionId = generateId.version();
  const renderToken = generateRenderToken();

  if (!template) {
    await c.env.DB.batch([
      c.env.DB.prepare(`
        INSERT INTO templates (id, org_id, created_by, name, slug, description, type, current_version, is_private, tags)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        templateId, orgId, user.sub, name, slug,
        description || null, meta.type, version,
        isPrivate ? 1 : 0, JSON.stringify(tags)
      ),
      c.env.DB.prepare(`
        INSERT INTO render_tokens (token, org_id, template_id)
        VALUES (?, ?, ?)
      `).bind(renderToken, orgId, templateId),
    ]);
  } else {
    await c.env.DB.prepare(`
      UPDATE templates SET description = ?, current_version = ?, is_private = ?, tags = ?, updated_at = datetime('now')
      WHERE id = ?
    `).bind(description || null, version, isPrivate ? 1 : 0, JSON.stringify(tags), templateId).run();
  }

  // Get existing render token if template already existed
  const existingToken = template
    ? await c.env.DB.prepare('SELECT token FROM render_tokens WHERE template_id = ? AND revoked_at IS NULL').bind(templateId).first<{token: string}>()
    : null;

  return c.json({
    id: templateId,
    name,
    slug,
    version,
    renderToken: existingToken?.token || renderToken,
    renderUrl: `https://api.loopwind.dev/r/${existingToken?.token || renderToken}`,
    publishedAt: new Date().toISOString(),
  }, 201);
});

// GET /organizations/:orgId/templates - List organization templates
templates.get('/:orgId', requireOrgAccess(), async (c) => {
  const orgId = c.get('orgId')!;
  const { q, type, sort = 'recent', page = '1', limit = '20' } = c.req.query();

  const offset = (parseInt(page) - 1) * parseInt(limit);

  let query = `
    SELECT t.*, o.name as org_name, o.slug as org_slug,
           (SELECT version FROM template_versions WHERE template_id = t.id ORDER BY published_at DESC LIMIT 1) as latest_version
    FROM templates t
    JOIN organizations o ON t.org_id = o.id
    WHERE (t.is_private = 0 OR t.org_id = ?)
  `;
  const params: any[] = [user.org];

  if (q) {
    query += ` AND (t.name LIKE ? OR t.description LIKE ?)`;
    params.push(`%${q}%`, `%${q}%`);
  }

  if (type) {
    query += ` AND t.type = ?`;
    params.push(type);
  }

  if (author) {
    query += ` AND o.slug = ?`;
    params.push(author);
  }

  // Sort
  const sortMap: Record<string, string> = {
    recent: 'ORDER BY t.created_at DESC',
    popular: 'ORDER BY t.renders DESC',
    downloads: 'ORDER BY t.downloads DESC',
  };
  query += ` ${sortMap[sort] || sortMap.recent}`;

  query += ` LIMIT ? OFFSET ?`;
  params.push(parseInt(limit), offset);

  const results = await c.env.DB.prepare(query).bind(...params).all();

  // Get total count
  let countQuery = `
    SELECT COUNT(*) as total FROM templates t
    JOIN organizations o ON t.org_id = o.id
    WHERE (t.is_private = 0 OR t.org_id = ?)
  `;
  const countParams: any[] = [user.org];

  if (q) {
    countQuery += ` AND (t.name LIKE ? OR t.description LIKE ?)`;
    countParams.push(`%${q}%`, `%${q}%`);
  }
  if (type) {
    countQuery += ` AND t.type = ?`;
    countParams.push(type);
  }

  const countResult = await c.env.DB.prepare(countQuery).bind(...countParams).first<{ total: number }>();

  return c.json({
    templates: results.results,
    total: countResult?.total || 0,
    page: parseInt(page),
    pages: Math.ceil((countResult?.total || 0) / parseInt(limit)),
  });
});

// GET /templates/:slug - Get template by slug
templates.get('/:orgSlug/:name', async (c) => {
  const user = c.get('user');
  const slug = `${c.req.param('orgSlug')}/${c.req.param('name')}`;

  const template = await c.env.DB.prepare(`
    SELECT t.*, o.name as org_name, o.slug as org_slug
    FROM templates t
    JOIN organizations o ON t.org_id = o.id
    WHERE t.slug = ? AND (t.is_private = 0 OR t.org_id = ?)
  `).bind(slug, user.org).first();

  if (!template) {
    return c.json({ error: 'Template not found' }, 404);
  }

  // Get versions
  const versions = await c.env.DB.prepare(`
    SELECT version, published_at FROM template_versions
    WHERE template_id = ? ORDER BY published_at DESC
  `).bind(template.id).all();

  return c.json({
    ...template,
    meta: JSON.parse(template.meta as string),
    tags: JSON.parse(template.tags as string),
    versions: versions.results,
  });
});

export default templates;
```

### 3.2 CLI Publish Command

```typescript
// CLI: src/commands/publish.ts (in loopwind CLI)
import { Command } from 'commander';
import fs from 'fs';
import path from 'path';
import { getCredentials, getConfig } from '../lib/config';
import { loadTemplate } from '../lib/renderer';

export const publishCommand = new Command('publish')
  .description('Publish template to loopwind.dev')
  .argument('[template]', 'Template name to publish')
  .option('--version <version>', 'Semantic version')
  .option('--private', 'Make template private')
  .option('--description <text>', 'Template description')
  .option('--dry-run', 'Validate without publishing')
  .action(async (templateName, options) => {
    // Get credentials
    const credentials = await getCredentials();
    if (!credentials) {
      console.error('Not logged in. Run: loopwind login');
      process.exit(1);
    }

    // Load template
    const config = await getConfig();
    const templatePath = path.join(config.paths.root, templateName, 'template.tsx');

    if (!fs.existsSync(templatePath)) {
      console.error(`Template not found: ${templateName}`);
      process.exit(1);
    }

    const { meta } = await loadTemplate(templatePath);

    // Collect all files in template directory
    const templateDir = path.dirname(templatePath);
    const files: { path: string; content: string }[] = [];

    function collectFiles(dir: string, base = '') {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);
        const relativePath = path.join(base, entry.name);

        if (entry.isDirectory()) {
          collectFiles(fullPath, relativePath);
        } else {
          files.push({
            path: relativePath,
            content: fs.readFileSync(fullPath).toString('base64'),
          });
        }
      }
    }

    collectFiles(templateDir);

    // Determine version
    const version = options.version || await promptVersion(templateName, credentials);

    if (options.dryRun) {
      console.log('Dry run - would publish:');
      console.log(`  Template: ${templateName}`);
      console.log(`  Version: ${version}`);
      console.log(`  Files: ${files.length}`);
      console.log(`  Type: ${meta.type}`);
      return;
    }

    // Publish
    console.log(`Publishing ${templateName}@${version}...`);

    const response = await fetch('https://api.loopwind.dev/templates/publish', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${credentials.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: templateName,
        version,
        description: options.description || meta.description,
        isPrivate: options.private || false,
        meta: {
          type: meta.type || 'image',
          size: meta.size,
          video: meta.video,
          props: meta.props,
        },
        files,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      console.error(`Failed to publish: ${error.error}`);
      process.exit(1);
    }

    const result = await response.json();
    console.log(`✓ Published ${result.slug}@${result.version}`);
    console.log(`  URL: ${result.url}`);
  });
```

---

## Phase 4: Public Render API

> **Key change from PLATFORM.md**: Uses random render tokens in URLs (`/r/x7k9m2p4`) instead of template slugs. This prevents enumeration and allows fine-grained access control.

### 4.1 Render Routes (GET/POST /r/{token})

```typescript
// src/routes/render.ts
import { Hono } from 'hono';
import type { Env } from '../types/env';
import { generateId } from '../lib/id';

const render = new Hono<{ Bindings: Env }>();

// GET /r/:token - URL-based rendering (for OG images, etc.)
// Usage: <img src="https://api.loopwind.dev/r/x7k9m2p4?title=Hello&image=https://..." />
render.get('/:token', async (c) => {
  const token = c.req.param('token');
  const query = c.req.query();

  // Parse props from query params
  const props = parseProps(query);
  const format = (query.format as 'png' | 'jpg' | 'webp' | 'svg') || 'png';
  const version = query.v || 'latest';

  return handleRender(c, token, props, format, version);
});

// POST /r/:token - API-based rendering
render.post('/:token', async (c) => {
  const token = c.req.param('token');
  const body = await c.req.json<{
    props?: Record<string, any>;
    format?: 'png' | 'jpg' | 'webp' | 'svg';
    version?: string;
  }>();

  const props = body.props || {};
  const format = body.format || 'png';
  const version = body.version || 'latest';

  return handleRender(c, token, props, format, version);
});

// Main render handler
async function handleRender(
  c: any,
  token: string,
  props: Record<string, any>,
  format: string,
  version: string
) {
  const env: Env = c.env;

  // 1. Look up render token (KV cache first, then D1)
  const tokenData = await lookupRenderToken(token, env);
  if (!tokenData) {
    return c.json({ error: 'Invalid render token' }, 404);
  }

  // 2. Check if props are allowed
  if (tokenData.allowed_props) {
    const allowed = JSON.parse(tokenData.allowed_props);
    const propsKeys = Object.keys(props);
    const invalidKeys = propsKeys.filter(k => !allowed.includes(k));
    if (invalidKeys.length > 0) {
      return c.json({ error: 'Props not allowed', invalid: invalidKeys }, 400);
    }
  }

  // 3. Validate external URLs in props (allowed hosts check)
  const urlProps = extractUrls(props);
  if (urlProps.length > 0) {
    const validationResult = await validateExternalUrls(urlProps, tokenData.org_id, env);
    if (!validationResult.valid) {
      return c.json({ error: 'External URL not allowed', blocked: validationResult.blocked }, 403);
    }
  }

  // 4. Resolve version
  const resolvedVersion = version === 'latest'
    ? await getLatestVersion(tokenData.template_id, env)
    : version;

  // 5. Check R2 cache
  const cacheKey = getCacheKey(tokenData.template_id, resolvedVersion, props, format);
  const cached = await env.RENDERS.get(cacheKey);

  if (cached) {
    // Track cache hit
    env.ANALYTICS.writeDataPoint({
      indexes: [tokenData.template_id],
      blobs: [tokenData.org_id, 'hit', format],
      doubles: [1],
    });

    return new Response(cached.body, {
      headers: {
        'Content-Type': getContentType(format),
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Cache': 'HIT',
      },
    });
  }

  // 6. Check usage limits
  const org = await env.DB.prepare(`
    SELECT image_renders_limit, image_renders_used, usage_reset_at
    FROM organizations WHERE id = ?
  `).bind(tokenData.org_id).first<any>();

  if (org.image_renders_used >= org.image_renders_limit) {
    return c.json({ error: 'Render limit exceeded' }, 429);
  }

  // 7. Get template from Organization Durable Object
  const orgDO = env.ORG_DO.get(env.ORG_DO.idFromName(tokenData.org_id));
  const templateResponse = await orgDO.fetch(`http://internal/template/${tokenData.template_id}/${resolvedVersion}`);

  if (!templateResponse.ok) {
    return c.json({ error: 'Template not found' }, 404);
  }

  const templateData = await templateResponse.json<{
    code: string;
    meta: any;
    assets: Record<string, string>;
  }>();

  // 8. Render image
  const startTime = Date.now();
  const imageBuffer = await renderImage(templateData.code, props, format, templateData.meta);
  const duration = Date.now() - startTime;

  // 9. Store in R2 cache
  await env.RENDERS.put(cacheKey, imageBuffer, {
    customMetadata: {
      template_id: tokenData.template_id,
      version: resolvedVersion,
      format,
      created_at: new Date().toISOString(),
    },
  });

  // 10. Track render event
  env.ANALYTICS.writeDataPoint({
    indexes: [tokenData.template_id],
    blobs: [tokenData.org_id, 'render', format],
    doubles: [1, duration],
  });

  // 11. Increment usage (non-blocking)
  c.executionCtx.waitUntil(
    env.DB.prepare(
      'UPDATE organizations SET image_renders_used = image_renders_used + 1 WHERE id = ?'
    ).bind(tokenData.org_id).run()
  );

  return new Response(imageBuffer, {
    headers: {
      'Content-Type': getContentType(format),
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Cache': 'MISS',
      'X-Render-Duration': `${duration}ms`,
    },
  });
}

// KV-cached render token lookup
async function lookupRenderToken(token: string, env: Env) {
  // Check KV cache first (1ms vs 5-10ms D1)
  const cached = await env.CACHE.get(`rt:${token}`, 'json');
  if (cached) return cached;

  // Fall back to D1
  const row = await env.DB.prepare(`
    SELECT org_id, template_id, allowed_props
    FROM render_tokens
    WHERE token = ? AND revoked_at IS NULL
  `).bind(token).first<any>();

  if (!row) return null;

  // Cache in KV for 1 hour
  await env.CACHE.put(`rt:${token}`, JSON.stringify(row), { expirationTtl: 3600 });
  return row;
}

// Generate deterministic cache key
function getCacheKey(
  templateId: string,
  version: string,
  props: object,
  format: string
): string {
  const input = JSON.stringify({ templateId, version, props, format });
  const hash = crypto.subtle.digestSync('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

// Validate external URLs against allowed hosts
async function validateExternalUrls(
  urls: string[],
  orgId: string,
  env: Env
): Promise<{ valid: boolean; blocked: string[] }> {
  const { results } = await env.DB.prepare(
    'SELECT pattern FROM allowed_hosts WHERE org_id = ?'
  ).bind(orgId).all<{ pattern: string }>();

  const patterns = results.map(r => r.pattern);
  const blocked: string[] = [];

  for (const url of urls) {
    const urlObj = new URL(url);
    const host = urlObj.hostname;

    // Check against patterns
    const allowed = patterns.some(pattern => {
      if (pattern.startsWith('*.')) {
        const suffix = pattern.slice(2);
        return host.endsWith(suffix) || host === suffix;
      }
      return host === pattern;
    });

    if (!allowed) {
      blocked.push(url);
    }
  }

  return { valid: blocked.length === 0, blocked };
}

// Extract URLs from props
function extractUrls(props: Record<string, any>): string[] {
  const urls: string[] = [];
  const urlRegex = /^https?:\/\//;

  function traverse(obj: any) {
    if (typeof obj === 'string' && urlRegex.test(obj)) {
      urls.push(obj);
    } else if (Array.isArray(obj)) {
      obj.forEach(traverse);
    } else if (typeof obj === 'object' && obj !== null) {
      Object.values(obj).forEach(traverse);
    }
  }

  traverse(props);
  return urls;
}

// Parse props from query string
function parseProps(query: Record<string, string>): Record<string, any> {
  const reserved = ['format', 'v', 'width', 'height'];
  const props: Record<string, any> = {};

  for (const [key, value] of Object.entries(query)) {
    if (!reserved.includes(key)) {
      // Try to parse JSON values
      try {
        props[key] = JSON.parse(value);
      } catch {
        props[key] = value;
      }
    }
  }

  return props;
}

// Get latest version for a template
async function getLatestVersion(templateId: string, env: Env): Promise<string> {
  const row = await env.DB.prepare(
    'SELECT current_version FROM templates WHERE id = ?'
  ).bind(templateId).first<{ current_version: string }>();

  return row?.current_version || '1.0.0';
}

// Content type mapping
function getContentType(format: string): string {
  const types: Record<string, string> = {
    png: 'image/png',
    jpg: 'image/jpeg',
    webp: 'image/webp',
    svg: 'image/svg+xml',
  };
  return types[format] || 'image/png';
}

// Placeholder for actual render function (uses loopwind SDK)
async function renderImage(
  code: string,
  props: Record<string, any>,
  format: string,
  meta: any
): Promise<ArrayBuffer> {
  // This would use the loopwind SDK to render the template
  // Implementation depends on how templates are compiled/executed
  throw new Error('renderImage implementation required');
}

export default render;
```

### 4.2 Image Transformations (Cloudflare Images)

External image URLs passed as props are automatically transformed using [Cloudflare Image Transformations](https://developers.cloudflare.com/images/transform-images/).

```typescript
// src/lib/image-transform.ts

interface ImageTransform {
  width?: number;
  height?: number;
  fit?: 'cover' | 'contain' | 'scale-down' | 'crop' | 'pad';
  format?: 'auto' | 'webp' | 'avif' | 'jpeg' | 'png';
  quality?: number;
}

/**
 * Transform an image URL using Cloudflare Images
 * Uses the /cdn-cgi/image/ endpoint built into all Cloudflare zones
 */
export function transformImageUrl(
  originalUrl: string,
  transform: ImageTransform,
  apiDomain: string = 'api.loopwind.dev'
): string {
  // Build transform options string
  const options: string[] = [];

  if (transform.width) options.push(`width=${transform.width}`);
  if (transform.height) options.push(`height=${transform.height}`);
  if (transform.fit) options.push(`fit=${transform.fit}`);
  if (transform.format) options.push(`format=${transform.format}`);
  if (transform.quality) options.push(`quality=${transform.quality}`);

  // Default to auto format if not specified (serves WebP/AVIF to supporting browsers)
  if (!transform.format) options.push('format=auto');

  const optionsString = options.join(',');

  // Cloudflare Images URL format: /cdn-cgi/image/{options}/{source-url}
  return `https://${apiDomain}/cdn-cgi/image/${optionsString}/${originalUrl}`;
}

/**
 * Apply transforms to all image props based on template meta
 */
export async function transformImageProps(
  props: Record<string, any>,
  templateMeta: { props?: Record<string, { type?: string; transform?: ImageTransform }> },
  env: Env
): Promise<Record<string, any>> {
  const transformedProps = { ...props };

  if (!templateMeta.props) return transformedProps;

  for (const [key, propDef] of Object.entries(templateMeta.props)) {
    if (propDef.type !== 'image' || !propDef.transform) continue;

    const propValue = props[key];
    if (!propValue || typeof propValue !== 'string') continue;

    // Skip if not a URL
    if (!propValue.startsWith('http://') && !propValue.startsWith('https://')) continue;

    // Apply transform
    transformedProps[key] = transformImageUrl(propValue, propDef.transform);
  }

  return transformedProps;
}
```

**Integration in render handler:**

```typescript
// In handleRender function (render.ts)

async function handleRender(c: any, token: string, props: Record<string, any>, ...) {
  // ... lookup render token, validate hosts ...

  // Get template metadata from Organization DO
  const templateMeta = await getTemplateMeta(tokenData.template_id, env);

  // Transform image props using Cloudflare Images
  const transformedProps = await transformImageProps(props, templateMeta, env);

  // Continue with rendering using transformed props
  const imageBuffer = await renderImage(templateData.code, transformedProps, format, templateMeta);

  // ...
}
```

**Direct image proxy endpoint:**

```typescript
// src/routes/img.ts
import { Hono } from 'hono';
import type { Env } from '../types/env';

const img = new Hono<{ Bindings: Env }>();

// GET /img?src=<url>&w=<width>&h=<height>&fit=<fit>&f=<format>&q=<quality>
// Proxies to Cloudflare Images for transformation
img.get('/', async (c) => {
  const src = c.req.query('src');
  if (!src) {
    return c.json({ error: 'Missing src parameter' }, 400);
  }

  // Validate URL is allowed (use same allowed_hosts logic)
  // For public endpoint, only allow from default allowed hosts
  const url = new URL(src);
  const defaultAllowed = [
    'images.unsplash.com',
    'cdn.sanity.io',
    'res.cloudinary.com',
  ];

  const isAllowed = defaultAllowed.some(host =>
    url.hostname === host || url.hostname.endsWith('.' + host)
  );

  if (!isAllowed) {
    return c.json({ error: 'Host not allowed for public image proxy' }, 403);
  }

  // Build Cloudflare Images URL
  const options: string[] = [];
  const w = c.req.query('w');
  const h = c.req.query('h');
  const fit = c.req.query('fit');
  const f = c.req.query('f');
  const q = c.req.query('q');

  if (w) options.push(`width=${w}`);
  if (h) options.push(`height=${h}`);
  if (fit) options.push(`fit=${fit}`);
  options.push(`format=${f || 'auto'}`);
  if (q) options.push(`quality=${q}`);

  // Redirect to Cloudflare Images endpoint
  // This leverages CF's built-in image optimization without needing Images subscription
  const cfImageUrl = `/cdn-cgi/image/${options.join(',')}/${src}`;

  return c.redirect(cfImageUrl, 302);
});

export default img;
```

**Wrangler configuration for Cloudflare Images:**

```toml
# platform/wrangler.toml

# Enable Image Resizing (included in Pro plan, or pay-as-you-go)
# No additional config needed - /cdn-cgi/image/ is automatic on any CF zone
```

**Cost considerations:**

| Plan | Image Transforms |
|------|------------------|
| Free | Not available |
| Pro ($20/mo) | 100K transforms/mo included |
| Business | 1M transforms/mo included |
| Pay-as-you-go | $9 per 100K transforms |

### 4.3 Signed URLs (Private Images)

For private templates, implement HMAC-SHA256 signed URLs with expiration.

**Database schema addition:**

```sql
-- Add to migrations/0001_initial.sql

-- Signing Keys for private image URLs
CREATE TABLE signing_keys (
  id TEXT PRIMARY KEY,                    -- sk_xxxxx
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  key_hash TEXT NOT NULL,                 -- bcrypt hash of the key
  key_prefix TEXT NOT NULL,               -- sk_live_**** (for display)

  created_at TEXT DEFAULT (datetime('now')),
  revoked_at TEXT                         -- Soft delete
);

CREATE INDEX idx_signing_keys_org ON signing_keys(org_id);
```

**Signature verification middleware:**

```typescript
// src/middleware/signature.ts
import { Context, Next } from 'hono';
import type { Env } from '../types/env';

/**
 * Verify signed URLs for private templates
 */
export async function verifySignature(c: Context<{ Bindings: Env }>, next: Next) {
  const exp = c.req.query('exp');
  const sig = c.req.query('sig');
  const orgId = c.get('orgId');

  // Check if template requires signature
  const templateMeta = c.get('templateMeta');
  if (!templateMeta?.requireSignature) {
    return next();
  }

  // Signature required but not provided
  if (!exp || !sig) {
    return c.json({
      error: 'signature_required',
      message: 'This template requires a signed URL'
    }, 403);
  }

  // Check expiration
  const expTime = parseInt(exp, 10);
  if (isNaN(expTime) || expTime < Math.floor(Date.now() / 1000)) {
    return c.json({
      error: 'signature_expired',
      message: `URL expired at ${new Date(expTime * 1000).toISOString()}`
    }, 403);
  }

  // Get signing key for this org
  const signingKey = await c.env.DB.prepare(`
    SELECT key_hash FROM signing_keys
    WHERE org_id = ? AND revoked_at IS NULL
    ORDER BY created_at DESC LIMIT 1
  `).bind(orgId).first<{ key_hash: string }>();

  if (!signingKey) {
    return c.json({
      error: 'no_signing_key',
      message: 'No signing key configured for this organization'
    }, 500);
  }

  // Reconstruct the data that was signed
  const url = new URL(c.req.url);
  url.searchParams.delete('sig');  // Remove sig from verification
  const dataToSign = url.pathname + url.search;

  // Verify signature
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(signingKey.key_hash),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );

  const signatureBuffer = hexToArrayBuffer(sig);
  const isValid = await crypto.subtle.verify(
    'HMAC',
    key,
    signatureBuffer,
    encoder.encode(dataToSign)
  );

  if (!isValid) {
    return c.json({
      error: 'signature_invalid',
      message: 'Signature verification failed'
    }, 403);
  }

  return next();
}

function hexToArrayBuffer(hex: string): ArrayBuffer {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substr(i, 2), 16);
  }
  return bytes.buffer;
}
```

**Signing key routes:**

```typescript
// src/routes/signing-keys.ts
import { Hono } from 'hono';
import type { Env } from '../types/env';
import { authMiddleware, requireOrgAccess } from '../middleware/auth';
import { generateId } from '../lib/id';
import { hashPassword } from '../lib/password';
import { nanoid } from 'nanoid';

const signingKeys = new Hono<{ Bindings: Env }>();

signingKeys.use('*', authMiddleware);

// GET /organizations/:orgId/signing-keys - List signing keys
signingKeys.get('/:orgId', requireOrgAccess('admin'), async (c) => {
  const orgId = c.get('orgId')!;

  const { results } = await c.env.DB.prepare(`
    SELECT id, key_prefix, created_at FROM signing_keys
    WHERE org_id = ? AND revoked_at IS NULL
    ORDER BY created_at DESC
  `).bind(orgId).all();

  return c.json({ keys: results });
});

// POST /organizations/:orgId/signing-keys - Create signing key
signingKeys.post('/:orgId', requireOrgAccess('admin'), async (c) => {
  const orgId = c.get('orgId')!;

  const keyId = `sk_${nanoid(16)}`;
  const rawKey = `sk_live_${nanoid(32)}`;
  const keyHash = await hashPassword(rawKey);
  const keyPrefix = rawKey.substring(0, 12) + '****';

  await c.env.DB.prepare(`
    INSERT INTO signing_keys (id, org_id, key_hash, key_prefix)
    VALUES (?, ?, ?, ?)
  `).bind(keyId, orgId, keyHash, keyPrefix).run();

  return c.json({
    id: keyId,
    key: rawKey,  // Only shown once!
    prefix: keyPrefix,
    createdAt: new Date().toISOString(),
  }, 201);
});

// DELETE /organizations/:orgId/signing-keys/:id - Revoke signing key
signingKeys.delete('/:orgId/signing-keys/:id', requireOrgAccess('admin'), async (c) => {
  const orgId = c.get('orgId')!;
  const keyId = c.req.param('id');

  const result = await c.env.DB.prepare(`
    UPDATE signing_keys SET revoked_at = datetime('now')
    WHERE id = ? AND org_id = ?
  `).bind(keyId, orgId).run();

  if (result.meta.changes === 0) {
    return c.json({ error: 'Key not found' }, 404);
  }

  return c.json({ success: true });
});

export default signingKeys;
```

**Integration in render handler:**

```typescript
// In handleRender (render.ts), add signature verification
import { verifySignature } from '../middleware/signature';

render.get('/:token', async (c) => {
  // ... lookup render token ...

  // Load template meta and attach to context
  const templateMeta = await getTemplateMeta(tokenData.template_id, env);
  c.set('templateMeta', templateMeta);
  c.set('orgId', tokenData.org_id);

  // Verify signature if required
  const signatureResult = await verifySignature(c, () => Promise.resolve());
  if (signatureResult) return signatureResult;  // Returns error response if invalid

  // Continue with normal rendering...
});
```

**Client-side SDK for generating signed URLs:**

```typescript
// Published as @loopwind/sign or included in main SDK

import crypto from 'crypto';

export interface SignOptions {
  expiresIn?: number;  // seconds (default: 3600)
}

export function signRenderUrl(
  renderUrl: string,
  signingKey: string,
  options: SignOptions = {}
): string {
  const { expiresIn = 3600 } = options;

  const url = new URL(renderUrl);
  const exp = Math.floor(Date.now() / 1000) + expiresIn;

  // Add expiration
  url.searchParams.set('exp', String(exp));

  // Sort params for consistent signing
  url.searchParams.sort();

  // Generate signature
  const dataToSign = url.pathname + url.search;
  const sig = crypto
    .createHmac('sha256', signingKey)
    .update(dataToSign)
    .digest('hex');

  url.searchParams.set('sig', sig);
  return url.toString();
}

// Edge-compatible version (for Cloudflare Workers, Vercel Edge, etc.)
export async function signRenderUrlEdge(
  renderUrl: string,
  signingKey: string,
  options: SignOptions = {}
): Promise<string> {
  const { expiresIn = 3600 } = options;

  const url = new URL(renderUrl);
  const exp = Math.floor(Date.now() / 1000) + expiresIn;

  url.searchParams.set('exp', String(exp));
  url.searchParams.sort();

  const dataToSign = url.pathname + url.search;

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(signingKey),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    encoder.encode(dataToSign)
  );

  const sig = Array.from(new Uint8Array(signature))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');

  url.searchParams.set('sig', sig);
  return url.toString();
}
```

### 4.4 Render Job Durable Object

```typescript
// src/durable-objects/RenderJobOrchestrator.ts
import { DurableObject } from 'cloudflare:workers';
import type { Env } from '../types/env';

export class RenderJobOrchestrator extends DurableObject {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/start' && request.method === 'POST') {
      return this.startJob(request);
    }

    if (url.pathname === '/progress' && request.method === 'POST') {
      return this.updateProgress(request);
    }

    if (url.pathname === '/complete' && request.method === 'POST') {
      return this.completeJob(request);
    }

    if (url.pathname === '/fail' && request.method === 'POST') {
      return this.failJob(request);
    }

    return new Response('Not found', { status: 404 });
  }

  async startJob(request: Request): Promise<Response> {
    const { jobId, templateId, version, props, format, meta } = await request.json();

    // Store job state
    await this.ctx.storage.put('job', {
      jobId,
      templateId,
      version,
      props,
      format,
      meta,
      status: 'processing',
      progress: 0,
      startedAt: Date.now(),
    });

    // Update DB
    await this.env.DB.prepare(
      'UPDATE render_jobs SET status = ?, started_at = ? WHERE id = ?'
    ).bind('processing', new Date().toISOString(), jobId).run();

    // Start container
    const container = await getContainer(this.env.VIDEO_RENDERER, jobId);

    // Fire and forget - container will call back with progress/completion
    container.fetch('http://container/render', {
      method: 'POST',
      body: JSON.stringify({
        jobId,
        templateId,
        version,
        props,
        format,
        meta,
        callbackUrl: `https://api.loopwind.dev/internal/jobs/${jobId}`,
      }),
    });

    return new Response(JSON.stringify({ status: 'started' }));
  }

  async updateProgress(request: Request): Promise<Response> {
    const { progress, currentFrame } = await request.json();
    const job = await this.ctx.storage.get('job') as any;

    job.progress = progress;
    job.currentFrame = currentFrame;
    await this.ctx.storage.put('job', job);

    // Update DB
    await this.env.DB.prepare(
      'UPDATE render_jobs SET progress = ?, current_frame = ? WHERE id = ?'
    ).bind(progress, currentFrame, job.jobId).run();

    return new Response(JSON.stringify({ status: 'updated' }));
  }

  async completeJob(request: Request): Promise<Response> {
    const { outputKey } = await request.json();
    const job = await this.ctx.storage.get('job') as any;

    // Update DB
    await this.env.DB.prepare(`
      UPDATE render_jobs
      SET status = 'completed', progress = 1, output_key = ?, completed_at = ?
      WHERE id = ?
    `).bind(outputKey, new Date().toISOString(), job.jobId).run();

    // Fire webhook if configured
    const dbJob = await this.env.DB.prepare(
      'SELECT webhook_url FROM render_jobs WHERE id = ?'
    ).bind(job.jobId).first<any>();

    if (dbJob?.webhook_url) {
      await fetch(dbJob.webhook_url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: 'render.completed',
          jobId: job.jobId,
          status: 'completed',
          outputUrl: `https://renders.loopwind.dev/${outputKey}`,
          timestamp: new Date().toISOString(),
        }),
      });

      await this.env.DB.prepare(
        'UPDATE render_jobs SET webhook_sent = 1 WHERE id = ?'
      ).bind(job.jobId).run();
    }

    return new Response(JSON.stringify({ status: 'completed' }));
  }

  async failJob(request: Request): Promise<Response> {
    const { error } = await request.json();
    const job = await this.ctx.storage.get('job') as any;

    await this.env.DB.prepare(`
      UPDATE render_jobs SET status = 'failed', error = ? WHERE id = ?
    `).bind(error, job.jobId).run();

    return new Response(JSON.stringify({ status: 'failed' }));
  }
}
```

---

## Phase 5: Video Rendering Container

### 5.1 Container Dockerfile

```dockerfile
# container/Dockerfile
FROM node:20-slim

# Install FFmpeg
RUN apt-get update && \
    apt-get install -y ffmpeg && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy package files
COPY package*.json ./
RUN npm ci --production

# Copy application
COPY . .

# Build TypeScript
RUN npm run build

EXPOSE 8080

CMD ["node", "dist/render-server.js"]
```

### 5.2 Container Render Server

```typescript
// container/src/render-server.ts
import express from 'express';
import { renderVideo } from './video-renderer';

const app = express();
app.use(express.json({ limit: '50mb' }));

app.post('/render', async (req, res) => {
  const { jobId, templateId, version, props, format, meta, callbackUrl } = req.body;

  console.log(`Starting render job ${jobId}`);

  try {
    // Render video with progress callbacks
    const outputPath = await renderVideo({
      jobId,
      templateId,
      version,
      props,
      format,
      meta,
      onProgress: async (progress, currentFrame) => {
        // Report progress to API
        await fetch(`${callbackUrl}/progress`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ progress, currentFrame }),
        });
      },
    });

    // Upload to R2
    const outputKey = `${jobId}.${format}`;
    await uploadToR2(outputPath, outputKey);

    // Report completion
    await fetch(`${callbackUrl}/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ outputKey }),
    });

    res.json({ status: 'completed', outputKey });
  } catch (error: any) {
    console.error(`Render failed for job ${jobId}:`, error);

    // Report failure
    await fetch(`${callbackUrl}/fail`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: error.message }),
    });

    res.status(500).json({ error: error.message });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'healthy' });
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`Render server listening on port ${PORT}`);
});
```

---

## Phase 6: Organization & User Management

### 6.1 Organization Routes

```typescript
// src/routes/organizations.ts
import { Hono } from 'hono';
import { z } from 'zod';
import type { Env } from '../types/env';
import { authMiddleware, requireOrgAccess } from '../middleware/auth';
import { generateId, generateInviteToken } from '../lib/id';

const orgs = new Hono<{ Bindings: Env }>();

orgs.use('*', authMiddleware);

// GET /organizations - List user's organizations
orgs.get('/', async (c) => {
  const user = c.get('user');

  const { results } = await c.env.DB.prepare(`
    SELECT t.*, tm.role,
           (SELECT COUNT(*) FROM org_members WHERE org_id = t.id) as member_count,
           (SELECT COUNT(*) FROM templates WHERE org_id = t.id) as template_count
    FROM organizations o
    JOIN org_members tm ON t.id = tm.org_id
    WHERE tm.user_id = ?
  `).bind(user.sub).all();

  return c.json({ organizations: results });
});

// GET /organizations/:orgId - Get organization details
orgs.get('/:orgId', requireOrgAccess(), async (c) => {
  const orgId = c.get('orgId')!;

  const org = await c.env.DB.prepare(`
    SELECT t.*,
           (SELECT COUNT(*) FROM org_members WHERE org_id = t.id) as member_count,
           (SELECT COUNT(*) FROM templates WHERE org_id = t.id) as template_count
    FROM organizations o
    WHERE t.id = ?
  `).bind(orgId).first();

  return c.json(org);
});

// PUT /organizations/:orgId - Update organization
orgs.put('/:orgId', requireOrgAccess('admin'), async (c) => {
  const orgId = c.get('orgId')!;
  const { name } = await c.req.json();

  if (name) {
    await c.env.DB.prepare(
      'UPDATE organizations SET name = ?, updated_at = datetime("now") WHERE id = ?'
    ).bind(name, orgId).run();
  }

  return c.json({ success: true });
});

// GET /organizations/:orgId/members - List members
orgs.get('/:orgId/members', requireOrgAccess(), async (c) => {
  const orgId = c.get('orgId')!;

  const { results } = await c.env.DB.prepare(`
    SELECT u.id, u.email, u.name, u.avatar_url, u.github_username, tm.role, tm.created_at
    FROM users u
    JOIN org_members tm ON u.id = tm.user_id
    WHERE tm.org_id = ?
  `).bind(orgId).all();

  return c.json({ members: results });
});

// POST /organizations/:orgId/invitations - Invite user
orgs.post('/:orgId/invitations', requireOrgAccess('admin'), async (c) => {
  const user = c.get('user');
  const orgId = c.get('orgId')!;
  const { email, role = 'member' } = await c.req.json();

  // Check member limit
  const org = await c.env.DB.prepare(
    'SELECT members_limit FROM organizations WHERE id = ?'
  ).bind(orgId).first<any>();

  const memberCount = await c.env.DB.prepare(
    'SELECT COUNT(*) as count FROM org_members WHERE org_id = ?'
  ).bind(orgId).first<{ count: number }>();

  if (memberCount!.count >= org.members_limit) {
    return c.json({ error: 'Member limit reached' }, 403);
  }

  // Check if user already in organization
  const existingUser = await c.env.DB.prepare(
    'SELECT id FROM users WHERE email = ?'
  ).bind(email).first<{ id: string }>();

  if (existingUser) {
    const existingMember = await c.env.DB.prepare(
      'SELECT 1 FROM org_members WHERE org_id = ? AND user_id = ?'
    ).bind(orgId, existingUser.id).first();

    if (existingMember) {
      return c.json({ error: 'User already in organization' }, 409);
    }
  }

  // Create invitation
  const inviteId = generateId.invitation();
  const token = generateInviteToken();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  await c.env.DB.prepare(`
    INSERT INTO invitations (id, org_id, invited_by, email, role, token, expires_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).bind(inviteId, orgId, user.sub, email, role, token, expiresAt).run();

  // TODO: Send invitation email

  return c.json({
    id: inviteId,
    email,
    role,
    inviteUrl: `https://app.loopwind.dev/invite/${token}`,
    expiresAt,
  }, 201);
});

// DELETE /organizations/:orgId/members/:userId - Remove member
orgs.delete('/:orgId/members/:userId', requireOrgAccess('admin'), async (c) => {
  const user = c.get('user');
  const orgId = c.get('orgId')!;
  const userId = c.req.param('userId');

  // Can't remove yourself
  if (userId === user.sub) {
    return c.json({ error: 'Cannot remove yourself' }, 400);
  }

  // Can't remove owner
  const targetMember = await c.env.DB.prepare(
    'SELECT role FROM org_members WHERE org_id = ? AND user_id = ?'
  ).bind(orgId, userId).first<{ role: string }>();

  if (!targetMember) {
    return c.json({ error: 'User not found in organization' }, 404);
  }

  if (targetMember.role === 'owner') {
    return c.json({ error: 'Cannot remove owner' }, 403);
  }

  await c.env.DB.prepare(
    'DELETE FROM org_members WHERE org_id = ? AND user_id = ?'
  ).bind(orgId, userId).run();

  return c.json({ success: true });
});

export default orgs;
```

### 6.2 API Key Routes

```typescript
// src/routes/keys.ts
import { Hono } from 'hono';
import { z } from 'zod';
import type { Env } from '../types/env';
import { authMiddleware, requireOrgAccess } from '../middleware/auth';
import { generateId, generateApiKey } from '../lib/id';
import { hashPassword } from '../lib/password';

const keys = new Hono<{ Bindings: Env }>();

keys.use('*', authMiddleware);

const createKeySchema = z.object({
  name: z.string().min(1).max(100),
  scopes: z.array(z.string()).default(['render:read', 'render:write', 'templates:read']),
  expiresIn: z.number().optional(), // Days until expiration
});

// GET /organizations/:orgId/keys - List API keys for organization
keys.get('/:orgId', requireOrgAccess(), async (c) => {
  const orgId = c.get('orgId')!;

  const { results } = await c.env.DB.prepare(`
    SELECT id, name, key_prefix, scopes, last_used_at, expires_at, created_at
    FROM api_keys WHERE org_id = ?
  `).bind(orgId).all();

  return c.json({
    keys: results.map((k: any) => ({
      ...k,
      scopes: JSON.parse(k.scopes),
    })),
  });
});

// POST /organizations/:orgId/keys - Create API key for organization
keys.post('/:orgId', requireOrgAccess('admin'), async (c) => {
  const user = c.get('user');
  const orgId = c.get('orgId')!;
  const body = await c.req.json();

  const parsed = createKeySchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Validation failed' }, 400);
  }

  const { name, scopes, expiresIn } = parsed.data;

  const keyId = generateId.key();
  const { key, prefix } = generateApiKey();
  const keyHash = await hashPassword(key);

  const expiresAt = expiresIn
    ? new Date(Date.now() + expiresIn * 24 * 60 * 60 * 1000).toISOString()
    : null;

  await c.env.DB.prepare(`
    INSERT INTO api_keys (id, org_id, user_id, name, key_hash, key_prefix, scopes, expires_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(keyId, orgId, user.sub, name, keyHash, prefix, JSON.stringify(scopes), expiresAt).run();

  return c.json({
    id: keyId,
    key,  // Only returned once!
    name,
    prefix,
    scopes,
    expiresAt,
    createdAt: new Date().toISOString(),
  }, 201);
});

// DELETE /organizations/:orgId/keys/:id - Revoke API key
keys.delete('/:orgId/keys/:id', requireOrgAccess('admin'), async (c) => {
  const orgId = c.get('orgId')!;
  const keyId = c.req.param('id');

  const result = await c.env.DB.prepare(
    'DELETE FROM api_keys WHERE id = ? AND org_id = ?'
  ).bind(keyId, orgId).run();

  if (result.meta.changes === 0) {
    return c.json({ error: 'API key not found' }, 404);
  }

  return c.json({ success: true });
});

export default keys;
```

---

## Phase 7: Main Worker Entry Point

### 7.1 Main Application

```typescript
// src/index.ts
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import type { Env } from './types/env';

import auth from './routes/auth';
import organizations from './routes/organizations';
import templates from './routes/templates';
import render from './routes/render';
import keys from './routes/keys';

import { rateLimitMiddleware } from './middleware/rateLimit';
import { OrgDurableObject } from './durable-objects/OrgDurableObject';

const app = new Hono<{ Bindings: Env }>();

// Global middleware
app.use('*', logger());
app.use('*', cors({
  origin: ['https://loopwind.dev', 'https://app.loopwind.dev', 'http://localhost:3000', 'http://localhost:4321'],
  credentials: true,
}));

// Health check
app.get('/health', (c) => c.json({ status: 'ok' }));

// Public routes
app.route('/auth', auth);

// Public render API (no auth required - uses render tokens)
app.route('/r', render);

// Protected routes with rate limiting
app.use('/organizations/*', rateLimitMiddleware);

app.route('/organizations', organizations);
app.route('/organizations', templates);  // /organizations/:orgId/templates/...
app.route('/organizations', keys);       // /organizations/:orgId/keys/...

// Custom domain support - proxy requests from og.mysite.com
app.get('*', async (c) => {
  const host = c.req.header('host');

  // Check if this is a custom domain request
  if (host && !host.includes('loopwind.dev') && !host.includes('localhost')) {
    const customDomain = await c.env.DB.prepare(
      'SELECT org_id FROM custom_domains WHERE domain = ? AND verified_at IS NOT NULL'
    ).bind(host).first<{ org_id: string }>();

    if (customDomain) {
      // Get default render token for this organization
      const token = await c.env.DB.prepare(
        'SELECT token FROM render_tokens WHERE org_id = ? AND revoked_at IS NULL LIMIT 1'
      ).bind(customDomain.org_id).first<{ token: string }>();

      if (token) {
        // Forward to render handler
        const url = new URL(c.req.url);
        url.pathname = `/r/${token.token}`;
        return c.redirect(url.toString(), 307);
      }
    }
  }

  return c.json({ error: 'Not found' }, 404);
});

// Export Durable Object class
export { OrgDurableObject };

export default app;
```

### 7.2 Analytics Routes (Render/Hit Stats)

```typescript
// src/routes/analytics.ts
import { Hono } from 'hono';
import type { Env } from '../types/env';
import { authMiddleware, requireOrgAccess } from '../middleware/auth';

const analytics = new Hono<{ Bindings: Env }>();

analytics.use('*', authMiddleware);

// GET /organizations/:orgId/analytics - Get organization analytics overview
analytics.get('/:orgId', requireOrgAccess(), async (c) => {
  const orgId = c.get('orgId')!;
  const { period = '7d' } = c.req.query();

  // Query Analytics Engine
  const stats = await queryAnalytics(c.env, orgId, period);

  return c.json(stats);
});

// GET /organizations/:orgId/analytics/templates/:templateId - Get template-specific analytics
analytics.get('/:orgId/templates/:templateId', requireOrgAccess(), async (c) => {
  const orgId = c.get('orgId')!;
  const templateId = c.req.param('templateId');
  const { period = '7d' } = c.req.query();

  const stats = await queryTemplateAnalytics(c.env, orgId, templateId, period);

  return c.json(stats);
});

async function queryAnalytics(env: Env, orgId: string, period: string) {
  // Analytics Engine SQL API
  const days = period === '30d' ? 30 : period === '7d' ? 7 : 1;
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  // This would use the Analytics Engine SQL API
  // For now, return mock structure
  return {
    period,
    totalRenders: 0,
    totalHits: 0,
    uniqueTemplates: 0,
    byTemplate: [],
    byDay: [],
    hitRatio: 0, // hits / (renders + hits)
  };
}

async function queryTemplateAnalytics(env: Env, orgId: string, templateId: string, period: string) {
  return {
    templateId,
    period,
    renders: 0,
    hits: 0,
    byFormat: {},
    byDay: [],
  };
}

export default analytics;
```

### 7.3 Organization Durable Object (Template Storage)

```typescript
// src/durable-objects/OrgDurableObject.ts
import { DurableObject } from 'cloudflare:workers';
import type { Env } from '../types/env';

export class OrgDurableObject extends DurableObject {
  private sql: SqlStorage;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;

    // Initialize SQLite schema
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS templates (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        current_version TEXT
      );

      CREATE TABLE IF NOT EXISTS template_versions (
        id TEXT PRIMARY KEY,
        template_id TEXT NOT NULL,
        version TEXT NOT NULL,
        meta TEXT NOT NULL,
        UNIQUE(template_id, version)
      );

      CREATE TABLE IF NOT EXISTS template_files (
        id TEXT PRIMARY KEY,
        version_id TEXT NOT NULL,
        path TEXT NOT NULL,
        content TEXT NOT NULL,
        checksum TEXT NOT NULL
      );
    `);
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    // GET /template/:id/:version - Get template code and meta
    const templateMatch = path.match(/^\/template\/([^/]+)\/([^/]+)$/);
    if (templateMatch && request.method === 'GET') {
      const [, templateId, version] = templateMatch;
      return this.getTemplate(templateId, version);
    }

    // POST /template - Store template version
    if (path === '/template' && request.method === 'POST') {
      const data = await request.json();
      return this.storeTemplate(data);
    }

    return new Response('Not found', { status: 404 });
  }

  private async getTemplate(templateId: string, version: string): Promise<Response> {
    // Get version
    const versionRow = this.sql.exec(`
      SELECT * FROM template_versions
      WHERE template_id = ? AND version = ?
    `, templateId, version).one();

    if (!versionRow) {
      return new Response('Not found', { status: 404 });
    }

    // Get files
    const files = this.sql.exec(`
      SELECT path, content FROM template_files
      WHERE version_id = ?
    `, versionRow.id).toArray();

    const code = files.find(f => f.path === 'template.tsx')?.content || '';
    const assets: Record<string, string> = {};
    for (const file of files) {
      if (file.path !== 'template.tsx') {
        assets[file.path] = file.content;
      }
    }

    return Response.json({
      code,
      meta: JSON.parse(versionRow.meta as string),
      assets,
    });
  }

  private async storeTemplate(data: any): Promise<Response> {
    const { templateId, name, type, version, meta, files } = data;

    // Upsert template
    this.sql.exec(`
      INSERT INTO templates (id, name, type, current_version)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET current_version = excluded.current_version
    `, templateId, name, type, version);

    // Insert version
    const versionId = `ver_${crypto.randomUUID().slice(0, 16)}`;
    this.sql.exec(`
      INSERT INTO template_versions (id, template_id, version, meta)
      VALUES (?, ?, ?, ?)
    `, versionId, templateId, version, JSON.stringify(meta));

    // Insert files
    for (const file of files) {
      const fileId = `file_${crypto.randomUUID().slice(0, 16)}`;
      this.sql.exec(`
        INSERT INTO template_files (id, version_id, path, content, checksum)
        VALUES (?, ?, ?, ?, ?)
      `, fileId, versionId, file.path, file.content, file.checksum);
    }

    return Response.json({ success: true, versionId });
  }
}
```

```typescript
// Old job callback routes removed - video rendering uses containers directly
app.post('/internal/jobs/:jobId/fail', async (c) => {
  const jobId = c.req.param('jobId');
  const jobDO = c.env.RENDER_JOBS.get(c.env.RENDER_JOBS.idFromName(jobId));
  return jobDO.fetch('http://internal/fail', {
    method: 'POST',
    body: JSON.stringify(await c.req.json()),
  });
});

// 404 handler
app.notFound((c) => c.json({ error: 'Not found' }, 404));

// Error handler
app.onError((err, c) => {
  console.error('Unhandled error:', err);
  return c.json({ error: 'Internal server error' }, 500);
});

// Export for Cloudflare Workers
export default app;

// Export Durable Object
export { RenderJobOrchestrator };
```

---

## Phase 8: CLI Authentication Commands

### 8.1 Login Command

```typescript
// CLI: src/commands/login.ts
import { Command } from 'commander';
import http from 'http';
import open from 'open';
import { saveCredentials } from '../lib/config';

export const loginCommand = new Command('login')
  .description('Login to loopwind.dev')
  .option('--no-browser', 'Print login URL instead of opening browser')
  .action(async (options) => {
    // Start local server to receive callback
    const server = http.createServer();
    const port = await getAvailablePort(3333);

    const callbackUrl = `http://localhost:${port}/callback`;
    const loginUrl = `https://loopwind.dev/cli-login?callback=${encodeURIComponent(callbackUrl)}`;

    return new Promise((resolve, reject) => {
      server.on('request', async (req, res) => {
        if (req.url?.startsWith('/callback')) {
          const url = new URL(req.url, `http://localhost:${port}`);
          const token = url.searchParams.get('token');
          const refreshToken = url.searchParams.get('refreshToken');
          const user = JSON.parse(url.searchParams.get('user') || '{}');

          if (token && refreshToken) {
            await saveCredentials({
              token,
              refreshToken,
              user,
              expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
            });

            res.writeHead(200, { 'Content-Type': 'text/html' });
            res.end('<h1>Success!</h1><p>You can close this window.</p>');

            console.log(`✓ Logged in as ${user.email}`);
            server.close();
            resolve(undefined);
          } else {
            res.writeHead(400);
            res.end('Login failed');
            reject(new Error('Login failed'));
          }
        }
      });

      server.listen(port, () => {
        if (options.browser) {
          console.log('Opening browser for authentication...');
          open(loginUrl);
        } else {
          console.log(`Open this URL to login:\n${loginUrl}`);
        }
        console.log('Waiting for authentication...');
      });

      // Timeout after 5 minutes
      setTimeout(() => {
        server.close();
        reject(new Error('Login timed out'));
      }, 5 * 60 * 1000);
    });
  });

export const logoutCommand = new Command('logout')
  .description('Logout from loopwind.dev')
  .action(async () => {
    const { clearCredentials } = await import('../lib/config');
    await clearCredentials();
    console.log('✓ Logged out');
  });

export const whoamiCommand = new Command('whoami')
  .description('Show current user')
  .action(async () => {
    const { getCredentials } = await import('../lib/config');
    const creds = await getCredentials();

    if (!creds) {
      console.log('Not logged in');
      return;
    }

    console.log(`Logged in as: ${creds.user.email}`);
    console.log(`Organization: ${creds.user.org_name || 'N/A'}`);
  });
```

---

## Phase 9: Dashboard UI (website/)

The dashboard UI lives in the existing Astro website at `app.loopwind.dev`.

### 9.1 Dashboard Structure

```
website/
├── src/
│   ├── pages/
│   │   ├── index.astro              # Marketing homepage
│   │   ├── docs/                    # Documentation
│   │   └── app/                     # Dashboard (protected)
│   │       ├── index.astro          # Dashboard home
│   │       ├── login.astro          # Login page
│   │       ├── register.astro       # Registration page
│   │       ├── templates/
│   │       │   ├── index.astro      # Template list
│   │       │   └── [slug].astro     # Template detail
│   │       ├── renders/
│   │       │   ├── index.astro      # Render history
│   │       │   └── [id].astro       # Render detail
│   │       ├── settings/
│   │       │   ├── index.astro      # Account settings
│   │       │   ├── api-keys.astro   # API key management
│   │       │   └── organization.astro  # Organization management
│   │       └── billing.astro        # Billing/plan
│   ├── components/
│   │   └── app/                     # Dashboard components
│   │       ├── Sidebar.astro
│   │       ├── Header.astro
│   │       ├── TemplateCard.astro
│   │       └── RenderPreview.astro
│   ├── layouts/
│   │   ├── Layout.astro             # Marketing layout
│   │   └── AppLayout.astro          # Dashboard layout
│   └── lib/
│       └── api.ts                   # API client
```

### 9.2 API Client

```typescript
// website/src/lib/api.ts
const API_BASE = import.meta.env.PUBLIC_API_URL || 'https://api.loopwind.dev';

interface ApiOptions {
  method?: string;
  body?: any;
  token?: string;
}

export async function api<T>(endpoint: string, options: ApiOptions = {}): Promise<T> {
  const { method = 'GET', body, token } = options;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'include',
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'API request failed');
  }

  return response.json();
}

// Auth helpers
export const auth = {
  login: (email: string, password: string) =>
    api<{ accessToken: string; refreshToken: string; user: any }>('/auth/login', {
      method: 'POST',
      body: { email, password },
    }),

  register: (data: { email: string; password: string; username: string; name?: string; orgName: string }) =>
    api<{ accessToken: string; refreshToken: string; user: any; organization: any }>('/auth/register', {
      method: 'POST',
      body: data,
    }),

  logout: (token: string) =>
    api('/auth/logout', { method: 'POST', token }),

  refresh: (refreshToken: string) =>
    api<{ accessToken: string; refreshToken: string }>('/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
    }),
};

// Templates
export const templates = {
  list: (token: string, params?: { q?: string; type?: string; page?: number }) =>
    api<{ templates: any[]; total: number }>(`/templates?${new URLSearchParams(params as any)}`, { token }),

  get: (token: string, slug: string) =>
    api<any>(`/templates/${slug}`, { token }),
};

// Renders
export const renders = {
  create: (token: string, data: { template: string; props: any; format: string }) =>
    api('/render', { method: 'POST', token, body: data }),

  createAsync: (token: string, data: { template: string; props: any; format: string; webhook?: string }) =>
    api<{ jobId: string; status: string }>('/render/async', { method: 'POST', token, body: data }),

  getJob: (token: string, jobId: string) =>
    api<any>(`/render/${jobId}`, { token }),
};

// API Keys
export const apiKeys = {
  list: (token: string) =>
    api<{ keys: any[] }>('/keys', { token }),

  create: (token: string, data: { name: string; scopes?: string[] }) =>
    api<{ id: string; key: string; name: string }>('/keys', { method: 'POST', token, body: data }),

  revoke: (token: string, id: string) =>
    api(`/keys/${id}`, { method: 'DELETE', token }),
};
```

### 9.3 Auth State Management

```typescript
// website/src/lib/auth-store.ts
import { atom } from 'nanostores';

interface AuthState {
  user: any | null;
  organization: any | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
}

export const authStore = atom<AuthState>({
  user: null,
  organization: null,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
});

// Initialize from localStorage (client-side only)
export function initAuth() {
  if (typeof window === 'undefined') return;

  const stored = localStorage.getItem('loopwind_auth');
  if (stored) {
    try {
      const data = JSON.parse(stored);
      authStore.set({ ...data, isAuthenticated: !!data.accessToken });
    } catch {
      localStorage.removeItem('loopwind_auth');
    }
  }
}

export function setAuth(data: Partial<AuthState>) {
  const current = authStore.get();
  const newState = { ...current, ...data, isAuthenticated: !!data.accessToken };
  authStore.set(newState);

  if (typeof window !== 'undefined') {
    localStorage.setItem('loopwind_auth', JSON.stringify(newState));
  }
}

export function clearAuth() {
  authStore.set({
    user: null,
    organization: null,
    accessToken: null,
    refreshToken: null,
    isAuthenticated: false,
  });

  if (typeof window !== 'undefined') {
    localStorage.removeItem('loopwind_auth');
  }
}

export function getToken(): string | null {
  return authStore.get().accessToken;
}
```

### 9.4 Protected Route Middleware

```astro
---
// website/src/middleware.ts (Astro middleware)
import { defineMiddleware } from 'astro:middleware';

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;

  // Check if route requires auth
  if (pathname.startsWith('/app') && !pathname.startsWith('/app/login') && !pathname.startsWith('/app/register')) {
    // Check for auth cookie/header
    const token = context.cookies.get('loopwind_token')?.value;

    if (!token) {
      return context.redirect('/app/login?redirect=' + encodeURIComponent(pathname));
    }

    // Optionally validate token with API
    // context.locals.user = await validateToken(token);
  }

  return next();
});
```

### 9.5 Example Dashboard Page

```astro
---
// website/src/pages/app/templates/index.astro
import AppLayout from '../../../layouts/AppLayout.astro';
import TemplateCard from '../../../components/app/TemplateCard.astro';
import { templates } from '../../../lib/api';

const token = Astro.cookies.get('loopwind_token')?.value;
let templateList = [];
let error = null;

try {
  const response = await templates.list(token!, {});
  templateList = response.templates;
} catch (e: any) {
  error = e.message;
}
---

<AppLayout title="Templates">
  <div class="p-6">
    <div class="flex justify-between items-center mb-6">
      <h1 class="text-2xl font-bold">Templates</h1>
      <a href="/app/templates/new" class="btn btn-primary">
        Publish Template
      </a>
    </div>

    {error && (
      <div class="alert alert-error mb-4">{error}</div>
    )}

    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {templateList.map((template) => (
        <TemplateCard template={template} />
      ))}
    </div>

    {templateList.length === 0 && !error && (
      <div class="text-center py-12 text-gray-500">
        <p>No templates yet.</p>
        <p class="mt-2">
          Publish your first template using:
          <code class="bg-gray-100 px-2 py-1 rounded">loopwind publish my-template</code>
        </p>
      </div>
    )}
  </div>
</AppLayout>
```

### 9.6 Website Wrangler Config (Updated)

```toml
# website/wrangler.toml
name = "loopwind-website"
compatibility_date = "2024-12-01"
compatibility_flags = ["nodejs_compat_v2"]

# Custom domains
routes = [
  { pattern = "loopwind.dev/*", custom_domain = true },
  { pattern = "app.loopwind.dev/*", custom_domain = true }
]

[build]
command = "npm run build"

[site]
bucket = "./dist"

# Environment variables
[vars]
PUBLIC_API_URL = "https://api.loopwind.dev"
```

---

## Implementation Checklist

### Phase 1: Setup
- [ ] Create Cloudflare project with Wrangler
- [ ] Set up D1 database and run migrations
- [ ] Create KV namespaces
- [ ] Create R2 buckets
- [ ] Configure wrangler.toml

### Phase 2: Authentication
- [ ] Implement password hashing utilities
- [ ] Implement JWT utilities
- [ ] Create auth routes (register, login, logout, refresh)
- [ ] Create auth middleware
- [ ] Create rate limiting middleware
- [ ] Test auth flow

### Phase 3: Organizations & Users
- [ ] Implement organization routes
- [ ] Implement user management routes
- [ ] Implement invitation system
- [ ] Implement API key management
- [ ] Test organization flows

### Phase 4: Template Publishing
- [ ] Implement template publish endpoint
- [ ] Implement template listing/search
- [ ] Implement template versioning
- [ ] Add CLI `loopwind publish` command
- [ ] Add CLI `loopwind login/logout` commands
- [ ] Test publishing flow

### Phase 5: Image Rendering
- [ ] Port loopwind renderer to Workers
- [ ] Implement sync render endpoint
- [ ] Add usage tracking
- [ ] Test image rendering

### Phase 6: Video Rendering
- [ ] Create container Dockerfile
- [ ] Implement container render server
- [ ] Create Durable Object for job orchestration
- [ ] Implement async render endpoint
- [ ] Implement job status endpoint
- [ ] Implement webhook notifications
- [ ] Test video rendering

### Phase 7: Production (Platform)
- [ ] Set up api.loopwind.dev custom domain
- [ ] Configure secrets (JWT_SECRET)
- [ ] Set up monitoring (Sentry, analytics)
- [ ] Create staging environment
- [ ] Deploy platform to production

### Phase 8: CLI Commands
- [ ] Add `loopwind login` command (browser OAuth flow)
- [ ] Add `loopwind logout` command
- [ ] Add `loopwind whoami` command
- [ ] Add `loopwind publish` command
- [ ] Add `loopwind render --remote` flag
- [ ] Add `loopwind keys` commands
- [ ] Store credentials in ~/.loopwind/credentials.json

### Phase 9: Dashboard UI (Website)
- [ ] Create AppLayout.astro for dashboard
- [ ] Create login/register pages
- [ ] Implement API client (website/src/lib/api.ts)
- [ ] Implement auth state management (nanostores)
- [ ] Create middleware for protected routes
- [ ] Build templates list page
- [ ] Build template detail page
- [ ] Build renders history page
- [ ] Build settings pages (account, API keys, organization)
- [ ] Set up app.loopwind.dev domain

---

## Cost Estimates

| Resource | Free Tier | Estimated Monthly (Pro) |
|----------|-----------|------------------------|
| Workers | 100k req/day | $5 + usage |
| D1 | 5M rows read, 100k writes | $5 + usage |
| KV | 100k reads, 1k writes | Included |
| R2 | 10GB storage, 10M reads | $15/TB + ops |
| Containers | - | ~$10-50 (usage based) |
| **Total** | **$0** | **~$30-100/month** |

---

## Security Checklist

- [ ] All passwords hashed with bcrypt (cost 12)
- [ ] JWT tokens expire in 15 minutes
- [ ] Refresh tokens stored in KV with TTL
- [ ] API keys hashed before storage
- [ ] Rate limiting per organization
- [ ] CORS configured for allowed origins
- [ ] Input validation with Zod on all endpoints
- [ ] SQL injection prevented via prepared statements
- [ ] Template code sandboxed (no eval, no network)
- [ ] R2 signed URLs with expiration
- [ ] Audit logging for sensitive operations
