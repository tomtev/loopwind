import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { CWD, LOOPWIND_DIR, DEFAULT_LOOPWIND_DIR_NAME } from './constants.js';
import type { DesignConfig } from '../types/config.js';
import { DEFAULT_CONFIG } from '../types/config.js';

const CONFIG_FILE = 'loopwind.json';

/**
 * Get the config file path (inside _loopwind directory)
 */
function getConfigPath(): string {
  return path.join(CWD, DEFAULT_LOOPWIND_DIR_NAME, CONFIG_FILE);
}

/**
 * Resolved paths for loopwind directories
 */
export interface ResolvedPaths {
  root: string;
  templates: string;
  outputs: string;
}

/**
 * Get resolved paths from config or use defaults
 */
export async function getResolvedPaths(config?: DesignConfig): Promise<ResolvedPaths> {
  // If no config provided, try to load it
  if (!config) {
    config = await loadConfig();
  }

  const rootDir = config.paths?.root || DEFAULT_LOOPWIND_DIR_NAME;
  const resolvedRoot = path.isAbsolute(rootDir) ? rootDir : path.join(CWD, rootDir);

  return {
    root: resolvedRoot,
    templates: config.paths?.templates
      ? (path.isAbsolute(config.paths.templates) ? config.paths.templates : path.join(CWD, config.paths.templates))
      : path.join(resolvedRoot, 'templates'),
    outputs: config.paths?.outputs
      ? (path.isAbsolute(config.paths.outputs) ? config.paths.outputs : path.join(CWD, config.paths.outputs))
      : path.join(resolvedRoot, 'outputs'),
  };
}

// Get version from package.json
async function getVersion(): Promise<string> {
  try {
    // Read package.json from the loopwind package installation
    const packagePath = new URL('../../package.json', import.meta.url).pathname;
    const content = await fs.readFile(packagePath, 'utf-8');
    const pkg = JSON.parse(content);
    return pkg.version || '0.0.0';
  } catch {
    return '0.0.0';
  }
}

/**
 * Load loopwind.json config from the current project
 */
export async function loadConfig(): Promise<DesignConfig> {
  const configPath = getConfigPath();

  try {
    const content = await fs.readFile(configPath, 'utf-8');
    const userConfig = JSON.parse(content);

    // Merge with defaults
    return mergeConfig(DEFAULT_CONFIG, userConfig);
  } catch (error) {
    // If no config file, return defaults
    return DEFAULT_CONFIG;
  }
}

/**
 * Deep merge two config objects
 */
function mergeConfig(base: DesignConfig, override: Partial<DesignConfig>): DesignConfig {
  return {
    colors: { ...base.colors, ...override.colors },
    fonts: { ...base.fonts, ...override.fonts },
    tokens: { ...base.tokens, ...override.tokens },
    defaults: { ...base.defaults, ...override.defaults },
    paths: { ...base.paths, ...override.paths },
  };
}

/**
 * Check if config file exists
 */
