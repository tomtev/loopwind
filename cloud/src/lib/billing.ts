/**
 * Pricing, modelled on OpenSEO: one $10/month plan that includes $10 of usage every billing cycle,
 * top-up credits that never expire, a one-time free trial credit, unlimited projects and members.
 *
 * Usage is render time: what a render costs us (container CPU + memory, the idle tail after it,
 * storage, Stripe fees) with a margin, as one simple rate. Cached renders, hosting and plays are free.
 * Without STRIPE_SECRET_KEY (self-hosting) there is no metering at all.
 *
 * Money is integer micro-dollars (1 USD = 1,000,000).
 */
import { type Env, type PlanId, type Team, HttpError, TEAM_SELECT } from './env';

export const USD = 1_000_000;

export const PRICING = {
  /** Charged per second of render time. A 6s 1080p video renders in ~20s on 1 vCPU ≈ $0.01. */
  perRenderSecond: 500, // $0.0005
  /** Every new render costs at least this (container start, request overhead). */
  minPerRender: 5_000, // $0.005
  /** One-time credit for each new person's first team; no card needed. */
  trial: 500_000, // $0.50
  /** Top-up amounts offered, in dollars. */
  topups: [10, 25, 50],
};

export interface Plan {
  id: PlanId;
  name: string;
  priceMonthly: number;
  /** Usage included each billing cycle (resets; does not roll over). */
  includedMicros: number;
}

export const PLANS: Record<PlanId, Plan> = {
  free: { id: 'free', name: 'Free trial', priceMonthly: 0, includedMicros: 0 },
  base: { id: 'base', name: 'Base', priceMonthly: 10, includedMicros: 10 * USD },
};

export const billingEnabled = (env: Env) => !!env.STRIPE_SECRET_KEY;
/** Render time is charged against credit: always with Stripe, and with METERING=on before Stripe is set up. */
export const meteringEnabled = (env: Env) => billingEnabled(env) || env.METERING === 'on';
const unmetered = (env: Env, teamId: string) => (env.UNMETERED_TEAMS ?? '').split(',').map((s) => s.trim()).includes(teamId);
/** Whether this team's renders use up credit. */
export const isMetered = (env: Env, team: { id: string }) => meteringEnabled(env) && !unmetered(env, team.id);

export function planFor(team: Team): Plan {
  return PLANS[team.plan] ?? PLANS.free;
}

export function renderCost(renderMs: number | null): number {
  return Math.max(PRICING.minPerRender, Math.ceil(((renderMs ?? 0) / 1000) * PRICING.perRenderSecond));
}

/** "$0.0021", "$1.25", "$10" */
export function formatUsd(micros: number): string {
  const usd = micros / USD;
  if (usd === 0) return '$0';
  if (Math.abs(usd) < 0.01) return `$${usd.toFixed(4)}`;
  return `$${usd.toFixed(2).replace(/\.00$/, '')}`;
}

/** Balances round down, so we never show more credit than there is. */
export function formatBalance(micros: number): string {
  if (micros <= 0) return '$0';
  if (micros < 10_000) return formatUsd(micros);
  return `$${(Math.floor(micros / 10_000) / 100).toFixed(2).replace(/\.00$/, '')}`;
}

export const balance = (team: Team) => (team.included_micros ?? 0) + (team.topup_micros ?? 0);

export function monthStart(now = new Date()): number {
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1);
}

export interface Usage {
  renders: number;
  cached: number;
  renderSeconds: number;
  bytes: number;
  spentMicros: number;
}

