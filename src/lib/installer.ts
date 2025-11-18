import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { TEMPLATES_DIR, CWD } from './constants.js';
import { ensureTemplatesDir, isTemplateInstalled } from './utils.js';
import type { RegistryTemplate } from '../types/template.js';
import { getResolvedPaths } from './config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Detect the source type of a template
 */
export function detectTemplateSource(templateSource: string):
  | { type: 'registry'; name: string }
  | { type: 'url'; url: string }
  | { type: 'github'; repo: string; path?: string }
  | { type: 'local'; path: string } {

  // Direct URL (http:// or https://)
  if (templateSource.startsWith('http://') || templateSource.startsWith('https://')) {
    return { type: 'url', url: templateSource };
  }

  // GitHub shorthand (github:username/repo or github:username/repo/path)
  if (templateSource.startsWith('github:')) {
    const withoutPrefix = templateSource.slice(7); // Remove 'github:'
    const [repo, ...pathParts] = withoutPrefix.split('/');
    return {
      type: 'github',
      repo: withoutPrefix.includes('/') ? withoutPrefix.split('/').slice(0, 2).join('/') : withoutPrefix,
      path: pathParts.length > 0 ? pathParts.join('/') : undefined,
    };
  }

  // Local path (starts with ./ or ../ or /)
  if (templateSource.startsWith('./') || templateSource.startsWith('../') || templateSource.startsWith('/')) {
    return { type: 'local', path: templateSource };
  }

  // Registry name (default)
  return { type: 'registry', name: templateSource };
}

/**
 * Fetch a template from the registry
 */
export async function fetchFromRegistry(
  templateName: string,
  registryUrl: string
): Promise<RegistryTemplate> {
  const url = `${registryUrl}/${templateName}`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Failed to fetch template from registry: ${response.statusText}\n\nInstall from GitHub: loopwind add github:username/repo/template\nOr from a URL: loopwind add https://example.com/template.json\nOr from local: loopwind add ./my-template`);
  }

  return await response.json() as RegistryTemplate;
}

/**
 * Fetch a template from a direct URL
 */
export async function fetchFromURL(url: string): Promise<RegistryTemplate> {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Failed to fetch template from URL: ${response.statusText}`);
  }

  return await response.json() as RegistryTemplate;
}

/**
 * Fetch a template from GitHub
 */
export async function fetchFromGitHub(
  repo: string,
  templatePath?: string
): Promise<RegistryTemplate> {
  // Convert github:username/repo/templates/banner-hero
  // to https://raw.githubusercontent.com/username/repo/main/templates/banner-hero.json

  const basePath = templatePath || '';
  const jsonUrl = `https://raw.githubusercontent.com/${repo}/main/${basePath}/template.json`;

  try {
    const response = await fetch(jsonUrl);

    if (!response.ok) {
      throw new Error(`Failed to fetch from GitHub: ${response.statusText}`);
    }

    const templateData = await response.json() as RegistryTemplate;

    // Fetch actual files from GitHub
    const files = await Promise.all(
      templateData.files.map(async (file) => {
        const fileUrl = `https://raw.githubusercontent.com/${repo}/main/${basePath}/${file.path}`;
        const fileResponse = await fetch(fileUrl);

        if (!fileResponse.ok) {
          throw new Error(`Failed to fetch ${file.path}: ${fileResponse.statusText}`);
        }

        return {
          path: file.path,
          content: await fileResponse.text(),
        };
      })
    );

    return {
      ...templateData,
      files,
    };
  } catch (error) {
    throw new Error(`Failed to fetch template from GitHub: ${(error as Error).message}`);
  }
}

/**
 * Load a template from local filesystem
 */
