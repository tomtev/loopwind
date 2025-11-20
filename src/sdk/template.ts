import type { TemplateProps, TemplateMeta } from '../types/template.js';
import type { DesignConfig } from '../types/config.js';
import React from 'react';
import * as Babel from '@babel/standalone';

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

/**
 * Define a template from a source code string
 *
 * **WARNING:** This function evaluates code strings using `new Function()`.
 * Only use with **trusted** template sources. Never use with user input from
 * untrusted sources as it can execute arbitrary code.
 *
 * Perfect for:
 * - Templates stored in a database (admin-created only)
 * - Templates from a trusted CMS
 * - Code editor features where templates are validated
 *
 * @example
 * ```typescript
 * const templateSource = `
 * export const meta = {
 *   name: 'user-template',
 *   type: 'image',
 *   size: { width: 1200, height: 630 }
 * };
 *
 * export default ({ tw, title }) => {
 *   const h = React.createElement;
 *   return h('div', { style: tw('flex w-full h-full bg-blue-500 p-12') },
 *     h('h1', { style: tw('text-6xl font-bold text-white') }, title)
 *   );
 * };
 * `;
 *
 * const template = defineTemplateFromSource(templateSource, {
 *   config: { colors: { primary: '#3b82f6' } }
 * });
 *
 * const png = await renderImage(template, { title: 'Hello' });
 * ```
 */
/**
 * Transform JSX to JavaScript using Babel
 * @internal
 */
function transformJSX(code: string): string {
  try {
    const result = Babel.transform(code, {
      presets: ['react'],
      filename: 'template.tsx',
    });
    return result.code || code;
  } catch (error) {
    // If Babel fails, return original code (might be plain JS without JSX)
    return code;
  }
}

export function defineTemplateFromSource<TProps = any>(
  sourceCode: string,
  options: { config?: StyleConfig } = {}
): TemplateDefinition<TProps> {
  try {
    // Transform JSX to React.createElement calls
    let processedSource = transformJSX(sourceCode);

    // Strip export keywords to make it work in function context
    // Convert "export const meta = ..." to "const meta = ..."
    // Convert "export default ..." to "const defaultExport = ..."
    processedSource = processedSource
      .replace(/export\s+const\s+meta\s*=/g, 'const meta =')
      .replace(/export\s+default\s+/g, 'const defaultExport = ');

    // Create a module evaluation function
    // This executes the source code and returns the exports
    const moduleFactory = new Function('React', `
      'use strict';
      ${processedSource}
      return { meta, default: defaultExport };
    `);

    // Execute to get meta and render function
    const templateModule = moduleFactory(React);

    if (!templateModule.meta) {
      throw new Error('Template source must export a "meta" object');
    }

    if (!templateModule.default || typeof templateModule.default !== 'function') {
      throw new Error('Template source must have a default export function');
    }

    return defineTemplateFromFile(templateModule, options);
  } catch (error) {
    throw new Error(`Failed to parse template source: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Schema element definition for visual template builders
 */
export interface SchemaElement {
  type: 'div' | 'span' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p' | 'img';
  className?: string;
  content?: string; // Text content, supports {{variable}} interpolation
  src?: string; // For img elements, supports {{variable}} interpolation
  style?: Record<string, any>; // Inline styles
  children?: SchemaElement[];
}

/**
 * Template schema for visual builders
 */
export interface TemplateSchema {
  name: string;
  type?: 'image' | 'video';
  size: { width: number; height: number };
  video?: { fps: number; duration: number };
  config?: StyleConfig;
  elements: SchemaElement[];
}

/**
 * Define a template from a JSON schema
 *
 * Perfect for visual template builders where users drag and drop elements.
 * Converts a declarative JSON schema into a working template.
 *
 * @example
 * ```typescript
 * const schema: TemplateSchema = {
 *   name: 'card',
 *   size: { width: 1200, height: 630 },
 *   config: {
 *     colors: { primary: '#3b82f6', background: '#ffffff' }
 *   },
 *   elements: [
 *     {
 *       type: 'div',
 *       className: 'flex flex-col w-full h-full bg-background p-12',
 *       children: [
 *         {
 *           type: 'h1',
 *           className: 'text-6xl font-bold text-primary',
 *           content: '{{title}}'
 *         },
 *         {
 *           type: 'p',
 *           className: 'text-2xl text-gray-600',
 *           content: '{{description}}'
 *         }
 *       ]
 *     }
 *   ]
 * };
 *
 * const template = defineTemplateFromSchema(schema);
 * const png = await renderImage(template, {
 *   title: 'Hello World',
 *   description: 'Created with visual builder'
 * });
 * ```
 */
export function defineTemplateFromSchema<TProps = any>(
  schema: TemplateSchema
): TemplateDefinition<TProps> {
  if (schema.elements.length === 0) {
    throw new Error('Schema must have at least one element');
  }

  // Embed schema directly in the function body as a JSON literal
  // This way the function is completely self-contained and survives serialization
  const elementsJSON = JSON.stringify(schema.elements);

  // Create a completely self-contained render function
  // The function body contains the entire schema and all helper functions
  // React must be available globally or passed in
  const render: (props: TProps & TemplateProps) => JSX.Element = new Function('React', `
    return function(props) {
      const h = React.createElement;
      const elements = ${elementsJSON};

      const interpolate = (str) => {
        return str.replace(/\\{\\{(\\w+)\\}\\}/g, (_, key) => {
          return props[key] !== undefined ? String(props[key]) : '';
        });
      };

      const buildElement = (element, key) => {
        const { type, className, content, src, style, children } = element;
        const elementProps = { key };

        if (className && props.tw) {
          elementProps.style = props.tw(className);
        } else if (style) {
          elementProps.style = style;
        }

        if (type === 'img' && src) {
          elementProps.src = interpolate(src);
        }

        let elementChildren = null;
        if (content) {
          elementChildren = interpolate(content);
        } else if (children && children.length > 0) {
          elementChildren = children.map((child, i) => buildElement(child, i));
        }

        return h(type, elementProps, elementChildren);
      };

      if (elements.length === 1) {
        return buildElement(elements[0]);
      }

      return h(React.Fragment, null, elements.map((el, i) => buildElement(el, i)));
    }
  `)(React) as any;

  return defineTemplate({
    name: schema.name,
    type: schema.type,
    size: schema.size,
    video: schema.video,
    config: schema.config,
    render,
  });
}
