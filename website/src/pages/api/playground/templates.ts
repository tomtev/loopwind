import type { APIRoute } from 'astro';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const prerender = false;

interface TemplateInfo {
  id: string;
  name: string;
  description: string;
  template: string;
  props: Record<string, any>;
}

export const GET: APIRoute = async () => {
  try {
    // Path to templates directory in website folder
    const templatesDir = join(process.cwd(), '_loopwind', 'templates');

    // Read all .tsx files in templates folder
    const entries = await readdir(templatesDir, { withFileTypes: true });
    const templateFiles = entries.filter(entry =>
      entry.isFile() &&
      entry.name.endsWith('.tsx') &&
      !entry.name.startsWith('.')
    );

    const templates: TemplateInfo[] = [];

    for (const file of templateFiles) {
      try {
        const templatePath = join(templatesDir, file.name);
        const templateContent = await readFile(templatePath, 'utf-8');

        // Extract meta from template
        const metaMatch = templateContent.match(/export const meta\s*=\s*({[\s\S]*?});/);
        let meta: any = {};

        if (metaMatch) {
          // Safely evaluate meta object
          try {
            // Strip TypeScript syntax before eval
            const cleanedMeta = metaMatch[1]
              .replace(/\s+as\s+const/g, '') // Remove 'as const'
              .replace(/(\w+):/g, '"$1":') // Add quotes to keys
              .replace(/'/g, '"'); // Replace single quotes with double
            eval(`meta = ${cleanedMeta}`);
          } catch (e) {
            console.warn(`Failed to parse meta for ${file.name}:`, e);
          }
        }

        // Generate default props with meaningful values
        const defaultProps: Record<string, any> = {};
        if (meta.props) {
          for (const [key, type] of Object.entries(meta.props)) {
            const typeStr = String(type).toLowerCase();

            if (typeStr === 'string' || typeStr === '"string"' || typeStr === "'string'") {
              // Generate meaningful default values based on prop name
              if (key === 'title') defaultProps[key] = 'Hello World';
              else if (key === 'subtitle') defaultProps[key] = 'Welcome to loopwind';
              else if (key === 'text') defaultProps[key] = 'Sample text';
              else if (key === 'name') defaultProps[key] = 'John Doe';
              else if (key === 'description') defaultProps[key] = 'This is a sample description';
              else if (key === 'label') defaultProps[key] = 'Label';
              else defaultProps[key] = `Sample ${key}`;
            } else if (typeStr === 'number' || typeStr === '"number"' || typeStr === "'number'") {
              if (key.includes('progress') || key.includes('percent')) defaultProps[key] = 75;
              else if (key.includes('count') || key.includes('total')) defaultProps[key] = 100;
              else defaultProps[key] = 42;
            } else if (typeStr === 'array' || typeStr === '"array"' || typeStr === "'array'") {
              if (key === 'items') defaultProps[key] = ['Item 1', 'Item 2', 'Item 3'];
              else if (key === 'colors') defaultProps[key] = ['#3b82f6', '#8b5cf6', '#ec4899'];
              else defaultProps[key] = ['First', 'Second', 'Third'];
            } else if (typeStr === 'object' || typeStr === '"object"' || typeStr === "'object'") {
              defaultProps[key] = {};
            } else if (typeStr === 'boolean' || typeStr === '"boolean"' || typeStr === "'boolean'") {
              defaultProps[key] = true;
            }
          }
        }

        const id = file.name.replace(/\.tsx$/, '');

        templates.push({
          id,
          name: meta.name || id.replace(/^example-/, '').replace(/-/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()),
          description: meta.description || `${meta.type === 'video' ? 'Video' : 'Image'} template (${meta.size?.width}x${meta.size?.height})`,
          template: templateContent,
          props: defaultProps
        });
      } catch (err) {
        console.warn(`Failed to load template ${file.name}:`, err);
      }
    }

    return new Response(JSON.stringify({ templates }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error: any) {
    console.error('Failed to load templates:', error);
    return new Response(JSON.stringify({
      message: `Failed to load templates: ${error.message}`,
      templates: []
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
