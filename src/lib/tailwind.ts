import { loadConfig } from './config.js';
import type { TailwindConfig } from './tailwind-config-loader.js';
import {
  resolveColor,
  resolveSpacing,
  resolveFontSize,
  resolveBorderRadius,
} from './tailwind-config-loader.js';
import type { CSSProperties } from 'react';

/**
 * Tailwind class to style property mapping
 * This is a simplified version - in production you'd parse the full Tailwind config
 */
const TAILWIND_MAP: Record<string, Record<string, any>> = {
  // Display
  'flex': { display: 'flex' },
  'inline-flex': { display: 'inline-flex' },
  'block': { display: 'block' },
  'inline-block': { display: 'inline-block' },
  'hidden': { display: 'none' },

  // Flex Direction
  'flex-row': { flexDirection: 'row' },
  'flex-col': { flexDirection: 'column' },
  'flex-row-reverse': { flexDirection: 'row-reverse' },
  'flex-col-reverse': { flexDirection: 'column-reverse' },

  // Justify Content
  'justify-start': { justifyContent: 'flex-start' },
  'justify-end': { justifyContent: 'flex-end' },
  'justify-center': { justifyContent: 'center' },
  'justify-between': { justifyContent: 'space-between' },
  'justify-around': { justifyContent: 'space-around' },

  // Align Items
  'items-start': { alignItems: 'flex-start' },
  'items-end': { alignItems: 'flex-end' },
  'items-center': { alignItems: 'center' },
  'items-baseline': { alignItems: 'baseline' },
  'items-stretch': { alignItems: 'stretch' },

  // Width & Height
  'w-full': { width: '100%' },
  'h-full': { height: '100%' },
  'w-screen': { width: '100vw' },
  'h-screen': { height: '100vh' },

  // Text Alignment
  'text-left': { textAlign: 'left' },
  'text-center': { textAlign: 'center' },
  'text-right': { textAlign: 'right' },

  // Font Weight
  'font-thin': { fontWeight: 100 },
  'font-light': { fontWeight: 300 },
  'font-normal': { fontWeight: 400 },
  'font-medium': { fontWeight: 500 },
  'font-semibold': { fontWeight: 600 },
  'font-bold': { fontWeight: 700 },
  'font-extrabold': { fontWeight: 800 },
  'font-black': { fontWeight: 900 },

  // Rounded
  'rounded': { borderRadius: '0.25rem' },
  'rounded-sm': { borderRadius: '0.125rem' },
  'rounded-md': { borderRadius: '0.375rem' },
  'rounded-lg': { borderRadius: '0.5rem' },
  'rounded-xl': { borderRadius: '0.75rem' },
  'rounded-2xl': { borderRadius: '1rem' },
  'rounded-3xl': { borderRadius: '1.5rem' },
  'rounded-full': { borderRadius: '9999px' },

  // Colors - white/black
  'text-white': { color: '#ffffff' },
  'text-black': { color: '#000000' },
  'bg-white': { background: '#ffffff' },
  'bg-black': { background: '#000000' },
};

// Spacing map (margin, padding)
const SPACING_SCALE: Record<string, string> = {
  '0': '0px',
  '1': '0.25rem',
  '2': '0.5rem',
  '3': '0.75rem',
  '4': '1rem',
  '5': '1.25rem',
  '6': '1.5rem',
  '8': '2rem',
  '10': '2.5rem',
  '12': '3rem',
  '16': '4rem',
  '20': '5rem',
  '24': '6rem',
  '32': '8rem',
  '40': '10rem',
  '48': '12rem',
  '56': '14rem',
  '64': '16rem',
};

// Font size map
const FONT_SIZE_MAP: Record<string, { fontSize: string; lineHeight?: string }> = {
  'text-xs': { fontSize: '0.75rem', lineHeight: '1rem' },
  'text-sm': { fontSize: '0.875rem', lineHeight: '1.25rem' },
  'text-base': { fontSize: '1rem', lineHeight: '1.5rem' },
  'text-lg': { fontSize: '1.125rem', lineHeight: '1.75rem' },
  'text-xl': { fontSize: '1.25rem', lineHeight: '1.75rem' },
  'text-2xl': { fontSize: '1.5rem', lineHeight: '2rem' },
  'text-3xl': { fontSize: '1.875rem', lineHeight: '2.25rem' },
  'text-4xl': { fontSize: '2.25rem', lineHeight: '2.5rem' },
  'text-5xl': { fontSize: '3rem', lineHeight: '1' },
  'text-6xl': { fontSize: '3.75rem', lineHeight: '1' },
  'text-7xl': { fontSize: '4.5rem', lineHeight: '1' },
  'text-8xl': { fontSize: '6rem', lineHeight: '1' },
  'text-9xl': { fontSize: '8rem', lineHeight: '1' },
};

