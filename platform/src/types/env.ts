/**
 * Cloudflare Workers Environment Bindings
 */

export interface Env {
  // D1 Database
  DB: D1Database;

  // R2 Storage
  ASSETS: R2Bucket;
  RENDERS: R2Bucket;

  // KV Namespaces
  SESSIONS: KVNamespace;
  RATE_LIMIT: KVNamespace;

  // Video rendering container
  VIDEO_CONTAINER: DurableObjectNamespace;

  // Environment Variables
  ENVIRONMENT: string;
  API_BASE_URL: string;
  APP_BASE_URL: string;

  // Secrets (set via wrangler secret)
  GITHUB_CLIENT_ID: string;
  GITHUB_CLIENT_SECRET: string;
  JWT_SECRET: string;
}

// User from JWT
export interface JWTPayload {
  sub: string; // user id
  org: string; // organization id
  exp: number;
  iat: number;
}

// Session stored in KV
export interface Session {
  userId: string;
  orgId: string;
  createdAt: string;
  expiresAt: string;
}

// Database row types
export interface Organization {
  id: string;
  name: string;
  slug: string;
  created_at: string;
}

export interface User {
  id: string;
  github_id: number;
  github_username: string;
  email: string | null;
  created_at: string;
}

export interface OrgMember {
  org_id: string;
  user_id: string;
  role: 'owner' | 'admin' | 'member';
}

export interface ApiKey {
  id: string;
  org_id: string;
  name: string;
  key_hash: string;
  created_at: string;
}

export interface Template {
  id: string;
  org_id: string;
  name: string;
  version: number;
  bundle_path: string;
  meta: string | null; // JSON string
  created_at: string;
  updated_at: string;
}

export interface RenderToken {
  id: string;
  template_id: string;
  token: string;
  name: string | null;
  config: string | null; // JSON string
  allowed_hosts: string | null; // JSON array string
  created_at: string;
}

// Render token config (parsed from JSON)
export interface RenderTokenConfig {
  defaultProps?: Record<string, unknown>;
  width?: number;
  height?: number;
  format?: 'png' | 'jpg' | 'webp' | 'svg' | 'mp4' | 'gif';
}
