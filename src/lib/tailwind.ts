import type { TailwindConfig } from './tailwind/types.js';
import { bezier, parseBezier, CURVES, type CurveName } from './easing.js';
import {
  resolveColor,
  resolveSpacing,
  resolveFontSize,
  resolveBorderRadius,
} from './tailwind/resolvers.js';
import type { CSSProperties } from 'react';
import { colorWithOpacity } from './color.js';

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
  'contents': { display: 'contents' },

  // Position
  'static': { position: 'static' },
  'relative': { position: 'relative' },
  'absolute': { position: 'absolute' },

  // Overflow
  'overflow-visible': { overflow: 'visible' },
  'overflow-hidden': { overflow: 'hidden' },

  // Flex Direction
  'flex-row': { flexDirection: 'row' },
  'flex-col': { flexDirection: 'column' },
  'flex-row-reverse': { flexDirection: 'row-reverse' },
  'flex-col-reverse': { flexDirection: 'column-reverse' },

  // Flex Wrap
  'flex-wrap': { flexWrap: 'wrap' },
  'flex-nowrap': { flexWrap: 'nowrap' },
  'flex-wrap-reverse': { flexWrap: 'wrap-reverse' },

  // Flex
  'flex-1': { flex: '1 1 0%' },
  'flex-auto': { flex: '1 1 auto' },
  'flex-initial': { flex: '0 1 auto' },
  'flex-none': { flex: 'none' },

  // Justify Content
  'justify-start': { justifyContent: 'flex-start' },
  'justify-end': { justifyContent: 'flex-end' },
  'justify-center': { justifyContent: 'center' },
  'justify-between': { justifyContent: 'space-between' },
  'justify-around': { justifyContent: 'space-around' },
  'justify-evenly': { justifyContent: 'space-evenly' },

  // Align Items
  'items-start': { alignItems: 'flex-start' },
  'items-end': { alignItems: 'flex-end' },
  'items-center': { alignItems: 'center' },
  'items-baseline': { alignItems: 'baseline' },
  'items-stretch': { alignItems: 'stretch' },

  // Align Content
  'content-start': { alignContent: 'flex-start' },
  'content-end': { alignContent: 'flex-end' },
  'content-center': { alignContent: 'center' },
  'content-between': { alignContent: 'space-between' },
  'content-around': { alignContent: 'space-around' },
  'content-evenly': { alignContent: 'space-evenly' },
  'content-stretch': { alignContent: 'stretch' },

  // Align Self
  'self-auto': { alignSelf: 'auto' },
  'self-start': { alignSelf: 'flex-start' },
  'self-end': { alignSelf: 'flex-end' },
  'self-center': { alignSelf: 'center' },
  'self-stretch': { alignSelf: 'stretch' },
  'self-baseline': { alignSelf: 'baseline' },

  // Width & Height
  'w-full': { width: '100%' },
  'h-full': { height: '100%' },
  'w-screen': { width: '100vw' },
  'h-screen': { height: '100vh' },
  'w-auto': { width: 'auto' },
  'h-auto': { height: 'auto' },

  // Max Width
  'max-w-none': { maxWidth: 'none' },
  'max-w-xs': { maxWidth: '20rem' },
  'max-w-sm': { maxWidth: '24rem' },
  'max-w-md': { maxWidth: '28rem' },
  'max-w-lg': { maxWidth: '32rem' },
  'max-w-xl': { maxWidth: '36rem' },
  'max-w-2xl': { maxWidth: '42rem' },
  'max-w-3xl': { maxWidth: '48rem' },
  'max-w-4xl': { maxWidth: '56rem' },
  'max-w-5xl': { maxWidth: '64rem' },
  'max-w-6xl': { maxWidth: '72rem' },
  'max-w-7xl': { maxWidth: '80rem' },
  'max-w-full': { maxWidth: '100%' },

  // Min Width
  'min-w-0': { minWidth: '0' },
  'min-w-full': { minWidth: '100%' },

  // Max Height
  'max-h-full': { maxHeight: '100%' },
  'max-h-screen': { maxHeight: '100vh' },

  // Min Height
  'min-h-0': { minHeight: '0' },
  'min-h-full': { minHeight: '100%' },
  'min-h-screen': { minHeight: '100vh' },

  // Text Alignment
  'border-solid': { borderStyle: 'solid', __borderStyle: 'solid' } as any,
  'border-dashed': { borderStyle: 'dashed', __borderStyle: 'dashed' } as any,
  'border-dotted': { borderStyle: 'dotted', __borderStyle: 'dotted' } as any,
  'border-double': { borderStyle: 'double', __borderStyle: 'double' } as any,
  'border-none': { borderStyle: 'none', __borderStyle: 'none' } as any,
  'text-left': { textAlign: 'left' },
  'text-center': { textAlign: 'center' },
  'text-right': { textAlign: 'right' },
  'text-justify': { textAlign: 'justify' },

  // Text Wrap (wrap, balance, pretty)
  'text-wrap': { textWrap: 'wrap' },
  'text-balance': { textWrap: 'balance' },
  'text-pretty': { textWrap: 'pretty' },
  'text-nowrap': { textWrap: 'nowrap' },

  // Text Transform
  'uppercase': { textTransform: 'uppercase' },
  'lowercase': { textTransform: 'lowercase' },
  'capitalize': { textTransform: 'capitalize' },
  'normal-case': { textTransform: 'none' },

  // Text Decoration
  'underline': { textDecoration: 'underline' },
  'line-through': { textDecoration: 'line-through' },
  'no-underline': { textDecoration: 'none' },

  // Text Overflow
  'truncate': { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  'text-ellipsis': { textOverflow: 'ellipsis' },
  'text-clip': { textOverflow: 'clip' },

  // Background Clip
  'bg-clip-border': { backgroundClip: 'border-box', WebkitBackgroundClip: 'border-box' },
  'bg-clip-padding': { backgroundClip: 'padding-box', WebkitBackgroundClip: 'padding-box' },
  'bg-clip-content': { backgroundClip: 'content-box', WebkitBackgroundClip: 'content-box' },
  'bg-clip-text': { backgroundClip: 'text', WebkitBackgroundClip: 'text' },
  'bg-text-clip': { backgroundClip: 'text', WebkitBackgroundClip: 'text' }, // Alias

  // White Space
  'whitespace-normal': { whiteSpace: 'normal' },
  'whitespace-nowrap': { whiteSpace: 'nowrap' },
  'whitespace-pre': { whiteSpace: 'pre' },
  'whitespace-pre-line': { whiteSpace: 'pre-line' },
  'whitespace-pre-wrap': { whiteSpace: 'pre-wrap' },

  // Word Break
  'break-normal': { wordBreak: 'normal', overflowWrap: 'normal' },
  'break-words': { overflowWrap: 'break-word' },
  'break-all': { wordBreak: 'break-all' },

  // Font Weight
  'font-thin': { fontWeight: 100 },
  'font-extralight': { fontWeight: 200 },
  'font-light': { fontWeight: 300 },
  'font-normal': { fontWeight: 400 },
  'font-medium': { fontWeight: 500 },
  'font-semibold': { fontWeight: 600 },
  'font-bold': { fontWeight: 700 },
  'font-extrabold': { fontWeight: 800 },
  'font-black': { fontWeight: 900 },

  // Font Style
  'italic': { fontStyle: 'italic' },
  'not-italic': { fontStyle: 'normal' },

  // Line Height
  'leading-none': { lineHeight: '1' },
  'leading-tight': { lineHeight: '1.25' },
  'leading-snug': { lineHeight: '1.375' },
  'leading-normal': { lineHeight: '1.5' },
  'leading-relaxed': { lineHeight: '1.625' },
  'leading-loose': { lineHeight: '2' },

  // Letter Spacing
  'tracking-tighter': { letterSpacing: '-0.05em' },
  'tracking-tight': { letterSpacing: '-0.025em' },
  'tracking-normal': { letterSpacing: '0em' },
  'tracking-wide': { letterSpacing: '0.025em' },
  'tracking-wider': { letterSpacing: '0.05em' },
  'tracking-widest': { letterSpacing: '0.1em' },

  // Object Fit
  'object-contain': { objectFit: 'contain' },
  'object-cover': { objectFit: 'cover' },
  'object-fill': { objectFit: 'fill' },
  'object-none': { objectFit: 'none' },
  'object-scale-down': { objectFit: 'scale-down' },

  // Object Position
  'object-bottom': { objectPosition: 'bottom' },
  'object-center': { objectPosition: 'center' },
  'object-left': { objectPosition: 'left' },
  'object-left-bottom': { objectPosition: 'left bottom' },
  'object-left-top': { objectPosition: 'left top' },
  'object-right': { objectPosition: 'right' },
  'object-right-bottom': { objectPosition: 'right bottom' },
  'object-right-top': { objectPosition: 'right top' },
  'object-top': { objectPosition: 'top' },

  // Background Size
  'bg-auto': { backgroundSize: 'auto' },
  'bg-cover': { backgroundSize: 'cover' },
  'bg-contain': { backgroundSize: 'contain' },

  // Background Position
  'bg-bottom': { backgroundPosition: 'bottom' },
  'bg-center': { backgroundPosition: 'center' },
  'bg-left': { backgroundPosition: 'left' },
  'bg-left-bottom': { backgroundPosition: 'left bottom' },
  'bg-left-top': { backgroundPosition: 'left top' },
  'bg-right': { backgroundPosition: 'right' },
  'bg-right-bottom': { backgroundPosition: 'right bottom' },
  'bg-right-top': { backgroundPosition: 'right top' },
  'bg-top': { backgroundPosition: 'top' },

  // Background Repeat
  'bg-repeat': { backgroundRepeat: 'repeat' },
  'bg-no-repeat': { backgroundRepeat: 'no-repeat' },
  'bg-repeat-x': { backgroundRepeat: 'repeat-x' },
  'bg-repeat-y': { backgroundRepeat: 'repeat-y' },
  'bg-repeat-round': { backgroundRepeat: 'round' },
  'bg-repeat-space': { backgroundRepeat: 'space' },

  // Box Sizing
  'box-border': { boxSizing: 'border-box' },
  'box-content': { boxSizing: 'content-box' },

  // Rounded
  'rounded': { borderRadius: '0.25rem' },
  'rounded-none': { borderRadius: '0' },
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
  'bg-transparent': { background: 'transparent' },

  // Shadow
  'shadow-sm': { boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)' },
  'shadow': { boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)' },
  'shadow-md': { boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)' },
  'shadow-lg': { boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)' },
  'shadow-xl': { boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)' },
  'shadow-2xl': { boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.25)' },
  'shadow-inner': { boxShadow: 'inset 0 2px 4px 0 rgb(0 0 0 / 0.05)' },
  'shadow-none': { boxShadow: 'none' },

  // Text Shadow
  'text-shadow-sm': { textShadow: '0 1px 2px rgb(0 0 0 / 0.5)' },
  'text-shadow': { textShadow: '0 2px 4px rgb(0 0 0 / 0.5)' },
  'text-shadow-md': { textShadow: '0 4px 8px rgb(0 0 0 / 0.5)' },
  'text-shadow-lg': { textShadow: '0 8px 16px rgb(0 0 0 / 0.5)' },
  'text-shadow-xl': { textShadow: '0 12px 24px rgb(0 0 0 / 0.5)' },
  'text-shadow-none': { textShadow: 'none' },

  // Drop Shadow (filter-based)
  'drop-shadow-sm': { filter: 'drop-shadow(0 1px 1px rgb(0 0 0 / 0.05))' },
  'drop-shadow': { filter: 'drop-shadow(0 1px 2px rgb(0 0 0 / 0.1)) drop-shadow(0 1px 1px rgb(0 0 0 / 0.06))' },
  'drop-shadow-md': { filter: 'drop-shadow(0 4px 3px rgb(0 0 0 / 0.07)) drop-shadow(0 2px 2px rgb(0 0 0 / 0.06))' },
  'drop-shadow-lg': { filter: 'drop-shadow(0 10px 8px rgb(0 0 0 / 0.04)) drop-shadow(0 4px 3px rgb(0 0 0 / 0.1))' },
  'drop-shadow-xl': { filter: 'drop-shadow(0 20px 13px rgb(0 0 0 / 0.03)) drop-shadow(0 8px 5px rgb(0 0 0 / 0.08))' },
  'drop-shadow-2xl': { filter: 'drop-shadow(0 25px 25px rgb(0 0 0 / 0.15))' },
  'drop-shadow-none': { filter: 'drop-shadow(0 0 #0000)' },

  // Blur
  'blur-none': { filter: 'blur(0)' },
  'blur-sm': { filter: 'blur(4px)' },
  'blur': { filter: 'blur(8px)' },
  'blur-md': { filter: 'blur(12px)' },
  'blur-lg': { filter: 'blur(16px)' },
  'blur-xl': { filter: 'blur(24px)' },
  'blur-2xl': { filter: 'blur(40px)' },
  'blur-3xl': { filter: 'blur(64px)' },

  // Brightness
  'brightness-0': { filter: 'brightness(0)' },
  'brightness-50': { filter: 'brightness(.5)' },
  'brightness-75': { filter: 'brightness(.75)' },
  'brightness-90': { filter: 'brightness(.9)' },
  'brightness-95': { filter: 'brightness(.95)' },
  'brightness-100': { filter: 'brightness(1)' },
  'brightness-105': { filter: 'brightness(1.05)' },
  'brightness-110': { filter: 'brightness(1.1)' },
  'brightness-125': { filter: 'brightness(1.25)' },
  'brightness-150': { filter: 'brightness(1.5)' },
  'brightness-200': { filter: 'brightness(2)' },

  // Contrast
  'contrast-0': { filter: 'contrast(0)' },
  'contrast-50': { filter: 'contrast(.5)' },
  'contrast-75': { filter: 'contrast(.75)' },
  'contrast-100': { filter: 'contrast(1)' },
  'contrast-125': { filter: 'contrast(1.25)' },
  'contrast-150': { filter: 'contrast(1.5)' },
  'contrast-200': { filter: 'contrast(2)' },

  // Grayscale
  'grayscale-0': { filter: 'grayscale(0)' },
  'grayscale': { filter: 'grayscale(100%)' },

  // Invert
  'invert-0': { filter: 'invert(0)' },
  'invert': { filter: 'invert(100%)' },

  // Sepia
  'sepia-0': { filter: 'sepia(0)' },
  'sepia': { filter: 'sepia(100%)' },

  // Saturate
  'saturate-0': { filter: 'saturate(0)' },
  'saturate-50': { filter: 'saturate(.5)' },
  'saturate-100': { filter: 'saturate(1)' },
  'saturate-150': { filter: 'saturate(1.5)' },
  'saturate-200': { filter: 'saturate(2)' },

  // Hue Rotate
  'hue-rotate-0': { filter: 'hue-rotate(0deg)' },
  'hue-rotate-15': { filter: 'hue-rotate(15deg)' },
  'hue-rotate-30': { filter: 'hue-rotate(30deg)' },
  'hue-rotate-60': { filter: 'hue-rotate(60deg)' },
  'hue-rotate-90': { filter: 'hue-rotate(90deg)' },
  'hue-rotate-180': { filter: 'hue-rotate(180deg)' },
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
/**
 * A colour class whose colour isn't in loopwind.json or the Tailwind config would silently draw
 * nothing: warn once per class.
 */
const warnedColors = new Set<string>();
function warnUnknownColor(className: string) {
  if (warnedColors.has(className)) return;
  warnedColors.add(className);
  console.warn(`Warning: "${className}": no colour by that name in loopwind.json or the Tailwind config, so it draws nothing`);
}

function parseClass(
  className: string,
  tailwindConfig: TailwindConfig | null = null,
  loopwindConfig: any = null
): Record<string, any> {
  // Check static map first
  if (TAILWIND_MAP[className]) {
    return TAILWIND_MAP[className];
  }

  // Arbitrary colors: bg-[#f5f5f4], text-[#0a0a0a], border-[rgb(0,0,0)], bg-[#ff0000]/50
  const arbitraryColorMatch = className.match(/^(bg|text|border|fill|stroke|outline|decoration)-\[(.+)\](?:\/(\d+))?$/);
  if (arbitraryColorMatch && isCssColor(arbitraryColorMatch[2])) {
    const [, kind, raw, alpha] = arbitraryColorMatch;
    const color = withOpacity(raw.replace(/_/g, ' '), alpha);
    switch (kind) {
      case 'bg': return { backgroundColor: color };
      case 'text': return { color };
      case 'border': return { borderStyle: 'solid', borderColor: color, __borderColor: true } as any;
      case 'fill': return { fill: color };
      case 'stroke': return { stroke: color };
      case 'outline': return { outlineColor: color };
      case 'decoration': return { textDecorationColor: color };
    }
  }

  // Parse arbitrary values like text-[62px], w-[200px], etc.
  const arbitraryFontMatch = className.match(/^text-\[(.+)\]$/);
  if (arbitraryFontMatch) {
    return { fontSize: arbitraryFontMatch[1] };
  }

  const arbitraryWidthMatch = className.match(/^w-\[(.+)\]$/);
  if (arbitraryWidthMatch) {
    return { width: arbitraryWidthMatch[1] };
  }

  const arbitraryHeightMatch = className.match(/^h-\[(.+)\]$/);
  if (arbitraryHeightMatch) {
    return { height: arbitraryHeightMatch[1] };
  }

  const arbitraryPaddingMatch = className.match(/^(p)(x|y|t|b|l|r)?-\[(.+)\]$/);
  if (arbitraryPaddingMatch) {
    const [, , direction, value] = arbitraryPaddingMatch;
    if (!direction) return { padding: value };
    if (direction === 'x') return { paddingLeft: value, paddingRight: value };
    if (direction === 'y') return { paddingTop: value, paddingBottom: value };
    const dirMap: Record<string, string> = { t: 'Top', b: 'Bottom', l: 'Left', r: 'Right' };
    return { [`padding${dirMap[direction]}`]: value };
  }

  const arbitraryMarginMatch = className.match(/^(m)(x|y|t|b|l|r)?-\[(.+)\]$/);
  if (arbitraryMarginMatch) {
    const [, , direction, value] = arbitraryMarginMatch;
    if (!direction) return { margin: value };
    if (direction === 'x') return { marginLeft: value, marginRight: value };
    if (direction === 'y') return { marginTop: value, marginBottom: value };
    const dirMap: Record<string, string> = { t: 'Top', b: 'Bottom', l: 'Left', r: 'Right' };
    return { [`margin${dirMap[direction]}`]: value };
  }

  const arbitraryGapMatch = className.match(/^gap(-x|-y)?-\[(.+)\]$/);
  if (arbitraryGapMatch) {
    const [, direction, value] = arbitraryGapMatch;
    if (!direction) return { gap: value };
    if (direction === '-x') return { columnGap: value };
    if (direction === '-y') return { rowGap: value };
  }

  // Side and corner radius: rounded-t-xl, rounded-l-[36px], rounded-tr-2xl, rounded-b
  const sideRoundedMatch = className.match(/^rounded-(t|r|b|l|tl|tr|br|bl)(?:-(none|sm|md|lg|xl|2xl|3xl|full|\[.+\]))?$/);
  if (sideRoundedMatch) {
    const [, side, size] = sideRoundedMatch;
    const radius = !size
      ? resolveBorderRadius('DEFAULT', tailwindConfig) || '0.25rem'
      : size.startsWith('[')
        ? size.slice(1, -1)
        : size === 'none'
          ? '0'
          : resolveBorderRadius(size, tailwindConfig) || (TAILWIND_MAP[`rounded-${size}`] as any)?.borderRadius;
    const corners: Record<string, string[]> = {
      t: ['TopLeft', 'TopRight'], r: ['TopRight', 'BottomRight'], b: ['BottomLeft', 'BottomRight'], l: ['TopLeft', 'BottomLeft'],
      tl: ['TopLeft'], tr: ['TopRight'], br: ['BottomRight'], bl: ['BottomLeft'],
    };
    if (radius) return Object.fromEntries(corners[side].map((c) => [`border${c}Radius`, radius]));
  }

  const arbitraryRoundedMatch = className.match(/^rounded-\[(.+)\]$/);
  if (arbitraryRoundedMatch) {
    return { borderRadius: arbitraryRoundedMatch[1] };
  }

  const arbitraryLeadingMatch = className.match(/^leading-\[(.+)\]$/);
  if (arbitraryLeadingMatch) {
    return { lineHeight: arbitraryLeadingMatch[1] };
  }

  const arbitraryTrackingMatch = className.match(/^tracking-\[(.+)\]$/);
  if (arbitraryTrackingMatch) {
    return { letterSpacing: arbitraryTrackingMatch[1] };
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

  // Auto margins: mt-auto, mx-auto, m-auto...
  const autoMarginMatch = className.match(/^m(x|y|t|b|l|r)?-auto$/);
  if (autoMarginMatch) {
    const d = autoMarginMatch[1];
    if (!d) return { margin: 'auto' };
    if (d === 'x') return { marginLeft: 'auto', marginRight: 'auto' };
    if (d === 'y') return { marginTop: 'auto', marginBottom: 'auto' };
    const dirMap: Record<string, string> = { t: 'Top', b: 'Bottom', l: 'Left', r: 'Right' };
    return { [`margin${dirMap[d]}`]: 'auto' };
  }

  // Negative margins: -mt-4, -mx-2
  const negMarginMatch = className.match(/^-m(x|y|t|b|l|r)?-(\d+(?:\.\d+)?|px)$/);
  if (negMarginMatch) {
    const [, d, value] = negMarginMatch;
    const size = '-' + (resolveSpacing(value, tailwindConfig) || SPACING_SCALE[value] || `${parseFloat(value) * 0.25}rem`);
    if (!d) return { margin: size };
    if (d === 'x') return { marginLeft: size, marginRight: size };
    if (d === 'y') return { marginTop: size, marginBottom: size };
    const dirMap: Record<string, string> = { t: 'Top', b: 'Bottom', l: 'Left', r: 'Right' };
    return { [`margin${dirMap[d]}`]: size };
  }

  // Parse padding/margin - try Tailwind config spacing first
  const spacingMatch = className.match(/^(p|m)(x|y|t|b|l|r)?-(\d+(?:\.\d+)?|px)$/);
  if (spacingMatch) {
    const [, type, direction, value] = spacingMatch;

    // Try Tailwind config spacing first
    let size = resolveSpacing(value, tailwindConfig);

    // Fall back to hardcoded scale
    if (!size) {
      size = SPACING_SCALE[value] || `${parseFloat(value) * 0.25}rem`;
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
  const sizeMatch = className.match(/^(w|h|size)-(\d+(?:\.\d+)?)$/);
  if (sizeMatch) {
    const [, prop, value] = sizeMatch;
    let size = resolveSpacing(value, tailwindConfig);
    if (!size) {
      size = SPACING_SCALE[value] || `${parseFloat(value) * 0.25}rem`;
    }
    if (prop === 'size') return { width: size, height: size };
    return { [prop === 'w' ? 'width' : 'height']: size };
  }

  // Parse gap - try Tailwind config spacing first
  const gapMatch = className.match(/^gap(-x|-y)?-(\d+(?:\.\d+)?)$/);
  if (gapMatch) {
    const [, direction, value] = gapMatch;
    let size = resolveSpacing(value, tailwindConfig);
    if (!size) {
      size = SPACING_SCALE[value] || `${parseFloat(value) * 0.25}rem`;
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

  // Parse background opacity
  const bgOpacityMatch = className.match(/^bg-opacity-(\d+)$/);
  if (bgOpacityMatch) {
    return { __bgOpacity: parseInt(bgOpacityMatch[1]) / 100 };
  }

  // Parse text opacity
  const textOpacityMatch = className.match(/^text-opacity-(\d+)$/);
  if (textOpacityMatch) {
    return { __textOpacity: parseInt(textOpacityMatch[1]) / 100 };
  }

  // Parse border opacity
  const borderOpacityMatch = className.match(/^border-opacity-(\d+)$/);
  if (borderOpacityMatch) {
    return { __borderOpacity: parseInt(borderOpacityMatch[1]) / 100 };
  }

  // Parse flex-grow
  const flexGrowMatch = className.match(/^flex-grow(?:-(\d+))?$/);
  if (flexGrowMatch) {
    const value = flexGrowMatch[1] || '1';
    return { flexGrow: parseInt(value) };
  }

  // Parse flex-shrink
  const flexShrinkMatch = className.match(/^flex-shrink(?:-(\d+))?$/);
  if (flexShrinkMatch) {
    const value = flexShrinkMatch[1] || '1';
    return { flexShrink: parseInt(value) };
  }

  // Parse border width (must come before border color to avoid conflicts)
  // Only matches: border, border-0, border-2, border-4, border-8, border-t-2, etc.
  const borderWidthMatch = className.match(/^border(?:-(t|r|b|l|x|y))?(?:-(0|2|4|8))?$/);
  if (borderWidthMatch) {
    const [, side, width] = borderWidthMatch;

    // border without side or width means default 1px border
    if (!side && !width) {
      // This will be handled by border color parser if it has a color
      // Only return here if it's truly just "border"
      if (className === 'border') {
        return { borderWidth: '1px', borderStyle: 'solid' };
      }
    } else {
      // Has explicit side or width
      const borderWidth = width ? `${width}px` : '1px';

      if (!side) {
        return { borderWidth, borderStyle: 'solid' };
      } else if (side === 'x') {
        return { borderLeftWidth: borderWidth, borderRightWidth: borderWidth, borderStyle: 'solid' };
      } else if (side === 'y') {
        return { borderTopWidth: borderWidth, borderBottomWidth: borderWidth, borderStyle: 'solid' };
      } else {
        const sideMap: Record<string, string> = { t: 'Top', r: 'Right', b: 'Bottom', l: 'Left' };
        return { [`border${sideMap[side]}Width`]: borderWidth, borderStyle: 'solid' };
      }
    }
  }

  // Parse positioning: top-4, -top-4, top-[260px], bottom-[-120px], inset-0, inset-x-4, top-full, top-1/2, top-px
  const positionMatch = className.match(/^(-)?(top|right|bottom|left|inset)(?:-(x|y))?-(\d+(?:\.\d+)?|auto|full|px|\d+\/\d+|\[.+\])$/);
  if (positionMatch) {
    const [, neg, prop, axis, value] = positionMatch;
    let size: string;
    if (value.startsWith('[')) size = value.slice(1, -1).replace(/_/g, ' ');
    else if (value === 'auto') size = 'auto';
    else if (value === 'full') size = '100%';
    else if (value === 'px') size = '1px';
    else if (value.includes('/')) {
      const [a, b] = value.split('/').map(Number);
      size = `${(a / b) * 100}%`;
    } else size = resolveSpacing(value, tailwindConfig) || SPACING_SCALE[value] || `${parseFloat(value) * 0.25}rem`;
    if (neg && size !== 'auto') size = size.startsWith('-') ? size.slice(1) : `-${size}`;

    if (prop === 'inset') {
      if (!axis) return { top: size, right: size, bottom: size, left: size };
      if (axis === 'x') return { left: size, right: size };
      return { top: size, bottom: size };
    }
    if (axis) return {};
    return { [prop]: size };
  }

  // Parse rotate
  const rotateMatch = className.match(/^-?rotate-(\d+)$/);
  if (rotateMatch) {
    const degrees = className.startsWith('-') ? `-${rotateMatch[1]}` : rotateMatch[1];
    return { transform: `rotate(${degrees}deg)` };
  }

  // Parse scale
  const scaleMatch = className.match(/^scale(?:-(x|y))?-(\d+)$/);
  if (scaleMatch) {
    const [, axis, value] = scaleMatch;
    const scale = parseInt(value) / 100;
    if (!axis) {
      return { transform: `scale(${scale})` };
    } else if (axis === 'x') {
      return { transform: `scaleX(${scale})` };
    } else if (axis === 'y') {
      return { transform: `scaleY(${scale})` };
    }
  }

  // Parse translate (including arbitrary values like translate-x-[896px])
  const translateMatch = className.match(/^-?translate-(x|y)-(\d+(?:\.\d+)?|1\/2|1\/3|2\/3|1\/4|3\/4|full|\[.+\])$/);
  if (translateMatch) {
    const isNegative = className.startsWith('-');
    const [, axis, value] = translateMatch;

    let size: string;
    if (value.startsWith('[') && value.endsWith(']')) {
      // Arbitrary value like [896px] or [50%]
      size = value.slice(1, -1);
    } else if (value === '1/2') size = '50%';
    else if (value === '1/3') size = '33.333333%';
    else if (value === '2/3') size = '66.666667%';
    else if (value === '1/4') size = '25%';
    else if (value === '3/4') size = '75%';
    else if (value === 'full') size = '100%';
    else size = resolveSpacing(value, tailwindConfig) || SPACING_SCALE[value] || `${parseFloat(value) * 0.25}rem`;

    if (isNegative && !size.startsWith('-')) size = `-${size}`;

    if (axis === 'x') {
      return { transform: `translateX(${size})` };
    } else if (axis === 'y') {
      return { transform: `translateY(${size})` };
    }
  }

  // Parse skew
  const skewMatch = className.match(/^-?skew-(x|y)-(\d+)$/);
  if (skewMatch) {
    const isNegative = className.startsWith('-');
    const [, axis, degrees] = skewMatch;
    const deg = isNegative ? `-${degrees}deg` : `${degrees}deg`;

    if (axis === 'x') {
      return { transform: `skewX(${deg})` };
    } else if (axis === 'y') {
      return { transform: `skewY(${deg})` };
    }
  }

  // Parse font family
  const fontFamilyMatch = className.match(/^font-(sans|serif|mono)$/);
  if (fontFamilyMatch) {
    const fontType = fontFamilyMatch[1];

    // Try to get font from loopwindConfig
    if (loopwindConfig?.fonts?.[fontType]) {
      const fontDef = loopwindConfig.fonts[fontType];

      // Handle both formats: string[] or { family: string[], files: [...] }
      let fontFamily: string;
      if (Array.isArray(fontDef)) {
        fontFamily = fontDef.join(', ');
      } else if (typeof fontDef === 'object' && fontDef.family) {
        fontFamily = fontDef.family.join(', ');
      } else {
        fontFamily = String(fontDef);
      }

      return { fontFamily };
    }

    // Fallback to system defaults (Inter is bundled with loopwind)
    const fallbacks: Record<string, string> = {
      'sans': 'Inter, system-ui, -apple-system, sans-serif',
      'serif': 'Georgia, serif',
      'mono': 'Geist Mono, monospace',
    };
    return { fontFamily: fallbacks[fontType] };
  }

  // Parse colors with optional opacity modifier (e.g., bg-primary/50, text-muted/80)
  const bgMatch = className.match(/^bg-([\w-]+)(?:\/(\d+))?$/);
  if (bgMatch) {
    const colorName = bgMatch[1];
    const opacityValue = bgMatch[2];

    // Try Tailwind config
    let color = resolveColor(colorName, tailwindConfig);

    // Try loopwind.json
    if (!color && loopwindConfig?.colors?.[colorName]) {
      color = loopwindConfig.colors[colorName];
    }

    if (color) {
      // Apply opacity modifier if present
      if (opacityValue) {
        const opacity = parseInt(opacityValue) / 100;
        const rgba = colorWithOpacity(color, opacity);
        return { background: rgba };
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

    // Try loopwind.json
    if (!color && loopwindConfig?.colors?.[colorName]) {
      color = loopwindConfig.colors[colorName];
    }

    if (color) {
      // Apply opacity modifier if present
      if (opacityValue) {
        const opacity = parseInt(opacityValue) / 100;
        const rgba = colorWithOpacity(color, opacity);
        return { color: rgba };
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
      let borderColor = loopwindConfig?.colors?.border || '#e5e7eb';
      if (opacityValue) {
        const opacity = parseInt(opacityValue) / 100;
        const rgba = colorWithOpacity(borderColor, opacity);
        return { borderStyle: 'solid', borderColor: rgba, __borderColor: true } as any;
      }
      return { borderWidth: '1px', borderStyle: 'solid', borderColor };
    }

    // Try Tailwind config
    let color = resolveColor(colorName, tailwindConfig);

    // Try loopwind.json
    if (!color && loopwindConfig?.colors?.[colorName]) {
      color = loopwindConfig.colors[colorName];
    }

    if (color) {
      if (opacityValue) {
        const opacity = parseInt(opacityValue) / 100;
        const rgba = colorWithOpacity(color, opacity);
        return { borderStyle: 'solid', borderColor: rgba, __borderColor: true } as any;
      }
      return { borderStyle: 'solid', borderColor: color, __borderColor: true } as any;
    }
  }

  if ((bgMatch || textMatch || (borderMatch && borderMatch[1])) && !/^bg-(gradient|linear)-to-/.test(className)) warnUnknownColor(className);

  // Note: Gradient classes need to be processed together
  // We'll mark them for batch processing in the tw() function
  // Supports both Tailwind v3 (bg-gradient-to-*) and v4 (bg-linear-to-*) syntax
  const gradientMatch = className.match(/^bg-(?:gradient|linear)-to-(t|b|l|r|tr|tl|br|bl)$/);
  if (gradientMatch) {
    // Normalize to bg-gradient-to-* format for the direction map
    const normalizedClass = className.replace('bg-linear-to-', 'bg-gradient-to-');
    return { __gradientDirection: normalizedClass };
  }

  const gradientStopMatch = className.match(/^(from|via|to)-([\w-]+)(?:\/(\d+))?$/);
  if (gradientStopMatch) {
    const [, position, colorName, opacityValue] = gradientStopMatch;

    // Try Tailwind config
    let color = resolveColor(colorName, tailwindConfig);

    // Try loopwind.json
    if (!color && loopwindConfig?.colors?.[colorName]) {
      color = loopwindConfig.colors[colorName];
    }

    if (color) {
      let finalColor = color;
      if (opacityValue) {
        const opacity = parseInt(opacityValue) / 100;
        const rgba = colorWithOpacity(color, opacity);
        finalColor = rgba;
      }
      return { [`__gradient${position.charAt(0).toUpperCase() + position.slice(1)}`]: finalColor };
    }
    warnUnknownColor(className);
  }

  return {};
}

/**
 * Convert Tailwind classes to inline styles
 * Usage: <div style={tw('flex items-center justify-between p-4')} />
 */
/**
 * Convert hex color to rgba
 */
/** True for arbitrary values that are colors (hex, rgb, hsl, oklch, ...) rather than sizes */
function isCssColor(value: string): boolean {
  return /^(#[0-9a-fA-F]{3,8}|(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(.*\)|transparent|currentColor)$/.test(value.trim());
}

/** Apply a Tailwind opacity modifier (/50) to an arbitrary color when possible */
function withOpacity(color: string, alpha?: string): string {
  if (!alpha) return color;
  const opacity = Math.max(0, Math.min(100, parseInt(alpha, 10))) / 100;
  return colorWithOpacity(color, opacity);
}

function hexToRgba(hex: string, opacity: number): string {
  const cleanHex = hex.replace('#', '');
  const r = parseInt(cleanHex.substring(0, 2), 16);
  const g = parseInt(cleanHex.substring(2, 4), 16);
  const b = parseInt(cleanHex.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

/**
 * Interpolate linearly between spring keyframes
 * Based on CSS linear() spring easing
 */
function interpolateSpringKeyframes(t: number): number {
  // Spring keyframes: [progress, value] pairs
  const keyframes: [number, number][] = [
    [0, 0],
    [0.0115, 0.0069],
    [0.023, 0.026],
    [0.0518, 0.1135],
    [0.0778, 0.2229],
    [0.1584, 0.5977],
    [0.1783, 0.7014],
    [0.1982, 0.7904],
    [0.2181, 0.8641],
    [0.238, 0.9228],
    [0.288, 0.9676],
    [0.3168, 1.0032],
    [0.3367, 1.0225],
    [0.3629, 1.0352],
    [0.3888, 1.0431],
    [0.4205, 1.046],
    [0.4435, 1.0448],
    [0.4723, 1.0407],
    [0.6163, 1.0118],
    [0.6941, 1.0025],
    [0.8035, 0.9981],
    [0.9994, 0.9992],
    [1, 1]
  ];

  // Find the two keyframes to interpolate between
  for (let i = 0; i < keyframes.length - 1; i++) {
    const [t1, v1] = keyframes[i];
    const [t2, v2] = keyframes[i + 1];

    if (t >= t1 && t <= t2) {
      // Linear interpolation between keyframes
      const progress = (t - t1) / (t2 - t1);
      return v1 + (v2 - v1) * progress;
    }
  }

  return t < 0.5 ? 0 : 1;
}

/**
 * Generate a spring easing function with custom parameters
 * Based on kvin.me/css-springs implementation
 * @param mass - Mass of the spring (default: 1)
 * @param stiffness - Stiffness of the spring (default: 100)
 * @param damping - Damping coefficient (default: 10)
 * @param velocity - Initial velocity (default: 0)
 * @returns Spring easing function
 */
function generateSpringEasing(mass = 1, stiffness = 100, damping = 10, velocity = 0): (t: number) => number {
  const w0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  const wd = zeta < 1 ? w0 * Math.sqrt(1 - zeta * zeta) : 0;
  const b = zeta < 1 ? (zeta * w0 + -velocity) / wd : -velocity + w0;

  function solver(t: number): number {
    let result: number;
    if (zeta < 1) {
      result = Math.exp(-t * zeta * w0) * (1 * Math.cos(wd * t) + b * Math.sin(wd * t));
    } else {
      result = (1 + b * t) * Math.exp(-t * w0);
    }
    return 1 - result;
  }

  // Calculate ideal duration (when spring settles)
  const duration = (() => {
    const step = 1 / 6;
    let time = 0;

    while (true) {
      if (Math.abs(1 - solver(time)) < 0.001) {
        const restStart = time;
        let restSteps = 1;
        while (true) {
          time += step;
          if (Math.abs(1 - solver(time)) >= 0.001) break;
          restSteps++;
          if (restSteps === 16) return restStart;
        }
      }
      time += step;
    }
  })();

  // Return easing function normalized to 0-1 range
  return (t: number) => solver(duration * t);
}

/**
 * Intelligently merge multiple transform functions
 * Instead of concatenating "scale(0.8) scale(1.05)", this combines them properly:
 * - scale: multiply values together (0.8 * 1.05 = 0.84)
 * - rotate: add degrees together
 * - translate: add distances together
 * - skew: add degrees together
 */
function mergeTransforms(transforms: string[]): string {
  const merged = {
    scaleX: 1,
    scaleY: 1,
    scale: null as number | null,
    rotate: 0,
    translateX: 0,
    translateY: 0,
    skewX: 0,
    skewY: 0,
  };

  const percentTranslates: string[] = [];
  // Parse each transform and accumulate values
  for (const transform of transforms) {
    // Match transform functions like "scale(1.05)", "rotate(45deg)", "translateX(10px)"
    const functions = transform.match(/(\w+)\(([^)]+)\)/g) || [];

    for (const fn of functions) {
      const match = fn.match(/(\w+)\(([^)]+)\)/);
      if (!match) continue;

      const [, name, value] = match;
      const numValue = parseFloat(value);

      if (isNaN(numValue)) continue;

      switch (name) {
        case 'scale':
          // Uniform scale - multiply into both scaleX and scaleY
          merged.scale = merged.scale === null ? numValue : merged.scale * numValue;
          break;
        case 'scaleX':
          merged.scaleX *= numValue;
          break;
        case 'scaleY':
          merged.scaleY *= numValue;
          break;
        case 'rotate':
          merged.rotate += numValue;
          break;
        case 'translateX':
        case 'translateY': {
          // rem/em are 16px; percentages can't be added to px, so they are kept as they are
          const unit = (value.trim().match(/[a-z%]+$/i) || [''])[0].toLowerCase();
          if (unit === '%') { percentTranslates.push(fn); break; }
          const px = unit === 'rem' || unit === 'em' ? numValue * 16 : numValue;
          if (name === 'translateX') merged.translateX += px;
          else merged.translateY += px;
          break;
        }
        case 'skewX':
          merged.skewX += numValue;
          break;
        case 'skewY':
          merged.skewY += numValue;
          break;
      }
    }
  }

  // Build final transform string
  const parts: string[] = [];

  // If we have a uniform scale, use that for both axes
  if (merged.scale !== null) {
    const finalScaleX = merged.scaleX * merged.scale;
    const finalScaleY = merged.scaleY * merged.scale;

    if (finalScaleX !== 1 || finalScaleY !== 1) {
      if (finalScaleX === finalScaleY) {
        parts.push(`scale(${finalScaleX})`);
      } else {
        if (finalScaleX !== 1) parts.push(`scaleX(${finalScaleX})`);
        if (finalScaleY !== 1) parts.push(`scaleY(${finalScaleY})`);
      }
    }
  } else {
    // No uniform scale, just use scaleX/scaleY
    if (merged.scaleX !== 1 || merged.scaleY !== 1) {
      if (merged.scaleX === merged.scaleY) {
        parts.push(`scale(${merged.scaleX})`);
      } else {
        if (merged.scaleX !== 1) parts.push(`scaleX(${merged.scaleX})`);
        if (merged.scaleY !== 1) parts.push(`scaleY(${merged.scaleY})`);
      }
    }
  }

  if (merged.rotate !== 0) {
    parts.push(`rotate(${merged.rotate}deg)`);
  }

  if (merged.translateX !== 0 || merged.translateY !== 0) {
    if (merged.translateX === 0) {
      parts.push(`translateY(${merged.translateY}px)`);
    } else if (merged.translateY === 0) {
      parts.push(`translateX(${merged.translateX}px)`);
    } else {
      parts.push(`translate(${merged.translateX}px, ${merged.translateY}px)`);
    }
  }

  parts.push(...percentTranslates);

  if (merged.skewX !== 0) {
    parts.push(`skewX(${merged.skewX}deg)`);
  }

  if (merged.skewY !== 0) {
    parts.push(`skewY(${merged.skewY}deg)`);
  }

  return parts.join(' ');
}

// Easing functions for animations
const easingFunctions: Record<string, (t: number) => number> = {
  'linear': (t) => t,
  // The familiar names use the motion curves, so every move ends in a long, soft settle
  'ease-in': bezier('leave'),
  'ease-out': bezier('arrive'),
  'ease-in-out': bezier('travel'),
  // Motion curves by name (see easing.ts): ease-arrive is the default for enter-*, ease-leave for exit-*
  ...Object.fromEntries((Object.keys(CURVES) as CurveName[]).map((n) => [`ease-${n}`, bezier(n)])),
  'ease-in-cubic': (t) => t * t * t,
  'ease-out-cubic': (t) => (--t) * t * t + 1,
  'ease-in-out-cubic': (t) => t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1,
  'ease-in-quart': (t) => t * t * t * t,
  'ease-out-quart': (t) => 1 - (--t) * t * t * t,
  'ease-in-out-quart': (t) => t < 0.5 ? 8 * t * t * t * t : 1 - 8 * (--t) * t * t * t,
  'ease-spring': interpolateSpringKeyframes,
};

// Animation context for video frames
export interface AnimationContext {
  progress?: number;  // 0-1 progress through video
  frame?: number;     // Current frame number
  totalFrames?: number; // Total frames in video
  durationMs?: number;  // Total duration in milliseconds
}

/**
 * Parse a time value that can be:
 * - Plain number: 500 (milliseconds)
 * - Bracketed ms: [500ms]
 * - Bracketed seconds: [0.5s]
 * Returns milliseconds
 */
function parseTimeValue(value: string): number {
  // Check for bracketed format
  if (value.startsWith('[') && value.endsWith(']')) {
    const inner = value.slice(1, -1);
    if (inner.endsWith('ms')) {
      return parseFloat(inner.slice(0, -2));
    } else if (inner.endsWith('s')) {
      return parseFloat(inner.slice(0, -1)) * 1000;
    }
    // Fall back to treating it as ms
    return parseFloat(inner);
  }
  // Plain number = milliseconds
  return parseFloat(value);
}

/**
 * Parse animation classes and return computed styles
 * Supports:
 * - Enter animations: enter-fade-in/0/500 (start 0ms, duration 500ms)
 * - Exit animations: exit-fade-out/2500/500 (start 2500ms, duration 500ms)
 * - Loop animations: loop-fade/500 (loop every 500ms)
 * - Animate aliases: animate-fade-in/0/500 (alias for enter-*, LLM-friendly)
 *   - Special case: animate-ping behaves like loop-ping
 * - Bracketed values: enter-fade-in/[0.6s]/[1.5s]
 * - Utility-based animations: enter-translate-x-5, loop-opacity-50, exit-rotate-45, etc.
 *   - Supports: translate-x/y, opacity, scale, rotate, skew-x/y
 *   - Negative values: -translate-x-5, -rotate-45, -scale-50
 *   - Works with all prefixes: enter-, exit-, loop-, animate-
 *   - Works with /start/duration syntax: enter-translate-x-5/0/800
 * - SVG stroke animations: enter-stroke-dash-[300], exit-stroke-dash-[300], loop-stroke-dash-[300]
 *   - Animates strokeDashoffset for drawing/erasing effects
 *   - Requires path length in brackets: stroke-dash-[300]
 */
function parseAnimationClass(
  className: string,
  context: AnimationContext,
  easing: string,
  customEasingFunctions: Record<string, (t: number) => number> = {}
): { opacity?: number; transform?: string; transformOrigin?: string; strokeDasharray?: number | string; strokeDashoffset?: number } | null {
  const { frame = 0, totalFrames = 100, durationMs = 3000 } = context;
  const allEasingFunctions = { ...easingFunctions, ...customEasingFunctions };
  const easeFn = allEasingFunctions[easing] || allEasingFunctions['ease-arrive'];

  // Convert current frame to milliseconds
  const currentMs = (frame / totalFrames) * durationMs;

  // Match stroke-dash animations: enter-stroke-dash-[length], exit-stroke-dash-[length], loop-stroke-dash-[length]
  const strokeDashMatch = className.match(/^(enter|exit|loop)-stroke-dash-\[(.+?)\](?:\/(\[[\d.]+(?:ms|s)?]|\d+)(?:\/(\[[\d.]+(?:ms|s)?]|\d+))?)?$/);
  if (strokeDashMatch) {
    const [, mode, lengthStr, startStr, durationStr] = strokeDashMatch;
    const pathLength = parseFloat(lengthStr);

    if (isNaN(pathLength)) return null;

    if (mode === 'enter') {
      const startMs = startStr ? parseTimeValue(startStr) : 0;
      const animDurationMs = durationStr ? parseTimeValue(durationStr) : durationMs;
      const endMs = startMs + animDurationMs;

      let localProgress = 0;
      if (currentMs <= startMs) {
        localProgress = 0;
      } else if (currentMs >= endMs) {
        localProgress = 1;
      } else {
        localProgress = (currentMs - startMs) / animDurationMs;
      }

      const easedProgress = easeFn(localProgress);

      // Draw from 0% to 100%: offset goes from pathLength to 0
      return {
        strokeDasharray: pathLength,
        strokeDashoffset: pathLength * (1 - easedProgress)
      };
    }

    if (mode === 'exit') {
      const startMs = startStr ? parseTimeValue(startStr) : 0;
      const animDurationMs = durationStr ? parseTimeValue(durationStr) : durationMs;
      const endMs = startMs + animDurationMs;

      let localProgress = 0;
      if (currentMs <= startMs) {
        localProgress = 0;
      } else if (currentMs >= endMs) {
        localProgress = 1;
      } else {
        localProgress = (currentMs - startMs) / animDurationMs;
      }

      const easedProgress = easeFn(localProgress);

      // Erase from 100% to 0%: offset goes from 0 to pathLength
      return {
        strokeDasharray: pathLength,
        strokeDashoffset: pathLength * easedProgress
      };
    }

    if (mode === 'loop') {
      const loopDurationMs = startStr ? parseTimeValue(startStr) : 1000;
      const loopProgress = (currentMs % loopDurationMs) / loopDurationMs;

      // Oscillate: draw in first half, erase in second half
      const offset = loopProgress < 0.5
        ? pathLength * (1 - loopProgress * 2)  // Draw: 1 -> 0
        : pathLength * ((loopProgress - 0.5) * 2);  // Erase: 0 -> 1

      return {
        strokeDasharray: pathLength,
        strokeDashoffset: offset
      };
    }
  }

  // Match enter animations: enter-{type} or enter-{type}/{start}/{duration}
  // Supports both plain numbers and bracketed values like [0.6s]
  const enterMatch = className.match(/^enter-((?:[\w-]|\[[^\]\/]+\])+?(?:(?<=-\d)\/[234])?)(?:\/(\[[\d.]+(?:ms|s)?\]|\d+)\/(\[[\d.]+(?:ms|s)?\]|\d+))?$/);
  if (enterMatch) {
    const [, type, startStr, durationStr] = enterMatch;
    const startMs = startStr ? parseTimeValue(startStr) : 0;
    const animDurationMs = durationStr ? parseTimeValue(durationStr) : durationMs;
    const endMs = startMs + animDurationMs;

    // Calculate local progress within this animation's window
    let localProgress = 0;
    if (currentMs <= startMs) {
      localProgress = 0;
    } else if (currentMs >= endMs) {
      localProgress = 1;
    } else {
      localProgress = (currentMs - startMs) / animDurationMs;
    }

    // Apply easing
    const easedProgress = easeFn(localProgress);

    // Generate styles based on animation type
    return getEnterAnimationStyles(type, easedProgress);
  }

  // Match exit animations: exit-{type} or exit-{type}/{start}/{duration}
  const exitMatch = className.match(/^exit-((?:[\w-]|\[[^\]\/]+\])+?(?:(?<=-\d)\/[234])?)(?:\/(\[[\d.]+(?:ms|s)?\]|\d+)\/(\[[\d.]+(?:ms|s)?\]|\d+))?$/);
  if (exitMatch) {
    const [, type, startStr, durationStr] = exitMatch;
    const startMs = startStr ? parseTimeValue(startStr) : 0;
    const animDurationMs = durationStr ? parseTimeValue(durationStr) : durationMs;
    const endMs = startMs + animDurationMs;

    // Calculate local progress within this animation's window
    let localProgress = 0;
    if (currentMs <= startMs) {
      localProgress = 0;
    } else if (currentMs >= endMs) {
      localProgress = 1;
    } else {
      localProgress = (currentMs - startMs) / animDurationMs;
    }

    // Apply easing
    const easedProgress = easeFn(localProgress);

    // Generate styles based on animation type
    return getExitAnimationStyles(type, easedProgress);
  }

  // Match loop animations: loop-{type}, loop-{type}/{loopDuration}, or loop-{type}/{loopDuration}/{delay}
  const loopMatch = className.match(/^loop-((?:[\w-]|\[[^\]\/]+\])+?(?:(?<=-\d)\/[234])?)(?:\/(\[[\d.]+(?:ms|s)?\]|\d+)(?:\/(\[[\d.]+(?:ms|s)?\]|\d+))?)?$/);
  if (loopMatch) {
    const [, type, loopDurationStr, delayStr] = loopMatch;
    const loopDurationMs = loopDurationStr ? parseTimeValue(loopDurationStr) : 1000;
    const delayMs = delayStr ? parseTimeValue(delayStr) : 0;

    // Calculate position within loop (0-1), offset by delay
    // The delay shifts the phase of the loop, creating stagger effects
    const offsetMs = currentMs - delayMs;
    const loopProgress = ((offsetMs % loopDurationMs) + loopDurationMs) % loopDurationMs / loopDurationMs;

    return getLoopAnimationStyles(type, loopProgress);
  }

  // Match animate-* as an alias for enter-* (for LLM-generated classes)
  // Supports: animate-{type} or animate-{type}/{start}/{duration}
  const animateMatch = className.match(/^animate-((?:[\w-]|\[[^\]\/]+\])+?(?:(?<=-\d)\/[234])?)(?:\/(\[[\d.]+(?:ms|s)?\]|\d+)\/(\[[\d.]+(?:ms|s)?\]|\d+))?$/);
  if (animateMatch) {
    const [, type, startStr, durationStr] = animateMatch;
    const startMs = startStr ? parseTimeValue(startStr) : 0;
    const animDurationMs = durationStr ? parseTimeValue(durationStr) : durationMs;
    const endMs = startMs + animDurationMs;

    // Calculate local progress within this animation's window
    let localProgress = 0;
    if (currentMs <= startMs) {
      localProgress = 0;
    } else if (currentMs >= endMs) {
      localProgress = 1;
    } else {
      localProgress = (currentMs - startMs) / animDurationMs;
    }

    // Apply easing
    const easedProgress = easeFn(localProgress);

    // Special case: animate-ping should behave like loop-ping
    if (type === 'ping') {
      const loopDurationMs = startStr ? parseTimeValue(startStr) : 1000;
      const loopProgress = (currentMs % loopDurationMs) / loopDurationMs;
      return getLoopAnimationStyles('ping', loopProgress);
    }

    // Otherwise treat as enter animation
    return getEnterAnimationStyles(type, easedProgress);
  }

  return null;
}

/**
 * Convert Tailwind spacing scale to pixels
 * https://tailwindcss.com/docs/customizing-spacing
 */
function spacingToPx(value: string): number {
  const n = parseFloat(value);
  // Tailwind spacing: 1 = 0.25rem = 4px
  return n * 4;
}

/**
 * Parse Tailwind spacing value to CSS value with units
 * Supports: numeric (5 → 20px), keywords (full → 100%), fractions (1/2 → 50%), brackets ([20px] → 20px)
 * https://tailwindcss.com/docs/translate
 */
function parseSpacingValue(value: string): string {
  // Handle bracket notation: [20px], [5rem], [10%]
  const bracketMatch = value.match(/^\[(.+)\]$/);
  if (bracketMatch) {
    const innerValue = bracketMatch[1];
    // If it's rem, convert to px (1rem = 16px)
    if (innerValue.endsWith('rem')) {
      const rem = parseFloat(innerValue);
      return `${rem * 16}px`;
    }
    // Otherwise return as-is (supports px, %, etc.)
    return innerValue;
  }

  // Handle keywords
  if (value === 'full') return '100%';

  // Handle fractions: 1/2, 1/3, 2/3, 1/4, 3/4, etc.
  const fractionMatch = value.match(/^(\d+)\/(\d+)$/);
  if (fractionMatch) {
    const numerator = parseFloat(fractionMatch[1]);
    const denominator = parseFloat(fractionMatch[2]);
    const percentage = (numerator / denominator) * 100;
    return `${percentage}%`;
  }

  // Handle numeric values (Tailwind spacing scale)
  const n = parseFloat(value);
  if (!isNaN(n)) {
    return `${n * 4}px`; // Tailwind spacing: 1 = 0.25rem = 4px
  }

  // Fallback to 0px for invalid values
  return '0px';
}

/**
 * Convert Tailwind scale value to decimal
 * https://tailwindcss.com/docs/scale
 */
function scaleToDecimal(value: string): number {
  const n = parseFloat(value);
  // Scale: 0=0, 50=0.5, 100=1, 150=1.5, etc.
  return n / 100;
}

/**
 * Convert Tailwind opacity value to decimal
 * https://tailwindcss.com/docs/opacity
 */
function opacityToDecimal(value: string): number {
  const n = parseFloat(value);
  // Opacity: 0=0, 50=0.5, 100=1
  return n / 100;
}

/**
 * Parse dynamic utility-based animation
 * Supports:
 * - translate-x-5, translate-y-10 (numeric scale)
 * - translate-x-full, translate-y-1/2 (keywords and fractions)
 * - translate-x-[20px], translate-y-[5rem] (arbitrary values)
 * - scale-50, opacity-50, rotate-45, skew-x-12, etc.
 * Returns null if not a utility animation
 */
function parseUtilityAnimation(
  type: string,
  easedProgress: number,
  mode: 'enter' | 'exit' | 'loop'
): { opacity?: number; transform?: string } | null {
  // Match translate-x-{n}, translate-y-{n}
  const translateMatch = type.match(/^-?translate-([xy])-(.+)$/);
  if (translateMatch) {
    const [, axis, value] = translateMatch;
    const isNegative = type.startsWith('-');
    const cssValue = parseSpacingValue(value);

    // Extract numeric value and unit
    const numericMatch = cssValue.match(/^(-?[\d.]+)(.*)$/);
    if (!numericMatch) return null;

    const numericValue = parseFloat(numericMatch[1]) * (isNegative ? -1 : 1);
    const unit = numericMatch[2];

    if (mode === 'enter') {
      // Enter animations go FROM the offset TO natural position (0)
      const currentValue = numericValue * (1 - easedProgress);
      return { transform: axis === 'x' ? `translateX(${currentValue}${unit})` : `translateY(${currentValue}${unit})` };
    } else if (mode === 'exit') {
      // Exit animations go FROM natural position (0) TO the offset
      const currentValue = numericValue * easedProgress;
      return { transform: axis === 'x' ? `translateX(${currentValue}${unit})` : `translateY(${currentValue}${unit})`, opacity: 1 - easedProgress };
    } else if (mode === 'loop') {
      // Loop oscillates back and forth
      const currentValue = Math.sin(easedProgress * Math.PI * 2) * numericValue;
      return { transform: axis === 'x' ? `translateX(${currentValue}${unit})` : `translateY(${currentValue}${unit})` };
    }
  }

  // Match opacity-{n}
  const opacityMatch = type.match(/^opacity-(.+)$/);
  if (opacityMatch) {
    const [, value] = opacityMatch;
    const targetOpacity = opacityToDecimal(value);

    if (mode === 'enter') {
      return { opacity: targetOpacity * easedProgress };
    } else if (mode === 'exit') {
      return { opacity: targetOpacity * (1 - easedProgress) };
    } else if (mode === 'loop') {
      // Loop pulses opacity
      const pulse = 0.5 + Math.sin(easedProgress * Math.PI * 2) * 0.5;
      return { opacity: targetOpacity * pulse };
    }
  }

  // Match scale-{n}
  // Numbers only, so presets like scale-in / scale-out fall through to their own animations
  const scaleMatch = type.match(/^-?scale-(\d+(?:\.\d+)?)$/);
  if (scaleMatch) {
    const [, value] = scaleMatch;
    const isNegative = type.startsWith('-');
    const targetScale = scaleToDecimal(value) * (isNegative ? -1 : 1);

    if (mode === 'enter') {
      const currentScale = targetScale * easedProgress;
      return { transform: `scale(${currentScale})` };
    } else if (mode === 'exit') {
      const currentScale = 1 + (targetScale - 1) * easedProgress;
      return { transform: `scale(${currentScale})`, opacity: 1 - easedProgress };
    } else if (mode === 'loop') {
      // Loop pulses scale
      const pulse = 1 + Math.sin(easedProgress * Math.PI * 2) * (targetScale - 1);
      return { transform: `scale(${pulse})` };
    }
  }

  // Match rotate-{n}
  const rotateMatch = type.match(/^-?rotate-(\d+(?:\.\d+)?)$/);
  if (rotateMatch) {
    const [, value] = rotateMatch;
    const isNegative = type.startsWith('-');
    const degrees = parseFloat(value) * (isNegative ? -1 : 1);

    if (mode === 'enter') {
      const currentDeg = degrees * easedProgress;
      return { transform: `rotate(${currentDeg}deg)` };
    } else if (mode === 'exit') {
      const currentDeg = degrees * easedProgress;
      return { transform: `rotate(${currentDeg}deg)`, opacity: 1 - easedProgress };
    } else if (mode === 'loop') {
      // Loop rotates continuously
      const currentDeg = easedProgress * degrees;
      return { transform: `rotate(${currentDeg}deg)` };
    }
  }

  // Match skew-x-{n}, skew-y-{n}
  const skewMatch = type.match(/^-?skew-([xy])-(\d+(?:\.\d+)?)$/);
  if (skewMatch) {
    const [, axis, value] = skewMatch;
    const isNegative = type.startsWith('-');
    const degrees = parseFloat(value) * (isNegative ? -1 : 1);

    if (mode === 'enter') {
      const currentDeg = degrees * easedProgress;
      return { transform: axis === 'x' ? `skewX(${currentDeg}deg)` : `skewY(${currentDeg}deg)` };
    } else if (mode === 'exit') {
      const currentDeg = degrees * easedProgress;
      return { transform: axis === 'x' ? `skewX(${currentDeg}deg)` : `skewY(${currentDeg}deg)`, opacity: 1 - easedProgress };
    } else if (mode === 'loop') {
      // Loop oscillates skew
      const currentDeg = Math.sin(easedProgress * Math.PI * 2) * degrees;
      return { transform: axis === 'x' ? `skewX(${currentDeg}deg)` : `skewY(${currentDeg}deg)` };
    }
  }

  return null;
}

/**
 * Get styles for enter animations
 */
function getEnterAnimationStyles(
  type: string,
  easedProgress: number
): { opacity?: number; transform?: string; transformOrigin?: string } | null {
  // Check if this is a utility-based animation first
  const utilityResult = parseUtilityAnimation(type, easedProgress, 'enter');
  if (utilityResult) {
    return utilityResult;
  }

  switch (type) {
    case 'fade-in':
      return { opacity: easedProgress };

    case 'slide-up':
      return { transform: `translateY(${(1 - easedProgress) * 100}px)`, opacity: easedProgress };
    case 'slide-down':
      return { transform: `translateY(${(1 - easedProgress) * -100}px)`, opacity: easedProgress };
    case 'slide-left':
      return { transform: `translateX(${(1 - easedProgress) * -100}px)`, opacity: easedProgress };
    case 'slide-right':
      return { transform: `translateX(${(1 - easedProgress) * 100}px)`, opacity: easedProgress };

    case 'fade-in-up':
      return { transform: `translateY(${(1 - easedProgress) * 30}px)`, opacity: easedProgress };
    case 'fade-in-down':
      return { transform: `translateY(${(1 - easedProgress) * -30}px)`, opacity: easedProgress };
    case 'fade-in-left':
      return { transform: `translateX(${(1 - easedProgress) * -30}px)`, opacity: easedProgress };
    case 'fade-in-right':
      return { transform: `translateX(${(1 - easedProgress) * 30}px)`, opacity: easedProgress };

    case 'scale-in':
      return { transform: `scale(${0.5 + easedProgress * 0.5})`, opacity: easedProgress };

    case 'zoom-in':
      return { transform: `scale(${easedProgress})`, opacity: easedProgress };

    case 'rotate-in':
      return { transform: `rotate(${(1 - easedProgress) * -180}deg)`, opacity: easedProgress };

    case 'flip-in-x':
      return { transform: `perspective(400px) rotateX(${(1 - easedProgress) * 90}deg)`, opacity: easedProgress };
    case 'flip-in-y':
      return { transform: `perspective(400px) rotateY(${(1 - easedProgress) * 90}deg)`, opacity: easedProgress };

    // Bounce entrance animations
    case 'bounce-in': {
      const bounce = easedProgress < 0.7
        ? easedProgress / 0.7 * 1.1
        : 1.1 - Math.sin((easedProgress - 0.7) / 0.3 * Math.PI / 2) * 0.1;
      return { transform: `scale(${bounce})`, opacity: Math.min(1, easedProgress * 2) };
    }
    case 'bounce-in-up': {
      const bounceY = easedProgress < 0.7
        ? (1 - easedProgress / 0.7) * 50 - (easedProgress / 0.7) * 8
        : -8 + (easedProgress - 0.7) / 0.3 * 8;
      return { transform: `translateY(${bounceY}px)`, opacity: Math.min(1, easedProgress * 2) };
    }
    case 'bounce-in-down': {
      const bounceY = easedProgress < 0.7
        ? (1 - easedProgress / 0.7) * -50 + (easedProgress / 0.7) * 8
        : 8 - (easedProgress - 0.7) / 0.3 * 8;
      return { transform: `translateY(${bounceY}px)`, opacity: Math.min(1, easedProgress * 2) };
    }
    case 'bounce-in-left': {
      const bounceX = easedProgress < 0.7
        ? (1 - easedProgress / 0.7) * -50 + (easedProgress / 0.7) * 8
        : 8 - (easedProgress - 0.7) / 0.3 * 8;
      return { transform: `translateX(${bounceX}px)`, opacity: Math.min(1, easedProgress * 2) };
    }
    case 'bounce-in-right': {
      const bounceX = easedProgress < 0.7
        ? (1 - easedProgress / 0.7) * 50 - (easedProgress / 0.7) * 8
        : -8 + (easedProgress - 0.7) / 0.3 * 8;
      return { transform: `translateX(${bounceX}px)`, opacity: Math.min(1, easedProgress * 2) };
    }

    default:
      return null;
  }
}

/**
 * Get styles for exit animations
 */
function getExitAnimationStyles(
  type: string,
  easedProgress: number
): { opacity?: number; transform?: string; transformOrigin?: string } | null {
  // Check if this is a utility-based animation first
  const utilityResult = parseUtilityAnimation(type, easedProgress, 'exit');
  if (utilityResult) {
    return utilityResult;
  }

  switch (type) {
    case 'fade-out':
      return { opacity: 1 - easedProgress };

    case 'slide-up':
      return { transform: `translateY(${easedProgress * -100}px)`, opacity: 1 - easedProgress };
    case 'slide-down':
      return { transform: `translateY(${easedProgress * 100}px)`, opacity: 1 - easedProgress };
    case 'slide-left':
      return { transform: `translateX(${easedProgress * -100}px)`, opacity: 1 - easedProgress };
    case 'slide-right':
      return { transform: `translateX(${easedProgress * 100}px)`, opacity: 1 - easedProgress };

    case 'fade-out-up':
      return { transform: `translateY(${easedProgress * -30}px)`, opacity: 1 - easedProgress };
    case 'fade-out-down':
      return { transform: `translateY(${easedProgress * 30}px)`, opacity: 1 - easedProgress };
    case 'fade-out-left':
      return { transform: `translateX(${easedProgress * -30}px)`, opacity: 1 - easedProgress };
    case 'fade-out-right':
      return { transform: `translateX(${easedProgress * 30}px)`, opacity: 1 - easedProgress };

    case 'scale-out':
      return { transform: `scale(${1 + easedProgress * 0.5})`, opacity: 1 - easedProgress };

    case 'zoom-out':
      return { transform: `scale(${1 + easedProgress})`, opacity: 1 - easedProgress };

    case 'rotate-out':
      return { transform: `rotate(${easedProgress * 180}deg)`, opacity: 1 - easedProgress };

    case 'flip-out-x':
      return { transform: `perspective(400px) rotateX(${easedProgress * 90}deg)`, opacity: 1 - easedProgress };
    case 'flip-out-y':
      return { transform: `perspective(400px) rotateY(${easedProgress * 90}deg)`, opacity: 1 - easedProgress };

    // Bounce exit animations
    case 'bounce-out': {
      const bounce = easedProgress < 0.3
        ? 1 + easedProgress / 0.3 * 0.1
        : 1.1 - (easedProgress - 0.3) / 0.7 * 1.1;
      return { transform: `scale(${bounce})`, opacity: Math.max(0, 1 - easedProgress * 1.5) };
    }
    case 'bounce-out-up': {
      const bounceY = easedProgress < 0.3
        ? (easedProgress / 0.3) * 8
        : 8 - (easedProgress - 0.3) / 0.7 * 58;
      return { transform: `translateY(${bounceY}px)`, opacity: Math.max(0, 1 - easedProgress * 1.5) };
    }
    case 'bounce-out-down': {
      const bounceY = easedProgress < 0.3
        ? (easedProgress / 0.3) * -8
        : -8 + (easedProgress - 0.3) / 0.7 * 58;
      return { transform: `translateY(${bounceY}px)`, opacity: Math.max(0, 1 - easedProgress * 1.5) };
    }
    case 'bounce-out-left': {
      const bounceX = easedProgress < 0.3
        ? (easedProgress / 0.3) * 8
        : 8 - (easedProgress - 0.3) / 0.7 * 58;
      return { transform: `translateX(${bounceX}px)`, opacity: Math.max(0, 1 - easedProgress * 1.5) };
    }
    case 'bounce-out-right': {
      const bounceX = easedProgress < 0.3
        ? (easedProgress / 0.3) * -8
        : -8 + (easedProgress - 0.3) / 0.7 * 58;
      return { transform: `translateX(${bounceX}px)`, opacity: Math.max(0, 1 - easedProgress * 1.5) };
    }

    default:
      return null;
  }
}

/**
 * Get styles for loop animations
 */
function getLoopAnimationStyles(
  type: string,
  loopProgress: number
): { opacity?: number; transform?: string; transformOrigin?: string } | null {
  // Check if this is a utility-based animation first
  const utilityResult = parseUtilityAnimation(type, loopProgress, 'loop');
  if (utilityResult) {
    return utilityResult;
  }

  switch (type) {
    case 'fade':
      // Sine wave for smooth pulsing (0.5 to 1 to 0.5)
      const pulseValue = 0.5 + Math.sin(loopProgress * Math.PI * 2) * 0.5;
      return { opacity: pulseValue };

    case 'bounce':
      // Bounce effect using absolute sine
      const bounceY = Math.abs(Math.sin(loopProgress * Math.PI)) * -20;
      return { transform: `translateY(${bounceY}px)` };

    case 'spin':
      // Full rotation
      const spinAngle = loopProgress * 360;
      return { transform: `rotate(${spinAngle}deg)` };

    case 'ping':
      // Scale up and fade out, then reset
      const pingScale = 1 + loopProgress;
      const pingOpacity = 1 - loopProgress;
      return { transform: `scale(${pingScale})`, opacity: pingOpacity };

    case 'wiggle':
      // Side to side wiggle
      const wiggleX = Math.sin(loopProgress * Math.PI * 4) * 5;
      return { transform: `translateX(${wiggleX}px)` };

    case 'float':
      // Gentle up and down floating
      const floatY = Math.sin(loopProgress * Math.PI * 2) * 10;
      return { transform: `translateY(${floatY}px)` };

    case 'pulse':
      // Scale pulse
      const pulseScale = 1 + Math.sin(loopProgress * Math.PI * 2) * 0.05;
      return { transform: `scale(${pulseScale})` };

    case 'shake':
      // Shake side to side
      const shakeX = Math.sin(loopProgress * Math.PI * 8) * 3;
      return { transform: `translateX(${shakeX}px)` };

    default:
      return null;
  }
}

export function tw(
  classes: string,
  tailwindConfig: TailwindConfig | null = null,
  loopwindConfig: any = null,
  animationContext: AnimationContext = {}
): CSSProperties {
  const classArray = classes.split(' ').filter(Boolean);
  let styles: CSSProperties = {};
  let gradientData: any = {};
  let transforms: string[] = [];
  let filters: string[] = [];
  let opacityModifiers: any = {};
  let animationOpacities: number[] = [];  // Collect animation opacities to multiply

  // Easing set by an ease-* class (applies to all animations). Without one, enter-* arrives (ease-arrive)
  // and exit-* leaves (ease-leave).
  let defaultEasing: string | null = null;

  // Per-animation-type easing (overrides default for specific types)
  let enterEasing: string | null = null;
  let exitEasing: string | null = null;
  let loopEasing: string | null = null;

  // Custom spring easing functions (generated on-demand)
  const customEasingFunctions: Record<string, (t: number) => number> = {};

  for (const className of classArray) {
    // Check for configurable spring easing: ease-spring/mass/stiffness/damping
    const springConfigMatch = className.match(/^(enter-|exit-|loop-)?ease-spring\/([^\/]+)\/([^\/]+)\/([^\/]+)$/);
    if (springConfigMatch) {
      const [, prefix, massStr, stiffnessStr, dampingStr] = springConfigMatch;
      const mass = parseFloat(massStr);
      const stiffness = parseFloat(stiffnessStr);
      const damping = parseFloat(dampingStr);

      if (!isNaN(mass) && !isNaN(stiffness) && !isNaN(damping)) {
        const customSpring = generateSpringEasing(mass, stiffness, damping);
        const customKey = `ease-spring-${mass}-${stiffness}-${damping}`;
        customEasingFunctions[customKey] = customSpring;

        if (prefix === 'enter-') {
          enterEasing = customKey;
        } else if (prefix === 'exit-') {
          exitEasing = customKey;
        } else if (prefix === 'loop-') {
          loopEasing = customKey;
        } else {
          defaultEasing = customKey;
        }
      }
      continue;
    }

    // Custom curve: ease-[0.25,0.8,0.25,1], also enter-ease-[...], exit-ease-[...], loop-ease-[...]
    const bezierMatch = className.match(/^(enter-|exit-|loop-)?ease-(\[.+\])$/);
    if (bezierMatch) {
      const curve = parseBezier(bezierMatch[2]);
      if (curve) {
        const key = `ease-${bezierMatch[2]}`;
        customEasingFunctions[key] = bezier(curve);
        if (bezierMatch[1] === 'enter-') enterEasing = key;
        else if (bezierMatch[1] === 'exit-') exitEasing = key;
        else if (bezierMatch[1] === 'loop-') loopEasing = key;
        else defaultEasing = key;
      }
      continue;
    }

    // Check for default easing modifier (applies to all animations)
    if (easingFunctions[className]) {
      defaultEasing = className;
      continue;
    }

    // Check for per-animation-type easing modifiers
    const enterEasingMatch = className.match(/^enter-ease-(.+)$/);
    if (enterEasingMatch) {
      const easingName = enterEasingMatch[1];
      if (easingFunctions[easingName]) {
        enterEasing = easingName;
      }
      continue;
    }

    const exitEasingMatch = className.match(/^exit-ease-(.+)$/);
    if (exitEasingMatch) {
      const easingName = exitEasingMatch[1];
      if (easingFunctions[easingName]) {
        exitEasing = easingName;
      }
      continue;
    }

    const loopEasingMatch = className.match(/^loop-ease-(.+)$/);
    if (loopEasingMatch) {
      const easingName = loopEasingMatch[1];
      if (easingFunctions[easingName]) {
        loopEasing = easingName;
      }
      continue;
    }

    // Determine which easing to use for this animation class
    let currentEasing = defaultEasing ?? (className.startsWith('exit-') ? 'ease-leave' : 'ease-arrive');
    if (className.startsWith('enter-') && enterEasing) {
      currentEasing = enterEasing;
    } else if (className.startsWith('exit-') && exitEasing) {
      currentEasing = exitEasing;
    } else if (className.startsWith('loop-') && loopEasing) {
      currentEasing = loopEasing;
    }

    // Merge custom easing functions with built-in ones for this animation
    const allEasingFunctions = { ...easingFunctions, ...customEasingFunctions };

    // Check for animation classes
    const animationResult = parseAnimationClass(className, animationContext, currentEasing, allEasingFunctions);
    if (animationResult) {
      if (animationResult.opacity !== undefined) {
        animationOpacities.push(animationResult.opacity);
      }
      if (animationResult.transform) {
        transforms.push(animationResult.transform);
      }
      if (animationResult.transformOrigin) {
        styles.transformOrigin = animationResult.transformOrigin;
      }
      if (animationResult.strokeDasharray !== undefined) {
        styles.strokeDasharray = animationResult.strokeDasharray;
      }
      if (animationResult.strokeDashoffset !== undefined) {
        styles.strokeDashoffset = animationResult.strokeDashoffset;
      }
      continue;
    }

    const parsed = parseClass(className, tailwindConfig, loopwindConfig);

    // Collect gradient markers
    if (parsed.__gradientDirection) {
      gradientData.direction = parsed.__gradientDirection;
    } else if (parsed.__gradientFrom) {
      gradientData.from = parsed.__gradientFrom;
    } else if (parsed.__gradientVia) {
      gradientData.via = parsed.__gradientVia;
    } else if (parsed.__gradientTo) {
      gradientData.to = parsed.__gradientTo;
    } else if (parsed.transform) {
      // Collect transforms to combine them later
      transforms.push(parsed.transform);
    } else if (parsed.filter) {
      // Collect filters to combine them later
      filters.push(parsed.filter);
    } else if (parsed.__bgOpacity !== undefined) {
      opacityModifiers.bg = parsed.__bgOpacity;
    } else if (parsed.__textOpacity !== undefined) {
      opacityModifiers.text = parsed.__textOpacity;
    } else if (parsed.__borderOpacity !== undefined) {
      opacityModifiers.border = parsed.__borderOpacity;
    } else {
      styles = { ...styles, ...parsed };
    }
  }

  // A border style class (border-dashed) wins over the solid style that width and colour classes set,
  // in whatever order the classes come. Alone it draws nothing, as in Tailwind's default (0 width).
  if ((styles as any).__borderStyle) {
    (styles as any).borderStyle = (styles as any).__borderStyle;
    delete (styles as any).__borderStyle;
  }

  // A border colour class (border-primary) only sets the colour. Like Tailwind it pairs with a width class
  // (border, border-t, border-l-4); when there is none, it draws the 1px border loopwind has always drawn.
  if ((styles as any).__borderColor) {
    delete (styles as any).__borderColor;
    const widthKeys = ['borderWidth', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth'];
    if (!widthKeys.some((k) => (styles as any)[k] !== undefined)) (styles as any).borderWidth = '1px';
  }

  // One-side widths (border-t, border-x-2) with no overall width: the other sides are 0. borderStyle
  // applies to every side, and the renderer would draw the unset ones at its default width.
  {
    const st = styles as any;
    const sides = ['borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth'];
    if (st.borderStyle && st.borderWidth === undefined && sides.some((k) => st[k] !== undefined)) {
      for (const k of sides) if (st[k] === undefined) st[k] = 0;
    }
  }

  // Convert gradient data to backgroundImage if we have enough info
  if (gradientData.direction && (gradientData.from || gradientData.to)) {
    const directionMap: Record<string, string> = {
      'bg-gradient-to-t': 'to top',
      'bg-gradient-to-b': 'to bottom',
      'bg-gradient-to-l': 'to left',
      'bg-gradient-to-r': 'to right',
      'bg-gradient-to-tr': 'to top right',
      'bg-gradient-to-tl': 'to top left',
      'bg-gradient-to-br': 'to bottom right',
      'bg-gradient-to-bl': 'to bottom left',
    };

    const direction = directionMap[gradientData.direction] || 'to bottom';
    const stops = [];

    if (gradientData.from) stops.push(gradientData.from);
    if (gradientData.via) stops.push(gradientData.via);
    if (gradientData.to) stops.push(gradientData.to);

    // Build the linear-gradient
    const gradient = `linear-gradient(${direction}, ${stops.join(', ')})`;
    styles.backgroundImage = gradient;
  }

  // Combine multiple transforms intelligently
  if (transforms.length > 0) {
    styles.transform = mergeTransforms(transforms);
  }

  // Combine multiple filters
  if (filters.length > 0) {
    styles.filter = filters.join(' ');
  }

  // Combine multiple animation opacities (multiply them together)
  if (animationOpacities.length > 0) {
    styles.opacity = animationOpacities.reduce((acc, val) => acc * val, 1);
  }

  // Apply opacity modifiers
  if (opacityModifiers.bg !== undefined && styles.background && typeof styles.background === 'string') {
    if (styles.background.startsWith('#')) {
      styles.background = hexToRgba(styles.background, opacityModifiers.bg);
    }
  }

  if (opacityModifiers.text !== undefined && styles.color && typeof styles.color === 'string') {
    if (styles.color.startsWith('#')) {
      styles.color = hexToRgba(styles.color, opacityModifiers.text);
    }
  }

  if (opacityModifiers.border !== undefined && styles.borderColor && typeof styles.borderColor === 'string') {
    if (styles.borderColor.startsWith('#')) {
      styles.borderColor = hexToRgba(styles.borderColor, opacityModifiers.border);
    }
  }

  return styles;
}
