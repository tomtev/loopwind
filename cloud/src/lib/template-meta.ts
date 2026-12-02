/**
 * Read a template's props without running it: the types come from `meta.props`
 * (`title: 'string?'`) and the defaults from the component's destructured parameters
 * (`{ title = 'Hello', items = ['a', 'b'] }`). Used for the dashboard's render form and
 * for MCP/API clients, so nobody has to open the source to know what a template takes.
 */

export type PropKind = 'string' | 'number' | 'boolean' | 'array' | 'object' | 'any';

/** One field of a form: a plain prop, or a field of a list item */
export type FieldType = 'string' | 'text' | 'number' | 'boolean' | 'color' | 'image' | 'select' | 'any';

export interface FieldInfo {
  name: string;
  type: FieldType;
  required: boolean;
  label?: string;
  options?: (string | number)[];
}

/**
 * A repeatable prop (`{ type: 'list', item: {...} }` or `'string[]'` in meta.props): the form shows
 * one group of fields per item, with add, remove and reorder.
 */
export interface ListInfo {
  min?: number;
  max?: number;
  /** Fields of each item, for lists of objects */
  fields?: FieldInfo[];
  /** The single field, for lists of plain values (strings, numbers, colors, ...) */
  item?: FieldInfo;
}

export interface PropInfo {
  name: string;
  type: PropKind;
  /** From an object declaration in meta.props */
  label?: string;
  description?: string;
  /** The field to show for this prop (string, text, color, select, ...) */
  field?: FieldType;
  options?: (string | number)[];
  /** Set for repeatable props */
  list?: ListInfo;
  /** The type string as written in meta.props, e.g. "array?" or "string". */
  declared: string | null;
  required: boolean;
  /** Parsed default value, when it is a plain literal. */
  default?: unknown;
  /** The default as written, when it isn't a plain literal (e.g. `COLORS.blue`). */
  defaultSource?: string;
}

export interface TemplateInfo {
  type: 'image' | 'video' | null;
  width: number | null;
  height: number | null;
  fps: number | null;
  duration: number | null;
  props: PropInfo[];
}

// Props the CLI passes to every template; never user props.
// (src/lib/utils.ts RESERVED_PROPS plus scenes() and children).
const HELPERS = new Set([
  'tw', 'qr', 'image', 'template', 'path', 'textPath', 'count', 'counter', 'video', 'pointer', 'split',
  'config', 'frame', 'progress', 'scenes', 'children',
]);

/** From `open` (a bracket) to its matching close, skipping strings, template literals and comments. */
function balanced(src: string, open: number): number {
  const pairs: Record<string, string> = { '{': '}', '(': ')', '[': ']' };
  const stack: string[] = [];
  for (let i = open; i < src.length; i++) {
    const c = src[i];
    if (c === '"' || c === "'" || c === '`') {
      for (i++; i < src.length && src[i] !== c; i++) if (src[i] === '\\') i++;
    } else if (c === '/' && src[i + 1] === '/') {
      i = src.indexOf('\n', i);
      if (i < 0) return -1;
    } else if (c === '/' && src[i + 1] === '*') {
      i = src.indexOf('*/', i + 2) + 1;
      if (i <= 0) return -1;
    } else if (pairs[c]) {
      stack.push(pairs[c]);
    } else if (c === '}' || c === ')' || c === ']') {
      if (stack.pop() !== c) return -1;
      if (stack.length === 0) return i;
    }
  }
  return -1;
}