/**
 * Parse a single Tailwind class to a style object
 */
function parseClass(
  className: string,
  tailwindConfig: TailwindConfig | null = null,
  dsgnConfig: any = null
): Record<string, any> {
  // Check static map first
  if (TAILWIND_MAP[className]) {
    return TAILWIND_MAP[className];
  }

  // Parse font sizes - try Tailwind config first
  const fontSizeMatch = className.match(/^text-(xs|sm|base|lg|xl|2xl|3xl|4xl|5xl|6xl|7xl|8xl|9xl)$/);
  if (fontSizeMatch) {
    const size = fontSizeMatch[1];
    const configSize = resolveFontSize(size, tailwindConfig);
    if (configSize) {
      return configSize;
    }
    // Fall back to hardcoded
    if (FONT_SIZE_MAP[className]) {
      return FONT_SIZE_MAP[className];
    }
  }

  // Parse padding/margin - try Tailwind config spacing first
  const spacingMatch = className.match(/^(p|m)(x|y|t|b|l|r)?-(\d+|px)$/);
  if (spacingMatch) {
    const [, type, direction, value] = spacingMatch;

    // Try Tailwind config spacing first
    let size = resolveSpacing(value, tailwindConfig);

    // Fall back to hardcoded scale
    if (!size) {
      size = SPACING_SCALE[value] || `${parseInt(value) * 0.25}rem`;
    }

    const prop = type === 'p' ? 'padding' : 'margin';

    if (!direction) {
      return { [prop]: size };
    } else if (direction === 'x') {
      return { [`${prop}Left`]: size, [`${prop}Right`]: size };
    } else if (direction === 'y') {
      return { [`${prop}Top`]: size, [`${prop}Bottom`]: size };
    } else {
      const dirMap: Record<string, string> = { t: 'Top', b: 'Bottom', l: 'Left', r: 'Right' };
      return { [`${prop}${dirMap[direction]}`]: size };
    }
  }

  // Parse width/height - try Tailwind config spacing first
  const sizeMatch = className.match(/^(w|h)-(\d+)$/);
  if (sizeMatch) {
    const [, prop, value] = sizeMatch;
    let size = resolveSpacing(value, tailwindConfig);
    if (!size) {
      size = SPACING_SCALE[value] || `${parseInt(value) * 0.25}rem`;
    }
    return { [prop === 'w' ? 'width' : 'height']: size };
  }

  // Parse gap - try Tailwind config spacing first
  const gapMatch = className.match(/^gap(-x|-y)?-(\d+)$/);
  if (gapMatch) {
    const [, direction, value] = gapMatch;
    let size = resolveSpacing(value, tailwindConfig);
    if (!size) {
      size = SPACING_SCALE[value] || `${parseInt(value) * 0.25}rem`;
    }

    if (!direction) {
      return { gap: size };
    } else if (direction === '-x') {
      return { columnGap: size };
    } else if (direction === '-y') {
      return { rowGap: size };
    }
  }

  // Parse border radius - try Tailwind config first
  const roundedMatch = className.match(/^rounded(?:-(sm|md|lg|xl|2xl|3xl|full))?$/);
  if (roundedMatch) {
    const value = roundedMatch[1] || 'DEFAULT';
    const radius = resolveBorderRadius(value, tailwindConfig);
    if (radius) {
      return { borderRadius: radius };
    }
    // Fall back to hardcoded
    if (TAILWIND_MAP[className]) {
      return TAILWIND_MAP[className];
    }
  }

  // Parse opacity
  const opacityMatch = className.match(/^opacity-(\d+)$/);
  if (opacityMatch) {
    return { opacity: parseInt(opacityMatch[1]) / 100 };
  }

  // Parse colors with optional opacity modifier (e.g., bg-primary/50, text-muted/80)
  const bgMatch = className.match(/^bg-([\w-]+)(?:\/(\d+))?$/);
  if (bgMatch) {
    const colorName = bgMatch[1];
    const opacityValue = bgMatch[2];

    // Try Tailwind config
    let color = resolveColor(colorName, tailwindConfig);

    // Try dsgn.json
    if (!color && dsgnConfig?.colors?.[colorName]) {
      color = dsgnConfig.colors[colorName];
    }

    if (color) {
      // Apply opacity modifier if present
      if (opacityValue) {
        const opacity = parseInt(opacityValue) / 100;
        // Convert hex to rgba
        const hex = color.replace('#', '');
        const r = parseInt(hex.substring(0, 2), 16);
        const g = parseInt(hex.substring(2, 4), 16);
        const b = parseInt(hex.substring(4, 6), 16);
        return { background: `rgba(${r}, ${g}, ${b}, ${opacity})` };
      }
      return { background: color };
    }
  }

  const textMatch = className.match(/^text-([\w-]+)(?:\/(\d+))?$/);
  if (textMatch) {
    const colorName = textMatch[1];
    const opacityValue = textMatch[2];

    // Try Tailwind config
    let color = resolveColor(colorName, tailwindConfig);

    // Try dsgn.json
    if (!color && dsgnConfig?.colors?.[colorName]) {
      color = dsgnConfig.colors[colorName];
    }

    if (color) {
      // Apply opacity modifier if present
      if (opacityValue) {
        const opacity = parseInt(opacityValue) / 100;
        // Convert hex to rgba
        const hex = color.replace('#', '');
        const r = parseInt(hex.substring(0, 2), 16);
        const g = parseInt(hex.substring(2, 4), 16);
        const b = parseInt(hex.substring(4, 6), 16);
        return { color: `rgba(${r}, ${g}, ${b}, ${opacity})` };
      }
      return { color: color };
    }
  }

  // Parse border color with optional opacity
  const borderMatch = className.match(/^border(?:-([\w-]+))?(?:\/(\d+))?$/);
  if (borderMatch) {
    const colorName = borderMatch[1];
    const opacityValue = borderMatch[2];

    // If no color specified, use default border
    if (!colorName) {
      let borderColor = dsgnConfig?.colors?.border || '#e5e7eb';
      if (opacityValue) {
        const opacity = parseInt(opacityValue) / 100;
        const hex = borderColor.replace('#', '');
        const r = parseInt(hex.substring(0, 2), 16);
        const g = parseInt(hex.substring(2, 4), 16);
        const b = parseInt(hex.substring(4, 6), 16);
        return { borderWidth: '1px', borderStyle: 'solid', borderColor: `rgba(${r}, ${g}, ${b}, ${opacity})` };
      }
      return { borderWidth: '1px', borderStyle: 'solid', borderColor };
    }

    // Try Tailwind config
    let color = resolveColor(colorName, tailwindConfig);

    // Try dsgn.json
    if (!color && dsgnConfig?.colors?.[colorName]) {
      color = dsgnConfig.colors[colorName];
    }

    if (color) {
      if (opacityValue) {
        const opacity = parseInt(opacityValue) / 100;
        const hex = color.replace('#', '');
        const r = parseInt(hex.substring(0, 2), 16);
        const g = parseInt(hex.substring(2, 4), 16);
        const b = parseInt(hex.substring(4, 6), 16);
        return { borderWidth: '1px', borderStyle: 'solid', borderColor: `rgba(${r}, ${g}, ${b}, ${opacity})` };
      }
      return { borderWidth: '1px', borderStyle: 'solid', borderColor: color };
    }
  }

  return {};
}

/**
 * Convert Tailwind classes to inline styles
 * Usage: <div style={tw('flex items-center justify-between p-4')} />
 */
export function tw(
  classes: string,
  tailwindConfig: TailwindConfig | null = null,
  dsgnConfig: any = null
): CSSProperties {
  const classArray = classes.split(' ').filter(Boolean);
  let styles: CSSProperties = {};

  for (const className of classArray) {
    const parsed = parseClass(className, tailwindConfig, dsgnConfig);
    styles = { ...styles, ...parsed };
  }

  return styles;
}
