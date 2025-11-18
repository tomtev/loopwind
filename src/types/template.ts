import type { DesignConfig } from './config.js';

export type TemplateType = "image" | "video" | "presentation" | "website";

export interface TemplateMeta {
  name: string;
  description: string;
  type?: TemplateType; // Defaults to "image"
  size: {
    width: number;
    height: number;
    scale?: number; // Render scale for high-resolution output (default: 2, e.g. 2 = 2x resolution)
  };
  props: Record<string, string>; // e.g., { title: "string", subtitle: "string?" }

  // Fonts (optional)
  fonts?: Array<{
    name: string;
    path: string; // Relative path within template directory (e.g., "fonts/Inter-Bold.woff")
    weight: number;
    style: "normal" | "italic";
  }>;

  // Embedded templates (optional - for backward compatibility)
  // NOTE: Declaration is no longer required! Just call template('name') in your template
  // Templates are auto-detected and loaded on-demand
  templates?: string[] | Record<string, {
    name: string; // Template name to render
    size?: { width: number; height: number }; // Override size for embedded template (legacy)
    scale?: number; // Override scale for embedded template (legacy)
  }>;

  // Type-specific metadata
  video?: {
    fps: number;
    duration: number; // in seconds
  };

  // Future: Presentation metadata
  presentation?: {
    slides: Array<{
      name: string;
      size?: { width: number; height: number };
    }>;
    transition?: "fade" | "slide" | "none";
  };

  // Future: Website metadata
  website?: {
    pages: Array<{
      route: string;
      component: string;
    }>;
    output?: "static" | "spa";
  };
}

export interface TemplateProps {
  [key: string]: any;
  frame?: number; // Current frame number (for video)
  progress?: number; // Progress from 0-1 (for video)
  config?: DesignConfig; // Design configuration from loopwind.json
  tw?: (classes: string) => any; // Tailwind class converter
  qr?: (text: string, options?: {
    width?: number;
    margin?: number;
    errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
    color?: { dark?: string; light?: string };
  }) => string; // QR code generator (returns data URI)
  template?: (name: string, props?: Record<string, any>) => string; // Embed another template (returns data URI)
}

export interface Template {
  meta: TemplateMeta;
  default: (props: TemplateProps) => JSX.Element;
}

export interface RegistryTemplate {
  name: string;
  version: string;
  description: string;
  files: Array<{
    path: string;
    content: string;
  }>;
}
