import fs from 'fs/promises';
import { accessSync } from 'fs';
import path from 'path';
import { CWD, getTemplatesDir } from './constants.js';
import { getResolvedPaths } from './config.js';

/**
 * Ensure the loopwind directory exists
 */
export async function ensureLoopwindDir(): Promise<void> {
  const paths = await getResolvedPaths();
  await fs.mkdir(paths.templates, { recursive: true });
}

/**
 * Get all installed template names from the templates dir
 * Templates are stored as <loopwind>/templates/{name}/template.tsx
 */
export async function getInstalledTemplates(): Promise<string[]> {
  try {
    const paths = await getResolvedPaths();
    const entries = await fs.readdir(paths.templates, { withFileTypes: true });

    const templates: string[] = [];

    for (const entry of entries) {
      // Skip config files and non-directories
      if (!entry.isDirectory()) continue;

      // Check if this directory contains a template.tsx file
      const templatePath = path.join(paths.templates, entry.name, 'template.tsx');
      try {
        await fs.access(templatePath);
        templates.push(entry.name);
      } catch {
        // Not a template directory, skip
      }
    }

    return templates;
  } catch (error) {
    return [];
  }
}

/**
 * Check if a template exists
 * Supports:
 * - Direct file paths: template.tsx, ./path/to/template.tsx
 * - Template names: looks in <loopwind>/templates/{name}/template.tsx
 */