/** Split on top-level commas. */
function splitTop(src: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '"' || c === "'" || c === '`') {
      for (i++; i < src.length && src[i] !== c; i++) if (src[i] === '\\') i++;
    } else if (c === '/' && src[i + 1] === '/') {
      const end = src.indexOf('\n', i);
      i = end < 0 ? src.length : end;
    } else if ('{(['.includes(c)) depth++;
    else if ('})]'.includes(c)) depth--;
    else if (c === ',' && depth === 0) {
      parts.push(src.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(src.slice(start));
  return parts.map((p) => p.replace(/\/\/[^\n]*/g, '').trim()).filter(Boolean);
}

const NOT_LITERAL = Symbol('not literal');

/** Parse a JS literal: strings, numbers, booleans, null, arrays, objects with plain keys. */
function literal(src: string): unknown {
  src = src.trim();
  if (/^-?\d+(\.\d+)?$/.test(src)) return Number(src);
  if (src === 'true' || src === 'false') return src === 'true';
  if (src === 'null') return null;
  const q = src[0];
  if ((q === '"' || q === "'" || q === '`') && src.endsWith(q) && src.length >= 2) {
    const body = src.slice(1, -1);
    if (q === '`' && body.includes('${')) return NOT_LITERAL;
    return body.replace(/\\(.)/g, (_, ch) => ({ n: '\n', t: '\t' })[ch as 'n' | 't'] ?? ch);
  }
  if (src.startsWith('[') && balanced(src, 0) === src.length - 1) {
    const items = splitTop(src.slice(1, -1)).map(literal);
    return items.includes(NOT_LITERAL) ? NOT_LITERAL : items;
  }
  if (src.startsWith('{') && balanced(src, 0) === src.length - 1) {
    const out: Record<string, unknown> = {};
    for (const entry of splitTop(src.slice(1, -1))) {
      const m = entry.match(/^(?:(\w+)|"([^"]+)"|'([^']+)')\s*:\s*([\s\S]+)$/);
      if (!m) return NOT_LITERAL;
      const value = literal(m[4]);
      if (value === NOT_LITERAL) return NOT_LITERAL;
      out[m[1] ?? m[2] ?? m[3]] = value;
    }
    return out;
  }
  return NOT_LITERAL;
}

/** The object literal after `marker`, e.g. `export const meta =`. */
function objectAfter(src: string, marker: RegExp): string | null {
  const m = marker.exec(src);
  if (!m) return null;
  const open = src.indexOf('{', m.index + m[0].length);
  if (open < 0) return null;
  const close = balanced(src, open);
  return close < 0 ? null : src.slice(open, close + 1);
}

/** Top-level `key: value` pairs of an object literal, values unparsed. */
function entries(obj: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const entry of splitTop(obj.slice(1, -1))) {
    const m = entry.match(/^(?:(\w+)|"([^"]+)"|'([^']+)')\s*:\s*([\s\S]+)$/);
    if (m) map.set(m[1] ?? m[2] ?? m[3], m[4].trim());
  }
  return map;
}

const FIELD_TYPES: FieldType[] = ['string', 'text', 'number', 'boolean', 'color', 'image', 'select', 'any'];

/** A field from a meta.props declaration: 'string?' or { type, label, options, optional } */
function fieldFrom(name: string, spec: unknown): FieldInfo {
  if (typeof spec === 'string') {
    const t = spec.replace('?', '').trim();
    return { name, type: (FIELD_TYPES.includes(t as FieldType) ? t : 'any') as FieldType, required: !spec.trim().endsWith('?') };
  }
  const o = (spec && typeof spec === 'object' ? spec : {}) as Record<string, any>;
  const t = typeof o.type === 'string' && FIELD_TYPES.includes(o.type as FieldType) ? (o.type as FieldType) : 'any';
  return {
    name,
    type: t,
    required: !o.optional,
    ...(typeof o.label === 'string' ? { label: o.label } : {}),
    ...(Array.isArray(o.options) ? { options: o.options } : {}),
  };
}

/** List details from a declaration, or undefined when it isn't a repeatable prop */
function listFrom(spec: unknown): ListInfo | undefined {
  if (typeof spec === 'string') {
    const t = spec.replace('?', '').trim();
    if (!t.endsWith('[]') || t.startsWith('{')) return undefined;
    return { item: fieldFrom('value', t.slice(0, -2)) };
  }
  const o = spec as Record<string, any> | null;
  if (!o || typeof o !== 'object' || o.type !== 'list') return undefined;
  const list: ListInfo = {};
  if (typeof o.min === 'number') list.min = o.min;
  if (typeof o.max === 'number') list.max = o.max;
  const item = o.item;
  if (typeof item === 'string' || (item && typeof item === 'object' && typeof item.type === 'string')) list.item = fieldFrom('value', item);
  else if (item && typeof item === 'object') list.fields = Object.entries(item).map(([k, v]) => fieldFrom(k, v));
  else list.item = fieldFrom('value', 'any');
  return list;
}

function kindOf(declared: string | null, value: unknown): PropKind {
  const t = declared?.replace('?', '').trim().toLowerCase() ?? '';
  if (t.startsWith('array') || t.endsWith('[]')) return 'array';
  if (t === 'string' || t === 'number' || t === 'boolean' || t === 'object') return t;
  if (Array.isArray(value)) return 'array';
  if (value !== null && value !== undefined && ['string', 'number', 'boolean', 'object'].includes(typeof value)) {
    return typeof value as PropKind;
  }
  return 'any';
}

