import type { APIRoute, GetStaticPaths } from 'astro';
import fs from 'fs';
import path from 'path';

// The oldest CLI every template here is made for: raise it when the gallery starts relying on a
// renderer change (v0.38.0: full Inter, Geist Mono, border styles, qr options). A template can ask
// for a newer one with meta.minCli. `loopwind add` warns when the installed CLI is older.
const MIN_CLI = '0.38.0';
const newer = (a: string, b: string) => {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number));
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0) ? a : b;
  return a;
};

const TEXT_EXTENSIONS = new Set(['.tsx', '.ts', '.jsx', '.js', '.mjs', '.json', '.md', '.txt', '.css', '.svg', '.html', '.csv']);

// Pre-generate static JSON for all templates at build time
export const getStaticPaths: GetStaticPaths = async () => {
  const templatesDir = path.join(process.cwd(), 'loopwind', 'templates');

  if (!fs.existsSync(templatesDir)) {
    return [];
  }

  const templates = fs.readdirSync(templatesDir).filter(name => {
    const templatePath = path.join(templatesDir, name, 'template.tsx');
    return fs.existsSync(templatePath);
  });

  return templates.map(name => ({
    params: { name }
  }));
};

export const GET: APIRoute = async ({ params }) => {
  const { name } = params;

  if (!name) {
    return new Response(JSON.stringify({ error: 'Template name required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const templateDir = path.join(process.cwd(), 'loopwind', 'templates', name);

  try {
    if (!fs.existsSync(path.join(templateDir, 'template.tsx'))) throw new Error('not found');

    // Every file in the template folder (images, sub-folders, JSON data), not just template.tsx:
    // templates that load ./photo.jpg need it installed next to them. Binary files go as base64.
    const files: Array<{ path: string; content: string; encoding?: 'base64' }> = [];
    const walk = (dir: string, rel: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
        if (entry.name.startsWith('.')) continue;
        const full = path.join(dir, entry.name);
        const relPath = rel ? `${rel}/${entry.name}` : entry.name;
        if (entry.isDirectory()) walk(full, relPath);
        else if (entry.isFile()) {
          const data = fs.readFileSync(full);
          files.push(TEXT_EXTENSIONS.has(path.extname(entry.name).toLowerCase())
            ? { path: relPath, content: data.toString('utf-8') }
            : { path: relPath, content: data.toString('base64'), encoding: 'base64' });
        }
      }
    };
    walk(templateDir, '');
    // template.tsx first, so older CLIs that only expect it still find it
    files.sort((a, b) => (a.path === 'template.tsx' ? -1 : b.path === 'template.tsx' ? 1 : 0));

    const source = fs.readFileSync(path.join(templateDir, 'template.tsx'), 'utf-8');
    const own = source.match(/\bminCli:\s*['"](\d+\.\d+\.\d+)['"]/)?.[1];
    const templateJson = {
      name,
      version: '1.0.0',
      description: `${name} template from loopwind.dev`,
      minCliVersion: own ? newer(own, MIN_CLI) : MIN_CLI,
      files,
    };

    return new Response(JSON.stringify(templateJson, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Template not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
