import type { APIRoute } from 'astro';
import fs from 'fs';
import path from 'path';

export const prerender = false;

export const GET: APIRoute = async ({ params }) => {
  const { name } = params;

  if (!name) {
    return new Response(JSON.stringify({ error: 'Template name required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const templatePath = path.join(process.cwd(), '.loopwind', name, 'template.tsx');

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
