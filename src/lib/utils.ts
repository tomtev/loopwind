import fs from 'fs/promises';
import { accessSync } from 'fs';
import path from 'path';
import { TEMPLATES_DIR, OUTPUT_DIR, LOOPWIND_DIR, CWD } from './constants.js';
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
 * Includes both folder-based and single-file templates
 */
export async function getInstalledTemplates(): Promise<string[]> {
  try {
    await ensureTemplatesDir();
    const paths = await getResolvedPaths();
    const entries = await fs.readdir(paths.templates, { withFileTypes: true });

    const templates: string[] = [];

    for (const entry of entries) {
      if (entry.isDirectory()) {
        // Folder-based template
        templates.push(entry.name);
      } else if (entry.isFile() && entry.name.endsWith('.tsx')) {
        // Single-file template
        templates.push(entry.name.replace('.tsx', ''));
      }
    }

    return templates;
  } catch (error) {
    return [];
  }
}

/**
 * Check if a template is installed
 * Checks for both folder-based and single-file templates
 * Also supports direct file paths (e.g., template.tsx or custom/template.tsx)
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

  const paths = await getResolvedPaths();

  // Check for folder-based template
  const folderPath = path.join(paths.templates, name);
  try {
    await fs.access(folderPath);
    return true;
  } catch {
    // Check for single-file template
    const singleFilePath = path.join(paths.templates, `${name}.tsx`);
    try {
      await fs.access(singleFilePath);
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * Get the path to a template's main file
 * Note: This is a sync function for backwards compatibility
 * It uses default paths - for custom paths, use getTemplatePathAsync
 *
 * Resolution order:
 * 1. templates/{name}/template.tsx (folder with template.tsx)
 * 2. templates/{name}.tsx (single file)
 * 3. templates/{name}/{name}.tsx (folder with named file - legacy)
 */
export function getTemplatePath(name: string): string {
  const basePath = path.join(TEMPLATES_DIR, name);

  // Try template.tsx in folder first
  const templatePath = path.join(basePath, 'template.tsx');
  try {
    accessSync(templatePath);
    return templatePath;
  } catch {
    // Try single file {name}.tsx
    const singleFilePath = path.join(TEMPLATES_DIR, `${name}.tsx`);
    try {
      accessSync(singleFilePath);
      return singleFilePath;
    } catch {
      // Fallback to {name}/{name}.tsx for legacy
      return path.join(basePath, `${name}.tsx`);
    }
  }
}

/**
 * Get the path to a template's main file (async version that respects config)
 * Supports relative paths when relativeTo is provided:
 * - './child' resolves relative to relativeTo directory
 * - '../sibling' resolves relative to relativeTo parent directory
 * - 'template-name' uses default template resolution
 * Also supports direct file paths:
 * - 'template.tsx' resolves relative to CWD
 * - 'custom/template.tsx' resolves relative to CWD
 */
export async function getTemplatePathAsync(name: string, relativeTo?: string): Promise<string> {
  const paths = await getResolvedPaths();

  // Check if this is an absolute path (e.g., from SDK temp dir)
  if (path.isAbsolute(name)) {
    // If the path itself is a .tsx file, use it directly
    if (name.endsWith('.tsx')) {
      return name;
    }
    // Try template.tsx in folder first
    const templatePath = path.join(name, 'template.tsx');
    try {
      await fs.access(templatePath);
      return templatePath;
    } catch {
      // Try single file (parent dir + {basename}.tsx)
      const baseName = path.basename(name);
      const parentDir = path.dirname(name);
      const singleFilePath = path.join(parentDir, `${baseName}.tsx`);
      try {
        await fs.access(singleFilePath);
        return singleFilePath;
      } catch {
        // Fallback to {name}/{basename}.tsx for legacy
        return path.join(name, `${baseName}.tsx`);
      }
    }
  }

  // Check if this is a direct file path (ends with .tsx but not starting with ./ or ../)
  // This handles cases like "template.tsx" or "custom/template.tsx"
  if (name.endsWith('.tsx') && !name.startsWith('./') && !name.startsWith('../')) {
    const resolvedPath = path.resolve(CWD, name);
    try {
      await fs.access(resolvedPath);
      return resolvedPath;
    } catch {
      // Fall through to other resolution methods if file doesn't exist
    }
  }

  // Check if this is a relative path
  const isRelativePath = name.startsWith('./') || name.startsWith('../');

  if (isRelativePath && relativeTo) {
    // Resolve relative to the provided template directory
    const resolvedPath = path.resolve(path.dirname(relativeTo), name);

    // If the path itself is a .tsx file, use it directly
    if (resolvedPath.endsWith('.tsx')) {
      return resolvedPath;
    }

    // Try template.tsx in folder first
    const templatePath = path.join(resolvedPath, 'template.tsx');
    try {
      await fs.access(templatePath);
      return templatePath;
    } catch {
      // Try single file (parent dir + {basename}.tsx)
      const baseName = path.basename(resolvedPath);
      const parentDir = path.dirname(resolvedPath);
      const singleFilePath = path.join(parentDir, `${baseName}.tsx`);
      try {
        await fs.access(singleFilePath);
        return singleFilePath;
      } catch {
        // Fallback to {name}/{basename}.tsx for legacy
        return path.join(resolvedPath, `${baseName}.tsx`);
      }
    }
  }

  // Default behavior: resolve from templates directory
  const basePath = path.join(paths.templates, name);

  // Try template.tsx in folder first
  const templatePath = path.join(basePath, 'template.tsx');
  try {
    await fs.access(templatePath);
    return templatePath;
  } catch {
    // Try single file {name}.tsx
    const singleFilePath = path.join(paths.templates, `${name}.tsx`);
    try {
      await fs.access(singleFilePath);
      return singleFilePath;
    } catch {
      // Fallback to {name}/{name}.tsx for legacy
      return path.join(basePath, `${name}.tsx`);
    }
  }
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
