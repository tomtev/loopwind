/**
 * Plans, usage and Stripe. Billing is optional: without STRIPE_SECRET_KEY (self-hosting) every
 * team is unlimited. Usage is counted from the renders table per calendar month (UTC); renders
 * served from cache are free because they never start a container.
 */
import { type Env, type PlanId, type Team, HttpError, TEAM_SELECT } from './env';

export interface Plan {
  id: PlanId | 'unlimited';
  name: string;
  priceMonthly: number;
  /** Renders that start a container, per month. */
  renders: number;
  projects: number;
  members: number;
}

// Cost reference: a 6s 1080p video is ~$0.002 to render (cloud/PLAN.md); hosting is ~$0.015/GB-month.
export const PLANS: Record<PlanId, Plan> = {
  free: { id: 'free', name: 'Free', priceMonthly: 0, renders: 100, projects: 2, members: 3 },
  pro: { id: 'pro', name: 'Pro', priceMonthly: 19, renders: 3000, projects: 50, members: 25 },
};
const UNLIMITED: Plan = { id: 'unlimited', name: 'Self-hosted', priceMonthly: 0, renders: Infinity, projects: Infinity, members: Infinity };

export const billingEnabled = (env: Env) => !!env.STRIPE_SECRET_KEY;

export function planFor(env: Env, team: Team): Plan {
  if (!billingEnabled(env)) return UNLIMITED;
  return PLANS[team.plan] ?? PLANS.free;
}

export function monthStart(now = new Date()): number {
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1);
}

export interface Usage {
  renders: number;
  cached: number;
  renderSeconds: number;
  bytes: number;
}

export async function usage(env: Env, teamId: string): Promise<Usage> {
  const row = await env.DB.prepare(
    `SELECT SUM(CASE WHEN cached = 0 THEN 1 ELSE 0 END) AS renders, SUM(cached) AS cached,
            SUM(CASE WHEN cached = 0 THEN COALESCE(render_ms, 0) ELSE 0 END) AS ms,
            SUM(CASE WHEN cached = 0 THEN COALESCE(bytes, 0) ELSE 0 END) AS bytes
     FROM renders WHERE team_id = ? AND created_at >= ?`,
  ).bind(teamId, monthStart()).first<{ renders: number | null; cached: number | null; ms: number | null; bytes: number | null }>();
  return { renders: row?.renders ?? 0, cached: row?.cached ?? 0, renderSeconds: Math.round((row?.ms ?? 0) / 1000), bytes: row?.bytes ?? 0 };
}

/** Throws 402 when a new (uncached) render would go over the plan. */
export async function assertCanRender(env: Env, team: Team): Promise<void> {
  const plan = planFor(env, team);
  if (plan.renders === Infinity) return;
  const { renders } = await usage(env, team.id);
  if (renders >= plan.renders) {
    throw new HttpError(402, `Monthly render limit reached (${plan.renders} on the ${plan.name} plan). Upgrade, or wait until the 1st.`, {
      limit: plan.renders, used: renders, plan: plan.id,
    });
  }
}

// ── Stripe (REST, no SDK) ────────────────────────────────────────────────────

async function stripe<T>(env: Env, method: 'GET' | 'POST', path: string, params?: Record<string, string>): Promise<T> {
  if (!env.STRIPE_SECRET_KEY) throw new HttpError(503, 'Billing is not configured');
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method,
    headers: { authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'content-type': 'application/x-www-form-urlencoded' },
    body: params ? new URLSearchParams(params) : undefined,
  });
  const data = (await res.json()) as T & { error?: { message?: string } };
  if (!res.ok) throw new HttpError(502, `Stripe: ${data.error?.message ?? res.status}`);
  return data;
}

export async function checkoutUrl(env: Env, team: Team, origin: string, email: string): Promise<string> {
  if (!env.STRIPE_PRICE_PRO) throw new HttpError(503, 'STRIPE_PRICE_PRO is not set');
  const params: Record<string, string> = {
    mode: 'subscription',
    'line_items[0][price]': env.STRIPE_PRICE_PRO,
    'line_items[0][quantity]': '1',
    client_reference_id: team.id,
    'metadata[team_id]': team.id,
    'subscription_data[metadata][team_id]': team.id,
    allow_promotion_codes: 'true',
    success_url: `${origin}/platform/${team.slug}/billing?upgraded=1`,
    cancel_url: `${origin}/platform/${team.slug}/billing`,
  };
  if (team.stripe_customer_id) params.customer = team.stripe_customer_id;
  else params.customer_email = email;
  return (await stripe<{ url: string }>(env, 'POST', 'checkout/sessions', params)).url;
}

