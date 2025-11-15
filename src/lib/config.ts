import fs from 'fs/promises';
import path from 'path';
import { CWD, DSGN_DIR, DEFAULT_DSGN_DIR_NAME } from './constants.js';
import type { DesignConfig } from '../types/config.js';
import { DEFAULT_CONFIG } from '../types/config.js';

const CONFIG_FILE = 'dsgn.json';

/**
 * Resolved paths for dsgn directories
 */
export interface ResolvedPaths {
  root: string;
  templates: string;
  outputs: string;
}

/**
 * Get resolved paths from config or use defaults
 */
export async function getResolvedPaths(config?: DesignConfig): Promise<ResolvedPaths> {
  // If no config provided, try to load it
  if (!config) {
    config = await loadConfig();
  }

  const rootDir = config.paths?.root || DEFAULT_DSGN_DIR_NAME;
  const resolvedRoot = path.isAbsolute(rootDir) ? rootDir : path.join(CWD, rootDir);

  return {
    root: resolvedRoot,
    templates: config.paths?.templates
      ? (path.isAbsolute(config.paths.templates) ? config.paths.templates : path.join(CWD, config.paths.templates))
      : path.join(resolvedRoot, 'templates'),
    outputs: config.paths?.outputs
      ? (path.isAbsolute(config.paths.outputs) ? config.paths.outputs : path.join(CWD, config.paths.outputs))
      : path.join(resolvedRoot, 'outputs'),
  };
}

// Get version from package.json
async function getVersion(): Promise<string> {
  try {
    // Read package.json from the dsgn package installation
    const packagePath = new URL('../../package.json', import.meta.url).pathname;
    const content = await fs.readFile(packagePath, 'utf-8');
    const pkg = JSON.parse(content);
    return pkg.version || '0.0.0';
  } catch {
    return '0.0.0';
  }
}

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
    paths: { ...base.paths, ...override.paths },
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
    paths: {
      root: DEFAULT_DSGN_DIR_NAME,
    },
  };

  await fs.writeFile(
    configPath,
    JSON.stringify(sampleConfig, null, 2),
    'utf-8'
  );
}

/**
 * Create config from detected Tailwind/shadcn settings
 */
export async function createConfigFromDetected(detected: any): Promise<void> {
  const configPath = path.join(CWD, CONFIG_FILE);

  // Start with shadcn defaults
  const config: DesignConfig = {
    colors: {},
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
    paths: {
      root: DEFAULT_DSGN_DIR_NAME,
    },
  };

  // Extract colors from Tailwind config if available
  if (detected.jsColors) {
    // Merge Tailwind colors into config
    // Prefer shadcn semantic tokens, but include custom colors too
    const tailwindColors = detected.jsColors;

    // Map common color names to shadcn semantic tokens
    config.colors = {
      // Try to extract shadcn-style colors first
      primary: tailwindColors.primary || '#18181b',
      'primary-foreground': tailwindColors['primary-foreground'] || '#fafafa',
      secondary: tailwindColors.secondary || '#f4f4f5',
      'secondary-foreground': tailwindColors['secondary-foreground'] || '#18181b',
      background: tailwindColors.background || '#ffffff',
      foreground: tailwindColors.foreground || '#09090b',
      muted: tailwindColors.muted || '#f4f4f5',
      'muted-foreground': tailwindColors['muted-foreground'] || '#71717a',
      accent: tailwindColors.accent || '#f4f4f5',
      'accent-foreground': tailwindColors['accent-foreground'] || '#18181b',
      destructive: tailwindColors.destructive || '#ef4444',
      'destructive-foreground': tailwindColors['destructive-foreground'] || '#fafafa',
      border: tailwindColors.border || '#e4e4e7',
      input: tailwindColors.input || '#e4e4e7',
      ring: tailwindColors.ring || '#18181b',
      card: tailwindColors.card || '#ffffff',
      'card-foreground': tailwindColors['card-foreground'] || '#09090b',
      popover: tailwindColors.popover || '#ffffff',
      'popover-foreground': tailwindColors['popover-foreground'] || '#09090b',

      // Include any other custom colors from Tailwind config
      ...Object.fromEntries(
        Object.entries(tailwindColors)
          .filter(([key]) => !key.includes('-foreground') && !['primary', 'secondary', 'background', 'foreground', 'muted', 'accent', 'destructive', 'border', 'input', 'ring', 'card', 'popover'].includes(key))
          .filter(([_, value]) => typeof value === 'string') // Only string colors (not objects with shades)
      ),
    };
  } else {
    // Use shadcn defaults (zinc theme)
    config.colors = {
      primary: '#18181b',
      'primary-foreground': '#fafafa',
      secondary: '#f4f4f5',
      'secondary-foreground': '#18181b',
      background: '#ffffff',
      foreground: '#09090b',
      muted: '#f4f4f5',
      'muted-foreground': '#71717a',
      accent: '#f4f4f5',
      'accent-foreground': '#18181b',
      destructive: '#ef4444',
      'destructive-foreground': '#fafafa',
      border: '#e4e4e7',
      input: '#e4e4e7',
      ring: '#18181b',
      card: '#ffffff',
      'card-foreground': '#09090b',
      popover: '#ffffff',
      'popover-foreground': '#09090b',
    };
  }

  // Write config file with a comment about the source
  const configWithComment = {
    $schema: 'https://dsgn.dev/schema.json',
    _comment: detected.shadcn.hasShadcn
      ? 'Generated from shadcn/ui components.json and tailwind.config'
      : 'Generated from tailwind.config - customize as needed',
    ...config,
  };

  await fs.writeFile(
    configPath,
    JSON.stringify(configWithComment, null, 2),
    'utf-8'
  );
}

