import fs from 'fs/promises';
import path from 'path';
import { CONFIG_FILE_NAME, getLoopwindDir, getTemplatesDir, getOutputDir } from './constants.js';
import type { DesignConfig } from '../types/config.js';
import { DEFAULT_CONFIG } from '../types/config.js';

/**
 * Get the config file path (inside the templates directory)
 */
export function getConfigPath(): string {
  return path.join(getLoopwindDir(), CONFIG_FILE_NAME);
}

/**
 * Resolved paths for the loopwind directory
 */
export interface ResolvedPaths {
  root: string;       // <dir>
  templates: string;  // <dir>/templates
  out: string;        // <dir>/out
}

/**
 * Get resolved loopwind paths (see getLoopwindDir for how <dir> is found)
 */
export async function getResolvedPaths(): Promise<ResolvedPaths> {
  return {
    root: getLoopwindDir(),
    templates: getTemplatesDir(),
    out: getOutputDir(),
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
 * Create <dir>/, <dir>/templates/ and <dir>/out/
 */
async function ensureLoopwindLayout(): Promise<void> {
  await fs.mkdir(getTemplatesDir(), { recursive: true });
  await fs.mkdir(getOutputDir(), { recursive: true });
}

/**
 * Create a sample config file
 */
export async function createSampleConfig(): Promise<void> {
  const configPath = getConfigPath();

  await ensureLoopwindLayout();

  // Neutral dark grays with a blue primary (the loopwind look)
  const sampleConfig: DesignConfig = {
    colors: {
      // Primary colors
      primary: '#5b6cff',
      'primary-foreground': '#ffffff',

      // Secondary colors
      secondary: '#1c1c1c',
      'secondary-foreground': '#ededed',

      // Background colors
      background: '#0a0a0a',
      foreground: '#ededed',

      // Muted colors
      muted: '#171717',
      'muted-foreground': '#a1a1a1',

      // Accent colors
      accent: '#d4d4d8',
      'accent-foreground': '#0a0a0a',

      // Destructive
      destructive: '#f87171',
      'destructive-foreground': '#0b0b0b',

      // Border and input
      border: '#262626',
      input: '#262626',
      ring: '#5b6cff',

      // Card
      card: '#141414',
      'card-foreground': '#ededed',

      // Popover
      popover: '#141414',
      'popover-foreground': '#ededed',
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

  await ensureLoopwindLayout();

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
  };

  // Extract colors from Tailwind config if available
  if (detected.jsColors) {
    // Merge Tailwind colors into config
    // Prefer shadcn semantic tokens, but include custom colors too
    const tailwindColors = detected.jsColors;

    // Map common color names to shadcn semantic tokens
    config.colors = {
      // Try to extract shadcn-style colors first
      primary: tailwindColors.primary || '#5b6cff',
      'primary-foreground': tailwindColors['primary-foreground'] || '#ffffff',
      secondary: tailwindColors.secondary || '#1c1c1c',
      'secondary-foreground': tailwindColors['secondary-foreground'] || '#ededed',
      background: tailwindColors.background || '#0a0a0a',
      foreground: tailwindColors.foreground || '#ededed',
      muted: tailwindColors.muted || '#171717',
      'muted-foreground': tailwindColors['muted-foreground'] || '#a1a1a1',
      accent: tailwindColors.accent || '#d4d4d8',
      'accent-foreground': tailwindColors['accent-foreground'] || '#0a0a0a',
      destructive: tailwindColors.destructive || '#f87171',
      'destructive-foreground': tailwindColors['destructive-foreground'] || '#0b0b0b',
      border: tailwindColors.border || '#262626',
      input: tailwindColors.input || '#262626',
      ring: tailwindColors.ring || '#5b6cff',
      card: tailwindColors.card || '#141414',
      'card-foreground': tailwindColors['card-foreground'] || '#ededed',
      popover: tailwindColors.popover || '#141414',
      'popover-foreground': tailwindColors['popover-foreground'] || '#ededed',

      // Include any other custom colors from Tailwind config
      ...Object.fromEntries(
        Object.entries(tailwindColors)
          .filter(([key]) => !key.includes('-foreground') && !['primary', 'secondary', 'background', 'foreground', 'muted', 'accent', 'destructive', 'border', 'input', 'ring', 'card', 'popover'].includes(key))
          .filter(([_, value]) => typeof value === 'string') // Only string colors (not objects with shades)
      ),
    };
  } else {
    // Defaults: neutral dark grays with a blue primary
    config.colors = {
      primary: '#5b6cff',
      'primary-foreground': '#ffffff',
      secondary: '#1c1c1c',
      'secondary-foreground': '#ededed',
      background: '#0a0a0a',
      foreground: '#ededed',
      muted: '#171717',
      'muted-foreground': '#a1a1a1',
      accent: '#d4d4d8',
      'accent-foreground': '#0a0a0a',
      destructive: '#f87171',
      'destructive-foreground': '#0b0b0b',
      border: '#262626',
      input: '#262626',
      ring: '#5b6cff',
      card: '#141414',
      'card-foreground': '#ededed',
      popover: '#141414',
      'popover-foreground': '#ededed',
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


