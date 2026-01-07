/**
 * Loopwind SDK
 *
 * A programmatic library for rendering images and videos from JSX templates.
 *
 * @example
 * ```typescript
 * import { render } from 'loopwind';
 *
 * const OGImage = ({ title, tw }) => (
 *   <div style={tw("w-full h-full bg-blue-500 flex items-center justify-center")}>
 *     <h1 style={tw("text-white text-6xl")}>{title}</h1>
 *   </div>
 * );
 *
 * const png = await render(OGImage, {
 *   props: { title: 'Hello World' },
 *   width: 1200,
 *   height: 630,
 *   format: 'png',
 * });
 * ```
 *
 * @packageDocumentation
 */

// Main render functions
export { render, createRenderer } from './render.js';

// Types
export type {
  Template,
  TemplateProps,
  BaseTemplateProps,
  RenderOptions,
  RenderResult,
  RendererConfig,
  RenderFunction,
  TwFunction,
  FrameInfo,
  FontConfig,
  FontsConfig,
  SimpleFontFamily,
  FontFamilyWithFiles,
  TokensConfig,
  OutputFormat,
  ImageFormat,
  VideoFormat,
  ImageTransformOptions,
  QRCodeOptions,
} from './types.js';

// Error classes
export {
  LoopwindError,
  ValidationError,
  FontError,
  RenderError,
  TimeoutError,
  ImageFetchError,
} from './errors.js';