/** This calendar month (UTC). */
export async function usage(env: Env, teamId: string): Promise<Usage> {
  const row = await env.DB.prepare(
    `SELECT SUM(CASE WHEN cached = 0 AND failed = 0 THEN 1 ELSE 0 END) AS renders, SUM(cached) AS cached,
            SUM(CASE WHEN cached = 0 THEN COALESCE(render_ms, 0) ELSE 0 END) AS ms,
            SUM(CASE WHEN cached = 0 THEN COALESCE(bytes, 0) ELSE 0 END) AS bytes,
            SUM(COALESCE(cost_micros, 0)) AS spent
     FROM renders WHERE team_id = ? AND created_at >= ?`,
  ).bind(teamId, monthStart()).first<{ renders: number | null; cached: number | null; ms: number | null; bytes: number | null; spent: number | null }>();
  return {
    renders: row?.renders ?? 0, cached: row?.cached ?? 0, renderSeconds: Math.round((row?.ms ?? 0) / 1000),
    bytes: row?.bytes ?? 0, spentMicros: row?.spent ?? 0,
  };
}

/** Throws 402 when the team has no credit left. (The render that crosses zero is allowed to finish.) */
export async function assertCanRender(env: Env, team: Team): Promise<void> {
  if (!isMetered(env, team)) return;
  const fresh = await env.DB.prepare('SELECT included_micros, topup_micros FROM teams WHERE id = ?').bind(team.id)
    .first<{ included_micros: number; topup_micros: number }>();
  if ((fresh?.included_micros ?? 0) + (fresh?.topup_micros ?? 0) <= 0) {
    throw new HttpError(402, !billingEnabled(env)
      ? 'Out of trial credit. Paid plans are not open yet; contact us for more credit.'
      : team.plan === 'base'
      ? "Out of usage credit for this billing cycle. Buy a top-up in Usage & billing, or wait for the next cycle."
      : 'Out of trial credit. Subscribe to Base ($10/month, includes $10 of usage) in Usage & billing.', { balance: 0 });
  }
}

/** Charge a finished render: plan credit first, then top-ups. Returns the cost (0 when self-hosted). */
export async function chargeRender(env: Env, teamId: string, renderMs: number | null): Promise<number> {
  if (!isMetered(env, { id: teamId })) return 0;
  const cost = renderCost(renderMs);
  // SQLite evaluates every right-hand side against the old row, so both columns see the same balance.
  await env.DB.prepare(
    `UPDATE teams SET topup_micros = topup_micros - MAX(0, ?1 - MAX(included_micros, 0)),
                      included_micros = MAX(0, included_micros - ?1) WHERE id = ?2`,
  ).bind(cost, teamId).run();
  return cost;
}

/** Add credit once per `ref`. kind 'plan' replaces the included balance (it resets each cycle). */
async function grant(env: Env, teamId: string, kind: 'trial' | 'plan' | 'topup' | 'adjustment', amount: number, ref: string | null): Promise<boolean> {
  // One transaction (D1 batch): the grant row and the balance change happen together or not at all,
  // and the balance only changes when the grant row was new (changes() = 1), so webhook retries are harmless.
  const set = kind === 'plan' ? 'included_micros = ?' : kind === 'trial' ? 'included_micros = included_micros + ?' : 'topup_micros = topup_micros + ?';
  const [insert] = await env.DB.batch([
    env.DB.prepare('INSERT OR IGNORE INTO credit_grants (team_id, kind, amount_micros, ref, created_at) VALUES (?, ?, ?, ?, ?)')
      .bind(teamId, kind, amount, ref, Date.now()),
    env.DB.prepare(`UPDATE teams SET ${set} WHERE id = ? AND changes() = 1`).bind(amount, teamId),
  ]);
  return !!insert.meta.changes;
}

/** The free trial: once per person, on the first team they create. */
export async function grantTrial(env: Env, teamId: string, userId: string): Promise<void> {
  if (!meteringEnabled(env)) return;
  const claimed = await env.DB.prepare('UPDATE users SET trial_granted_at = ? WHERE id = ? AND trial_granted_at IS NULL')
    .bind(Date.now(), userId).run();
  if (claimed.meta.changes) await grant(env, teamId, 'trial', PRICING.trial, `trial:${userId}`);
}

