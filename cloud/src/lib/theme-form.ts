/**
 * A project's theme as a form: colors (used in templates as bg-<name>, text-<name>, border-<name>)
 * and fonts (files by URL). Stored in the project's loopwind.json; keys the form doesn't cover are
 * kept as they are.
 */
import { DEFAULT_CONFIG } from '../../../src/types/config';
import { HttpError } from './env';
import { COLOR_PICKER_SCRIPT, colorField } from './color-picker';
import { type Raw, html, raw } from './html';

type FontFile = { path: string; weight?: number; style?: string };
type FontDef = string[] | { family: string[]; files?: FontFile[] };
type Config = { colors?: Record<string, unknown>; fonts?: Record<string, FontDef | undefined>; [key: string]: unknown };

const DEFAULT_COLORS = DEFAULT_CONFIG.colors as Record<string, string>;
const HEX = /^#[0-9a-f]{6}$/i;
const NAME = /^[a-z][a-z0-9-]*$/;
/** The colors most templates use, shown up front (and as swatches on the collapsed bar). The rest of the defaults sit under "more colors". */
const MAIN_COLORS = ['primary', 'secondary', 'accent', 'background', 'foreground'];
const WEIGHTS = [100, 200, 300, 400, 500, 600, 700, 800, 900];

export function parseConfig(text: string | undefined): Config {
  if (!text) return {};
  try {
    const v = JSON.parse(text);
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}

const colorRow = (name: string, value: string, isDefault: boolean, resetTo = DEFAULT_COLORS[name]): Raw => html`<div class="theme-row">
  ${colorField('color.value', value, { label: name || 'color' })}
  ${isDefault
    ? html`<input type="hidden" name="color.name" value="${name}"><span class="theme-name mono">${name}</span><button type="button" class="btn-icon" data-theme-reset="${resetTo}" title="Reset to ${resetTo}" aria-label="Reset ${name}">↺</button>`
    : html`<input name="color.name" value="${name}" class="mono theme-name" placeholder="brand" pattern="[a-z][a-z0-9-]*"><button type="button" class="btn-icon" data-theme-remove title="Remove" aria-label="Remove">✕</button>`}
</div>`;

const fileRow = (f: Partial<FontFile> = {}): Raw => html`<div class="theme-row">
  <input name="font.file.url" value="${f.path ?? ''}" placeholder="https://…/Inter-Bold.woff2" style="flex:1;min-width:0">
  <select name="font.file.weight" style="width:auto" aria-label="Weight">${WEIGHTS.map((w) => html`<option ${w === (f.weight ?? 400) ? 'selected' : ''}>${w}</option>`)}</select>
  <select name="font.file.style" style="width:auto" aria-label="Style"><option ${f.style !== 'italic' ? 'selected' : ''}>normal</option><option ${f.style === 'italic' ? 'selected' : ''}>italic</option></select>
  <button type="button" class="btn-icon" data-theme-remove title="Remove" aria-label="Remove file">✕</button>
</div>`;

/** One font: a name and its files. Files are tied to the font by a running index (font.file.of). */
const fontBlock = (i: number | '__f__', key: string, family: string, files: FontFile[]): Raw => html`<div class="theme-font" data-font="${i}">
  <div class="theme-row">
    <input type="hidden" name="font.key" value="${key}">
    <input name="font.family" value="${family}" placeholder="Inter" style="flex:1;min-width:0" aria-label="Font name">
    <button type="button" class="btn-icon" data-theme-remove=".theme-font" title="Remove font" aria-label="Remove font">✕</button>
  </div>
  <div class="theme-files">${files.map((f) => fileRow(f))}</div>
  <button type="button" class="btn small" style="align-self:flex-start" data-theme-add-file>+ Add file</button>
</div>`;

const stringColors = (c: Config) => Object.fromEntries(Object.entries(c.colors ?? {}).filter(([, v]) => typeof v === 'string')) as Record<string, string>;
/** The colors a form starts from: the defaults, plus the team theme when editing a project. */
const baseColorsOf = (baseText?: string) => ({ ...DEFAULT_COLORS, ...stringColors(parseConfig(baseText)) });

/**
 * `baseText`: the team theme, when this form edits a project. The project then shows the team's
 * values, and saves only what differs from them.
 */
export function themeForm(action: string, configText: string | undefined, error?: string, open = false, baseText?: string): Raw {
  const base = parseConfig(baseText);
  const own = parseConfig(configText);
  const config: Config = { ...base, ...own, colors: { ...(base.colors ?? {}), ...(own.colors ?? {}) }, fonts: { ...(base.fonts ?? {}), ...(own.fonts ?? {}) } };
  const baseColors = baseColorsOf(baseText);
  const colors = { ...baseColors, ...stringColors(own) };
  const inherits = baseText !== undefined;
  const overrides = Object.keys(stringColors(own)).filter((n) => baseColors[n]?.toLowerCase() !== colors[n].toLowerCase()).length + Object.keys(own.fonts ?? {}).length;
  const fonts = Object.entries(config.fonts ?? {}).flatMap(([key, def]) => {
    if (!def) return [];
    if (Array.isArray(def)) return [{ key, family: def[0] ?? '', files: [] as FontFile[] }];
    return [{ key, family: def.family?.[0] ?? '', files: def.files ?? [] }];
  }).filter((f) => f.files.length); // only fonts with files change the output
  // Team colors beyond the defaults (brand…) come right after the main ones, with reset like the defaults.
  const teamExtra = Object.keys(baseColors).filter((n) => !(n in DEFAULT_COLORS));
  const custom = Object.keys(colors).filter((n) => !(n in baseColors));
  // Rarely changed defaults (foreground pairs, card, popover, ring…): still in the form, just tucked away.
  const more = Object.keys(DEFAULT_COLORS).filter((n) => !MAIN_COLORS.includes(n));
  const moreChanged = more.filter((n) => colors[n].toLowerCase() !== baseColors[n].toLowerCase()).length;
  const row = (n: string) => colorRow(n, colors[n], true, baseColors[n]);

  return html`<details class="card theme" style="margin-bottom:28px" ${open || error ? 'open' : ''}>
  <summary class="spread" style="cursor:pointer;list-style:none">
    <span class="row" style="gap:14px;flex-wrap:wrap;min-width:0"><strong>Theme</strong>
      <span class="theme-chips" aria-label="Theme colors">${MAIN_COLORS.concat(teamExtra, custom).map((n) => html`<span class="theme-chip" style="--c:${colors[n]}" title="${n} ${colors[n]}"></span>`)}</span>
      ${fonts.length ? html`<span class="dim small">${fonts.map((f) => f.family).join(', ')}</span>` : ''}
    </span>
    <span class="dim small">${inherits ? (overrides ? `Team theme · ${overrides} change${overrides > 1 ? 's' : ''} in this project` : 'Team theme') : 'Colors and fonts for every template'}</span>
  </summary>
  ${inherits ? html`<p class="dim small" style="margin:12px 0 0">Starts from the team theme in <a href="${action.replace(/\/p\/.*$/, '/settings')}">Settings</a>. Changes here apply to this project only; ↺ goes back to the team's value.</p>` : ''}
  ${error ? html`<div class="notice err" style="margin:12px 0 0">${error}</div>` : ''}
  <form method="post" action="${action}" class="stack" style="margin-top:14px">
    <div class="stack" style="gap:8px">
      <div class="spread"><h3 style="margin:0">Colors</h3><span class="dim small">Use as <code>bg-primary</code>, <code>text-foreground</code>, <code>border-brand/50</code></span></div>
      <div class="theme-colors">
        ${MAIN_COLORS.concat(teamExtra).map(row)}
        ${custom.map((n) => colorRow(n, colors[n], false))}
      </div>
      <details class="theme-more">
        <summary class="dim small" style="cursor:pointer;width:fit-content">${more.length} more colors${moreChanged ? ` (${moreChanged} changed)` : ''}: ${more.slice(0, 4).join(', ')}…</summary>
        <div class="theme-colors" style="margin-top:8px">${more.map(row)}</div>
      </details>
      <template data-theme="color">${colorRow('', '#6366f1', false)}</template>
      <div><button type="button" class="btn small" data-theme-add="color">+ Add color</button></div>
    </div>
    <div class="stack" style="gap:8px;margin-top:10px">
      <div class="spread"><h3 style="margin:0">Fonts</h3><span class="dim small">Replace the built-in Inter. Link .woff2, .woff, .ttf or .otf files; use with <code>fontFamily</code></span></div>
      <div class="theme-fonts">${fonts.map((f, i) => fontBlock(i, f.key, f.family, f.files))}</div>
      <template data-theme="font">${fontBlock('__f__', '', '', [{ path: '', weight: 400 }])}</template>
      <template data-theme="file">${fileRow()}</template>
      <div><button type="button" class="btn small" data-theme-add="font">+ Add font</button></div>
    </div>
    <div class="row" style="justify-content:flex-end"><button class="btn warm">Save theme</button></div>
  </form>
</details>${THEME_SCRIPT}${COLOR_PICKER_SCRIPT}`;
}

const THEME_SCRIPT = raw(`<script>
(() => {
  // Once per tab: pages can be swapped in without a reload.
  if (window.__lwTheme) return;
  window.__lwTheme = true;
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-theme-add],[data-theme-add-file],[data-theme-remove],[data-theme-reset]');
    if (!t || !t.closest('.theme')) return;
    const theme = t.closest('.theme');
    const tpl = (k) => theme.querySelector('template[data-theme="' + k + '"]').content.cloneNode(true);
    if (t.dataset.themeAdd === 'color') {
      const list = theme.querySelector('.theme-colors');
      list.append(tpl('color'));
      list.lastElementChild.querySelector('.theme-name').focus();
    } else if (t.dataset.themeAdd === 'font') {
      const list = theme.querySelector('.theme-fonts');
      list.append(tpl('font'));
      list.lastElementChild.querySelector('[name="font.family"]').focus();
    } else if (t.hasAttribute('data-theme-add-file')) {
      t.closest('.theme-font').querySelector('.theme-files').append(tpl('file'));
    } else if (t.hasAttribute('data-theme-reset')) {
      const row = t.closest('.theme-row');
      const input = row.querySelector('[name="color.value"]');
      input.value = t.dataset.themeReset;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    } else {
      t.closest(t.dataset.themeRemove || '.theme-row').remove();
    }
  });
  // Tie each file row to its font before the form is read.
  document.addEventListener('submit', (e) => {
    const form = e.target;
    if (!form.closest || !form.closest('.theme')) return;
    form.querySelectorAll('[name="font.file.of"]').forEach((el) => el.remove());
    form.querySelectorAll('.theme-font').forEach((font, i) => {
      font.querySelectorAll('.theme-files .theme-row').forEach((row) => {
        const of = document.createElement('input');
        of.type = 'hidden'; of.name = 'font.file.of'; of.value = String(i);
        row.prepend(of);
      });
    });
  }, true);
})();
</script>`);

/**
 * Form → config text. Colors equal to the defaults (or to the team theme, `baseText`) are left out,
 * and so are fonts the same as the team's; keys the form doesn't cover are kept.
 */
export function configFromThemeForm(form: FormData, currentText: string | undefined, baseText?: string): string {
  const config = parseConfig(currentText);
  const base = parseConfig(baseText);
  const baseColors = baseColorsOf(baseText);
  const s = (v: FormDataEntryValue) => (typeof v === 'string' ? v.trim() : '');

  const names = form.getAll('color.name').map(s);
  const values = form.getAll('color.value').map(s);
  const colors: Record<string, string> = {};
  names.forEach((name, i) => {
    const value = values[i] ?? '';
    if (!name && !value) return;
    if (!NAME.test(name)) throw new HttpError(400, `Color name "${name}" must start with a letter and use only a-z, 0-9 and -`);
    if (!HEX.test(value)) throw new HttpError(400, `Color ${name} must be a hex color like #1d4ed8`);
    if (name in colors) throw new HttpError(400, `Color ${name} is listed twice`);
    if (baseColors[name]?.toLowerCase() !== value.toLowerCase()) colors[name] = value.toLowerCase();
  });

  const keys = form.getAll('font.key').map(s);
  const families = form.getAll('font.family').map(s);
  const of = form.getAll('font.file.of').map(s);
  const urls = form.getAll('font.file.url').map(s);
  const weights = form.getAll('font.file.weight').map(s);
  const styles = form.getAll('font.file.style').map(s);
  const fonts: Record<string, FontDef> = {};
  families.forEach((family, i) => {
    const files = urls
      .map((path, j) => ({ path, weight: Number(weights[j]) || 400, style: styles[j] === 'italic' ? 'italic' : 'normal', of: of[j] }))
      .filter((f) => f.of === String(i) && f.path)
      .map(({ of: _, ...f }) => f);
    if (!family && !files.length) return;
    if (!family) throw new HttpError(400, 'Every font needs a name');
    if (!files.length) throw new HttpError(400, `Add at least one file for ${family}`);
    for (const f of files) if (!/^https?:\/\/\S+$/.test(f.path)) throw new HttpError(400, `${family}: "${f.path}" is not a URL`);
    let key = keys[i] || (Object.keys(fonts).length === 0 ? 'sans' : family.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
    while (key in fonts) key += '-2';
    fonts[key] = { family: [family, 'sans-serif'], files };
  });
  // Same as the team's font: inherit it instead of copying it.
  for (const [k, def] of Object.entries(fonts)) if (JSON.stringify(def) === JSON.stringify(base.fonts?.[k])) delete fonts[k];

  const next: Config = { ...config };
  // Colors outside the form's reach (shade objects) are kept.
  const shades = Object.fromEntries(Object.entries(config.colors ?? {}).filter(([, v]) => typeof v === 'object'));
  const allColors = { ...shades, ...colors };
  if (Object.keys(allColors).length) next.colors = allColors; else delete next.colors;
  // Fonts without files (family lists only) don't change the output; keep them as they were.
  const listOnly = Object.fromEntries(Object.entries(config.fonts ?? {}).filter(([, d]) => Array.isArray(d) || !(d as { files?: unknown[] })?.files?.length));
  const allFonts = { ...listOnly, ...fonts };
  if (Object.keys(allFonts).length) next.fonts = allFonts; else delete next.fonts;
  return JSON.stringify(next, null, 2) + '\n';
}
