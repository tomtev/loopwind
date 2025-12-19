/**
 * Tailwind config utilities
 *
 * Re-exports from shared modules for backwards compatibility.
 * The auto-loading functionality has been removed.
 */

// Re-export types and utilities from shared modules
export type { TailwindConfig } from './tailwind/types.js';
export { DEFAULT_COLORS } from './tailwind/colors.js';
export {
  resolveColor,
  resolveSpacing,
  resolveFontSize,
  resolveBorderRadius,
} from './tailwind/resolvers.js';