export async function configExists(): Promise<boolean> {
  const configPath = getConfigPath();
  try {
    await fs.access(configPath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Create a sample config file
 */
export async function createSampleConfig(): Promise<void> {
  const configPath = getConfigPath();

  // Ensure _loopwind directory exists
  await fs.mkdir(path.dirname(configPath), { recursive: true });

  // shadcn/ui design system (zinc theme)
  const sampleConfig: DesignConfig = {
    colors: {
      // Primary colors
      primary: '#18181b',
      'primary-foreground': '#fafafa',

      // Secondary colors
      secondary: '#f4f4f5',
      'secondary-foreground': '#18181b',

      // Background colors
      background: '#ffffff',
      foreground: '#09090b',

      // Muted colors
      muted: '#f4f4f5',
      'muted-foreground': '#71717a',

      // Accent colors
      accent: '#f4f4f5',
      'accent-foreground': '#18181b',

      // Destructive
      destructive: '#ef4444',
      'destructive-foreground': '#fafafa',

      // Border and input
      border: '#e4e4e7',
      input: '#e4e4e7',
      ring: '#18181b',

      // Card
      card: '#ffffff',
      'card-foreground': '#09090b',

      // Popover
      popover: '#ffffff',
      'popover-foreground': '#09090b',
    },
    fonts: {
      sans: ['Inter', 'system-ui', 'sans-serif'],
      mono: ['JetBrains Mono', 'monospace'],
    },
    tokens: {
      borderRadius: {
        sm: '0.25rem',
        md: '0.375rem',
        lg: '0.5rem',
        xl: '0.75rem',
      },
    },
    defaults: {
      width: 1200,
      height: 630,
    },
    paths: {
      root: DEFAULT_LOOPWIND_DIR_NAME,
    },
  };

  await fs.writeFile(
    configPath,
    JSON.stringify(sampleConfig, null, 2),
    'utf-8'
  );
}

/**
 * Create config from detected Tailwind/shadcn settings
 */
export async function createConfigFromDetected(detected: any): Promise<void> {
  const configPath = getConfigPath();

  // Ensure _loopwind directory exists
  await fs.mkdir(path.dirname(configPath), { recursive: true });

  // Start with shadcn defaults
  const config: DesignConfig = {
    colors: {},
    fonts: {
      sans: ['Inter', 'system-ui', 'sans-serif'],
      mono: ['JetBrains Mono', 'monospace'],
    },
    tokens: {
      borderRadius: {
        sm: '0.25rem',
        md: '0.375rem',
        lg: '0.5rem',
        xl: '0.75rem',
      },
    },
    defaults: {
      width: 1200,
      height: 630,
    },
    paths: {
      root: DEFAULT_LOOPWIND_DIR_NAME,
    },
  };

  // Extract colors from Tailwind config if available
  if (detected.jsColors) {
    // Merge Tailwind colors into config
    // Prefer shadcn semantic tokens, but include custom colors too
    const tailwindColors = detected.jsColors;

    // Map common color names to shadcn semantic tokens
    config.colors = {
      // Try to extract shadcn-style colors first
      primary: tailwindColors.primary || '#18181b',
      'primary-foreground': tailwindColors['primary-foreground'] || '#fafafa',
      secondary: tailwindColors.secondary || '#f4f4f5',
      'secondary-foreground': tailwindColors['secondary-foreground'] || '#18181b',
      background: tailwindColors.background || '#ffffff',
      foreground: tailwindColors.foreground || '#09090b',
      muted: tailwindColors.muted || '#f4f4f5',
      'muted-foreground': tailwindColors['muted-foreground'] || '#71717a',
      accent: tailwindColors.accent || '#f4f4f5',
      'accent-foreground': tailwindColors['accent-foreground'] || '#18181b',
      destructive: tailwindColors.destructive || '#ef4444',
      'destructive-foreground': tailwindColors['destructive-foreground'] || '#fafafa',
      border: tailwindColors.border || '#e4e4e7',
      input: tailwindColors.input || '#e4e4e7',
      ring: tailwindColors.ring || '#18181b',
      card: tailwindColors.card || '#ffffff',
      'card-foreground': tailwindColors['card-foreground'] || '#09090b',
      popover: tailwindColors.popover || '#ffffff',
      'popover-foreground': tailwindColors['popover-foreground'] || '#09090b',

      // Include any other custom colors from Tailwind config
      ...Object.fromEntries(
        Object.entries(tailwindColors)
          .filter(([key]) => !key.includes('-foreground') && !['primary', 'secondary', 'background', 'foreground', 'muted', 'accent', 'destructive', 'border', 'input', 'ring', 'card', 'popover'].includes(key))
          .filter(([_, value]) => typeof value === 'string') // Only string colors (not objects with shades)
      ),
    };
  } else {
    // Use shadcn defaults (zinc theme)
    config.colors = {
      primary: '#18181b',
      'primary-foreground': '#fafafa',
      secondary: '#f4f4f5',
      'secondary-foreground': '#18181b',
      background: '#ffffff',
      foreground: '#09090b',
      muted: '#f4f4f5',
      'muted-foreground': '#71717a',
      accent: '#f4f4f5',
      'accent-foreground': '#18181b',
      destructive: '#ef4444',
      'destructive-foreground': '#fafafa',
      border: '#e4e4e7',
      input: '#e4e4e7',
      ring: '#18181b',
      card: '#ffffff',
      'card-foreground': '#09090b',
      popover: '#ffffff',
      'popover-foreground': '#09090b',
    };
  }

  // Write config file with a comment about the source
  const configWithComment = {
    $schema: 'https://loopwind.dev/schema.json',
    _comment: detected.shadcn.hasShadcn
      ? 'Generated from shadcn/ui components.json and tailwind.config'
      : 'Generated from tailwind.config - customize as needed',
    ...config,
  };

  await fs.writeFile(
    configPath,
    JSON.stringify(configWithComment, null, 2),
    'utf-8'
  );
}

/**
 * Copy AGENTS.md file from default-templates to project
 */
export async function createAgentsDoc(): Promise<void> {
  const paths = await getResolvedPaths();
  const agentsPath = path.join(paths.root, 'AGENTS.md');

  // Get path to source AGENTS.md in the package
  const packageRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
  const sourceAgentsPath = path.join(packageRoot, 'default-templates', 'AGENTS.md');

  // Copy the file
  await fs.copyFile(sourceAgentsPath, agentsPath);
}

