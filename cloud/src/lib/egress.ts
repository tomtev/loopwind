/**
 * The render container's only way out. It has no direct internet access (enableInternet = false);
 * every HTTP and HTTPS request it makes arrives here (Renderer.outbound in src/index.ts).
 *
 * Templates run customer code, so the container must not be able to send data anywhere: container
 * egress is billed per GB with no ceiling. Templates only need to download things (images, fonts,
 * video clips by URL), so only GET and HEAD go through, without a body, and each response is capped.
 * Downloads into the container are free, and a Worker's fetch has no egress charge.
 */
import type { Env } from './env';

/** The CLI caps video clips at 200 MB and images/fonts at 20 MB (src/lib/fetch-limited.ts). */
export const EGRESS_MAX_BYTES = 210 * 1024 * 1024;
const MAX_URL = 8 * 1024;
const FORWARD = ['accept', 'accept-language', 'user-agent', 'range', 'if-none-match', 'if-modified-since'];
const OWN_MEDIA = /^\/platform\/([av])\/([a-f0-9]{64}\.(?:mp4|gif|png|jpg|webp|svg))$/;

const refuse = (status: number, message: string) => new Response(message, { status, headers: { 'content-type': 'text/plain' } });

export async function containerEgress(req: Request, env: Env): Promise<Response> {
  if (req.method !== 'GET' && req.method !== 'HEAD') return refuse(405, 'The renderer can only download (GET), not send data');
  if (req.url.length > MAX_URL) return refuse(414, 'URL too long');
  const url = new URL(req.url);

  // Uploaded assets and earlier renders on our own domain: read them from R2 directly.
  const own = env.PUBLIC_URL ? new URL(env.PUBLIC_URL).host : null;
  const media = url.pathname.match(OWN_MEDIA);
  if (own && url.host === own && media) {
    const object = await env.RENDERS.get(`${media[1] === 'a' ? 'assets' : 'renders'}/${media[2]}`);
    if (!object) return refuse(404, 'Not found');
    const headers = { 'content-type': object.httpMetadata?.contentType ?? 'application/octet-stream', 'content-length': String(object.size) };
    return new Response(req.method === 'HEAD' ? null : object.body, { headers });
  }

  const headers = new Headers();
  for (const h of FORWARD) {
    const v = req.headers.get(h);
    if (v) headers.set(h, v);
  }
  // Redirects go back to the container, whose fetch follows them through here again.
  const res = await fetch(url, { method: req.method, headers, redirect: 'manual' });
  const out = new Headers(res.headers);
  // The Workers runtime has already decompressed the body.
  out.delete('content-encoding');
  out.delete('content-length');
  if (Number(res.headers.get('content-length')) > EGRESS_MAX_BYTES || !res.body || req.method === 'HEAD') {
    await res.body?.cancel();
    if (Number(res.headers.get('content-length')) > EGRESS_MAX_BYTES) return refuse(413, 'File too large');
    return new Response(null, { status: res.status, headers: out });
  }
  let seen = 0;
  const capped = res.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      seen += chunk.byteLength;
      if (seen > EGRESS_MAX_BYTES) controller.error(new Error('File too large'));
      else controller.enqueue(chunk);
    },
  }));
  return new Response(capped, { status: res.status, headers: out });
}