/**
 * Create dsgn-for-agents.md file with CLI usage instructions for AI agents
 */
export async function createAgentsDoc(): Promise<void> {
  const version = await getVersion();
  const paths = await getResolvedPaths();
  const agentsPath = path.join(paths.root, 'dsgn-for-agents.md');

  const content = `# dsgn CLI - Agent Guide

**Version:** ${version}

> ⚠️ **Auto-generated file** - This file is automatically generated by \`dsgn init\` and may be overwritten by the CLI.

## Overview

\`dsgn\` is a template-based CLI tool for generating images and videos using Tailwind CSS + Satori. It's like shadcn for design and marketing assets.

## Commands

### Initialize Configuration

\`\`\`bash
dsgn init
\`\`\`

Creates a \`dsgn.json\` configuration file in the current project. This command:
- Detects existing Tailwind CSS and shadcn/ui configurations
- Creates a config file with your design tokens (colors, fonts, border radius, etc.)
- Sets up the \`_dsgn/\` folder structure

### Add Templates

\`\`\`bash
dsgn add <template>
\`\`\`

Installs a template from the registry. Templates are downloaded to \`_dsgn/templates/<template>/\` by default (customizable in dsgn.json).

**Options:**
- \`-r, --registry <url>\`: Use a custom registry URL (default: https://design.unpeel.dev/r)

**Examples:**
\`\`\`bash
dsgn add banner-hero
dsgn add og-image --registry https://custom-registry.com/r
\`\`\`

### List Templates

\`\`\`bash
dsgn list
\`\`\`

Lists all installed templates in the templates directory (default: \`_dsgn/templates/\`).

### Render Images/Videos

\`\`\`bash
dsgn render <template> [props]
\`\`\`

Renders a template to an image or video file.

**Arguments:**
- \`template\`: Name of the template to render
- \`props\`: (Optional) JSON string or path to JSON file with template props

**Options:**
- \`-o, --out <file>\`: Output file path (default: \`_dsgn/outputs/<template>.<format>\`)
- \`--video\`: Render as video instead of image
- \`--format <format>\`: Output format - \`png\` (default), \`svg\`, \`webp\`, \`jpg\`, or \`jpeg\`

**Examples:**
\`\`\`bash
# Render with default props
dsgn render banner-hero

# Render with inline JSON props
dsgn render banner-hero '{"title":"Hello World","subtitle":"Welcome"}'

# Render with props file
dsgn render banner-hero props.json

# Custom output path and format
dsgn render og-image '{"title":"My Page"}' -o ./output/social.webp --format webp

# Render to different formats
dsgn render banner-hero '{"title":"Test"}' --format svg
dsgn render banner-hero '{"title":"Test"}' --format webp
dsgn render banner-hero '{"title":"Test"}' --format jpg

# Legacy syntax (still supported)
dsgn render banner-hero --props props.json
\`\`\`

**Props File Format (props.json):**
\`\`\`json
{
  "title": "Welcome to dsgn",
  "subtitle": "Generate beautiful images with Tailwind CSS",
  "author": "Your Name"
}
\`\`\`

### Validate Templates

\`\`\`bash
dsgn validate [template]
\`\`\`

Validates template metadata. If no template is specified, validates all installed templates.

## Project Structure

\`\`\`
your-project/
├── dsgn.json                # Configuration file with design tokens
└── _dsgn/                   # Default root directory (customizable via paths.root in dsgn.json)
    ├── dsgn-for-agents.md   # This file
    ├── templates/           # Installed templates
    │   └── banner-hero/
    │       ├── template.tsx
    │       └── meta.json
    └── outputs/             # Generated images/videos
\`\`\`

## Configuration (dsgn.json)

The configuration file uses design tokens compatible with shadcn/ui and Tailwind CSS:

\`\`\`json
{
  "colors": {
    "primary": "#18181b",
    "primary-foreground": "#fafafa",
    "background": "#ffffff",
    "foreground": "#09090b",
    // ... more semantic colors
  },
  "fonts": {
    "sans": ["Inter", "system-ui", "sans-serif"],
    "mono": ["JetBrains Mono", "monospace"]
  },
  "tokens": {
    "borderRadius": {
      "sm": "0.25rem",
      "md": "0.375rem",
      "lg": "0.5rem",
      "xl": "0.75rem"
    }
  },
  "defaults": {
    "width": 1200,
    "height": 630
  },
  "paths": {
    "root": "_dsgn"              // Root directory (default: "_dsgn")
    // Optional: customize individual paths
    // "templates": "_dsgn/templates"
    // "outputs": "_dsgn/outputs"
  }
}
\`\`\`

### Custom Paths

You can customize where dsgn stores files by modifying the \`paths\` section in \`dsgn.json\`:

- \`paths.root\`: Root directory for all dsgn files (default: \`_dsgn\`)
- \`paths.templates\`: Custom templates directory (default: \`{root}/templates\`)
- \`paths.outputs\`: Custom outputs directory (default: \`{root}/outputs\`)

Paths can be relative to your project root or absolute.

## Creating Custom Templates

Templates are React components using Tailwind CSS syntax. Create a new directory in your templates folder (default: \`_dsgn/templates/\`) with:

1. **template.tsx** - React component that renders the design
2. **meta.json** - Template metadata

**Example template.tsx:**
\`\`\`tsx
export default function Template({ title, subtitle }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-background">
      <h1 className="text-6xl font-bold text-foreground">{title}</h1>
      <p className="text-2xl text-muted-foreground">{subtitle}</p>
    </div>
  );
}
\`\`\`

### Satori Limitations

dsgn uses Satori to render templates, which has some CSS limitations:

**Not Supported:**
- ❌ **Box shadows** (\`shadow-lg\`, \`drop-shadow-xl\`)
- ❌ **Backdrop filters** (\`backdrop-blur\`)
- ❌ **3D transforms** (\`transform-style: preserve-3d\`)
- ❌ **calc() function** (\`width: calc(100% - 20px)\`)
- ❌ **z-index** (layer order determined by DOM order)

**Workarounds:**
- **Instead of shadows:** Use borders, layered elements, or gradients
- **Instead of calc():** Pre-calculate values
- **For layering:** Adjust DOM order instead of z-index

**Fully Supported:**
- ✅ **Linear gradients** (\`bg-gradient-to-br from-gray-900 to-gray-950\`)
- ✅ **Radial gradients** (via inline styles)
- ✅ **Flexbox layouts** (\`flex\`, \`items-center\`, \`justify-between\`)
- ✅ **Colors and backgrounds** (\`bg-primary\`, \`text-white\`)
- ✅ **Typography** (\`text-4xl\`, \`font-bold\`)
- ✅ **Spacing** (\`p-8\`, \`m-4\`, \`gap-6\`)
- ✅ **Borders and border radius** (\`border\`, \`rounded-lg\`)
- ✅ **Opacity** (\`opacity-50\`)

**Example meta.json:**
\`\`\`json
{
  "name": "my-template",
  "description": "A custom template",
  "version": "1.0.0",
  "props": {
    "title": "string",
    "subtitle": "string"
  }
}
\`\`\`

## Tips for AI Agents

1. **Always run \`dsgn init\`** before using other commands in a new project
2. **Check installed templates** with \`dsgn list\` before rendering
3. **Use relative paths** for props files when working in subdirectories
4. **Validate templates** after installation to ensure they're set up correctly
5. **Output files** are saved to \`_dsgn/outputs/\` by default (customizable via \`paths.outputs\` in dsgn.json)
6. **Custom registries** can be used for private template collections
7. **Custom paths** can be configured in dsgn.json to change where templates and outputs are stored

## Common Workflows

### Quick Image Generation
\`\`\`bash
# 1. Initialize (if not done)
dsgn init

# 2. Add a template
dsgn add banner-hero

# 3. Render with inline props
dsgn render banner-hero '{"title":"Hello","subtitle":"World"}'

# Or render with default props
dsgn render banner-hero
\`\`\`

### Custom Branded Assets
\`\`\`bash
# 1. Initialize with your Tailwind config
dsgn init

# 2. Edit dsgn.json to match your brand colors

# 3. Add templates
dsgn add og-image
dsgn add social-card

# 4. Create props file with your content
echo '{"title": "My Page", "description": "Welcome"}' > props.json

# 5. Render with props file
dsgn render og-image props.json

# Or render with inline JSON
dsgn render social-card '{"title":"My Page","description":"Welcome"}'
\`\`\`

## Need Help?

- Documentation: https://github.com/tomtev/dsgn
- Issues: https://github.com/tomtev/dsgn/issues
- Registry: https://design.unpeel.dev
`;

  await fs.writeFile(agentsPath, content, 'utf-8');
}
