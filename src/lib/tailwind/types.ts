/**
 * Tailwind configuration types
 *
 * This is a pure JavaScript module with no Node.js dependencies.
 * Can be used in both Node.js and edge/worker environments.
 */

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
