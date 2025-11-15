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

  const sampleConfig: DesignConfig = {
    colors: {
      primary: '#667eea',
      secondary: '#764ba2',
      background: '#ffffff',
      foreground: '#000000',
      muted: '#f3f4f6',
      accent: '#3b82f6',
      destructive: '#ef4444',
      border: '#e5e7eb',
    },
    fonts: {
      sans: ['Inter', 'system-ui', 'sans-serif'],
      mono: ['JetBrains Mono', 'monospace'],
    },
    tokens: {
      borderRadius: {
        sm: '0.25rem',
        md: '0.5rem',
        lg: '1rem',
        xl: '1.5rem',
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
