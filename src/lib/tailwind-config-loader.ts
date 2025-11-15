import fs from 'fs/promises';
import path from 'path';
import { pathToFileURL } from 'url';
import { CWD } from './constants.js';

/**
 * Tailwind config interface (simplified)
 */
export interface TailwindConfig {
  theme?: {
    extend?: {
      colors?: Record<string, any>;
      spacing?: Record<string, string>;
      fontSize?: Record<string, any>;
      fontFamily?: Record<string, string[]>;
      borderRadius?: Record<string, string>;
      [key: string]: any;
    };
    colors?: Record<string, any>;
    spacing?: Record<string, string>;
    fontSize?: Record<string, any>;
    fontFamily?: Record<string, string[]>;
    borderRadius?: Record<string, string>;
    [key: string]: any;
  };
  [key: string]: any;
}

/**
 * Find Tailwind config file in the current project
 */
async function findTailwindConfig(): Promise<string | null> {
  const possiblePaths = [
    path.join(CWD, 'tailwind.config.js'),
    path.join(CWD, 'tailwind.config.mjs'),
    path.join(CWD, 'tailwind.config.cjs'),
    path.join(CWD, 'tailwind.config.ts'),
  ];

  for (const configPath of possiblePaths) {
    try {
      await fs.access(configPath);
      return configPath;
    } catch {
      continue;
    }
  }

  return null;
}

/**
 * Load and parse Tailwind config
 */
export async function loadTailwindConfig(): Promise<TailwindConfig | null> {
  try {
    const configPath = await findTailwindConfig();

    if (!configPath) {
      return null;
    }

    // For .ts files, we'd need to transpile first, but for now just handle .js
    if (configPath.endsWith('.ts')) {
      // TODO: Add esbuild transpilation for .ts configs
      return null;
    }

    // Dynamic import the config
    const fileUrl = pathToFileURL(configPath).href;
    const configModule = await import(fileUrl + '?t=' + Date.now());

    // Config might be default export or module.exports
    const config = configModule.default || configModule;

    return config;
  } catch (error) {
    console.error('Failed to load Tailwind config:', error);
    return null;
  }
}

/**
 * Resolve a color from Tailwind config
 * Supports: primary, blue-500, slate-200, etc.
 */
export function resolveColor(
  colorName: string,
  tailwindConfig: TailwindConfig | null
): string | null {
  if (!tailwindConfig?.theme) {
    return null;
  }

  const colors = {
    ...tailwindConfig.theme.colors,
    ...tailwindConfig.theme.extend?.colors,
  };

  // Try direct match first (e.g., "primary")
  if (colors[colorName]) {
    const color = colors[colorName];
    // If it's a string, return it
    if (typeof color === 'string') {
      return color;
    }
    // If it's an object with DEFAULT, use that
    if (typeof color === 'object' && color.DEFAULT) {
      return color.DEFAULT;
    }
  }

  // Try shade match (e.g., "blue-500")
  const shadeMatch = colorName.match(/^(\w+)-(\d+)$/);
  if (shadeMatch) {
    const [, colorKey, shade] = shadeMatch;
    if (colors[colorKey] && typeof colors[colorKey] === 'object') {
      return colors[colorKey][shade] || null;
    }
  }

  return null;
}

/**
 * Resolve spacing value from Tailwind config
 */
export function resolveSpacing(
  value: string,
  tailwindConfig: TailwindConfig | null
): string | null {
  if (!tailwindConfig?.theme) {
    return null;
  }

  const spacing = {
    ...tailwindConfig.theme.spacing,
    ...tailwindConfig.theme.extend?.spacing,
  };

  return spacing[value] || null;
}

/**
 * Resolve font size from Tailwind config
 */
export function resolveFontSize(
  size: string,
  tailwindConfig: TailwindConfig | null
): { fontSize: string; lineHeight?: string } | null {
  if (!tailwindConfig?.theme) {
    return null;
  }

  const fontSize = {
    ...tailwindConfig.theme.fontSize,
    ...tailwindConfig.theme.extend?.fontSize,
  };

  const value = fontSize[size];

  if (!value) {
    return null;
  }

  // Font size can be a string or [size, lineHeight]
  if (typeof value === 'string') {
    return { fontSize: value };
  }

  if (Array.isArray(value)) {
    return {
      fontSize: value[0],
      lineHeight: value[1]?.lineHeight || value[1],
    };
  }

  return null;
}

/**
 * Resolve border radius from Tailwind config
 */
export function resolveBorderRadius(
  value: string,
  tailwindConfig: TailwindConfig | null
): string | null {
  if (!tailwindConfig?.theme) {
    return null;
  }

  const borderRadius = {
    ...tailwindConfig.theme.borderRadius,
    ...tailwindConfig.theme.extend?.borderRadius,
  };

  return borderRadius[value] || null;
}
