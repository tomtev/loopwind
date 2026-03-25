/**
 * Loopwind SDK — Template validation
 *
 * Environment-agnostic template validation and error enhancement.
 * Works in browsers, Cloudflare Workers, and Node.js.
 */

export interface ValidationError {
  field: string;
  message: string;
  line?: number;
  column?: number;
  suggestion?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}

/**
 * Validate template source code before transpilation/rendering.
 * Catches common issues that would cause cryptic errors later.
 */
export function validateTemplateCode(code: string): ValidationResult {
  const errors: ValidationError[] = [];

  if (!code || !code.trim()) {
    errors.push({
      field: 'code',
      message: 'Template code is empty',
      suggestion: 'Add a default export function: export default function Template({ title }) { ... }',
    });
    return { valid: false, errors };
  }

  // Check for default export
  if (!/export\s+default\s+function/.test(code)) {
    errors.push({
      field: 'code',
      message: 'Template must have an export default function',
      suggestion: 'Start your template with: export default function Template({ title }) { return (...); }',
    });
  }

  // Check for return statement with JSX
  if (!/return\s*\(/.test(code) && !/return\s*</.test(code)) {
    errors.push({
      field: 'code',
      message: 'Template function must return JSX',
      suggestion: 'Add a return statement: return (<div>...</div>);',
    });
  }

  // Check for unclosed JSX expressions
  const openBraces = (code.match(/{/g) || []).length;
  const closeBraces = (code.match(/}/g) || []).length;
  if (openBraces !== closeBraces) {
    errors.push({
      field: 'code',
      message: `Mismatched braces: ${openBraces} opening vs ${closeBraces} closing`,
      suggestion: 'Check for unclosed { } in JSX expressions',
    });
  }

  // Check for unclosed parentheses
  const openParens = (code.match(/\(/g) || []).length;
  const closeParens = (code.match(/\)/g) || []).length;
  if (openParens !== closeParens) {
    errors.push({
      field: 'code',
      message: `Mismatched parentheses: ${openParens} opening vs ${closeParens} closing`,
      suggestion: 'Check for unclosed ( ) in your template',
    });
  }

  // Check for common Satori issues
  if (/<div[^>]*>/.test(code) && !/(className|style|display)/.test(code)) {
    errors.push({
      field: 'code',
      message: 'Warning: divs without className or style may not render correctly in Satori',
      suggestion: 'Add className="flex" to container divs — Satori requires explicit display properties',
    });
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validate props JSON string.
 */
export function validatePropsJson(json: string): ValidationResult {
  const errors: ValidationError[] = [];

  if (!json || !json.trim()) {
    errors.push({
      field: 'props',
      message: 'Props JSON is empty',
      suggestion: 'Add at least: {}',
    });
    return { valid: false, errors };
  }

  try {
    const parsed = JSON.parse(json);
    if (typeof parsed !== 'object' || Array.isArray(parsed) || parsed === null) {
      errors.push({
        field: 'props',
        message: 'Props must be a JSON object',
        suggestion: 'Use an object: { "title": "Hello" }',
      });
    }
  } catch (e: any) {
    // Extract line/column from JSON parse error
    const match = e.message.match(/position (\d+)/);
    let line: number | undefined;
    let column: number | undefined;
    if (match) {
      const pos = parseInt(match[1]);
      const before = json.substring(0, pos);
      line = (before.match(/\n/g) || []).length + 1;
      column = pos - before.lastIndexOf('\n');
    }

    errors.push({
      field: 'props',
      message: `Invalid JSON: ${e.message}`,
      line,
      column,
      suggestion: 'Check for trailing commas, missing quotes, or unclosed brackets',
    });
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Enhance Satori rendering errors with helpful messages and suggestions.
 * Call this when renderToSvg() throws an error.
 */
export function enhanceRenderError(error: Error): {
  message: string;
  suggestions: string[];
} {
  const msg = error.message;

  if (msg.includes('display: flex') || msg.includes('display: contents') || msg.includes('more than one child')) {
    return {
      message: 'Containers with multiple children must have display: flex',
      suggestions: [
        'Add className="flex" or className="flex flex-col" to parent divs',
        'Every <div> with 2+ children needs an explicit display property',
        'Valid: flex, inline-flex, contents — NOT block or missing',
      ],
    };
  }

  if (msg.includes('No fonts are loaded')) {
    return {
      message: 'No fonts loaded — Satori requires at least one font',
      suggestions: [
        'Call loadDefaultFonts() and pass the result to renderToSvg()',
        'Or load custom fonts with loadFont(url, { name, weight })',
      ],
    };
  }

  if (msg.includes('NaN') || msg.includes('scale(NaN)')) {
    return {
      message: 'Conflicting transform animations (NaN in transform values)',
      suggestions: [
        'Don\'t combine multiple transform animations on the same element',
        'Wrap in nested divs: parent gets enter-*, child gets loop-*',
        'Example: <div className="enter-scale-in/0/400"><div className="loop-pulse/1000">...</div></div>',
      ],
    };
  }

  if (msg.includes('is not a function')) {
    const fnMatch = msg.match(/(\w+) is not a function/);
    const fnName = fnMatch?.[1];
    if (fnName === 'qr' || fnName === 'image' || fnName === 'template') {
      return {
        message: `Helper "${fnName}" is not available`,
        suggestions: [
          `Destructure "${fnName}" from props: function Template({ title, ${fnName} }) { ... }`,
          'Helpers are injected as props by the SDK, not imported',
        ],
      };
    }
    return {
      message: msg,
      suggestions: [
        'Check that all functions used in the template are available',
        'Template helpers (qr, image, template) must be destructured from props',
      ],
    };
  }

  if (msg.includes('Cannot read properties of undefined') || msg.includes('Cannot read properties of null')) {
    return {
      message: 'Accessing property of undefined/null value',
      suggestions: [
        'Use optional chaining: obj?.property instead of obj.property',
        'Use conditional rendering: {value && <Component />}',
        'Check that all required props are provided in props.json',
      ],
    };
  }

  if (msg.includes('Unexpected token')) {
    const tokenMatch = msg.match(/Unexpected token \((\d+):(\d+)\)/);
    return {
      message: `Syntax error${tokenMatch ? ` at line ${tokenMatch[1]}, column ${tokenMatch[2]}` : ''}: ${msg}`,
      suggestions: [
        'Check for unclosed tags, missing brackets, or invalid JSX',
        'JSX requires self-closing tags: <img /> not <img>',
        'Ensure all expressions are wrapped in { }',
      ],
    };
  }

  if (msg.includes('is not defined')) {
    const varMatch = msg.match(/(\w+) is not defined/);
    return {
      message: msg,
      suggestions: [
        varMatch ? `"${varMatch[1]}" is not available in the template scope` : 'A variable is not defined',
        'Template props must be destructured: function Template({ title, description }) { ... }',
        'External imports are not supported — use inline logic only',
      ],
    };
  }

  return {
    message: msg,
    suggestions: [
      'Check the template code for syntax errors',
      'Ensure all containers have className="flex" or className="flex flex-col"',
      'Verify prop values match expected types',
    ],
  };
}
