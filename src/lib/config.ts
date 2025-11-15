import fs from 'fs/promises';
import path from 'path';
import { CWD } from './constants.js';
import type { DesignConfig } from '../types/config.js';
import { DEFAULT_CONFIG } from '../types/config.js';

const CONFIG_FILE = 'dsgn.json';

/**
 * Load dsgn.json config from the current project
 */
export async function loadConfig(): Promise<DesignConfig> {
  const configPath = path.join(CWD, CONFIG_FILE);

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
  const configPath = path.join(CWD, CONFIG_FILE);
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
  const configPath = path.join(CWD, CONFIG_FILE);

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
  };

  await fs.writeFile(
    configPath,
    JSON.stringify(sampleConfig, null, 2),
    'utf-8'
  );
}
