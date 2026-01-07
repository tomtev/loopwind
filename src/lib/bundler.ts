/**
 * Template bundler for publishing to Loopwind Platform
 *
 * Creates a self-contained bundle that can be executed on the edge.
 */

import { build } from 'esbuild';
import { readFile } from 'fs/promises';
import { resolve, dirname } from 'path';

/**
 * Bundle a template file into a self-contained module
 * @param templatePath - Path to the template file (TSX)
 * @returns The bundled JavaScript as a Uint8Array
 */
export async function bundleTemplate(templatePath: string): Promise<Uint8Array> {
  const absolutePath = resolve(templatePath);

  // Bundle with esbuild
  const result = await build({
    entryPoints: [absolutePath],
    bundle: true,
    format: 'esm',
    write: false,
    jsx: 'automatic',
    jsxImportSource: 'react',
    target: 'esnext',
    platform: 'browser',
    minify: true,
    treeShaking: true,
    external: [
      'react', // Provided by runtime
      'react/jsx-runtime', // Provided by runtime
    ],
    // Define exports for the template
    footer: {
      js: `
// Export the default template component
export { default } from '${absolutePath}';
`,
    },
  });

  if (result.errors.length > 0) {
    const errorMessages = result.errors.map((e) => e.text).join('\n');
    throw new Error(`Bundle failed:\n${errorMessages}`);
  }

  const output = result.outputFiles?.[0];
  if (!output) {
    throw new Error('No output generated from bundle');
  }

  return output.contents;
}

/**
 * Bundle multiple templates into a single module
 * @param templates - Map of template names to file paths
 * @returns The bundled JavaScript as a Uint8Array
 */
export async function bundleTemplates(
  templates: Record<string, string>
): Promise<Uint8Array> {
  // Create a virtual entry point that exports all templates
  const imports = Object.entries(templates)
    .map(([name, path], i) => `import _t${i} from '${resolve(path)}';`)
    .join('\n');

  const exports = Object.entries(templates)
    .map(([name], i) => `  '${name}': _t${i},`)
    .join('\n');

  const entryContent = `
${imports}

export const templates = {
${exports}
};

export default templates;
`;

  // Write virtual entry point
  const { writeFile, unlink } = await import('fs/promises');
  const { tmpdir } = await import('os');
  const { join } = await import('path');

  const tmpFile = join(tmpdir(), `loopwind-bundle-entry-${Date.now()}.ts`);
  await writeFile(tmpFile, entryContent, 'utf-8');

  try {
    const result = await build({
      entryPoints: [tmpFile],
      bundle: true,
      format: 'esm',
      write: false,
      jsx: 'automatic',
      jsxImportSource: 'react',
      target: 'esnext',
      platform: 'browser',
      minify: true,
      treeShaking: true,
      external: ['react', 'react/jsx-runtime'],
    });

    if (result.errors.length > 0) {
      const errorMessages = result.errors.map((e) => e.text).join('\n');
      throw new Error(`Bundle failed:\n${errorMessages}`);
    }

    const output = result.outputFiles?.[0];
    if (!output) {
      throw new Error('No output generated from bundle');
    }

    return output.contents;
  } finally {
    await unlink(tmpFile).catch(() => {});
  }
}
