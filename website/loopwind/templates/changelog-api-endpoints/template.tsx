export const meta = {
  name: 'changelog-api-endpoints',
  description: 'An API changelog as a feed of endpoint cards: each card shows the method, path, what changed and the field it touches, and the feed steps up one card at a time while the summary on the left marks whether the change is an addition, a change or a deprecation. The feed cycles through the list, so it loops.',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 9 },
  props: {
    product: 'string?',
    title: 'string?',
    version: 'string?',
    labels: { type: 'list', label: 'Status names (added, changed, deprecated)', optional: true, item: 'string', min: 3, max: 3 },
    endpoints: {
      type: 'list',
      label: 'Endpoints',
      optional: true,
      min: 2,
      max: 8,
      item: {
        method: { type: 'select', options: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] },
        path: 'string',
        status: { type: 'select', options: ['added', 'changed', 'deprecated'] },
        note: { type: 'text', optional: true },
        field: { type: 'string', optional: true },
      },
    },
  },
};

const clamp = (v) => Math.max(0, Math.min(1, v));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const inOut = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
function rgb(c) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
function mix(a, b, t) {
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
const brightness = (c) => {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

const defaultEndpoints = [
  { method: 'POST', path: '/v2/payouts', status: 'added', note: 'Send money to a connected account in one call.', field: 'payout.currency  string' },
  { method: 'GET', path: '/v2/invoices/{id}/lines', status: 'added', note: 'Page through invoice lines, 100 at a time.', field: 'lines[].tax_rate  number' },
  { method: 'PATCH', path: '/v2/customers/{id}', status: 'changed', note: 'Now accepts a partial address instead of the full object.', field: 'address  object, optional' },
  { method: 'GET', path: '/v2/events', status: 'changed', note: 'Filter by type with a comma-separated list.', field: 'type  string[]' },
  { method: 'DELETE', path: '/v1/charges/{id}', status: 'deprecated', note: 'Use refunds instead. Removed on 1 June 2027.', field: 'charge  replaced by refund' },
];

const MARK = { added: '+', changed: '~', deprecated: '−' };

export default function ChangelogApiEndpoints({
  tw,
  fit,
  frame,
  config,
  product = 'Paylane',
  title = 'API changelog',
  version = 'Version 2026-11-18',
  labels = ['Added', 'Changed', 'Deprecated'],
  endpoints = defaultEndpoints,
}) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c.foreground;
  const hlFg = hl === c.primary ? c['primary-foreground'] : c.card;
  const list = endpoints.slice(0, 8);
  const n = list.length;
  const TOTAL = 270;
  const P = TOTAL / n;
  const f = frame % TOTAL;
  const step = Math.floor(f / P);
  const into = f - step * P;
  const mv = inOut(into / 20);
  const CARD = 156;
  const GAP = 16;
  const STEP = CARD + GAP;
  const offset = (step + mv) * STEP;
  const focusIdx = (step + 2) % n; // the card that just arrived at the bottom slot

  const statuses = ['added', 'changed', 'deprecated'];
  const counts = statuses.map((s) => list.filter((e) => e.status === s).length);
  const focusStatus = list[focusIdx].status;

  const methodStyle = (status) => {
    if (status === 'added') return { bg: hl, fg: hlFg };
    if (status === 'changed') return { bg: c.foreground, fg: c.background };
    return { bg: mix(c.card, c.foreground, 0.3), fg: c.foreground };
  };
  const codeBg = mix(c.card, c.foreground, 0.05);

  const VIEW_TOP = 0;
  const VIEW_H = 630;
  const base = 40; // y of the first slot

  const cards = [];
  for (let k = step - 1; k <= step + 4; k++) {
    const i = ((k % n) + n) % n;
    const e = list[i];
    const y = base + k * STEP - offset + STEP; // slot 0 sits one step down so the feed rises in
    if (y > VIEW_H || y < -CARD) continue;
    const isFocus = k === step + 2;
    const arrive = isFocus ? easeOut((into - 4) / 16) : 1;
    const ms = methodStyle(e.status);
    const dim = y < base + STEP - 20 ? 0.55 : 1;
    cards.push(
      <div
        key={k}
        style={{
          ...tw('flex flex-col absolute bg-card border border-border rounded-2xl'),
          left: 0,
          top: y,
          width: 700,
          height: CARD,
          padding: '20px 24px',
          opacity: dim,
          boxShadow: '0 16px 36px rgba(0,0,0,0.22)',
        }}
      >
        <div style={tw('flex items-center')}>
          <div style={{ display: 'flex', padding: '5px 10px', borderRadius: 7, backgroundColor: ms.bg, transform: `scale(${0.8 + 0.2 * arrive})` }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: ms.fg, letterSpacing: 0.5 }}>{e.method}</span>
          </div>
          <div style={{ display: 'flex', marginLeft: 14, width: 430 }}>
            <span style={{ ...fit(e.path, { width: 430, max: 23, min: 13, className: 'font-bold text-card-foreground' }), textDecoration: e.status === 'deprecated' ? 'line-through' : 'none' }}>{e.path}</span>
          </div>
          <div style={tw('flex flex-1')} />
          <span style={{ ...fit(labels[statuses.indexOf(e.status)] || e.status, { width: 120, max: 16, min: 11, className: 'font-bold' }), color: e.status === 'added' ? hl : c['muted-foreground'] }}>
            {labels[statuses.indexOf(e.status)] || e.status}
          </span>
        </div>
        <div style={{ display: 'flex', width: 650, height: 44, marginTop: 8 }}>
          <span style={fit(e.note || '', { width: 650, height: 44, lines: 2, max: 18, min: 12, className: 'text-muted-foreground', lineHeight: 1.25 })}>{e.note || ''}</span>
        </div>
        {e.field ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6, padding: '6px 12px', borderRadius: 8, backgroundColor: codeBg }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: e.status === 'added' ? hl : c['muted-foreground'], width: 10 }}>{MARK[e.status]}</span>
            <span style={fit(e.field, { width: 600, max: 15, min: 11, className: 'font-mono text-card-foreground' })}>{e.field}</span>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      {/* Left: summary */}
      <div style={{ ...tw('flex flex-col absolute'), left: 60, top: 56, width: 330, height: 518 }}>
        <div style={tw('flex items-center gap-3')}>
          <svg width="26" height="26" viewBox="0 0 24 24">
            <path d="M8 6 L3 12 L8 18 M16 6 L21 12 L16 18" stroke={c.foreground} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span style={fit(product, { width: 260, max: 22, min: 14, className: 'font-bold text-foreground' })}>{product}</span>
        </div>
        <div style={{ display: 'flex', width: 330, marginTop: 34 }}>
          <span style={fit(title, { width: 330, lines: 2, max: 54, min: 28, className: 'font-bold tracking-tight text-foreground', lineHeight: 1.04 })}>{title}</span>
        </div>
        <div style={{ display: 'flex', width: 330, marginTop: 10 }}>
          <span style={fit(version, { width: 330, max: 20, min: 13, className: 'text-muted-foreground' })}>{version}</span>
        </div>
        <div style={tw('flex flex-1')} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {statuses.map((s, j) => {
            const on = s === focusStatus;
            const prevOn = list[(focusIdx - 1 + n) % n].status === s;
            const t = easeOut((into - 4) / 14);
            const a = on && prevOn ? 1 : on ? t : prevOn ? 1 - t : 0;
            return (
              <div key={s} style={{ display: 'flex', alignItems: 'center', height: 48, gap: 16 }}>
                <div style={{ display: 'flex', width: 4, height: 32, borderRadius: 2, backgroundColor: mix(mix(c.background, c.foreground, 0.12), hl, a) }} />
                <span style={{ fontSize: 34, fontWeight: 700, color: mix(c['muted-foreground'], c.foreground, a), width: 46 }}>{counts[j]}</span>
                <span style={{ ...fit(labels[j] || s, { width: 220, max: 22, min: 13 }), color: mix(c['muted-foreground'], c.foreground, a) }}>{labels[j] || s}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right: the feed */}
      <div style={{ ...tw('flex absolute overflow-hidden'), left: 440, top: VIEW_TOP, width: 720, height: VIEW_H }}>
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: 720, height: VIEW_H }}>{cards}</div>
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: 720, height: 70, backgroundImage: `linear-gradient(to bottom, ${c.background}, ${c.background}00)` }} />
        <div style={{ display: 'flex', position: 'absolute', left: 0, bottom: 0, width: 720, height: 50, backgroundImage: `linear-gradient(to top, ${c.background}, ${c.background}00)` }} />
      </div>
    </div>
  );
}
