import fs from 'fs';
import path from 'path';

export async function GET() {
  const pagesDir = path.join(process.cwd(), 'src/pages');
  const pkgPath = path.join(process.cwd(), '..', 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
  const version = pkg.version;

  const pages = [
    'getting-started.mdx',
    'templates.mdx',
    'layouts.mdx',
    'images.mdx',
    'animation.mdx',
    'scenes.mdx',
    'helpers.mdx',
    'styling.mdx',
    'fonts.mdx',
    'config.mdx',
  ];

  let content = `---
name: loopwind
description: Generate images and videos from React + Tailwind CSS templates using the loopwind CLI.
metadata:
  version: "${version}"
---

# loopwind

A CLI tool for generating images and videos from JSX templates using Tailwind CSS, rendered by Takumi. Templates live in \`loopwind/templates/\` alongside your codebase, and renders go to \`loopwind/out/\`.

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
