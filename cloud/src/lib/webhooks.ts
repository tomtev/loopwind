/**
 * Render webhooks, signed the Standard Webhooks way (https://www.standardwebhooks.com), so the
 * `standardwebhooks` libraries (and Svix's) verify them as is:
 *   webhook-id         the job id (the same on every retry, so receivers can dedupe)
 *   webhook-timestamp  unix seconds
 *   webhook-signature  "v1," + base64(HMAC-SHA256(key, `${id}.${timestamp}.${body}`)), key = base64-decoded secret after "whsec_"
 * Delivery itself runs on the render queue (deliverWebhook in src/jobs.ts).
 */
import { type Env, HttpError } from './env';

/** First try plus the queue's max_retries (wrangler.jsonc). */
export const WEBHOOK_ATTEMPTS = 4;
/** Seconds to wait before retries 2, 3 and 4. */
export const WEBHOOK_RETRY_DELAYS = [30, 120, 600];
export const WEBHOOK_TIMEOUT_MS = 10_000;

const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const unb64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

/** The `webhook` field of a render request: an https URL, or nothing. */
export function webhookUrl(raw: unknown): string | undefined {
  if (raw == null || raw === '') return undefined;
  if (typeof raw !== 'string' || raw.length > 2048) throw new HttpError(400, '`webhook` must be a URL');
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new HttpError(400, '`webhook` must be a URL');
  }
  if (url.protocol !== 'https:') throw new HttpError(400, '`webhook` must be an https:// URL');
  return url.toString();
}

/** The team's signing secret, made on first use. `rotate` replaces it (the old one stops working at once). */
export async function webhookSecret(env: Env, teamId: string, rotate = false): Promise<string> {
  if (!rotate) {
    const row = await env.DB.prepare('SELECT webhook_secret FROM teams WHERE id = ?').bind(teamId).first<{ webhook_secret: string | null }>();
    if (row?.webhook_secret) return row.webhook_secret;
  }
  const secret = `whsec_${b64(crypto.getRandomValues(new Uint8Array(24)))}`;
  // Without rotate, only fill an empty one: two first requests at once must end up with the same secret.
  await env.DB.prepare(`UPDATE teams SET webhook_secret = ? WHERE id = ?${rotate ? '' : ' AND webhook_secret IS NULL'}`).bind(secret, teamId).run();
  if (rotate) return secret;
  const row = await env.DB.prepare('SELECT webhook_secret FROM teams WHERE id = ?').bind(teamId).first<{ webhook_secret: string }>();
  return row!.webhook_secret;
}

export async function signWebhook(secret: string, id: string, timestamp: number, body: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', unb64(secret.replace(/^whsec_/, '')), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${id}.${timestamp}.${body}`));
  return `v1,${b64(new Uint8Array(sig))}`;
}
