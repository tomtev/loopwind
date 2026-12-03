#!/usr/bin/env node
/**
 * Set up Stripe billing for the hosted platform, then store the secrets on the Worker.
 *
 *   1. Put STRIPE_SECRET_KEY=sk_test_… (or sk_live_…) in cloud/.dev.vars.prod (gitignored)
 *   2. node scripts/stripe-setup.mjs            (from cloud/)
 *
 * Creates, or reuses when run again:
 *   - product "loopwind Base" with a $10/month price (lookup key loopwind_base_monthly)
 *   - a webhook to <PUBLIC_URL>/platform/stripe/webhook (replaced on each run, since Stripe only
 *     shows a webhook's signing secret when it is created)
 *   - a Customer Portal configuration (cancel, update card, invoices, billing details)
 * Then runs `wrangler secret put` for STRIPE_SECRET_KEY, STRIPE_PRICE_BASE and STRIPE_WEBHOOK_SECRET,
 * and writes the price id and webhook secret back to .dev.vars.prod. The key is never printed.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const varsFile = path.join(root, '.dev.vars.prod');
const ACCOUNT_ID = '374f89a2f5f0683bb6fca2812de2ff25';
const PUBLIC_URL = process.env.PUBLIC_URL ?? 'https://loopwind.dev';
const WEBHOOK_URL = `${PUBLIC_URL}/platform/stripe/webhook`;
const EVENTS = [
  'checkout.session.completed',
  'checkout.session.async_payment_succeeded',
  'charge.refunded',
  'invoice.paid',
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
  'customer.subscription.paused',
  'customer.subscription.resumed',
];
const LOOKUP_KEY = 'loopwind_base_monthly';

function readVars() {
  if (!fs.existsSync(varsFile)) return {};
  return Object.fromEntries(
    fs.readFileSync(varsFile, 'utf8').split('\n')
      .map((l) => l.match(/^\s*([A-Z0-9_]+)\s*=\s*"?(.*?)"?\s*$/))
      .filter(Boolean)
      .map((m) => [m[1], m[2]])
  );
}

function writeVar(name, value) {
  let text = fs.existsSync(varsFile) ? fs.readFileSync(varsFile, 'utf8') : '';
  const line = `${name}=${value}`;
  const re = new RegExp(`^${name}=.*$`, 'm');
  text = re.test(text) ? text.replace(re, line) : `${text.replace(/\n?$/, '\n')}${line}\n`;
  fs.writeFileSync(varsFile, text, { mode: 0o600 });
}

const key = process.env.STRIPE_SECRET_KEY ?? readVars().STRIPE_SECRET_KEY;
if (!key || !/^(sk|rk)_(test|live)_/.test(key)) {
  console.error(`Add STRIPE_SECRET_KEY=sk_test_… (or sk_live_…) to ${varsFile} and run this again.`);
  process.exit(1);
}
const mode = key.includes('_live_') ? 'LIVE' : 'TEST';

async function stripe(method, url, params) {
  const body = params ? new URLSearchParams(params) : undefined;
  const res = await fetch(`https://api.stripe.com/v1/${url}`, {
    method,
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/x-www-form-urlencoded' },
    body,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Stripe ${method} ${url}: ${data.error?.message ?? res.status}`);
  return data;
}

console.log(`Stripe ${mode} mode, webhook ${WEBHOOK_URL}\n`);

// 1. Product and price
let price = (await stripe('GET', `prices?lookup_keys[]=${LOOKUP_KEY}&active=true&limit=1`)).data[0];
if (price) {
  console.log(`✔ Price exists: ${price.id}`);
} else {
  const product = await stripe('POST', 'products', {
    name: 'loopwind Base',
    description: 'Hosted rendering, API and MCP for loopwind. Includes $10 of usage every month.',
    'metadata[app]': 'loopwind',
    tax_code: 'txcd_10103001', // SaaS, business use (required by Managed Payments and Stripe Tax)
    statement_descriptor: 'LOOPWIND',
  });
  price = await stripe('POST', 'prices', {
    product: product.id,
    currency: 'usd',
    unit_amount: '1000',
    'recurring[interval]': 'month',
    lookup_key: LOOKUP_KEY,
    nickname: 'Base monthly',
    tax_behavior: 'exclusive',
  });
  console.log(`✔ Created product ${product.id} and price ${price.id} ($10/month)`);
}

// 2. Webhook: replace any endpoint with the same URL, since its secret can't be read back
const endpoints = (await stripe('GET', 'webhook_endpoints?limit=100')).data;
for (const e of endpoints.filter((e) => e.url === WEBHOOK_URL)) {
  await stripe('DELETE', `webhook_endpoints/${e.id}`);
  console.log(`  removed old webhook ${e.id}`);
}
const webhookParams = { url: WEBHOOK_URL, description: 'loopwind platform billing' };
EVENTS.forEach((ev, i) => (webhookParams[`enabled_events[${i}]`] = ev));
const webhook = await stripe('POST', 'webhook_endpoints', webhookParams);
console.log(`✔ Webhook ${webhook.id} (${EVENTS.length} events)`);

// 3. Customer Portal
const portals = (await stripe('GET', 'billing_portal/configurations?active=true&limit=10')).data;
const portalParams = {
  'business_profile[headline]': 'loopwind: manage your plan and billing',
  'business_profile[privacy_policy_url]': `${PUBLIC_URL}/privacy`,
  'business_profile[terms_of_service_url]': `${PUBLIC_URL}/terms`,
  'features[customer_update][enabled]': 'true',
  'features[customer_update][allowed_updates][0]': 'email',
  'features[customer_update][allowed_updates][1]': 'address',
  'features[customer_update][allowed_updates][2]': 'tax_id',
  'features[customer_update][allowed_updates][3]': 'name',
  'features[invoice_history][enabled]': 'true',
  'features[payment_method_update][enabled]': 'true',
  'features[subscription_cancel][enabled]': 'true',
  'features[subscription_cancel][mode]': 'at_period_end',
  'default_return_url': `${PUBLIC_URL}/platform/app`,
};
const portal = portals.find((p) => p.is_default) ?? portals[0];
if (portal) await stripe('POST', `billing_portal/configurations/${portal.id}`, portalParams);
else await stripe('POST', 'billing_portal/configurations', portalParams);
console.log(`✔ Customer Portal ${portal ? 'updated' : 'created'}`);

// 4. Secrets on the Worker, and a local copy
writeVar('STRIPE_PRICE_BASE', price.id);
writeVar('STRIPE_WEBHOOK_SECRET', webhook.secret);
for (const [name, value] of [['STRIPE_SECRET_KEY', key], ['STRIPE_PRICE_BASE', price.id], ['STRIPE_WEBHOOK_SECRET', webhook.secret]]) {
  const r = spawnSync('npx', ['wrangler', 'secret', 'put', name], {
    cwd: root,
    input: value,
    env: { ...process.env, CLOUDFLARE_ACCOUNT_ID: ACCOUNT_ID },
    encoding: 'utf8',
  });
  if (r.status !== 0) {
    console.error(`✖ wrangler secret put ${name} failed:\n${(r.stderr || r.stdout).replaceAll(value, '***')}`);
    process.exit(1);
  }
  console.log(`✔ Secret ${name} set on the Worker`);
}

console.log(`\nDone (${mode} mode). Billing is live at ${PUBLIC_URL}/platform/app → Billing.`);
if (mode === 'TEST') console.log('Test with card 4242 4242 4242 4242, any future date and CVC. Run again with an sk_live_ key to go live.');
