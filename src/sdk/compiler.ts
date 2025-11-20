import * as Babel from '@babel/standalone';

/**
 * Compile JSX template source to plain JavaScript
 *
 * This function transforms JSX syntax to React.createElement calls using Babel.
 * Use this in your admin panel, build pipeline, or anywhere you need to compile
 * user-generated JSX templates before storing or deploying them.
 *
 * **When to use this:**
 * - In admin panels where users edit templates in a code editor
 * - In build pipelines that process templates before deployment
 * - Before storing templates in a database
 *
 * **Benefits:**
 * - Compile JSX at save time instead of runtime
 * - Catch syntax errors early (before production)
 * - Reduce production bundle size (no Babel in production)
 * - Faster rendering (no compilation overhead)
 *
 * @example
 * ```typescript
 * // In your admin panel API
 * import { compileTemplate } from 'loopwind/sdk/compiler';
 *
 * export async function POST(req: Request) {
 *   const { templateId, jsxCode } = await req.json();
 *
 *   try {
 *     // Compile JSX to JavaScript
 *     const compiled = compileTemplate(jsxCode);
 *
 *     // Save compiled version to database
 *     await db.templates.update(templateId, {
 *       sourceCode: compiled,
 *       updatedAt: new Date()
 *     });
 *
 *     return Response.json({ success: true });
 *   } catch (error) {
 *     return Response.json({
 *       error: 'Compilation failed',
 *       message: error.message
 *     }, { status: 400 });
 *   }
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Input JSX
 * const jsxSource = `
 * export const meta = {
 *   name: 'card',
 *   size: { width: 1200, height: 630 }
 * };
 *
 * export default ({ tw, title }) => (
 *   <div style={tw('flex items-center justify-center w-full h-full bg-blue-500')}>
 *     <h1 style={tw('text-6xl font-bold text-white')}>{title}</h1>
 *   </div>
 * );
 * `;
 *
 * // Compile to plain JavaScript
 * const compiled = compileTemplate(jsxSource);
 *
 * // compiled now contains React.createElement calls
 * // You can safely use this with defineTemplateFromSource in production
 * ```
 *
 * @param jsxSource - Template source code containing JSX syntax
 * @returns Compiled JavaScript with React.createElement calls
 * @throws Error if the JSX syntax is invalid or compilation fails
 */
export function compileTemplate(jsxSource: string): string {
  try {
    const result = Babel.transform(jsxSource, {
      presets: ['react'],
      filename: 'template.tsx',
    });

    if (!result.code) {
      throw new Error('Babel compilation returned empty code');
    }

    return result.code;
  } catch (error) {
    throw new Error(
      `Failed to compile JSX template: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

/**
 * Check if source code contains JSX syntax
 *
 * This is a simple heuristic check that looks for common JSX patterns.
 * Use this to determine if source code needs compilation.
 *
 * @example
 * ```typescript
 * const code1 = '<div>Hello</div>';
 * const code2 = 'React.createElement("div", null, "Hello")';
 *
 * containsJSX(code1); // true
 * containsJSX(code2); // false
 * ```
 *
 * @param sourceCode - Source code to check
 * @returns true if the code appears to contain JSX
 */
export function containsJSX(sourceCode: string): boolean {
  // Look for JSX-like patterns:
  // - Opening tags: <div, <Component
  // - Self-closing tags: <div />, <Component />
  // - JSX fragments: <>, </>
  const jsxPatterns = [
    /<[A-Za-z][A-Za-z0-9]*\s/, // <div , <Component
    /<[A-Za-z][A-Za-z0-9]*>/, // <div>, <Component>
    /<[A-Za-z][A-Za-z0-9]*\s*\/>/, // <div/>, <Component />
    /<>\s*/, // Fragment opening
    /<\/>\s*/, // Fragment closing
  ];

  return jsxPatterns.some((pattern) => pattern.test(sourceCode));
}
