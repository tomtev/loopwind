import { useCases } from '../data/use-cases';
import type { APIRoute } from 'astro';
import { categories, templates, templatesIn } from '../data/templates';

const SITE = 'https://loopwind.dev';

// Top-level docs pages (index, *.mdx, *.astro), except error pages and endpoints
const pageFiles = Object.keys(import.meta.glob('./*.{mdx,md,astro}'));
const docs = pageFiles
  .map((f) => f.replace(/^\.\//, '').replace(/\.(mdx|md|astro)$/, ''))
  .filter((slug) => !['404', '500'].includes(slug))
  .map((slug) => (slug === 'index' ? '/' : `/${slug}/`));

export const GET: APIRoute = () => {
  const urls: { loc: string; priority: string }[] = [
    ...docs.map((loc) => ({ loc, priority: loc === '/' ? '1.0' : '0.8' })),
    { loc: '/use-cases/', priority: '0.9' },
    ...Object.keys(useCases).map(slug => ({ loc: `/use-cases/${slug}/`, priority: '0.8' })),
    { loc: '/gallery/', priority: '0.9' },
    { loc: '/platform/pricing/', priority: '0.7' },
    { loc: '/platform/api-reference/', priority: '0.7' },
    ...categories
      .filter((c) => templatesIn(c.slug).length > 0)
      .map((c) => ({ loc: `/gallery/${c.slug}/`, priority: '0.8' })),
    ...templates.map((t) => ({ loc: `/gallery/${t.category}/${t.name}/`, priority: '0.6' })),
  ];
  const seen = new Set<string>();
  const body = urls
    .filter((u) => !seen.has(u.loc) && seen.add(u.loc))
    .map((u) => `  <url><loc>${SITE}${u.loc}</loc><priority>${u.priority}</priority></url>`)
    .join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`, {
    headers: { 'Content-Type': 'application/xml' },
  });
};
