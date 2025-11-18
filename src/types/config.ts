export interface DesignConfig {
  // Tailwind colors from the project
  colors?: {
    [key: string]: string | { [shade: string]: string };
  };

  // Font families
  fonts?: {
    sans?: string[] | {
      family: string[];
      files?: Array<{ path: string; weight?: number; style?: string }>;
    };
    serif?: string[] | {
      family: string[];
      files?: Array<{ path: string; weight?: number; style?: string }>;
    };
    mono?: string[] | {
      family: string[];
      files?: Array<{ path: string; weight?: number; style?: string }>;
    };
    [key: string]: string[] | { family: string[]; files?: Array<{ path: string; weight?: number; style?: string }> } | undefined;
  };

  // Custom tokens
  tokens?: {
    spacing?: { [key: string]: string };
    borderRadius?: { [key: string]: string };
    [key: string]: any;
  };

  // Template defaults
  defaults?: {
    width?: number;
    height?: number;
    [key: string]: any;
  };

  // Custom paths for loopwind directories
  paths?: {
    root?: string;          // Root loopwind directory (default: "_loopwind")
    templates?: string;     // Templates directory (default: "{root}/templates")
    outputs?: string;       // Outputs directory (default: "{root}/outputs")
  };
}

// shadcn/ui design system defaults (zinc theme)
export const DEFAULT_CONFIG: DesignConfig = {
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
    sans: ['Noto Sans', 'system-ui', '-apple-system', 'sans-serif'],
    serif: ['Georgia', 'serif'],
    mono: ['Courier New', 'monospace'],
  },
  tokens: {
    borderRadius: {
      sm: '0.25rem',
      md: '0.375rem',
      lg: '0.5rem',
      xl: '0.75rem',
    },
  },
};
