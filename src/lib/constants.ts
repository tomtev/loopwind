import path from 'path';

// Get current working directory (where user runs the command)
export const CWD = process.cwd();

// Project-local directories
export const DSGN_DIR = path.join(CWD, 'dsgn');
export const TEMPLATES_DIR = path.join(DSGN_DIR, 'templates');
export const OUTPUT_DIR = path.join(DSGN_DIR, 'outputs');

// Default registry URL
export const DEFAULT_REGISTRY = 'https://dsgncli.com/r';
