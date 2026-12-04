import type { DesignConfig } from './config.js';
import type { PropSpec } from '../lib/prop-spec.js';

export type TemplateType = "image" | "video" | "website";

export interface TemplateMeta {
  name: string;
  description: string;
  type?: TemplateType; // Defaults to "image"
  /** Oldest loopwind CLI that renders this template as intended, e.g. '0.39.0' when it uses a newer feature */
  minCli?: string;
  size: {
    width: number;
    height: number;
    scale?: number; // Render scale for high-resolution output (default: 2, e.g. 2 = 2x resolution)
  };
  /**
   * Prop declarations: a type string ({ title: "string", subtitle: "string?", tags: "string[]" })
   * or an object with labels, options and repeatable lists. See src/lib/prop-spec.ts.
   */
  props: Record<string, PropSpec>;
  layout?: string; // Layout template to wrap this template (receives children prop)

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

  // Future: Website metadata
  website?: {
    pages: Array<{
      route: string;
      component: string;
    }>;
    output?: "static" | "spa";
  };
}

/**
 * Image transform options for resizing, cropping, and format conversion
 */
export interface ImageTransformOptions {
  /** Target width in pixels */
  width?: number;
  /** Target height in pixels */
  height?: number;
  /** How to fit the image: cover (crop to fill), contain (fit within), fill (stretch) */
  fit?: 'cover' | 'contain' | 'fill' | 'inside' | 'outside';
  /** Output format */
  format?: 'png' | 'jpeg' | 'webp' | 'avif';
  /** Quality for lossy formats (1-100) */
  quality?: number;
  /** Background color for contain/fill modes */
  background?: string;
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
  image?: (pathOrUrl: string, transform?: ImageTransformOptions) => string; // Image loader with optional transforms (returns data URI)
  template?: (name: string, props?: Record<string, any>) => string; // Embed another template (returns data URI)
  /** Largest font size at which `text` fits a box (measured with the real fonts). Returns the text style with fontSize. */
  fit?: (text: string, options?: {
    width?: number; // box width in px (default: canvas width)
    height?: number; // box height in px (optional)
    lines?: number; // most lines (default 1)
    max?: number; // largest font size in px (default 160)
    min?: number; // smallest font size in px (default 12)
    step?: number; // precision in px (default 1)
    lineHeight?: number; // multiple of the font size (default: leading-* from className, else 1.2)
    className?: string; // Tailwind classes for the text, measured and returned in the style
    style?: Record<string, any>; // extra inline style, measured and returned
  }) => Record<string, any>;
  path?: {
    followLine: (p0: { x: number; y: number }, p1: { x: number; y: number }, t: number) => { x: number; y: number; angle: number };
    followQuadratic: (p0: { x: number; y: number }, p1: { x: number; y: number }, p2: { x: number; y: number }, t: number) => { x: number; y: number; angle: number };
    followCubic: (p0: { x: number; y: number }, p1: { x: number; y: number }, p2: { x: number; y: number }, p3: { x: number; y: number }, t: number) => { x: number; y: number; angle: number };
    followCircle: (cx: number, cy: number, radius: number, t: number) => { x: number; y: number; angle: number };
    followEllipse: (cx: number, cy: number, rx: number, ry: number, t: number) => { x: number; y: number; angle: number };
    followArc: (cx: number, cy: number, radius: number, startAngle: number, endAngle: number, t: number) => { x: number; y: number; angle: number };
  };
  textPath?: {
    onPath: (text: string, pathFollower: (t: number) => { x: number; y: number; angle: number }, options?: { fontSize?: string; fontWeight?: string; color?: string; letterSpacing?: number; style?: any }) => JSX.Element[];
    onCircle: (text: string, cx: number, cy: number, radius: number, offset: number, options?: { fontSize?: string; fontWeight?: string; color?: string; letterSpacing?: number; style?: any }) => JSX.Element[];
    onQuadratic: (text: string, p0: { x: number; y: number }, p1: { x: number; y: number }, p2: { x: number; y: number }, options?: { fontSize?: string; fontWeight?: string; color?: string; letterSpacing?: number; style?: any }) => JSX.Element[];
    onCubic: (text: string, p0: { x: number; y: number }, p1: { x: number; y: number }, p2: { x: number; y: number }, p3: { x: number; y: number }, options?: { fontSize?: string; fontWeight?: string; color?: string; letterSpacing?: number; style?: any }) => JSX.Element[];
    onArc: (text: string, cx: number, cy: number, radius: number, startAngle: number, endAngle: number, options?: { fontSize?: string; fontWeight?: string; color?: string; letterSpacing?: number; style?: any }) => JSX.Element[];
  };
}

export interface Template {
  meta: TemplateMeta;
  default: (props: TemplateProps) => JSX.Element;
}

export interface RegistryTemplate {
  name: string;
  version: string;
  description: string;
  /** Oldest CLI version that renders this template as intended (newer renderer features, fonts) */
  minCliVersion?: string;
  files: Array<{
    /** Path inside the template folder, e.g. template.tsx or products/watch.jpg */
    path: string;
    content: string;
    /** 'base64' for binary files (images, fonts); text otherwise */
    encoding?: 'utf-8' | 'base64';
  }>;
}
