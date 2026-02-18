import fs from 'fs';
import path from 'path';

export async function GET() {
  const scriptPath = path.join(process.cwd(), '..', 'install.sh');
  const content = fs.readFileSync(scriptPath, 'utf-8');

  return new Response(content, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
