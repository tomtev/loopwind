import path from 'path';

// Get current working directory (where user runs the command)
export const CWD = process.cwd();

// Default directory name (can be overridden in dsgn.json)
export const DEFAULT_DSGN_DIR_NAME = '_dsgn';

// Project-local directories (defaults - can be overridden via config)
export const DSGN_DIR = path.join(CWD, DEFAULT_DSGN_DIR_NAME);
export const TEMPLATES_DIR = path.join(DSGN_DIR, 'templates');
export const OUTPUT_DIR = path.join(DSGN_DIR, 'outputs');

// Default registry URL
export const DEFAULT_REGISTRY = 'https://dsgncli.com/r';
