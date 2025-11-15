import fs from 'fs/promises';
import { accessSync } from 'fs';
import path from 'path';
import { TEMPLATES_DIR, OUTPUT_DIR, DSGN_DIR } from './constants.js';
import { getResolvedPaths } from './config.js';

/**
 * Ensure the dsgn directory structure exists
 */
export async function ensureDsgnDir(): Promise<void> {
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
 */
export async function getTemplatePathAsync(name: string): Promise<string> {
  const paths = await getResolvedPaths();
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
 * Load template metadata from meta.json
 */
export async function loadTemplateMeta(name: string): Promise<any> {
  const paths = await getResolvedPaths();
  const metaPath = path.join(paths.templates, name, 'meta.json');
  const content = await fs.readFile(metaPath, 'utf-8');
  return JSON.parse(content);
}

/**
 * Parse props from JSON file or string
 */
export async function parseProps(propsInput?: string): Promise<Record<string, any>> {
  if (!propsInput) return {};

  // Check if it's a file path
  if (propsInput.endsWith('.json')) {
    const content = await fs.readFile(propsInput, 'utf-8');
    return JSON.parse(content);
  }

  // Otherwise, treat as JSON string
  return JSON.parse(propsInput);
}
