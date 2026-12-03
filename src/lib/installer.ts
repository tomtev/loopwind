import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { CWD } from './constants.js';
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
  | { type: 'local'; path: string } {

  // Direct URL (http:// or https://)
  if (templateSource.startsWith('http://') || templateSource.startsWith('https://')) {
    return { type: 'url', url: templateSource };
  }

  // Local path (starts with ./ or ../ or /)
  if (templateSource.startsWith('./') || templateSource.startsWith('../') || templateSource.startsWith('/')) {
    return { type: 'local', path: templateSource };
  }

  // Registry name (default)
  return { type: 'registry', name: templateSource };
}

const TEXT_EXTENSIONS = new Set(['.tsx', '.ts', '.jsx', '.js', '.mjs', '.json', '.md', '.txt', '.css', '.svg', '.html', '.csv']);
/** Files sent as text; everything else (images, fonts, video) is sent as base64 */
function isTextFile(name: string): boolean {
  return TEXT_EXTENSIONS.has(path.extname(name).toLowerCase());
}

/**
 * Fetch a template from the registry
 */
export async function fetchFromRegistry(
  templateName: string,
  registryUrl: string
): Promise<RegistryTemplate> {
  const url = `${registryUrl.replace(/\/$/, '')}/${templateName}.json`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Failed to fetch template from registry: ${response.statusText}\n\nInstall from a URL: loopwind add https://example.com/template.json\nOr from local: loopwind add ./my-template`);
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

    // Every file in the folder, subfolders included: images go along as base64
    const files: RegistryTemplate['files'] = [];
    const walk = async (dir: string, rel: string) => {
      for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
        if (entry.name.startsWith('.')) continue;
        const full = path.join(dir, entry.name);
        const relPath = rel ? `${rel}/${entry.name}` : entry.name;
        if (entry.isDirectory()) await walk(full, relPath);
        else if (entry.isFile()) {
          const data = await fs.readFile(full);
          files.push(isTextFile(entry.name)
            ? { path: relPath, content: data.toString('utf-8') }
            : { path: relPath, content: data.toString('base64'), encoding: 'base64' });
        }
      }
    };
    await walk(absolutePath, '');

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

    case 'local':
      return loadFromLocal(source.path);

    default:
      throw new Error('Unknown template source type');
  }
}

/**
 * Install a template to the current project
 * Installs to <loopwind>/templates/{name}/
 */
export async function installTemplate(
  templateData: RegistryTemplate
): Promise<void> {
  const paths = await getResolvedPaths();
  const templateDir = path.join(paths.templates, templateData.name);

  // Create template directory (and loopwind/templates/ if needed)
  await fs.mkdir(templateDir, { recursive: true });

  // Write all files, refusing any path that would land outside the template folder
  for (const file of templateData.files) {
    const filePath = path.resolve(templateDir, file.path);
    if (!filePath.startsWith(path.resolve(templateDir) + path.sep)) {
      throw new Error(`Template file path is outside the template folder: ${file.path}`);
    }
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    if (file.encoding === 'base64') await fs.writeFile(filePath, Buffer.from(file.content, 'base64'));
    else await fs.writeFile(filePath, file.content, 'utf-8');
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
 * Installs to <loopwind>/templates/{name}/
 */
export async function installDefaultTemplate(templateName: 'image' | 'video'): Promise<void> {
  // Path to bundled default template (in dist/default-templates/)
  const defaultTemplatePath = path.join(__dirname, '..', 'default-templates', `${templateName}-template`);

  // Destination path: <loopwind>/templates/{name}/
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
