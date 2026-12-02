/**
 * The render form for a template's props, generated from meta.props and the component's defaults
 * (see template-meta.ts): text, numbers, colors, selects, JSON, and repeatable lists with add,
 * remove and reorder.
 */
import { type Raw, html, raw } from './html';
import type { FieldInfo, PropInfo } from './template-meta';

type FieldKind = 'text' | 'longtext' | 'color' | 'number' | 'boolean' | 'select' | 'list' | 'lines' | 'json';

function fieldKind(p: PropInfo): FieldKind {
  const d = p.default;
  if (p.list) return 'list';
  if (p.field === 'select' && p.options?.length) return 'select';
  if (p.field === 'color') return 'color';
  if (p.field === 'text') return 'longtext';
  if (p.type === 'boolean') return 'boolean';
  if (p.type === 'number') return 'number';
  if (p.type === 'string') {
    if (typeof d === 'string' && /^#[0-9a-f]{6}$/i.test(d)) return 'color';
    if ((typeof d === 'string' && d.length > 60) || /description|body|quote|text|message|subtitle/i.test(p.name)) return 'longtext';
    return 'text';
  }
  if (p.type === 'array' && (d === undefined || (Array.isArray(d) && d.every((x) => typeof x === 'string')))) {
    if (!/object/i.test(p.declared ?? '')) return 'lines';
  }
  return 'json';
}

const asText = (p: PropInfo, v: unknown): string => {
  const k = fieldKind(p);
  if (v === undefined) return '';
  if (k === 'lines') return Array.isArray(v) ? v.join('\n') : '';
  if (k === 'json') return JSON.stringify(v, null, 2);
  return String(v);
};

/** Convert one submitted field value to its type. Returns undefined for an empty optional value. */
function fieldValue(f: FieldInfo, raw: FormDataEntryValue | null, where: string, errors: string[]): unknown {
  if (f.type === 'boolean') return raw === 'on';
  const text = typeof raw === 'string' ? raw.replace(/\r\n/g, '\n').trim() : '';
  if (!text) return undefined;
  if (f.type === 'number') {
    const n = Number(text);
    if (!Number.isFinite(n)) errors.push(`${where} must be a number`);
    return n;
  }
  if (f.type === 'any') {
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }
  return text;
}

/** Repeatable prop → array. Inputs are named prop:<name>.<index>[.<field>]; indexes follow the on-page order. */
function listFromForm(p: PropInfo, form: FormData, errors: string[]): unknown[] {
  const list = p.list!;
  const prefix = `prop:${p.name}.`;
  const indexes = [...new Set([...form.keys()].filter((k) => k.startsWith(prefix)).map((k) => Number(k.slice(prefix.length).split('.')[0])))]
    .filter((i) => Number.isInteger(i))
    .sort((a, b) => a - b);
  const items: unknown[] = [];
  for (const i of indexes) {
    const where = `${p.name} #${items.length + 1}`;
    if (list.fields) {
      const item: Record<string, unknown> = {};
      let filled = false;
      for (const f of list.fields) {
        const v = fieldValue(f, form.get(`${prefix}${i}.${f.name}`), `${where} ${f.name}`, errors);
        if (v === undefined) continue;
        if (f.type !== 'boolean' || v) filled = true;
        item[f.name] = v;
      }
      if (!filled) continue; // an empty row is ignored
      for (const f of list.fields) if (f.required && item[f.name] === undefined) errors.push(`${where}: ${f.label ?? f.name} is required`);
      items.push(item);
    } else {
      const v = fieldValue(list.item ?? { name: 'value', type: 'string', required: true }, form.get(`${prefix}${i}`), where, errors);
      if (v !== undefined) items.push(v);
    }
  }
  const label = p.label ?? p.name;
  if (list.min !== undefined && items.length < list.min) errors.push(`${label} needs at least ${list.min} item${list.min === 1 ? '' : 's'}`);
  if (list.max !== undefined && items.length > list.max) errors.push(`${label} takes at most ${list.max} items`);
  return items;
}

/** Form values → props. Values equal to the default are left out, so the request stays canonical (and cached). */
export function propsFromForm(info: PropInfo[], form: FormData): { props: Record<string, unknown>; errors: string[] } {
  const props: Record<string, unknown> = {};
  const errors: string[] = [];
  for (const p of info) {
    const k = fieldKind(p);
    let value: unknown;
    if (k === 'list') {
      value = listFromForm(p, form, errors);
      if ((value as unknown[]).length === 0 && !p.required) continue;
    } else {
      const raw = form.get(`prop:${p.name}`);
      if (k === 'boolean') value = raw === 'on';
      else {
        const text = typeof raw === 'string' ? raw.replace(/\r\n/g, '\n') : '';
        if (!text.trim()) {
          if (p.required) errors.push(`${p.name} is required`);
          continue;
        }
        if (k === 'number') {
          value = Number(text);
          if (!Number.isFinite(value as number)) errors.push(`${p.name} must be a number`);
        } else if (k === 'lines') value = text.split('\n').map((s) => s.trim()).filter(Boolean);
        else if (k === 'json') {
          try {
            value = JSON.parse(text);
          } catch {
            errors.push(`${p.name} is not valid JSON`);
            continue;
          }
        } else value = text;
      }
    }
    if (p.default !== undefined && JSON.stringify(value) === JSON.stringify(p.default)) continue;
    props[p.name] = value;
  }
  return { props, errors };
}

/** One input for a field. `name` is the full form name. */
function fieldInput(f: FieldInfo, name: string, v: unknown): Raw {
  const val = v === undefined || v === null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
  const label = html`<span>${f.label ?? f.name}${f.required ? '' : html` <span class="hint">optional</span>`}</span>`;
  switch (f.type) {
    case 'boolean':
      return html`<label style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="${name}" ${v ? 'checked' : ''}> ${f.label ?? f.name}</label>`;
    case 'number':
      return html`<label>${label}<input type="number" step="any" name="${name}" value="${val}"></label>`;
    case 'color':
      return html`<label>${label}<div class="row" style="flex-wrap:nowrap"><input type="color" value="${/^#[0-9a-f]{6}$/i.test(val) ? val : '#000000'}" oninput="this.nextElementSibling.value=this.value"><input name="${name}" value="${val}" oninput="if(/^#[0-9a-f]{6}$/i.test(this.value))this.previousElementSibling.value=this.value"></div></label>`;
    case 'select':
      return html`<label>${label}<select name="${name}">${(f.options ?? []).map((o) => html`<option value="${String(o)}" ${String(o) === val ? 'selected' : ''}>${String(o)}</option>`)}</select></label>`;
    case 'text':
      return html`<label class="wide">${label}<textarea name="${name}" rows="2" style="font-family:inherit;font-size:14px">${val}</textarea></label>`;
    default:
      return html`<label>${label}<input name="${name}" value="${val}"></label>`;
  }
}

/** A repeatable prop: one card per item with move/remove, an "Add" button, and a hidden template row. */
function listField(p: PropInfo, values: unknown): Raw {
  const list = p.list!;
  const items = Array.isArray(values) ? values : [];
  const base = `prop:${p.name}`;
  const row = (i: number | '__i__', item: unknown): Raw => html`<div class="list-item">
      <div class="list-item-head">
        <span class="list-n">${typeof i === 'number' ? i + 1 : ''}</span>
        <span class="row" style="gap:4px;margin-left:auto">
          <button type="button" class="btn-icon" data-list-move="-1" title="Move up" aria-label="Move up">↑</button>
          <button type="button" class="btn-icon" data-list-move="1" title="Move down" aria-label="Move down">↓</button>
          <button type="button" class="btn-icon" data-list-remove title="Remove" aria-label="Remove">✕</button>
        </span>
      </div>
      <div class="props-form">${
        list.fields
          ? list.fields.map((f) => fieldInput(f, `${base}.${i}.${f.name}`, (item as Record<string, unknown> | undefined)?.[f.name]))
          : fieldInput({ ...(list.item ?? { name: 'value', type: 'string', required: true }), label: 'Value' }, `${base}.${i}`, item)
      }</div>
    </div>`;
  const limits = [list.min !== undefined ? `min ${list.min}` : '', list.max !== undefined ? `max ${list.max}` : ''].filter(Boolean).join(', ');
  return html`<div class="wide list-field" data-list="${base}" data-min="${list.min ?? 0}" data-max="${list.max ?? 999}">
    <div class="row" style="justify-content:space-between">
      <span>${p.label ?? p.name} <span class="hint">list${limits ? ` · ${limits}` : ''}</span></span>
    </div>
    ${p.description ? html`<p class="muted small" style="margin:2px 0 6px">${p.description}</p>` : ''}
    <div class="list-items">${items.map((item, i) => row(i, item))}</div>
    <template>${row('__i__', undefined)}</template>
    <button type="button" class="btn small" data-list-add>+ Add ${(p.label ?? p.name).replace(/s$/, '').toLowerCase()}</button>
  </div>`;
}

// Add / remove / reorder list items, renumbering input names so the server reads them in page order
const LIST_SCRIPT = raw(`<script>
(() => {
  const renumber = (field) => {
    const base = field.dataset.list;
    const rows = [...field.querySelectorAll(':scope > .list-items > .list-item')];
    rows.forEach((row, i) => {
      row.querySelector('.list-n').textContent = i + 1;
      row.querySelectorAll('[name]').forEach((el) => {
        el.name = el.name.replace(new RegExp('^' + base.replace(/[.*+?^$()|[\\]\\\\]/g, '\\\\$&') + '\\\\.(\\\\d+|__i__)'), base + '.' + i);
      });
    });
    const max = Number(field.dataset.max), min = Number(field.dataset.min);
    field.querySelector('[data-list-add]').disabled = rows.length >= max;
    rows.forEach((r) => (r.querySelector('[data-list-remove]').disabled = rows.length <= min));
  };
  document.querySelectorAll('.list-field').forEach(renumber);
  // Once per tab: pages can be swapped in without a reload (see NAV_SCRIPT in lib/html.ts)
  window.__lwListClick || (window.__lwListClick = true, document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-list-add],[data-list-remove],[data-list-move]');
    if (!t) return;
    const field = t.closest('.list-field');
    const items = field.querySelector(':scope > .list-items');
    if (t.matches('[data-list-add]')) {
      items.append(field.querySelector(':scope > template').content.cloneNode(true));
      renumber(field);
      items.lastElementChild.querySelector('input,textarea,select')?.focus();
      return;
    }
    const row = t.closest('.list-item');
    if (t.matches('[data-list-remove]')) row.remove();
    else if (t.dataset.listMove === '-1' && row.previousElementSibling) row.previousElementSibling.before(row);
    else if (t.dataset.listMove === '1' && row.nextElementSibling) row.nextElementSibling.after(row);
    renumber(field);
  }));
})();
</script>`);

export function propsForm(info: PropInfo[], values: Record<string, unknown>): Raw {
  if (!info.length) return html`<p class="muted small">This template has no props.</p>`;
  return html`<div class="props-form">${info.map((p) => {
    const k = fieldKind(p);
    const v = p.name in values ? values[p.name] : p.default;
    const name = `prop:${p.name}`;
    const hint = html`<span class="hint">${p.declared ?? p.type}${p.required ? ' · required' : ''}</span>`;
    const label = html`<span>${p.label ?? p.name} ${hint}</span>`;
    if (k === 'list') return listField(p, v);
    if (k === 'boolean') {
      return html`<label style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="${name}" ${v ? 'checked' : ''}> ${p.label ?? p.name} ${hint}</label>`;
    }
    if (k === 'select') return fieldInput({ name: p.name, type: 'select', required: p.required, label: p.label ?? p.name, options: p.options }, name, v);
    if (k === 'color') {
      return html`<label>${label}<div class="row" style="flex-wrap:nowrap"><input type="color" value="${String(v ?? '#000000')}" oninput="this.nextElementSibling.value=this.value"><input name="${name}" value="${String(v ?? '')}" oninput="if(/^#[0-9a-f]{6}$/i.test(this.value))this.previousElementSibling.value=this.value"></div></label>`;
    }
    if (k === 'number') return html`<label>${label}<input type="number" step="any" name="${name}" value="${asText(p, v)}"></label>`;
    if (k === 'text') {
      return html`<label>${label}<input name="${name}" value="${asText(p, v)}" ${p.required ? 'required' : ''} placeholder="${p.defaultSource ?? ''}"></label>`;
    }
    const rows = Math.min(12, Math.max(3, asText(p, v).split('\n').length + 1));
    const style = k === 'longtext' ? 'font-family:inherit;font-size:14px' : '';
    return html`<label class="wide">${label}${k === 'lines' ? html`<span class="hint">one per line</span>` : ''}<textarea name="${name}" rows="${rows}" style="${style}">${asText(p, v)}</textarea></label>`;
  })}</div>${info.some((p) => p.list) ? LIST_SCRIPT : ''}`;
}
