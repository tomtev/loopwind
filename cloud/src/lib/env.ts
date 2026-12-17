import type { OAuthHelpers } from '@cloudflare/workers-oauth-provider';
import type { Renderer } from '../index';

export interface Env {
  RENDERER: DurableObjectNamespace<Renderer>;
  RENDERS: R2Bucket;
  DB: D1Database;
  /** Cloudflare Images, for the optimize option (optional when self-hosting). */
  IMAGES?: ImagesBinding;
  /** Render jobs (see src/jobs.ts). */
  RENDER_JOBS: Queue<{ jobId: string } | { webhook: string }>;
  OAUTH_KV: KVNamespace;
  /** Per-IP limits on sign-in endpoints (src/index.ts rateLimited). Optional when self-hosting. */
  AUTH_LIMIT?: RateLimit;
  POLL_LIMIT?: RateLimit;
  /** Set by OAuthProvider for every non-API request. */
  OAUTH_PROVIDER: OAuthHelpers;
  /** The cloud's public address, e.g. https://loopwind.dev (dashboard, API, MCP and video links live under /platform/). */
  PUBLIC_URL?: string;
  ADMIN_TOKEN?: string;
  /** GitHub OAuth app for signing in to the dashboard. */
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  /** "1" shows an email-only sign-in form. Local development only. */
  DEV_LOGIN?: string;
  /** Billing. Without STRIPE_SECRET_KEY every team is unlimited (self-hosting). */
  STRIPE_SECRET_KEY?: string;
  /** "on": meter render time against team credit even without Stripe (no way to pay yet: renders stop when the trial runs out). */
  METERING?: string;
  /** Comma-separated team ids that are never metered (the operator's own teams). */
  UNMETERED_TEAMS?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  /** Monthly price of the Base plan ($10, includes $10 of usage). */
  STRIPE_PRICE_BASE?: string;
}

export type PlanId = 'free' | 'base';
export type Role = 'owner' | 'admin' | 'member';

export interface Team {
  id: string;
  name: string;
  slug: string;
  plan: PlanId;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  subscription_status: string | null;
  current_period_end: number | null;
  /** Usage credit included with the plan this cycle, in micro-dollars (resets each cycle). */
  included_micros: number;
  /** Top-up credit, in micro-dollars (never expires). */
  topup_micros: number;
}

export interface Project {
  id: string;
  team_id: string;
  slug: string;
  name: string;
  created_at: number;
}

export interface User {
  id: string;
  email: string;
  name: string | null;
  avatar_url: string | null;
}

export class HttpError extends Error {
  constructor(public status: number, message: string, public details?: Record<string, unknown>) {
    super(message);
  }
}

export const json = (body: unknown, status = 200, headers?: HeadersInit) => Response.json(body, { status, headers });

export async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function randomHex(bytes: number): string {
  return [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function readJson<T>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new HttpError(400, 'Invalid JSON body');
  }
}

/** "Acme Inc." → "acme-inc" */
export function slugify(text: string): string {
  return text.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_-]+/g, '-').slice(0, 40) || 'team';
}

export const TEAM_COLUMNS =
  'id, name, slug, plan, stripe_customer_id, stripe_subscription_id, subscription_status, current_period_end, included_micros, topup_micros';
export const TEAM_SELECT = `SELECT ${TEAM_COLUMNS} FROM teams`;
