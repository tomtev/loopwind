export const meta = {
  name: 'changelog-version-odometer',
  description: 'A square release post where the version number rolls like an odometer from the old release to the new one, digit by digit, then the three headline changes tick in below with the release date. It fades back to the old number, so it loops.',
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 8 },
  props: {
    product: 'string?',
    from: 'string?',
    to: 'string?',
    label: 'string?',
    date: 'string?',
    highlights: { type: 'list', label: 'Highlights', optional: true, min: 1, max: 4, item: 'string' },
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

const isDigit = (ch) => ch >= '0' && ch <= '9';

export default function ChangelogVersionOdometer({
  tw,
  fit,
  frame,
  config,
  product = 'Northwind',
  from = 'v2.3.9',
  to = 'v2.4.0',
  label = 'Out now',
  date = 'December 3, 2026',
  highlights = ['Offline mode for every workspace', 'Bulk edit up to 500 rows', 'Two-factor with passkeys'],
}) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.2 ? c.primary : c.foreground;
  const ms = (frame / 30) * 1000;
  const TOTAL = 8000;

  // Pad the shorter version on the left so the digits line up from the right
  const len = Math.max(from.length, to.length);
  const A = from.padStart(len, ' ');
  const B = to.padStart(len, ' ');

  const sized = fit(to, { width: 900, max: 320, min: 90, className: 'font-bold tracking-tighter' });
  const fs = Number(sized.fontSize) || 200;
  const H = Math.round(fs * 1.08);
  const slot = (ch) => (isDigit(ch) ? fs * 0.6 : ch === '.' ? fs * 0.28 : ch === ' ' ? 0 : fs * 0.56);

  // Timeline
  const ROLL = 900; // first digit starts
  const changed = [];
  for (let i = 0; i < len; i++) if (A[i] !== B[i]) changed.push(i);
  const fade = 1 - inOut((ms - (TOTAL - 500)) / 450); // everything new fades at the end
  const back = inOut((ms - (TOTAL - 500)) / 450);

  const digits = [];
  for (let i = 0; i < len; i++) {
    const a = A[i];
    const b = B[i];
    const w = Math.max(slot(a), slot(b));
    if (w === 0) continue;
    if (isDigit(a) && isDigit(b) && a !== b) {
      const order = changed.indexOf(i);
      const steps = (Number(b) - Number(a) + 10) % 10 || 10;
      const p = inOut((ms - ROLL - order * 160) / (700 + steps * 60));
      // at the end, crossfade back to the old digit
      const pos = p * steps;
      const seq = [];
      for (let s = 0; s <= steps; s++) seq.push((Number(a) + s) % 10);
      const blur = Math.min(1, Math.abs(Math.sin(p * Math.PI)) * 1.2);
      digits.push(
        <div key={i} style={{ display: 'flex', position: 'relative', width: w, height: H, overflow: 'hidden' }}>
          <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 0, top: -pos * H, opacity: fade }}>
            {seq.map((d, k) => (
              <div key={k} style={{ display: 'flex', width: w, height: H, alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: fs, fontWeight: 700, lineHeight: 1, color: k === steps ? hl : c.foreground, opacity: k === steps || k === 0 ? 1 : 0.85 - blur * 0.35 }}>{String(d)}</span>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: w, height: H, alignItems: 'center', justifyContent: 'center', opacity: back }}>
            <span style={{ fontSize: fs, fontWeight: 700, lineHeight: 1, color: c.foreground }}>{a}</span>
          </div>
        </div>
      );
    } else {
      // static or non-digit change: crossfade
      const p = a === b ? 1 : inOut((ms - ROLL) / 400) * fade;
      digits.push(
        <div key={i} style={{ display: 'flex', position: 'relative', width: w, height: H }}>
          {a !== b && (
            <div style={{ display: 'flex', position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', opacity: 1 - p }}>
              <span style={{ fontSize: fs, fontWeight: 700, lineHeight: 1, color: c.foreground }}>{a}</span>
            </div>
          )}
          <div style={{ display: 'flex', position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', opacity: p }}>
            <span style={{ fontSize: fs, fontWeight: 700, lineHeight: 1, color: isDigit(b) ? c.foreground : c['muted-foreground'] }}>{b}</span>
          </div>
        </div>
      );
    }
  }

  const rolledAt = ROLL + Math.max(0, changed.length - 1) * 160 + 1300;
  const list = highlights.slice(0, 4);
  const rule = mix(c.background, c.foreground, 0.12);
  const lineP = easeOut((ms - rolledAt + 200) / 900) * fade;

  return (
    <div style={tw('flex flex-col w-full h-full bg-background px-[90px] py-[84px]')}>
      <div style={tw('flex items-center justify-between')}>
        <div style={tw('flex items-center gap-4')}>
          <div style={{ display: 'flex', width: 40, height: 40, borderRadius: 11, backgroundColor: c.foreground, alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ display: 'flex', width: 16, height: 16, borderRadius: 3, backgroundColor: c.background, transform: 'rotate(45deg)' }} />
          </div>
          <span style={fit(product, { width: 420, max: 34, min: 20, className: 'font-bold tracking-tight text-foreground' })}>{product}</span>
        </div>
        <span style={{ ...fit(label, { width: 360, max: 28, min: 16, className: 'font-bold' }), color: hl, opacity: clamp((ms - rolledAt + 300) / 400) * fade }}>{label}</span>
      </div>

      <div style={tw('flex flex-col flex-1 justify-center')}>
        <div style={{ display: 'flex', alignItems: 'center', marginLeft: -fs * 0.04 }}>{digits}</div>
        <div style={{ display: 'flex', height: 3, width: 900, backgroundColor: rule, marginTop: 34 }}>
          <div style={{ display: 'flex', height: 3, width: 900 * lineP, backgroundColor: hl }} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 30, marginTop: 56, height: 330 }}>
          {list.map((h, i) => {
            const t0 = rolledAt + 300 + i * 220;
            const p = easeOut((ms - t0) / 600) * fade;
            const draw = easeOut((ms - t0 - 150) / 450);
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 22, opacity: p, transform: `translateX(${(1 - p) * -24}px)` }}>
                <div style={{ display: 'flex', width: 44, height: 44, borderRadius: 22, backgroundColor: hl, alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="24" height="24" viewBox="0 0 24 24">
                    <path d="M5 12.5 L10 17 L19 7.5" stroke={c['primary-foreground']} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="24" strokeDashoffset={24 * (1 - draw)} />
                  </svg>
                </div>
                <span style={fit(h, { width: 800, max: 44, min: 22, className: 'font-bold tracking-tight text-foreground' })}>{h}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div style={tw('flex items-center justify-between')}>
        <span style={fit(date, { width: 500, max: 26, min: 16, className: 'text-muted-foreground' })}>{date}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 26, color: c['muted-foreground'] }}>{from.trim()}</span>
          <svg width="26" height="26" viewBox="0 0 24 24"><path d="M4 12 H19 M13 6 L19 12 L13 18" stroke={c['muted-foreground']} strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <span style={{ fontSize: 26, color: c['muted-foreground'] }}>{to.trim()}</span>
        </div>
      </div>
    </div>
  );
}