export async function isTemplateInstalled(name: string): Promise<boolean> {
  // Check if this is a direct file path (contains .tsx)
  if (name.endsWith('.tsx')) {
    const resolvedPath = path.isAbsolute(name) ? name : path.resolve(CWD, name);
    try {
      await fs.access(resolvedPath);
      return true;
    } catch {
      return false;
    }
  }

  // Check for template in <loopwind>/templates/{name}/template.tsx
  // Resolve the same way render does (supports "<loopwind>/templates/name" too)
  const templatePath = await getTemplatePathAsync(name);
  try {
    await fs.access(templatePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Get the path to a template's main file (sync version)
 * Looks in <loopwind>/templates/{name}/template.tsx
 */
export function getTemplatePath(name: string): string {
  return path.join(getTemplatesDir(), name, 'template.tsx');
}

/**
 * Get the path to a template's main file (async version that respects config)
 * Supports:
 * - Direct file paths: template.tsx, ./path/to/template.tsx
 * - Relative paths with relativeTo: ./child, ../sibling
 * - Template names: resolves to <loopwind>/templates/{name}/template.tsx
 */
export async function getTemplatePathAsync(name: string, relativeTo?: string): Promise<string> {
  const paths = await getResolvedPaths();

  // Check if this is an absolute path
  if (path.isAbsolute(name)) {
    if (name.endsWith('.tsx')) {
      return name;
    }
    return path.join(name, 'template.tsx');
  }

  // Check if this is a direct file path (ends with .tsx)
  if (name.endsWith('.tsx')) {
    // Handle relative paths like ./template.tsx or ../other/template.tsx
    if (name.startsWith('./') || name.startsWith('../')) {
      if (relativeTo) {
        return path.resolve(path.dirname(relativeTo), name);
      }
    }
    // Resolve relative to CWD
    return path.resolve(CWD, name);
  }

  // Check if this is a relative directory path (starts with ./ or ../)
  if ((name.startsWith('./') || name.startsWith('../')) && relativeTo) {
    const resolvedPath = path.resolve(path.dirname(relativeTo), name);
    return path.join(resolvedPath, 'template.tsx');
  }

  // Check if the name is already a path into the loopwind dir,
  // e.g. "loopwind/templates/foo" or "loopwind/foo"
  const rootRel = path.relative(CWD, paths.root);
  if (rootRel && name.startsWith(`${rootRel}/`)) {
    const rest = name.slice(rootRel.length + 1).replace(/\/template\.tsx$/, '');
    const restInTemplates = rest.startsWith('templates/') ? rest.slice('templates/'.length) : rest;
    return path.join(paths.templates, restInTemplates, 'template.tsx');
  }

  // Default: resolve from <loopwind>/templates/{name}/template.tsx
  return path.join(paths.templates, name, 'template.tsx');
}

/**
 * Load template metadata from exported meta in template file
 * Supports relative paths when relativeTo is provided
 */
// Reserved prop names that cannot be used by templates
const RESERVED_PROPS = [
  'tw',        // Tailwind class converter
  'qr',        // QR code generator
  'image',     // Image loader
  'template',  // Template embedder
  'path',      // Path following helpers
  'textPath',  // Text on path helpers
  'count',     // Smooth number counter
  'counter',   // Smooth number counter (manual value)
  'video',     // Video embedder
  'pointer',   // Animated pointer
  'split',     // Text splitter
  'config',    // User configuration
  'frame',     // Video frame number
  'progress',  // Video progress (0-1)
];

export async function loadTemplateMeta(name: string, relativeTo?: string): Promise<any> {
  // Import loadTemplate dynamically to avoid circular dependency
  const { loadTemplate } = await import('./renderer.js');

  const { module } = await loadTemplate(name, relativeTo);

  if (!module.meta) {
    throw new Error(`Template "${name}" does not export a 'meta' object. Add 'export const meta = { ... }' to your template.`);
  }

  // Validate that props don't use reserved names
  if (module.meta.props) {
    const userPropNames = Object.keys(module.meta.props);
    const conflicts = userPropNames.filter(name => RESERVED_PROPS.includes(name));

    if (conflicts.length > 0) {
      const suggestions = conflicts.map(name => {
        // Suggest alternative names
        if (name === 'image') return `"${name}" → "imageUrl" or "imageSrc"`;
        if (name === 'config') return `"${name}" → "settings" or "options"`;
        if (name === 'template') return `"${name}" → "templateName" or "layout"`;
        return `"${name}"`;
      }).join(', ');

      throw new Error(
        `Template "${name}" uses reserved prop names: ${conflicts.join(', ')}\n\n` +
        `These names are reserved for loopwind helpers and cannot be used as props.\n` +
        `Try renaming: ${suggestions}\n\n` +
        `Reserved names: ${RESERVED_PROPS.join(', ')}`
      );
    }
  }

  return module.meta;
}

/**
 * Parse props from JSON file or string
 */
export async function parseProps(propsInput?: string): Promise<Record<string, any>> {
  if (!propsInput) return {};

  try {
    // Check if it's a file path
    if (propsInput.endsWith('.json')) {
      try {
        const content = await fs.readFile(propsInput, 'utf-8');
        return JSON.parse(content);
      } catch (fileError) {
        const err = fileError as Error & { code?: string };
        if (err.code === 'ENOENT') {
          throw new Error(
            `Props file not found: ${propsInput}\n\n` +
            `Make sure the file exists and the path is correct.`
          );
        }
        throw fileError;
      }
    }

    // Otherwise, treat as JSON string
    return JSON.parse(propsInput);
  } catch (error) {
    // If the error was already thrown with a helpful message, re-throw it
    const err = error as Error;
    if (err.message.includes('Props file not found')) {
      throw error;
    }

    // Check if the input looks like unquoted JSON (contains { or [ but failed to parse)
    if ((propsInput.includes('{') || propsInput.includes('[')) && !propsInput.startsWith('{') && !propsInput.startsWith('[')) {
      throw new Error(
        `Failed to parse props. It looks like you forgot to quote the JSON string.\n\n` +
        `Try this instead:\n` +
        `  loopwind render <template> '${propsInput}'\n\n` +
        `Note: JSON must be wrapped in quotes when used in the shell.`
      );
    }

    // If it's a JSON parsing error, provide a clearer message
    if (err.message.includes('JSON')) {
      throw new Error(
        `Failed to parse JSON props: ${err.message}\n\n` +
        `Make sure your JSON is valid and properly quoted:\n` +
        `  ✓ Correct: loopwind render <template> '{"title":"value"}'\n` +
        `  ✓ Correct: loopwind render <template> props.json\n` +
        `  ✗ Wrong:   loopwind render <template> {"title":"value"} (missing quotes)`
      );
    }

    // Re-throw other errors
    throw error;
  }
}
