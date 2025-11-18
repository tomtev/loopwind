import path from 'path';

// Get current working directory (where user runs the command)
export const CWD = process.cwd();

// Default directory name (can be overridden in loopwind.json)
export const DEFAULT_LOOPWIND_DIR_NAME = '_loopwind';

// Project-local directories (defaults - can be overridden via config)
export const LOOPWIND_DIR = path.join(CWD, DEFAULT_LOOPWIND_DIR_NAME);
export const TEMPLATES_DIR = path.join(LOOPWIND_DIR, 'templates');
export const OUTPUT_DIR = path.join(LOOPWIND_DIR, 'outputs');

// Default registry URL
export const DEFAULT_REGISTRY = 'https://loopwind.dev/r';
