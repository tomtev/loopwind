/**
 * Prop declarations in a template's `meta.props`.
 *
 * A prop is either a type string (the original format):
 *
 *   title: 'string',          // required
 *   subtitle: 'string?',      // optional
 *   tags: 'string[]',         // list of strings
 *
 * or an object, which adds labels, options and repeatable lists for UIs (the loopwind dashboard
 * builds its render form from these):
 *
 *   accent: { type: 'color', label: 'Accent color' },
 *   layout: { type: 'select', options: ['left', 'center'] },
 *   items: {
 *     type: 'list',               // repeatable: an array of items
 *     label: 'Changes',
 *     min: 1,
 *     max: 6,
 *     item: {                     // fields of each item (same syntax, nested lists not allowed)
 *       title: 'string',
 *       description: { type: 'text', optional: true },
 *       tag: { type: 'select', options: ['new', 'improved', 'fixed'] },
 *     },
 *   },
 *
 * A list whose `item` is a single type string is a list of plain values: `{ type: 'list', item: 'string' }`.
 */

export type FieldType = 'string' | 'text' | 'number' | 'boolean' | 'color' | 'image' | 'select' | 'list' | 'object' | 'array' | 'any';

export interface PropSpecObject {
  type: FieldType;
  label?: string;
  description?: string;
  optional?: boolean;
  /** For 'select' */
  options?: (string | number)[];
  /** For 'list': the shape of each item */
  item?: string | PropSpecObject | Record<string, string | PropSpecObject>;
  /** For 'list': item count limits */
  min?: number;
  max?: number;
  /** For 'number' */
  step?: number;
}

export type PropSpec = string | PropSpecObject;

export interface NormalizedProp {
  type: FieldType;
  required: boolean;
  label?: string;
  description?: string;
  options?: (string | number)[];
  min?: number;
  max?: number;
  /** For lists: item fields (object items), or a single field for lists of plain values */
  fields?: Record<string, NormalizedProp>;
  itemField?: NormalizedProp;
}

const KNOWN: FieldType[] = ['string', 'text', 'number', 'boolean', 'color', 'image', 'select', 'list', 'object', 'array', 'any'];

/** Normalize a type string or object into one shape */
export function normalizeProp(spec: PropSpec): NormalizedProp {
  if (typeof spec === 'string') {
    const optional = spec.trim().endsWith('?');
    const t = spec.replace('?', '').trim();
    if (t.endsWith('[]')) {
      const inner = t.slice(0, -2).trim();
      const isPlain = KNOWN.includes(inner as FieldType);
      return { type: 'list', required: !optional, itemField: isPlain ? normalizeProp(inner) : { type: 'any', required: true } };
    }
    if (t.startsWith('array')) return { type: 'array', required: !optional };
    return { type: (KNOWN.includes(t as FieldType) ? t : 'any') as FieldType, required: !optional };
  }
  const out: NormalizedProp = {
    type: KNOWN.includes(spec.type) ? spec.type : 'any',
    required: !spec.optional,
    label: spec.label,
    description: spec.description,
    options: spec.options,
    min: spec.min,
    max: spec.max,
  };
  if (spec.type === 'list') {
    const item = spec.item;
    if (typeof item === 'string' || (item && typeof (item as PropSpecObject).type === 'string')) {
      out.itemField = normalizeProp(item as PropSpec);
    } else if (item && typeof item === 'object') {
      out.fields = Object.fromEntries(Object.entries(item).map(([k, v]) => [k, normalizeProp(v as PropSpec)]));
    } else {
      out.itemField = { type: 'any', required: true };
    }
  }
  return out;
}

/** Check a value against a prop spec. Returns readable problems (empty when fine). */
export function checkProp(name: string, spec: PropSpec, value: unknown): string[] {
  const p = normalizeProp(spec);
  return checkValue(name, p, value);
}

function typeName(v: unknown) {
  return Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v;
}

