/**
 * Loopwind SDK Error Classes
 */

/**
 * Base error class for all Loopwind errors
 */
export class LoopwindError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LoopwindError';
  }
}

/**
 * Validation error - invalid props, dimensions, format, etc.
 */
export class ValidationError extends LoopwindError {
  /** Field that failed validation */
  field: string;
  /** Expected value/type */
  expected: string;
  /** Received value */
  received: any;

  constructor(message: string, field: string, expected: string, received: any) {
    super(message);
    this.name = 'ValidationError';
    this.field = field;
    this.expected = expected;
    this.received = received;
  }
}

/**
 * Font error - font file missing, corrupt, or unsupported
 */
export class FontError extends LoopwindError {
  /** Name of the font that failed */
  fontName: string;
  /** Path to the font file (if applicable) */
  fontPath?: string;

  constructor(message: string, fontName: string, fontPath?: string) {
    super(message);
    this.name = 'FontError';
    this.fontName = fontName;
    this.fontPath = fontPath;
  }
}

/**
 * Render error - JSX/SVG/rasterization/encoding failed
 */
export class RenderError extends LoopwindError {
  /** Stage where the error occurred */
  stage: 'jsx' | 'svg' | 'rasterize' | 'encode';
  /** Original error */
  cause?: Error;

  constructor(message: string, stage: 'jsx' | 'svg' | 'rasterize' | 'encode', cause?: Error) {
    super(message);
    this.name = 'RenderError';
    this.stage = stage;
    this.cause = cause;
  }
}

/**
 * Timeout error - render exceeded time limit
 */
export class TimeoutError extends LoopwindError {
  /** Timeout value in ms */
  timeout: number;
  /** Elapsed time in ms */
  elapsed: number;

  constructor(message: string, timeout: number, elapsed: number) {
    super(message);
    this.name = 'TimeoutError';
    this.timeout = timeout;
    this.elapsed = elapsed;
  }
}

/**
 * Image fetch error - external image failed to load
 */
export class ImageFetchError extends LoopwindError {
  /** URL that failed to load */
  url: string;
  /** HTTP status code (if applicable) */
  status?: number;
  /** Original error */
  cause?: Error;

  constructor(message: string, url: string, status?: number, cause?: Error) {
    super(message);
    this.name = 'ImageFetchError';
    this.url = url;
    this.status = status;
    this.cause = cause;
  }
}
