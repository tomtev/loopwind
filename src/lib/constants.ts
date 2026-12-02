import path from 'path';
import { existsSync, readdirSync } from 'fs';

// Check if we're in a browser environment
// Note: process may be defined but process.cwd may not be a function in browser
const isBrowser = typeof window !== 'undefined' && (typeof process === 'undefined' || typeof process.cwd !== 'function');

// Get current working directory (where user runs the command)
// In browser, use empty string as CWD is not applicable
export const CWD = isBrowser ? '' : process.cwd();

// Config file that marks a loopwind templates directory
export const CONFIG_FILE_NAME = 'loopwind.json';

// Default loopwind directory for new projects
export const DEFAULT_LOOPWIND_DIR_NAME = 'loopwind';

// Subdirectories inside the loopwind directory
export const TEMPLATES_DIR_NAME = 'templates';
export const OUTPUT_DIR_NAME = 'out';

// Env var to override the loopwind directory (also set by the global --dir flag)
export const LOOPWIND_DIR_ENV = 'LOOPWIND_DIR';

// Skip these when scanning for a custom-named loopwind directory
const SCAN_SKIP = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.astro']);

/**
 * Find the project's loopwind directory (absolute path).
 *
 * Layout:
 *   <dir>/loopwind.json
 *   <dir>/templates/<name>/template.tsx
 *   <dir>/out/            (default render output)
 *
 * Resolution order:
 * 1. LOOPWIND_DIR env var / --dir flag
 * 2. ./loopwind (default)
 * 3. Any top-level directory containing loopwind.json (custom name)
 * 4. Fall back to ./loopwind (not yet created)
 */
export function getLoopwindDir(): string {
  if (isBrowser) return '';

  const override = process.env[LOOPWIND_DIR_ENV];
  if (override) {
    return path.resolve(CWD, override);
  }

  const defaultDir = path.join(CWD, DEFAULT_LOOPWIND_DIR_NAME);
  if (existsSync(defaultDir)) return defaultDir;

  try {
    for (const entry of readdirSync(CWD, { withFileTypes: true })) {
      if (!entry.isDirectory() || SCAN_SKIP.has(entry.name)) continue;
      const dir = path.join(CWD, entry.name);
      if (existsSync(path.join(dir, CONFIG_FILE_NAME))) return dir;
    }
  } catch {
    // CWD unreadable — fall through to default
  }

  return defaultDir;
}

/** Directory holding templates: <loopwind dir>/templates */
export function getTemplatesDir(): string {
  return path.join(getLoopwindDir(), TEMPLATES_DIR_NAME);
}

/** Default render output directory: <loopwind dir>/out */
export function getOutputDir(): string {
  return path.join(getLoopwindDir(), OUTPUT_DIR_NAME);
}

// Default registry URL
export const DEFAULT_REGISTRY = 'https://loopwind.dev/r';
