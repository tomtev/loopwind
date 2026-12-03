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

}

// Defaults: neutral dark grays with a blue primary (the loopwind look)
export const DEFAULT_CONFIG: DesignConfig = {
  colors: {
    // Primary colors
    primary: '#5b6cff',
    'primary-foreground': '#ffffff',

    // Secondary colors
    secondary: '#1c1c1c',
    'secondary-foreground': '#ededed',

    // Background colors
    background: '#0a0a0a',
    foreground: '#ededed',

    // Muted colors
    muted: '#171717',
    'muted-foreground': '#a1a1a1',

    // Accent colors
    accent: '#d4d4d8',
    'accent-foreground': '#0a0a0a',

    // Destructive
    destructive: '#f87171',
    'destructive-foreground': '#0b0b0b',

    // Border and input
    border: '#262626',
    input: '#262626',
    ring: '#5b6cff',

    // Card
    card: '#141414',
    'card-foreground': '#ededed',

    // Popover
    popover: '#141414',
    'popover-foreground': '#ededed',
  },
  fonts: {
    // Inter and Geist Mono are bundled (src/assets/fonts)
    sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
    serif: ['Georgia', 'serif'],
    mono: ['Geist Mono', 'monospace'],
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
