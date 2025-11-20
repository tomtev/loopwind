import type { TemplateProps, TemplateMeta } from '../types/template.js';
import type { DesignConfig } from '../types/config.js';

// Public API: StyleConfig (alias for internal DesignConfig)
export type StyleConfig = DesignConfig;

export interface TemplateDefinition<TProps = any> {
  name: string;
  type?: 'image' | 'video';
  size: { width: number; height: number };
  video?: { fps: number; duration: number };
  config?: StyleConfig; // Optional style config (theme colors, fonts, etc.)
  render: (props: TProps & TemplateProps) => JSX.Element;
}

/**
 * Define a template programmatically for use in serverless environments
 *
 * @example
 * ```typescript
 * const ogImage = defineTemplate({
 *   name: 'og-image',
 *   type: 'image',
 *   size: { width: 1200, height: 630 },
 *   render: ({ tw, title, description }) => (
 *     <div style={tw('flex flex-col w-full h-full bg-white p-12')}>
 *       <h1 style={tw('text-6xl font-bold')}>{title}</h1>
 *       <p style={tw('text-2xl text-gray-600')}>{description}</p>
 *     </div>
 *   )
 * });
 * ```
 */
export function defineTemplate<TProps = any>(
  definition: TemplateDefinition<TProps>
): TemplateDefinition<TProps> {
  // Validate definition
  if (!definition.name) {
    throw new Error('Template definition must have a name');
  }

  if (!definition.size || !definition.size.width || !definition.size.height) {
    throw new Error('Template definition must have a size with width and height');
  }

  if (!definition.render || typeof definition.render !== 'function') {
    throw new Error('Template definition must have a render function');
  }

  // Set defaults
  const type = definition.type || 'image';

  if (type === 'video' && !definition.video) {
    throw new Error('Video templates must have video metadata (fps, duration)');
  }

  return {
    ...definition,
    type,
  };
}

/**
 * Convert a template definition to template metadata
 * @internal
 */
export function templateToMeta(template: TemplateDefinition): TemplateMeta {
  return {
    name: template.name,
    description: template.name, // Use name as description for SDK templates
    type: template.type || 'image',
    size: template.size,
    video: template.video,
    props: {}, // SDK templates don't need props metadata
  };
}

/**
 * Define a template from an imported template file
 *
 * Allows reusing file-based templates from _loopwind/templates/ in the SDK
 *
 * @example
 * ```typescript
 * import * as videoIntro from './_loopwind/templates/video-intro/template';
 *
 * const template = defineTemplateFromFile(videoIntro, {
 *   config: {
 *     colors: { primary: '#ff0000' }
 *   }
 * });
 *
 * const mp4 = await renderVideo(template, { version: '2.0.0' });
 * ```
 */
export function defineTemplateFromFile<TProps = any>(
  templateModule: { meta: TemplateMeta; default: (props: TProps & TemplateProps) => JSX.Element },
  options: { config?: StyleConfig } = {}
): TemplateDefinition<TProps> {
  const { meta, default: render } = templateModule;

  return defineTemplate({
    name: meta.name,
    type: meta.type as 'image' | 'video',
    size: meta.size,
    video: meta.video,
    config: options.config,
    render,
  });
}
