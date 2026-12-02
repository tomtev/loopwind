import type { APIRoute, GetStaticPaths } from 'astro';
import fs from 'fs';
import path from 'path';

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

  const templatePath = path.join(process.cwd(), 'loopwind', 'templates', name, 'template.tsx');

  try {
    const content = fs.readFileSync(templatePath, 'utf-8');

    const templateJson = {
      name,
      version: '1.0.0',
      description: `${name} template from loopwind.dev`,
      files: [
        {
          path: 'template.tsx',
          content
        }
      ]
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
