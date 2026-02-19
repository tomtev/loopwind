import { loadTemplate } from './renderer.js';
import { loadTemplateMeta } from './utils.js';
import type { TemplateMeta } from '../types/template.js';

interface ValidationError {
  field: string;
  message: string;
  suggestion?: string;
}

interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}

/**
 * Validate template structure and props
 */
export async function validateTemplateForRendering(
  templateName: string,
  props: Record<string, any>
): Promise<ValidationResult> {
  const errors: ValidationError[] = [];

  try {
    // Load template module
    const { module: template } = await loadTemplate(templateName);

    // Check for default export
    if (!template.default || typeof template.default !== 'function') {
      errors.push({
        field: 'template',
        message: 'Template must export a default function',
        suggestion: 'Add: export default function TemplateName({ ... }) { ... }',
      });
    }

    // Load and validate metadata
    let meta: TemplateMeta;
    try {
      meta = await loadTemplateMeta(templateName);
    } catch (error) {
      errors.push({
        field: 'meta',
        message: 'Failed to load template metadata',
        suggestion: 'Ensure template.tsx exports a meta object: export const meta = { ... }',
      });
      return { valid: false, errors };
    }

    // Validate presentation settings
    if (meta.type === 'presentation') {
      if (!meta.presentation) {
        errors.push({
          field: 'presentation',
          message: 'Presentation templates must define meta.presentation',
          suggestion: 'Add: presentation: { slides: [{ name: "slide-name" }] }',
        });
      } else if (!meta.presentation.slides || meta.presentation.slides.length === 0) {
        errors.push({
          field: 'presentation.slides',
          message: 'Presentation must have at least one slide',
          suggestion: 'Add slides: presentation: { slides: [{ name: "title" }, { name: "content" }] }',
        });
      } else {
        for (let i = 0; i < meta.presentation.slides.length; i++) {
          const slide = meta.presentation.slides[i];
          if (!slide.name || typeof slide.name !== 'string') {
            errors.push({
              field: `presentation.slides[${i}]`,
              message: 'Each slide must have a "name" string',
              suggestion: 'Example: { name: "title" } — resolves to ./title.tsx next to the manifest',
            });
          }
        }
      }
    }

    // Validate video settings
    if (meta.video) {
      if (meta.video.fps > 60) {
        errors.push({
          field: 'video.fps',
          message: `FPS cannot exceed 60 (got ${meta.video.fps})`,
          suggestion: 'Set fps to 60 or lower in your template meta: video: { fps: 60, duration: 3 }',
        });
      }
      if (meta.video.fps < 1) {
        errors.push({
          field: 'video.fps',
          message: `FPS must be at least 1 (got ${meta.video.fps})`,
          suggestion: 'Set fps to a positive number in your template meta: video: { fps: 30, duration: 3 }',
        });
      }
    }

    // Validate required props
    if (meta.props) {
      const requiredProps = Object.entries(meta.props)
        .filter(([, type]) => !type.endsWith('?')) // Not optional
        .map(([name]) => name);

      for (const requiredProp of requiredProps) {
        if (!(requiredProp in props)) {
          errors.push({
            field: 'props',
            message: `Missing required prop: "${requiredProp}"`,
            suggestion: `Add "${requiredProp}" to your props: --props '{"${requiredProp}":"value"}'`,
          });
        }
      }

      // Validate prop types
      for (const [propName, propType] of Object.entries(meta.props)) {
        const actualValue = props[propName];
        if (actualValue !== undefined) {
          const expectedType = propType.replace('?', '').trim();
          const actualType = Array.isArray(actualValue)
            ? 'array'
            : typeof actualValue;

          // Basic type checking
          if (expectedType.startsWith('array') && !Array.isArray(actualValue)) {
            errors.push({
              field: 'props',
              message: `Prop "${propName}" should be an array, got ${actualType}`,
              suggestion: `Change "${propName}" to an array: "${propName}": [...]`,
            });
          } else if (
            expectedType === 'string' &&
            actualType !== 'string'
          ) {
            errors.push({
              field: 'props',
              message: `Prop "${propName}" should be a string, got ${actualType}`,
              suggestion: `Change "${propName}" to a string: "${propName}": "value"`,
            });
          } else if (
            expectedType === 'number' &&
            actualType !== 'number'
          ) {
            errors.push({
              field: 'props',
              message: `Prop "${propName}" should be a number, got ${actualType}`,
              suggestion: `Change "${propName}" to a number: "${propName}": 123`,
            });
          } else if (
            expectedType === 'boolean' &&
            actualType !== 'boolean'
          ) {
            errors.push({
              field: 'props',
              message: `Prop "${propName}" should be a boolean, got ${actualType}`,
              suggestion: `Change "${propName}" to a boolean: "${propName}": true`,
            });
          }
        }
      }
    }

    // Check for common Satori issues in template code (if we can access it)
    // This is a basic check - full validation would require parsing the TSX
    // For now, we'll catch Satori errors during rendering and provide better messages

  } catch (error) {
    errors.push({
      field: 'template',
      message: `Failed to load template: ${(error as Error).message}`,
      suggestion: 'Check that template file is valid TypeScript/TSX',
    });
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Improve Satori error messages
 */
export function enhanceSatoriError(error: Error): {
  message: string;
  suggestions: string[];
} {
  const errorMessage = error.message;
  const suggestions: string[] = [];

  // Common Satori errors and their solutions
  if (errorMessage.includes('display: flex') || errorMessage.includes('display: contents') || errorMessage.includes('more than one child')) {
    return {
      message: 'Satori requires explicit display property for containers with multiple children',
      suggestions: [
        'Every <div> with 2+ children MUST have "flex", "flex-col", or another display class',
        'Quick fix: Add tw("flex") to the parent div',
        'Example: <div style={tw("flex items-center gap-4")}>',
        'Alternative: Use display directly: style={{ display: "flex", ...tw("gap-4") }}',
        'Valid displays: flex, inline-flex, contents, none (but NOT block or missing)',
      ],
    };
  }

  if (errorMessage.includes('No fonts are loaded')) {
    return {
      message: 'Satori requires at least one font to be loaded',
      suggestions: [
        'Configure fonts in loopwind.json under the "fonts" key',
        'Example: "fonts": { "sans": { "family": ["Inter"], "files": [{ "path": "fonts/Inter.woff2" }] } }',
        'Font paths are relative to loopwind.json location',
        'Default Noto Sans font should load automatically - check network connection',
      ],
    };
  }

  if (errorMessage.includes('Unsupported CSS property')) {
    return {
      message: 'Satori does not support all CSS properties',
      suggestions: [
        'Satori only supports a subset of CSS properties',
        'Avoid: animations, transitions, transforms (except basic ones)',
        'Use Tailwind utilities which are tested to work with Satori',
        'See: https://github.com/vercel/satori#css',
      ],
    };
  }

  if (errorMessage.includes('NaN') || errorMessage.includes('scale(NaN)')) {
    return {
      message: 'Conflicting transform animations detected (NaN in scale/rotate/translate)',
      suggestions: [
        'Avoid combining multiple transform animations on the same element',
        'For example: Don\'t use both "enter-scale-in" and "loop-pulse" (both apply scale)',
        'Solution 1: Use only one transform animation per element',
        'Solution 2: Wrap in nested divs - parent has enter animation, child has loop animation',
        'Example: <div style={tw("enter-scale-in/0/400")}><div style={tw("loop-pulse/1000")}>content</div></div>',
      ],
    };
  }

  if (errorMessage.includes('Invalid color')) {
    return {
      message: 'Invalid color format',
      suggestions: [
        'Use hex colors: #000000',
        'Use rgb/rgba: rgb(0,0,0) or rgba(0,0,0,0.5)',
        'Use shadcn color tokens: tw("text-primary bg-card")',
      ],
    };
  }

  if (errorMessage.includes('width') || errorMessage.includes('height')) {
    return {
      message: 'Invalid width or height specified',
      suggestions: [
        'Ensure meta.size.width and meta.size.height are valid numbers',
        'Use w-full and h-full for responsive containers',
        'Avoid percentage widths without explicit parent sizes',
      ],
    };
  }

  // Default message
  return {
    message: errorMessage,
    suggestions: [
      'Check template syntax for common Satori issues',
      'Ensure all containers with multiple children have display: flex',
      'Verify all Tailwind classes are supported by Satori',
      'Run: loopwind validate ' + '${templateName}' + ' to check template metadata',
    ],
  };
}
