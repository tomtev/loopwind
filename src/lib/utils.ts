import fs from 'fs/promises';
import { accessSync } from 'fs';
import path from 'path';
import { TEMPLATES_DIR, OUTPUT_DIR, LOOPWIND_DIR } from './constants.js';
import { getResolvedPaths } from './config.js';

/**
 * Ensure the loopwind directory structure exists
 */
export async function ensureLoopwindDir(): Promise<void> {
  const paths = await getResolvedPaths();
  await fs.mkdir(paths.root, { recursive: true });
}

/**
 * Ensure the templates directory exists
 */
export async function ensureTemplatesDir(): Promise<void> {
  const paths = await getResolvedPaths();
  await fs.mkdir(paths.templates, { recursive: true });
}

/**
 * Ensure the output directory exists
 */
export async function ensureOutputDir(): Promise<void> {
  const paths = await getResolvedPaths();
  await fs.mkdir(paths.outputs, { recursive: true });
}

/**
 * Get all installed template names
 */
export async function getInstalledTemplates(): Promise<string[]> {
  try {
    await ensureTemplatesDir();
    const paths = await getResolvedPaths();
    const entries = await fs.readdir(paths.templates, { withFileTypes: true });
    return entries
      .filter(entry => entry.isDirectory())
      .map(entry => entry.name);
  } catch (error) {
    return [];
  }
}

/**
 * Check if a template is installed
 */
export async function isTemplateInstalled(name: string): Promise<boolean> {
  const paths = await getResolvedPaths();
  const templatePath = path.join(paths.templates, name);
  try {
    await fs.access(templatePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Get the path to a template's main file
 * Note: This is a sync function for backwards compatibility
 * It uses default paths - for custom paths, use getTemplatePathAsync
 */
export function getTemplatePath(name: string): string {
  const basePath = path.join(TEMPLATES_DIR, name);

  // Try template.tsx first (default templates use this naming)
  const templatePath = path.join(basePath, 'template.tsx');

  // Fallback to {name}.tsx for backwards compatibility
  const namedPath = path.join(basePath, `${name}.tsx`);

  // Check which one exists (synchronously for simplicity)
  try {
    accessSync(templatePath);
    return templatePath;
  } catch {
    return namedPath;
  }
}

/**
 * Get the path to a template's main file (async version that respects config)
 * Supports relative paths when relativeTo is provided:
 * - './child' resolves relative to relativeTo directory
 * - '../sibling' resolves relative to relativeTo parent directory
 * - 'template-name' uses default template resolution
 */
export async function getTemplatePathAsync(name: string, relativeTo?: string): Promise<string> {
  const paths = await getResolvedPaths();

  // Check if this is an absolute path (e.g., from SDK temp dir)
  if (path.isAbsolute(name)) {
    // Try template.tsx first
    const templatePath = path.join(name, 'template.tsx');
    try {
      await fs.access(templatePath);
      return templatePath;
    } catch {
      // Fallback to {basename}.tsx
      const baseName = path.basename(name);
      return path.join(name, `${baseName}.tsx`);
    }
  }

  // Check if this is a relative path
  const isRelativePath = name.startsWith('./') || name.startsWith('../');

  if (isRelativePath && relativeTo) {
    // Resolve relative to the provided template directory
    const resolvedPath = path.resolve(path.dirname(relativeTo), name);

    // Try template.tsx first
    const templatePath = path.join(resolvedPath, 'template.tsx');

    // Fallback to checking if the path itself is a .tsx file
    const directPath = resolvedPath.endsWith('.tsx') ? resolvedPath : null;

    // Fallback to {name}.tsx using the last segment of the path
    const baseName = path.basename(resolvedPath);
    const namedPath = path.join(resolvedPath, `${baseName}.tsx`);

    // Check which one exists
    try {
      await fs.access(templatePath);
      return templatePath;
    } catch {
      if (directPath) {
        try {
          await fs.access(directPath);
          return directPath;
        } catch {
          // Continue to namedPath
        }
      }
      return namedPath;
    }
  }

  // Default behavior: resolve from templates directory
  const basePath = path.join(paths.templates, name);

  // Try template.tsx first (default templates use this naming)
  const templatePath = path.join(basePath, 'template.tsx');

  // Fallback to {name}.tsx for backwards compatibility
  const namedPath = path.join(basePath, `${name}.tsx`);

  // Check which one exists
  try {
    await fs.access(templatePath);
    return templatePath;
  } catch {
    return namedPath;
  }
}

/**
 * Load template metadata from exported meta in template file
 * Supports relative paths when relativeTo is provided
 */
export async function loadTemplateMeta(name: string, relativeTo?: string): Promise<any> {
  // Import loadTemplate dynamically to avoid circular dependency
  const { loadTemplate } = await import('./renderer.js');

  const { module } = await loadTemplate(name, relativeTo);

  if (!module.meta) {
    throw new Error(`Template "${name}" does not export a 'meta' object. Add 'export const meta = { ... }' to your template.`);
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