export interface Grant {
  kind: string;
  amount_micros: number;
  created_at: number;
}

export async function recentGrants(env: Env, teamId: string): Promise<Grant[]> {
  const { results } = await env.DB.prepare('SELECT kind, amount_micros, created_at FROM credit_grants WHERE team_id = ? ORDER BY created_at DESC LIMIT 10')
    .bind(teamId).all<Grant>();
  return results;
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

function customerParams(team: Team, email: string): Record<string, string> {
  return team.stripe_customer_id
    ? { customer: team.stripe_customer_id, 'customer_update[address]': 'auto', 'customer_update[name]': 'auto' }
    : { customer_email: email };
}

/** Stripe tax code: software as a service, business use. Required by Managed Payments and Stripe Tax. */
const TAX_CODE = 'txcd_10103001';

/** VAT/sales tax by Stripe Tax (prices are exclusive of tax), business tax ids, and the billing address tax needs. */
const TAX_PARAMS: Record<string, string> = {
  'automatic_tax[enabled]': 'true',
  'tax_id_collection[enabled]': 'true',
  billing_address_collection: 'required',
};

/** Subscribe to Base. */
export async function checkoutUrl(env: Env, team: Team, origin: string, email: string): Promise<string> {
  if (!env.STRIPE_PRICE_BASE) throw new HttpError(503, 'STRIPE_PRICE_BASE is not set');
  // Two checkouts would mean two subscriptions, billed twice.
  if (team.plan === 'base' && team.stripe_subscription_id) throw new HttpError(409, 'This team already has the Base plan. Manage it under Invoices & payment.');
  return (await stripe<{ url: string }>(env, 'POST', 'checkout/sessions', {
    mode: 'subscription',
    'line_items[0][price]': env.STRIPE_PRICE_BASE,
    'line_items[0][quantity]': '1',
    client_reference_id: team.id,
    'metadata[team_id]': team.id,
    'metadata[kind]': 'subscription',
    'subscription_data[metadata][team_id]': team.id,
    allow_promotion_codes: 'true',
    success_url: `${origin}/platform/${team.slug}/billing?subscribed=1`,
    cancel_url: `${origin}/platform/${team.slug}/billing`,
    ...TAX_PARAMS,
    ...customerParams(team, email),
  })).url;
}

/** One-off top-up of `dollars` usage credit (never expires). Base plan only, like OpenSEO. */
export async function topupUrl(env: Env, team: Team, origin: string, email: string, dollars: number): Promise<string> {
  if (!PRICING.topups.includes(dollars)) throw new HttpError(400, 'Pick one of the top-up amounts');
  if (team.plan !== 'base') throw new HttpError(402, 'Top-ups are available on the Base plan');
  return (await stripe<{ url: string }>(env, 'POST', 'checkout/sessions', {
    mode: 'payment',
    'line_items[0][price_data][currency]': 'usd',
    'line_items[0][price_data][unit_amount]': String(dollars * 100),
    'line_items[0][price_data][product_data][name]': `loopwind usage credit ($${dollars})`,
    'line_items[0][price_data][tax_behavior]': 'exclusive',
    'line_items[0][price_data][product_data][tax_code]': TAX_CODE,
    'line_items[0][quantity]': '1',
    client_reference_id: team.id,
    'metadata[team_id]': team.id,
    'metadata[kind]': 'topup',
    'metadata[amount_usd]': String(dollars),
    'invoice_creation[enabled]': 'true',
    success_url: `${origin}/platform/${team.slug}/billing?topup=${dollars}`,
    cancel_url: `${origin}/platform/${team.slug}/billing`,
    ...TAX_PARAMS,
    ...customerParams(team, email),
  })).url;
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

async function teamForSubscription(env: Env, sub: Subscription): Promise<Team | null> {
  return sub.metadata?.team_id
    ? env.DB.prepare(`${TEAM_SELECT} WHERE id = ?`).bind(sub.metadata.team_id).first<Team>()
    : env.DB.prepare(`${TEAM_SELECT} WHERE stripe_customer_id = ?`).bind(sub.customer).first<Team>();
}

/** Write a subscription's current state to its team. Always re-reads it from Stripe, so event order doesn't matter. */
async function syncSubscription(env: Env, subscriptionId: string): Promise<void> {
  const sub = await stripe<Subscription>(env, 'GET', `subscriptions/${subscriptionId}`);
  const team = await teamForSubscription(env, sub);
  if (!team) return;
  // A newer subscription replaced this one: don't let the old one downgrade the team.
  if (team.stripe_subscription_id && team.stripe_subscription_id !== sub.id && !PAID.has(sub.status)) return;
  const periodEnd = sub.items?.data?.[0]?.current_period_end ?? sub.current_period_end ?? null;
  const paid = PAID.has(sub.status);
  await env.DB.prepare(
    `UPDATE teams SET plan = ?, stripe_customer_id = ?, stripe_subscription_id = ?, subscription_status = ?, current_period_end = ?,
       included_micros = CASE WHEN ? THEN included_micros ELSE 0 END WHERE id = ?`,
  ).bind(paid ? 'base' : 'free', sub.customer, sub.id, sub.status, periodEnd ? periodEnd * 1000 : null, paid ? 1 : 0, team.id).run();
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
    // Bank payments and similar settle later: the session completes unpaid, then this event follows.
    case 'checkout.session.async_payment_succeeded':
    case 'checkout.session.completed': {
      const teamId = obj.client_reference_id ?? obj.metadata?.team_id;
      if (teamId && obj.customer) {
        await env.DB.prepare('UPDATE teams SET stripe_customer_id = COALESCE(stripe_customer_id, ?) WHERE id = ?').bind(obj.customer, teamId).run();
      }
      if (obj.metadata?.kind === 'topup' && teamId && obj.payment_status === 'paid') {
        await grant(env, teamId, 'topup', Number(obj.metadata.amount_usd) * USD, obj.id);
      }
      if (obj.subscription) await syncSubscription(env, obj.subscription);
      break;
    }
    // Each paid invoice (first payment and every renewal) resets the included usage for the new cycle.
    case 'invoice.paid': {
      const subId = obj.subscription ?? obj.parent?.subscription_details?.subscription;
      if (!subId) break;
      await syncSubscription(env, subId);
      const sub = await stripe<Subscription>(env, 'GET', `subscriptions/${subId}`);
      const team = await teamForSubscription(env, sub);
      if (team && PAID.has(sub.status)) await grant(env, team.id, 'plan', PLANS.base.includedMicros, obj.id);
      break;
    }
    // A refunded top-up takes its credit back (in proportion, for partial refunds). Refunding a
    // subscription invoice is handled by hand: cancel the subscription, which resets the plan credit.
    case 'charge.refunded': {
      if (!obj.payment_intent) break;
      const session = (await stripe<{ data: { metadata?: Record<string, string> }[] }>(env, 'GET', `checkout/sessions?payment_intent=${obj.payment_intent}&limit=1`)).data[0];
      const teamId = session?.metadata?.team_id;
      if (session?.metadata?.kind !== 'topup' || !teamId || !obj.amount_captured) break;
      const shouldRemove = Math.round(Number(session.metadata.amount_usd) * USD * Math.min(1, obj.amount_refunded / obj.amount_captured));
      const removed = await env.DB.prepare("SELECT COALESCE(-SUM(amount_micros), 0) AS n FROM credit_grants WHERE ref LIKE ?")
        .bind(`refund:${obj.id}:%`).first<{ n: number }>();
      const delta = shouldRemove - (removed?.n ?? 0);
      if (delta > 0) await grant(env, teamId, 'adjustment', -delta, `refund:${obj.id}:${obj.amount_refunded}`);
      break;
    }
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
