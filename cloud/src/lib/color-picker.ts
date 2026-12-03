/**
 * Color field: a swatch button plus a hex input. The swatch opens a popover with a saturation /
 * brightness area, a hue slider, preset swatches and (where supported) the browser's eyedropper.
 * The hex input is the form field; every change fires `input` on it, so forms see edits as usual.
 */
import { type Raw, html, raw } from './html';

const HEX = /^#[0-9a-f]{6}$/i;

export function colorField(name: string, value: string, opts: { label?: string; placeholder?: string; required?: boolean } = {}): Raw {
  const v = HEX.test(value) ? value : '';
  return html`<span class="cp"><span role="button" tabindex="0" class="cp-swatch" style="--c:${v || 'transparent'}" aria-label="Pick ${opts.label ?? 'a color'}" aria-haspopup="dialog" data-cp></span><input name="${name}" value="${value}" class="cp-hex mono" placeholder="${opts.placeholder ?? '#000000'}" spellcheck="false" autocomplete="off" ${opts.required ? 'required' : ''} aria-label="${opts.label ?? 'Color'} hex"></span>`;
}

const PRESETS = [
  '#000000', '#ffffff', '#18181b', '#71717a', '#e4e4e7',
  '#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16', '#22c55e', '#10b981',
  '#14b8a6', '#06b6d4', '#0ea5e9', '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899', '#f43f5e',
];

// Styles live in lib/html.ts (CSS), under "Color field".

/** Include once on any page with color fields. */
export const COLOR_PICKER_SCRIPT = raw(`<script>
(() => {
  if (window.__lwColorPicker) return;
  window.__lwColorPicker = true;
  const PRESETS = ${JSON.stringify(PRESETS)};
  const HEX = /^#[0-9a-f]{6}$/i;
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const toHsv = (hex) => {
    const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
    let h = 0;
    if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { h: (h * 60 + 360) % 360, s: max ? d / max : 0, v: max };
  };
  const toHex = ({ h, s, v }) => {
    const f = (n) => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
    return '#' + [f(5), f(3), f(1)].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
  };

  let pop, field, hsv;
  const swatchOf = (input) => input.closest('.cp').querySelector('.cp-swatch');

  function set(hex, from) {
    if (!field) return;
    field.value = hex;
    swatchOf(field).style.setProperty('--c', hex);
    field.dispatchEvent(new Event('input', { bubbles: true }));
    if (from !== 'text') pop.querySelector('.cp-row input').value = hex;
    draw();
  }
  function draw() {
    pop.style.setProperty('--h', hsv.h);
    const sv = pop.querySelector('.cp-sv i'); sv.style.left = hsv.s * 100 + '%'; sv.style.top = (1 - hsv.v) * 100 + '%';
    sv.style.background = toHex(hsv);
    const hue = pop.querySelector('.cp-hue i'); hue.style.left = hsv.h / 360 * 100 + '%';
    hue.style.background = 'hsl(' + hsv.h + ' 100% 50%)';
  }
  function drag(el, onMove) {
    el.addEventListener('pointerdown', (e) => {
      el.setPointerCapture(e.pointerId);
      const move = (ev) => { const r = el.getBoundingClientRect(); onMove(clamp((ev.clientX - r.left) / r.width), clamp((ev.clientY - r.top) / r.height)); };
      move(e);
      el.onpointermove = move;
      el.onpointerup = () => { el.onpointermove = null; };
    });
  }
  function build() {
    pop = document.createElement('div');
    pop.className = 'cp-pop';
    pop.setAttribute('role', 'dialog');
    pop.innerHTML = '<div class="cp-sv"><i></i></div><div class="cp-hue"><i></i></div>'
      + '<div class="cp-presets">' + PRESETS.map((c) => '<button type="button" title="' + c + '" style="background:' + c + '" data-c="' + c + '"></button>').join('') + '</div>'
      + '<div class="cp-row"><input class="mono" spellcheck="false" aria-label="Hex">'
      + ('EyeDropper' in window ? '<button type="button" class="btn-icon" data-eye title="Pick from screen" aria-label="Pick from screen">⌖</button>' : '') + '</div>';
    drag(pop.querySelector('.cp-sv'), (x, y) => { hsv.s = x; hsv.v = 1 - y; set(toHex(hsv)); });
    drag(pop.querySelector('.cp-hue'), (x) => { hsv.h = x * 360; set(toHex(hsv)); });
    pop.addEventListener('click', async (e) => {
      const p = e.target.closest('[data-c]');
      if (p) { hsv = toHsv(p.dataset.c); set(p.dataset.c); }
      if (e.target.closest('[data-eye]')) {
        try { const { sRGBHex } = await new EyeDropper().open(); hsv = toHsv(sRGBHex); set(sRGBHex); } catch {}
      }
    });
    pop.querySelector('.cp-row input').addEventListener('input', (e) => {
      const v = e.target.value.trim(), hex = v.startsWith('#') ? v : '#' + v;
      if (HEX.test(hex)) { hsv = toHsv(hex); set(hex.toLowerCase(), 'text'); }
    });
    document.body.append(pop);
  }
  function open(input) {
    if (!pop || !pop.isConnected) build();
    field = input;
    const start = HEX.test(input.value) ? input.value : '#6366f1';
    hsv = toHsv(start);
    pop.querySelector('.cp-row input').value = input.value;
    pop.hidden = false;
    const r = swatchOf(input).getBoundingClientRect();
    const top = r.bottom + 8 + 300 > innerHeight ? Math.max(8, r.top - 8 - pop.offsetHeight) : r.bottom + 8;
    pop.style.top = top + 'px';
    pop.style.left = Math.min(innerWidth - pop.offsetWidth - 8, Math.max(8, r.left)) + 'px';
    draw();
  }
  const close = () => { if (pop) pop.hidden = true; field = null; };

  document.addEventListener('click', (e) => {
    const sw = e.target.closest && e.target.closest('[data-cp]');
    // preventDefault: inside a <label>, the click would also be forwarded to the hex input (and close the picker).
    if (sw) { e.preventDefault(); const input = sw.closest('.cp').querySelector('.cp-hex'); field === input && !pop.hidden ? close() : open(input); return; }
    if (pop && !pop.hidden && !pop.contains(e.target) && e.target !== field) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
    // The swatch is a span (a <button> inside a <label> gets clicked by any click on the label), so handle keys here.
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-cp]')) { e.preventDefault(); e.target.click(); }
  });
  // Typing in a field updates its swatch.
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.classList && t.classList.contains('cp-hex') && HEX.test(t.value.trim())) swatchOf(t).style.setProperty('--c', t.value.trim());
  });
  window.addEventListener('scroll', () => close(), { passive: true });
  window.addEventListener('lw:navigate', () => { pop && pop.remove(); pop = null; field = null; });
})();
</script>`);