export async function loadFromLocal(localPath: string): Promise<RegistryTemplate> {
  // Resolve relative paths
  const absolutePath = path.isAbsolute(localPath)
    ? localPath
    : path.join(CWD, localPath);

  try {
    // Check if path exists
    await fs.access(absolutePath);

    // Find template file and extract meta
    let templatePath: string;
    let meta: any = {};

    // Try template.tsx first
    try {
      templatePath = path.join(absolutePath, 'template.tsx');
      await fs.access(templatePath);
    } catch {
      // Try {dirname}.tsx
      const dirName = path.basename(absolutePath);
      templatePath = path.join(absolutePath, `${dirName}.tsx`);
    }

    // Read template and extract meta using regex
    const templateContent = await fs.readFile(templatePath, 'utf-8');
    const metaMatch = templateContent.match(/export\s+const\s+meta\s*=\s*(\{[\s\S]*?\});/);
    if (metaMatch) {
      try {
        // Use Function to safely evaluate the object literal
        meta = new Function(`return ${metaMatch[1]}`)();
      } catch {
        // If parsing fails, use defaults
        meta = { name: path.basename(absolutePath) };
      }
    } else {
      meta = { name: path.basename(absolutePath) };
    }

    // Read all files in the directory
    const entries = await fs.readdir(absolutePath, { withFileTypes: true });
    const files: Array<{ path: string; content: string }> = [];

    for (const entry of entries) {
      if (entry.isFile() && !entry.name.startsWith('.')) {
        const filePath = path.join(absolutePath, entry.name);
        const content = await fs.readFile(filePath, 'utf-8');
        files.push({
          path: entry.name,
          content,
        });
      }
    }

    return {
      name: meta.name || path.basename(absolutePath),
      version: meta.version || '1.0.0',
      description: meta.description || '',
      files,
    };
  } catch (error) {
    throw new Error(`Failed to load template from local path: ${(error as Error).message}`);
  }
}

/**
 * Fetch a template from any source
 */
export async function fetchTemplate(
  templateSource: string,
  registryUrl: string
): Promise<RegistryTemplate> {
  const source = detectTemplateSource(templateSource);

  switch (source.type) {
    case 'registry':
      return fetchFromRegistry(source.name, registryUrl);

    case 'url':
      return fetchFromURL(source.url);

    case 'github':
      return fetchFromGitHub(source.repo, source.path);

    case 'local':
      return loadFromLocal(source.path);

    default:
      throw new Error('Unknown template source type');
  }
}

/**
 * Install a template to the current project
 */
export async function installTemplate(
  templateData: RegistryTemplate
): Promise<void> {
  await ensureTemplatesDir();

  const paths = await getResolvedPaths();
  const templateDir = path.join(paths.templates, templateData.name);

  // Create template directory
  await fs.mkdir(templateDir, { recursive: true });

  // Write all files
  for (const file of templateData.files) {
    const filePath = path.join(templateDir, file.path);
    await fs.writeFile(filePath, file.content, 'utf-8');
  }
}

/**
 * Check if template exists in registry
 */
export async function templateExistsInRegistry(
  templateName: string,
  registryUrl: string
): Promise<boolean> {
  try {
    await fetchTemplate(templateName, registryUrl);
    return true;
  } catch {
    return false;
  }
}

/**
 * Install a default template bundled with the CLI
 */
export async function installDefaultTemplate(templateName: 'image' | 'video'): Promise<void> {
  await ensureTemplatesDir();

  // Path to bundled default template (in dist/default-templates/)
  const defaultTemplatePath = path.join(__dirname, '..', 'default-templates', templateName);

  // Destination path
  const paths = await getResolvedPaths();
  const templateDir = path.join(paths.templates, templateName);

  try {
    // Create template directory
    await fs.mkdir(templateDir, { recursive: true });

    // Copy only source files (exclude TypeScript compilation artifacts)
    const files = await fs.readdir(defaultTemplatePath);

    // Filter out compiled files - only copy source files
    const sourceFiles = files.filter(file => {
      // Exclude TypeScript compilation outputs
      return !file.endsWith('.js') &&
             !file.endsWith('.js.map') &&
             !file.endsWith('.d.ts') &&
             !file.endsWith('.d.ts.map');
    });

    for (const file of sourceFiles) {
      const sourcePath = path.join(defaultTemplatePath, file);
      const destPath = path.join(templateDir, file);
      const content = await fs.readFile(sourcePath, 'utf-8');
      await fs.writeFile(destPath, content, 'utf-8');
    }
  } catch (error) {
    throw new Error(`Failed to install default template: ${(error as Error).message}`);
  }
}
