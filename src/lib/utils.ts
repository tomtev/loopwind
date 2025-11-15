import fs from 'fs/promises';
import path from 'path';
import { TEMPLATES_DIR, OUTPUT_DIR, DSGN_DIR } from './constants.js';

/**
 * Ensure the dsgn directory structure exists
 */
export async function ensureDsgnDir(): Promise<void> {
  await fs.mkdir(DSGN_DIR, { recursive: true });
}

/**
 * Ensure the templates directory exists
 */
export async function ensureTemplatesDir(): Promise<void> {
  await fs.mkdir(TEMPLATES_DIR, { recursive: true });
}

/**
 * Ensure the output directory exists
 */
export async function ensureOutputDir(): Promise<void> {
  await fs.mkdir(OUTPUT_DIR, { recursive: true });
}

/**
 * Get all installed template names
 */
export async function getInstalledTemplates(): Promise<string[]> {
  try {
    await ensureTemplatesDir();
    const entries = await fs.readdir(TEMPLATES_DIR, { withFileTypes: true });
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
  const templatePath = path.join(TEMPLATES_DIR, name);
  try {
    await fs.access(templatePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Get the path to a template's main file
 */
export function getTemplatePath(name: string): string {
  // Try common file names
  const basePath = path.join(TEMPLATES_DIR, name);
  return path.join(basePath, `${name}.tsx`);
}

/**
 * Load template metadata from meta.json
 */
export async function loadTemplateMeta(name: string): Promise<any> {
  const metaPath = path.join(TEMPLATES_DIR, name, 'meta.json');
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
