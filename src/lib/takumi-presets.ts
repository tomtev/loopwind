/**
 * loopwind's element defaults, passed to Takumi as `jsx.defaultStyles`. No Node imports: the browser
 * preview passes these to takumi-js/wasm so it matches the CLI.
 */

// Every element is position: relative, so absolute children sit in their parent and everything
// paints in DOM order (unless z-index says otherwise)
const flex = { display: 'flex', boxSizing: 'border-box', position: 'relative' } as const;
const FLEX_TAGS = [
  'div', 'span', 'section', 'header', 'footer', 'main', 'nav', 'article', 'aside', 'figure', 'figcaption',
  'ul', 'ol', 'li', 'a', 'label', 'button', 'form', 'table', 'tr', 'td', 'th', 'tbody', 'thead', 'dl', 'dt', 'dd',
  'strong', 'b', 'em', 'i', 'u', 's', 'small', 'big', 'mark', 'code', 'kbd', 'sup', 'sub', 'center', 'blockquote', 'hr',
];
const heading = (fontSize: string | undefined, margin: string) => ({
  ...flex,
  ...(fontSize ? { fontSize } : {}),
  marginTop: margin,
  marginBottom: margin,
  marginLeft: 0,
  marginRight: 0,
  fontWeight: 'bold',
});

/** Element defaults: every element is a flex container with border-box sizing; headings, p and pre get margins */
export const ELEMENT_DEFAULTS: Record<string, Record<string, unknown>> = {
  ...Object.fromEntries(FLEX_TAGS.map((t) => [t, { ...flex }])),
  img: { boxSizing: 'border-box', position: 'relative' },
  svg: { boxSizing: 'border-box', position: 'relative' },
  p: { ...flex, marginTop: '1em', marginBottom: '1em' },
  blockquote: { ...flex, marginTop: '1em', marginBottom: '1em', marginLeft: 40, marginRight: 40 },
  center: { ...flex, textAlign: 'center' },
  hr: { ...flex, marginTop: '0.5em', marginBottom: '0.5em', marginLeft: 'auto', marginRight: 'auto', borderWidth: 1, borderStyle: 'solid' },
  h1: heading('2em', '0.67em'),
  h2: heading('1.5em', '0.83em'),
  h3: heading('1.17em', '1em'),
  h4: heading(undefined, '1.33em'),
  h5: heading('0.83em', '1.67em'),
  h6: heading('0.67em', '2.33em'),
  u: { ...flex, textDecoration: 'underline' },
  strong: { ...flex, fontWeight: 'bold' },
  b: { ...flex, fontWeight: 'bold' },
  i: { ...flex, fontStyle: 'italic' },
  em: { ...flex, fontStyle: 'italic' },
  code: { ...flex, fontFamily: 'monospace' },
  kbd: { ...flex, fontFamily: 'monospace' },
  pre: { ...flex, fontFamily: 'monospace', whiteSpace: 'pre', marginTop: '1em', marginBottom: '1em' },
  mark: { ...flex, backgroundColor: 'yellow', color: 'black' },
  small: { ...flex, fontSize: 'smaller' },
  big: { ...flex, fontSize: 'larger' },
  s: { ...flex, textDecoration: 'line-through' },
};