/** Destructured parameters of the default export: `{ a = 1, b }` → [["a", "1"], ["b", null]]. */
function componentParams(src: string): [string, string | null][] {
  const m = /export\s+default\s+(?:async\s+)?function\s*\w*\s*\(/.exec(src)
    ?? /export\s+default\s+(?:async\s*)?\(/.exec(src);
  if (!m) return [];
  const paren = m.index + m[0].length - 1;
  const close = balanced(src, paren);
  if (close < 0) return [];
  const params = src.slice(paren + 1, close).trim();
  if (!params.startsWith('{')) return [];
  const end = balanced(params, 0);
  if (end < 0) return [];
  const out: [string, string | null][] = [];
  for (const part of splitTop(params.slice(1, end))) {
    if (part.startsWith('...')) continue;
    const p = part.match(/^(\w+)\s*(?::\s*\w+\s*)?(?:=\s*([\s\S]+))?$/);
    if (p) out.push([p[1], p[2]?.trim() ?? null]);
  }
  return out;
}

function constantValue(src: string, name: string): unknown {
  const m = new RegExp(`^(?:export\\s+)?const\\s+${name}\\s*(?::[^=\\n]+)?=\\s*`, 'm').exec(src);
  if (!m) return NOT_LITERAL;
  const start = m.index + m[0].length;
  const c = src[start];
  if (c === '[' || c === '{') {
    const end = balanced(src, start);
    return end < 0 ? NOT_LITERAL : literal(src.slice(start, end + 1));
  }
  const line = src.slice(start).split('\n')[0].replace(/;\s*(\/\/.*)?$/, '');
  return literal(line);
}

export function templateInfo(source: string): TemplateInfo {
  const info: TemplateInfo = { type: null, width: null, height: null, fps: null, duration: null, props: [] };

  const meta = objectAfter(source, /export\s+const\s+meta\s*(?::[^=]+)?=/);
  const metaEntries = meta ? entries(meta) : new Map<string, string>();
  const type = literal(metaEntries.get('type') ?? '');
  if (type === 'image' || type === 'video') info.type = type;
  const size = literal(metaEntries.get('size') ?? '') as { width?: unknown; height?: unknown };
  if (size && typeof size === 'object') {
    if (typeof size.width === 'number') info.width = size.width;
    if (typeof size.height === 'number') info.height = size.height;
  }
  const video = literal(metaEntries.get('video') ?? '') as { fps?: unknown; duration?: unknown };
  if (video && typeof video === 'object') {
    if (typeof video.fps === 'number') info.fps = video.fps;
    if (typeof video.duration === 'number') info.duration = video.duration;
    info.type ??= 'video';
  }

  const declared = new Map<string, string>();
  // Object declarations ({ type: 'list', ... }, { type: 'select', options }, ...) by name
  const specs = new Map<string, Record<string, any>>();
  const propsObj = metaEntries.get('props');
  if (propsObj?.startsWith('{')) {
    for (const [k, v] of entries(propsObj)) {
      const t = literal(v);
      if (typeof t === 'string') declared.set(k, t);
      else if (t && typeof t === 'object' && !Array.isArray(t) && typeof (t as any).type === 'string') {
        const o = t as Record<string, any>;
        specs.set(k, o);
        declared.set(k, `${o.type === 'list' ? 'array' : o.type === 'select' || o.type === 'text' || o.type === 'color' || o.type === 'image' ? 'string' : o.type}${o.optional ? '?' : ''}`);
      } else declared.set(k, 'any');
    }
  }

  const defaults = new Map(componentParams(source).filter(([n]) => !HELPERS.has(n)));
  // meta.props order first, then anything the component destructures that meta doesn't mention.
  const names = [...declared.keys(), ...[...defaults.keys()].filter((n) => !declared.has(n))];
  for (const name of names) {
    const decl = declared.get(name) ?? null;
    const raw = defaults.get(name) ?? null;
    let value = raw === null ? undefined : literal(raw);
    // `items = defaultItems`: use the top-level `const defaultItems = [...]` when it is a literal.
    if (value === NOT_LITERAL && raw && /^\w+$/.test(raw)) value = constantValue(source, raw);
    const prop: PropInfo = {
      name,
      type: kindOf(decl, value === NOT_LITERAL ? undefined : value),
      declared: decl,
      required: decl !== null ? !decl.trim().endsWith('?') && raw === null : false,
    };
    if (value !== undefined && value !== NOT_LITERAL) prop.default = value;
    else if (raw !== null) prop.defaultSource = raw;
    const spec = specs.get(name);
    const list = listFrom(spec ?? decl);
    if (list) prop.list = list;
    if (spec) {
      if (typeof spec.label === 'string') prop.label = spec.label;
      if (typeof spec.description === 'string') prop.description = spec.description;
      if (spec.type !== 'list') {
        const f = fieldFrom(name, spec);
        prop.field = f.type;
        if (f.options) prop.options = f.options;
      }
    }
    info.props.push(prop);
  }
  return info;
}
