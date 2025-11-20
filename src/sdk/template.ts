import type { TemplateProps, TemplateMeta } from '../types/template.js';
import type { DesignConfig } from '../types/config.js';
import React from 'react';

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
 * The standard way to create templates in loopwind. Import a template file
 * and pass it to defineTemplate() with optional config overrides.
 *
 * @example
 * ```typescript
 * import * as ogImage from './_loopwind/templates/og-image/template';
 *
 * const template = defineTemplate(ogImage, {
 *   config: {
 *     colors: { primary: '#ff0000' }
 *   }
 * });
 *
 * const png = await renderImage(template, { title: 'Hello' });
 * ```
 */
export function defineTemplate<TProps = any>(
  templateModule: { meta: TemplateMeta; default: (props: TProps & TemplateProps) => JSX.Element },
  options: { config?: StyleConfig } = {}
): TemplateDefinition<TProps> {
  const { meta, default: render } = templateModule;

  // Validate meta
  if (!meta.name) {
    throw new Error('Template meta must have a name');
  }

  if (!meta.size || !meta.size.width || !meta.size.height) {
    throw new Error('Template meta must have a size with width and height');
  }

  const type = meta.type || 'image';

  if (type === 'video' && !meta.video) {
    throw new Error('Video templates must have video metadata (fps, duration)');
  }

  return {
    name: meta.name,
    type: type as 'image' | 'video',
    size: meta.size,
    video: meta.video,
    config: options.config,
    render,
  };
}

/**
 * Define a template from a source code string
 *
 * **IMPORTANT:** This function expects **pre-compiled JavaScript** with React.createElement
 * calls. If you have JSX source code, compile it first using `compileTemplate()` from
 * 'loopwind/sdk/compiler'.
 *
 * **WARNING:** This function evaluates code strings using `new Function()`.
 * Only use with **trusted** template sources. Never use with user input from
 * untrusted sources as it can execute arbitrary code.
 *
 * **Recommended workflow:**
 * 1. In your admin panel: Use `compileTemplate()` to transform JSX → JavaScript
 * 2. Store the compiled JavaScript in your database
 * 3. In production: Load compiled code and pass to `defineTemplateFromSource()`
 *
 * This approach keeps @babel/standalone out of your production bundle!
 *
 * @example
 * ```typescript
 * // Admin panel: Compile and save
 * import { compileTemplate } from 'loopwind/sdk/compiler';
 *
 * const jsxCode = getUserCodeFromEditor(); // Contains JSX
 * const compiled = compileTemplate(jsxCode);
 * await db.templates.save({ code: compiled });
 * ```
 *
 * @example
 * ```typescript
 * // Production API: Load and render
 * import { defineTemplateFromSource, renderImage } from 'loopwind/sdk';
 *
 * const template = await db.templates.findById(id);
 * const templateDef = defineTemplateFromSource(template.code, {
 *   config: { colors: { primary: '#3b82f6' } }
 * });
 *
 * const png = await renderImage(templateDef, { title: 'Hello' });
 * ```
 */
export function defineTemplateFromSource<TProps = any>(
  sourceCode: string,
  options: { config?: StyleConfig } = {}
): TemplateDefinition<TProps> {
  try {
    // Strip export keywords to make it work in function context
    // Convert "export const meta = ..." to "const meta = ..."
    // Convert "export default ..." to "const defaultExport = ..."
    let processedSource = sourceCode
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

    return defineTemplate(templateModule, options);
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

  // Create a template module from the schema
  const meta: TemplateMeta = {
    name: schema.name,
    description: schema.name,
    type: schema.type || 'image',
    size: schema.size,
    video: schema.video,
    props: {},
  };

  return defineTemplate({ meta, default: render }, { config: schema.config });
}