export async function portalUrl(env: Env, team: Team, origin: string): Promise<string> {
  if (!team.stripe_customer_id) throw new HttpError(400, 'This team has no billing account yet');
  return (await stripe<{ url: string }>(env, 'POST', 'billing_portal/sessions', {
    customer: team.stripe_customer_id,
    return_url: `${origin}/platform/${team.slug}/billing`,
  })).url;
}

const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

/** Verify `Stripe-Signature` (HMAC-SHA256 over "<t>.<body>", 5 minute tolerance). */
export async function verifyStripeSignature(body: string, header: string | null, secret: string, now = Date.now()): Promise<boolean> {
  if (!header) return false;
  const parts = header.split(',').map((p) => p.split('=') as [string, string]);
  const t = parts.find(([k]) => k === 't')?.[1];
  const sigs = parts.filter(([k]) => k === 'v1').map(([, v]) => v);
  if (!t || !sigs.length || Math.abs(now / 1000 - Number(t)) > 300) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const expected = hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${t}.${body}`)));
  return sigs.some((s) => s.length === expected.length && timingSafeEqual(s, expected));
}

function timingSafeEqual(a: string, b: string): boolean {
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

interface Subscription {
  id: string;
  customer: string;
  status: string;
  metadata?: { team_id?: string };
  current_period_end?: number;
  items?: { data?: { current_period_end?: number }[] };
}

const PAID = new Set(['active', 'trialing', 'past_due']);

/** Write a subscription's current state to its team. Always re-reads it from Stripe, so event order doesn't matter. */
async function syncSubscription(env: Env, subscriptionId: string): Promise<void> {
  const sub = await stripe<Subscription>(env, 'GET', `subscriptions/${subscriptionId}`);
  const team = sub.metadata?.team_id
    ? await env.DB.prepare(`${TEAM_SELECT} WHERE id = ?`).bind(sub.metadata.team_id).first<Team>()
    : await env.DB.prepare(`${TEAM_SELECT} WHERE stripe_customer_id = ?`).bind(sub.customer).first<Team>();
  if (!team) return;
  // A newer subscription replaced this one: don't let the old one downgrade the team.
  if (team.stripe_subscription_id && team.stripe_subscription_id !== sub.id && !PAID.has(sub.status)) return;
  const periodEnd = sub.items?.data?.[0]?.current_period_end ?? sub.current_period_end ?? null;
  await env.DB.prepare(
    `UPDATE teams SET plan = ?, stripe_customer_id = ?, stripe_subscription_id = ?, subscription_status = ?, current_period_end = ? WHERE id = ?`,
  ).bind(PAID.has(sub.status) ? 'pro' : 'free', sub.customer, sub.id, sub.status, periodEnd ? periodEnd * 1000 : null, team.id).run();
}

export async function stripeWebhook(req: Request, env: Env): Promise<Response> {
  if (!env.STRIPE_WEBHOOK_SECRET) return new Response('Billing is not configured', { status: 503 });
  const body = await req.text();
  if (!(await verifyStripeSignature(body, req.headers.get('stripe-signature'), env.STRIPE_WEBHOOK_SECRET))) {
    return new Response('Invalid signature', { status: 400 });
  }
  const event = JSON.parse(body) as { type: string; data: { object: Record<string, any> } };
  const obj = event.data.object;
  switch (event.type) {
    case 'checkout.session.completed':
      if (obj.client_reference_id && obj.customer) {
        await env.DB.prepare('UPDATE teams SET stripe_customer_id = ? WHERE id = ?').bind(obj.customer, obj.client_reference_id).run();
      }
      if (obj.subscription) await syncSubscription(env, obj.subscription);
      break;
    case 'customer.subscription.created':
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted':
    case 'customer.subscription.paused':
    case 'customer.subscription.resumed':
      await syncSubscription(env, obj.id);
      break;
  }
  return Response.json({ received: true });
}
