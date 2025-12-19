/**
 * Shared Tailwind utilities
 *
 * This module provides pure JavaScript implementations with no Node.js dependencies.
 * Can be used in both Node.js and edge/worker environments.
 */

export type { TailwindConfig } from './types.js';
export { DEFAULT_COLORS } from './colors.js';
export {
  resolveColor,
  resolveSpacing,
  resolveFontSize,
  resolveBorderRadius,
} from './resolvers.js';
