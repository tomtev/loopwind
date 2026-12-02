// loopwind.dev: static docs site (dist/) plus the hosted platform under /platform/.
// /platform itself is the docs page; everything below it (dashboard, API, MCP, media, OAuth)
// is served by the cloud Worker (cloud/, "loopwind-render") over a service binding.
const isPlatform = (path) =>
  (path.startsWith('/platform/') && path !== '/platform/' && path !== '/platform/index.html') ||
  // OAuth discovery for the MCP server lives at the origin root.
  path.startsWith('/.well-known/oauth-');

export default {
  async fetch(request, env) {
    if (isPlatform(new URL(request.url).pathname)) return env.PLATFORM.fetch(request);
    return env.ASSETS.fetch(request);
  },
};
