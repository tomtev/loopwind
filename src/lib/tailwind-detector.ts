import fs from 'fs/promises';
import path from 'path';
import { CWD } from './constants.js';
import { pathToFileURL } from 'url';

interface ShadcnConfig {
  tailwind?: {
    config?: string;
    css?: string;
    baseColor?: string;
    cssVariables?: boolean;
  };
  style?: string;
}

interface DetectedConfig {
  hasShadcn: boolean;
  tailwindConfigPath?: string;
  tailwindCssPath?: string;
  baseColor?: string;
  cssVariables?: boolean;
  style?: string;
}

/**
 * Detect shadcn/ui components.json configuration
 */
export async function detectShadcnConfig(): Promise<DetectedConfig> {
  const result: DetectedConfig = {
    hasShadcn: false,
  };

  try {
    // Check for components.json
    const componentsJsonPath = path.join(CWD, 'components.json');
    const content = await fs.readFile(componentsJsonPath, 'utf-8');
    const config: ShadcnConfig = JSON.parse(content);

    result.hasShadcn = true;

    // Extract Tailwind config path
    if (config.tailwind?.config) {
      const configPath = path.join(CWD, config.tailwind.config);
      try {
        await fs.access(configPath);
        result.tailwindConfigPath = configPath;
      } catch {
        // Config file specified but doesn't exist
      }
    }

    // Extract Tailwind CSS path
    if (config.tailwind?.css) {
      const cssPath = path.join(CWD, config.tailwind.css);
      try {
        await fs.access(cssPath);
        result.tailwindCssPath = cssPath;
      } catch {
        // CSS file specified but doesn't exist
      }
    }

    // Extract base color and style
    result.baseColor = config.tailwind?.baseColor;
    result.cssVariables = config.tailwind?.cssVariables;
    result.style = config.style;

  } catch {
    // No components.json or invalid JSON - not a shadcn project
    result.hasShadcn = false;
  }

  return result;
}

/**
 * Find Tailwind config file (fallback if not in components.json)
 */
export async function findTailwindConfigAuto(): Promise<string | null> {
  const possiblePaths = [
    'tailwind.config.js',
    'tailwind.config.ts',
    'tailwind.config.mjs',
    'tailwind.config.cjs',
  ];

  for (const configFile of possiblePaths) {
    const configPath = path.join(CWD, configFile);
    try {
      await fs.access(configPath);
      return configPath;
    } catch {
      // Continue checking
    }
  }

  return null;
}

/**
 * Extract colors from Tailwind CSS file (for v4 CSS variables)
 */
export async function extractColorsFromCss(cssPath: string): Promise<Record<string, string> | null> {
  try {
    const content = await fs.readFile(cssPath, 'utf-8');
    const colors: Record<string, string> = {};

    // Match CSS variables in :root
    const rootMatch = content.match(/:root\s*{([^}]*)}/);
    if (!rootMatch) return null;

    const rootContent = rootMatch[1];

    // Extract color variables
    // Format: --primary: 222.2 47.4% 11.2%;
    const colorRegex = /--([\w-]+):\s*([^;]+);/g;
    let match;

    while ((match = colorRegex.exec(rootContent)) !== null) {
      const varName = match[1];
      const varValue = match[2].trim();

      // Convert HSL to hex (basic conversion)
      // Note: This is a simplified version - full implementation would parse HSL properly
      if (varValue.includes('%')) {
        // For now, we'll store the HSL value and document that users should use loopwind.json for hex
        colors[varName] = varValue;
      }
    }

    return Object.keys(colors).length > 0 ? colors : null;
  } catch {
    return null;
  }
}

/**
 * Load Tailwind config colors from JS/TS file
 */
export async function loadTailwindConfigColors(configPath: string): Promise<Record<string, any> | null> {
  try {
    const fileUrl = pathToFileURL(configPath).href;
    const configModule = await import(fileUrl + '?t=' + Date.now());
    const config = configModule.default || configModule;

    // Extract colors from theme.extend.colors or theme.colors
    const colors = config?.theme?.extend?.colors || config?.theme?.colors || null;

    return colors;
  } catch {
    return null;
  }
}

/**
 * Detect all available configuration sources
 */
export async function detectAllConfigs(): Promise<{
  shadcn: DetectedConfig;
  tailwindConfig: string | null;
  hasTailwindCss: boolean;
  cssColors: Record<string, string> | null;
  jsColors: Record<string, any> | null;
}> {
  const shadcn = await detectShadcnConfig();

  // Find Tailwind config
  let tailwindConfig = shadcn.tailwindConfigPath || null;
  if (!tailwindConfig) {
    tailwindConfig = await findTailwindConfigAuto();
  }

  // Check for Tailwind CSS
  const cssPath = shadcn.tailwindCssPath || path.join(CWD, 'app/globals.css') || path.join(CWD, 'src/index.css');
  let hasTailwindCss = false;
  let cssColors = null;

  try {
    await fs.access(cssPath);
    hasTailwindCss = true;
    cssColors = await extractColorsFromCss(cssPath);
  } catch {
    hasTailwindCss = false;
  }

  // Load JS/TS config colors
  let jsColors = null;
  if (tailwindConfig) {
    jsColors = await loadTailwindConfigColors(tailwindConfig);
  }

  return {
    shadcn,
    tailwindConfig,
    hasTailwindCss,
    cssColors,
    jsColors,
  };
}
