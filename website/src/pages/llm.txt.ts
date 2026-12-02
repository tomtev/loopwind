import fs from 'fs';
import path from 'path';

export async function GET() {
  const pagesDir = path.join(process.cwd(), 'src/pages');
  
  // Order of pages to combine
  const pages = [
    'templates.mdx',
    'layouts.mdx',
    'images.mdx',
    'animation.mdx',
    'scenes.mdx',
    'helpers.mdx',
    'styling.mdx',
    'fonts.mdx',
    'agents.mdx',
    'vs-remotion.mdx',
  ];
  
  let combinedContent = `# loopwind - Complete Documentation for LLMs

This is a comprehensive, single-file documentation for loopwind, optimized for LLM consumption.
Generated: ${new Date().toISOString()}

---

`;
  
  for (const page of pages) {
    const filePath = path.join(pagesDir, page);
    
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      
      // Remove frontmatter (everything between --- markers)
      const withoutFrontmatter = content.replace(/^---[\s\S]*?---\n\n?/, '');
      
      // Add page separator
      combinedContent += `\n\n${'='.repeat(80)}\n`;
      combinedContent += `FILE: ${page}\n`;
      combinedContent += `${'='.repeat(80)}\n\n`;
      combinedContent += withoutFrontmatter;
      combinedContent += '\n\n';
      
    } catch (error) {
      console.error(`Error reading ${page}:`, error);
    }
  }
  
  return new Response(combinedContent, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600', // Cache for 1 hour
    },
  });
}

