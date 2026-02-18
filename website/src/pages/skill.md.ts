import fs from 'fs';
import path from 'path';

export async function GET() {
  const pagesDir = path.join(process.cwd(), 'src/pages');

  const pages = [
    'getting-started.mdx',
    'templates.mdx',
    'layouts.mdx',
    'images.mdx',
    'animation.mdx',
    'helpers.mdx',
    'styling.mdx',
    'fonts.mdx',
    'config.mdx',
  ];

  let content = `---
name: loopwind
description: Generate images and videos from React + Tailwind CSS templates using the loopwind CLI.
---

# loopwind

A CLI tool for generating images and videos from JSX templates using Tailwind CSS and Satori. Templates live in a \`.loopwind/\` directory alongside your codebase.

`;

  for (const page of pages) {
    const filePath = path.join(pagesDir, page);

    try {
      const raw = fs.readFileSync(filePath, 'utf-8');
      const withoutFrontmatter = raw.replace(/^---[\s\S]*?---\n\n?/, '');
      content += withoutFrontmatter;
      content += '\n\n';
    } catch (error) {
      console.error(`Error reading ${page}:`, error);
    }
  }

  return new Response(content, {
    status: 200,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
