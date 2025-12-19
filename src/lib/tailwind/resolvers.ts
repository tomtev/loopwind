/**
 * Tailwind value resolvers
 *
 * This is a pure JavaScript module with no Node.js dependencies.
 * Can be used in both Node.js and edge/worker environments.
 */

import { DEFAULT_COLORS } from './colors.js';
import type { TailwindConfig } from './types.js';

/**
 * Resolve a color from Tailwind config
 * Supports: primary, blue-500, slate-200, etc.
 */
export function resolveColor(
  colorName: string,
  tailwindConfig: TailwindConfig | null
): string | null {
  // Merge Tailwind config colors with defaults
  const colors = {
    ...DEFAULT_COLORS,
    ...tailwindConfig?.theme?.colors,
    ...tailwindConfig?.theme?.extend?.colors,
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
