export async function GET() {
  const pages = [
    { url: '', priority: '1.0', changefreq: 'weekly' },
    { url: '/getting-started', priority: '0.9', changefreq: 'weekly' },
    { url: '/templates', priority: '0.8', changefreq: 'weekly' },
    { url: '/layouts', priority: '0.7', changefreq: 'weekly' },
    { url: '/images', priority: '0.7', changefreq: 'weekly' },
    { url: '/animation', priority: '0.7', changefreq: 'monthly' },
    { url: '/scenes', priority: '0.8', changefreq: 'monthly' },
    { url: '/helpers', priority: '0.7', changefreq: 'monthly' },
    { url: '/styling', priority: '0.7', changefreq: 'monthly' },
    { url: '/fonts', priority: '0.6', changefreq: 'monthly' },
    { url: '/agents', priority: '0.7', changefreq: 'monthly' },
    { url: '/vs-remotion', priority: '0.6', changefreq: 'monthly' },
    { url: '/gallery', priority: '0.8', changefreq: 'weekly' },
    { url: '/llm.txt', priority: '0.5', changefreq: 'monthly' }
  ];

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  ${pages.map(page => `
  <url>
    <loc>https://loopwind.dev${page.url}</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`).join('')}
</urlset>`;

  return new Response(sitemap, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=3600'
    }
  });
}

