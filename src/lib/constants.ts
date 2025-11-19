import path from 'path';

// Check if we're in a browser environment
// Note: process may be defined but process.cwd may not be a function in browser
const isBrowser = typeof window !== 'undefined' && (typeof process === 'undefined' || typeof process.cwd !== 'function');

// Get current working directory (where user runs the command)
// In browser, use empty string as CWD is not applicable
export const CWD = isBrowser ? '' : process.cwd();

// Default directory name (can be overridden in loopwind.json)
export const DEFAULT_LOOPWIND_DIR_NAME = '_loopwind';

// Project-local directories (defaults - can be overridden via config)
// In browser, these paths won't be used
export const LOOPWIND_DIR = isBrowser ? '' : path.join(CWD, DEFAULT_LOOPWIND_DIR_NAME);
export const TEMPLATES_DIR = isBrowser ? '' : path.join(LOOPWIND_DIR, 'templates');
export const OUTPUT_DIR = isBrowser ? '' : path.join(LOOPWIND_DIR, 'outputs');

// Default registry URL
export const DEFAULT_REGISTRY = 'https://loopwind.dev/r';