function checkValue(path: string, p: NormalizedProp, v: unknown): string[] {
  if (v === undefined || v === null) return [];
  switch (p.type) {
    case 'string':
    case 'text':
    case 'color':
    case 'image':
      return typeof v === 'string' ? [] : [`"${path}" should be a string, got ${typeName(v)}`];
    case 'number':
      return typeof v === 'number' ? [] : [`"${path}" should be a number, got ${typeName(v)}`];
    case 'boolean':
      return typeof v === 'boolean' ? [] : [`"${path}" should be a boolean, got ${typeName(v)}`];
    case 'select':
      return p.options && !p.options.includes(v as any) ? [`"${path}" should be one of ${p.options.map((o) => JSON.stringify(o)).join(', ')}`] : [];
    case 'array':
      return Array.isArray(v) ? [] : [`"${path}" should be an array, got ${typeName(v)}`];
    case 'object':
      return typeof v === 'object' && !Array.isArray(v) ? [] : [`"${path}" should be an object, got ${typeName(v)}`];
    case 'list': {
      if (!Array.isArray(v)) return [`"${path}" should be a list (array), got ${typeName(v)}`];
      const errs: string[] = [];
      if (p.min !== undefined && v.length < p.min) errs.push(`"${path}" needs at least ${p.min} item${p.min === 1 ? '' : 's'}, got ${v.length}`);
      if (p.max !== undefined && v.length > p.max) errs.push(`"${path}" takes at most ${p.max} item${p.max === 1 ? '' : 's'}, got ${v.length}`);
      v.forEach((item, i) => {
        if (p.fields) {
          if (typeof item !== 'object' || item === null || Array.isArray(item)) {
            errs.push(`"${path}[${i}]" should be an object, got ${typeName(item)}`);
            return;
          }
          for (const [k, f] of Object.entries(p.fields)) {
            const val = (item as any)[k];
            if (val === undefined && f.required) errs.push(`"${path}[${i}].${k}" is required`);
            errs.push(...checkValue(`${path}[${i}].${k}`, f, val));
          }
        } else if (p.itemField) {
          errs.push(...checkValue(`${path}[${i}]`, p.itemField, item));
        }
      });
      return errs;
    }
    default:
      return [];
  }
}

/** A plausible example value, for `loopwind list` and docs */
export function exampleValue(name: string, spec: PropSpec): unknown {
  const p = normalizeProp(spec);
  return example(name, p);
}

function example(name: string, p: NormalizedProp): unknown {
  switch (p.type) {
    case 'number':
      return 42;
    case 'boolean':
      return true;
    case 'color':
      return '#3b82f6';
    case 'image':
      return './image.png';
    case 'select':
      return p.options?.[0] ?? 'option';
    case 'list': {
      const n = Math.max(p.min ?? 0, 2);
      const one = (i: number) =>
        p.fields
          ? Object.fromEntries(Object.entries(p.fields).filter(([, f]) => f.required).map(([k, f]) => [k, f.type === 'string' || f.type === 'text' ? `${k} ${i + 1}` : example(k, f)]))
          : example(`${name} ${i + 1}`, p.itemField ?? { type: 'string', required: true });
      return Array.from({ length: n }, (_, i) => one(i));
    }
    case 'array':
      return [];
    case 'object':
      return {};
    default:
      return `Example ${name}`;
  }
}

/** True when the prop must be provided */
export function isRequired(spec: PropSpec): boolean {
  return normalizeProp(spec).required;
}

/** Problems with the prop declarations themselves (for `loopwind validate`) */
export function checkPropSpecs(props: Record<string, unknown>): string[] {
  const errs: string[] = [];
  const check = (path: string, spec: unknown, nested: boolean) => {
    if (typeof spec === 'string') return;
    if (!spec || typeof spec !== 'object') return errs.push(`props.${path}: must be a type string or an object with a "type"`);
    const o = spec as PropSpecObject;
    if (!KNOWN.includes(o.type)) return errs.push(`props.${path}: unknown type "${o.type}" (use one of ${KNOWN.join(', ')})`);
    if (o.type === 'select' && (!Array.isArray(o.options) || o.options.length === 0)) errs.push(`props.${path}: a select needs "options"`);
    if (o.type === 'list') {
      if (nested) errs.push(`props.${path}: lists inside list items are not supported`);
      if (o.item === undefined) errs.push(`props.${path}: a list needs "item" (a type string or an object of fields)`);
      else if (typeof o.item === 'object' && typeof (o.item as PropSpecObject).type !== 'string') {
        for (const [k, v] of Object.entries(o.item)) check(`${path}.item.${k}`, v, true);
      }
      if (o.min !== undefined && o.max !== undefined && o.min > o.max) errs.push(`props.${path}: min is larger than max`);
    }
  };
  for (const [k, v] of Object.entries(props)) check(k, v, false);
  return errs;
}
