/**
 * Loopwind SDK Types
 */

import type React from 'react';

/**
 * Tailwind-to-style converter function
 */
export type TwFunction = (classes: string) => React.CSSProperties;

/**
 * Frame information for video templates
 */
export interface FrameInfo {
  /** Current frame number (0-based) */
  index: number;
  /** Total number of frames */
  total: number;
  /** Progress from 0 to 1 */
  progress: number;
  /** Current time in seconds */
  time: number;
  /** Frames per second */
  fps: number;
  /** Total duration in seconds */
  duration: number;
}

/**
 * Image transform options
 */
export interface ImageTransformOptions {
  width?: number;
  height?: number;
  fit?: 'cover' | 'contain' | 'fill' | 'inside' | 'outside';
  format?: 'png' | 'jpeg' | 'webp' | 'avif';
  quality?: number;
  background?: string;
}

/**
 * Props that templates receive
 */
export interface BaseTemplateProps {
  /** Tailwind class converter */
  tw: TwFunction;
  /** Frame info for video templates */
  frame?: FrameInfo;
  /** Image loader helper */
  image?: (pathOrUrl: string, transform?: ImageTransformOptions) => string;
  /** QR code generator helper */
  qr?: (text: string, options?: QRCodeOptions) => string;
}

/**
 * QR code generation options
 */
export interface QRCodeOptions {
  width?: number;
  margin?: number;
  errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
  color?: {
    dark?: string;
    light?: string;
  };
}

/**
 * JSON-serializable value types for template props
 */
export type JsonValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | JsonValue[]
  | { [key: string]: JsonValue };

/**
 * Template props must be JSON-serializable
 */
export type TemplateProps = Record<string, JsonValue>;

/**
 * Template function type
 */
export type Template<P extends TemplateProps = TemplateProps> = (
  props: P & BaseTemplateProps
) => React.ReactElement;

/**
 * Font configuration
 */
export interface FontConfig {
  /** Font family name */
  name: string;
  /** Font data (ArrayBuffer or Buffer) */
  data: ArrayBuffer | Buffer;
  /** Font weight */
  weight?: 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900;
  /** Font style */
  style?: 'normal' | 'italic';
}

/**
 * Simple font family definition
 */
export type SimpleFontFamily = string[];

/**
 * Font family with custom files
 */
export interface FontFamilyWithFiles {
  family: string[];
  files: Array<{
    data: ArrayBuffer | Buffer;
    weight?: number;
    style?: 'normal' | 'italic';
  }>;
}

/**
 * Fonts configuration
 */
export type FontsConfig = Record<string, SimpleFontFamily | FontFamilyWithFiles>;

/**
 * Design tokens configuration
 */
export interface TokensConfig {
  borderRadius?: Record<string, string>;
  spacing?: Record<string, string>;
  fontSize?: Record<string, string>;
  [key: string]: Record<string, string> | undefined;
}

/**
 * Renderer configuration
 */
export interface RendererConfig {
  /** Custom colors for tw() */
  colors?: Record<string, string>;
  /** Font configuration */
  fonts?: FontsConfig | FontConfig[];
  /** Design tokens */
  tokens?: TokensConfig;
  /** Default dimensions and format */
  defaults?: {
    width?: number;
    height?: number;
    format?: OutputFormat;
  };
  /** Pre-registered templates */
  templates?: Record<string, Template>;
}

/**
 * Output format
 */
export type OutputFormat = 'png' | 'svg' | 'jpg' | 'jpeg' | 'webp' | 'mp4' | 'gif';

/**
 * Image format (no video)
 */
export type ImageFormat = 'png' | 'svg' | 'jpg' | 'jpeg' | 'webp';

/**
 * Video format
 */
export type VideoFormat = 'mp4' | 'gif';

/**
 * Render options
 */
export interface RenderOptions<P extends TemplateProps = TemplateProps> {
  /** Props to pass to template */
  props: P;
  /** Output width in pixels */
  width?: number;
  /** Output height in pixels */
  height?: number;
  /** Output format */
  format?: OutputFormat;
  /** JPEG/WebP quality (1-100) */
  quality?: number;
  /** Video frames per second */
  fps?: number;
  /** Video duration in seconds */
  duration?: number;
  /** Video quality (CRF 0-51, lower = better) */
  crf?: number;
  /** Custom fonts (if not using createRenderer) */
  fonts?: FontConfig[];
  /** Render scale (default: 2 for images, 1 for video) */
  scale?: number;
  /** Debug mode (shows bounding boxes) */
  debug?: boolean;
  /** Timeout in milliseconds */
  timeout?: number;
}

/**
 * Render result
 */
export type RenderResult = Buffer | Uint8Array;

/**
 * Renderer function signature
 */
export type RenderFunction = <P extends TemplateProps>(
  template: Template<P> | string,
  options: RenderOptions<P>
) => Promise<RenderResult>;
