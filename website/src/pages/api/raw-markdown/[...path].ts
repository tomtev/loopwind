import type { APIRoute } from 'astro';
import { readFile } from 'fs/promises';
import { join } from 'path';

export const GET: APIRoute = async ({ params }) => {
  const pathParam = params.path || 'index';
  
  console.log('API called with path param:', pathParam);

  try {
    // Construct the file path
    const mdxFile = pathParam === 'index' ? 'index.mdx' : `${pathParam}.mdx`;
    const filePath = join(process.cwd(), 'src', 'pages', mdxFile);
    
    console.log('Attempting to read file:', filePath);
    
    // Read the file
    const content = await readFile(filePath, 'utf-8');
    
    return new Response(content, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
      },
    });
  } catch (error) {
    console.error('Error reading file:', error);
    return new Response(JSON.stringify({ 
      error: String(error), 
      path: pathParam,
      message: 'File not found'
    }), { 
      status: 404,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }
};

export const prerender = false;

