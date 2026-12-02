// loopwind.dev: static docs site (dist/) plus the hosted platform under /platform/.
// /platform itself is the docs page; everything below it (dashboard, API, MCP, media, OAuth)
// is served by the cloud Worker (cloud/, "loopwind-render") over a service binding.
// Static pages under /platform/ (served from dist/, not the platform Worker).
const STATIC = new Set(['/platform/', '/platform/index.html', '/platform/pricing', '/platform/pricing/', '/platform/pricing/index.html']);

const isPlatform = (path) =>
  (path.startsWith('/platform/') && !STATIC.has(path)) ||
  // OAuth discovery for the MCP server lives at the origin root.
  path.startsWith('/.well-known/oauth-');

const isPlatformPage = (path) => path === '/platform' || path === '/platform/' || path === '/platform/index.html';

/**
 * Signed-in people opening /platform go straight to their team. The cloud Worker decides: /platform/app
 * redirects to /platform/<team> for a valid session. Anything else (no team yet, expired session) shows
 * the page as usual. `?about` always shows the page.
 */
async function signedInRedirect(request, env) {
  const url = new URL(request.url);
  if (url.searchParams.has('about') || !(request.headers.get('cookie') ?? '').includes('lw_session=')) return null;
  const res = await env.PLATFORM.fetch(new Request(new URL('/platform/app', url), {
    headers: { cookie: request.headers.get('cookie') },
    redirect: 'manual',
  }));
  const location = res.headers.get('location');
  if (!location) return null;
  const target = new URL(location, url);
  if (!/^\/platform\/(?!login|new|app)[\w-]+$/.test(target.pathname)) return null;
  return new Response(null, { status: 302, headers: { location: target.pathname, 'cache-control': 'private, no-store' } });
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (isPlatformPage(path) && (request.method === 'GET' || request.method === 'HEAD')) {
      const redirect = await signedInRedirect(request, env);
      if (redirect) return redirect;
    }
    if (isPlatform(path)) return env.PLATFORM.fetch(request);
    return env.ASSETS.fetch(request);
  },
};
