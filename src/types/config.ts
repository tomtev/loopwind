export interface DesignConfig {
  // Tailwind colors from the project
  colors?: {
    [key: string]: string | { [shade: string]: string };
  };

  // Font families
  fonts?: {
    sans?: string[];
    serif?: string[];
    mono?: string[];
    [key: string]: string[] | undefined;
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

export const DEFAULT_CONFIG: DesignConfig = {
  colors: {
    primary: '#667eea',
    secondary: '#764ba2',
    background: '#ffffff',
    foreground: '#000000',
    muted: '#f3f4f6',
    accent: '#3b82f6',
  },
  fonts: {
    sans: ['system-ui', '-apple-system', 'sans-serif'],
    mono: ['monospace'],
  },
  tokens: {
    borderRadius: {
      sm: '0.25rem',
      md: '0.5rem',
      lg: '1rem',
    },
  },
};
