export const meta = {
  name: 'launch-integration-connect',
  description: 'Integration launch: two app tiles glide together, a link draws between them and turns live, records flow both ways while a sync counter climbs and the latest synced items slide into a list',
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 9 },
  props: {
    headline: 'string?',
    appA: 'string?',
    appB: 'string?',
    counterLabel: 'string?',
    synced: 'number?',
    items: '{title: string, meta: string}[]?',
    footer: 'string?',
  },
};

function rgb(c) {
  const h = String(c || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return [128, 128, 128];
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
}
const brightness = (c) => { const [r, g, b] = rgb(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
const alpha = (c, a) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${a})`; };
const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => 1 - Math.pow(1 - clamp(t), 3);
const inOut = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

const DEFAULT_ITEMS = [
  { title: 'Invoice INV-2041 · Halden & Co.', meta: 'From Fieldbook' },
  { title: 'Contact · Priya Raman', meta: 'From Ledgerly' },
  { title: 'Job #318 · Roof repair, Elm St.', meta: 'From Fieldbook' },
];

export default function LaunchIntegrationConnect({
  tw, fit, frame, config, count,
  headline = 'Ledgerly now syncs with Fieldbook',
  appA = 'Ledgerly',
  appB = 'Fieldbook',
  counterLabel = 'records synced in the first hour',
  synced = 12480,
  items = DEFAULT_ITEMS,
  footer = 'Two-way sync · Set up in two clicks',
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.2 ? c.primary : c.foreground;
  const hlCard = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c.foreground;
  const fade = Math.min(ease(ms / 400), 1 - inOut((ms - 8500) / 500));

  // Tiles glide together, link draws, link goes live
  const join = inOut((ms - 100) / 1100);
  const AX = 300 - (1 - join) * 120, BX = 780 + (1 - join) * 120, TY = 445, TS = 190;
  const draw = inOut((ms - 1100) / 600);
  const liveT = ease((ms - 1700) / 400);
  const x0 = AX + TS / 2 + 18, x1 = BX - TS / 2 - 18;

  // Packets
  const packets = [];
  for (let k = 0; k < 6; k++) {
    const dir = k % 2 === 0 ? 1 : -1;
    const period = 1400;
    const t = ((ms - 1900 - k * 233) % period) / period;
    if (ms < 1900 + k * 233 || ms > 8000) continue;
    const e = inOut(t);
    const x = dir === 1 ? x0 + (x1 - x0) * e : x1 - (x1 - x0) * e;
    const y = TY + (dir === 1 ? -14 : 14);
    packets.push({ x, y, o: Math.sin(Math.PI * t), dir });
  }

  const Tile = ({ x, name, primary }) => (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: x - 140, top: TY - TS / 2, width: 280 }}>
      <div style={{ ...tw('flex items-center justify-center rounded-[52px] bg-card border border-border'), width: TS, height: TS, boxShadow: '0 24px 60px rgba(0,0,0,0.35)' }}>
        {primary ? (
          <svg width="92" height="92" viewBox="0 0 92 92">
            <rect x="6" y="6" width="80" height="80" rx="24" fill={hlCard} />
            <path d="M30 28 L30 64 L62 64" stroke={c['primary-foreground']} strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : (
          <svg width="92" height="92" viewBox="0 0 92 92">
            <rect x="6" y="6" width="80" height="80" rx="24" fill={c.foreground} />
            <path d="M28 30 H64 M28 46 H56 M28 62 H46" stroke={c.background} strokeWidth="8" strokeLinecap="round" />
          </svg>
        )}
      </div>
      <span style={{ ...fit(name, { width: 260, max: 30, min: 16, className: 'font-semibold text-foreground text-center' }), marginTop: 22 }}>{name}</span>
    </div>
  );

  return (
    <div style={tw('flex w-full h-full bg-background')}>
      <div style={{ display: 'flex', position: 'relative', width: 1080, height: 1080, opacity: fade }}>
        {/* Headline */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 90, top: 70, width: 900 }}>
          <span style={{ ...tw('text-2xl font-medium ease-out enter-fade-in/200/600'), color: hl }}>New integration</span>
          <div style={{ display: 'flex', width: 900, justifyContent: 'center', marginTop: 12 }}>
            <span style={fit(headline, { width: 900, lines: 2, max: 64, min: 32, className: 'font-bold text-foreground tracking-tighter leading-none text-center text-balance ease-out enter-fade-in-up/250/800' })}>{headline}</span>
          </div>
        </div>

        {/* Link */}
        <svg width="1080" height="1080" style={{ position: 'absolute', left: 0, top: 0 }}>
          <line x1={x0} y1={TY} x2={x0 + (x1 - x0) * draw} y2={TY} stroke={c.border} strokeWidth="4" strokeLinecap="round" />
          <line x1={x0} y1={TY} x2={x0 + (x1 - x0) * draw} y2={TY} stroke={hl} strokeWidth="4" strokeLinecap="round" opacity={liveT} />
          {packets.map((p, i) => (
            <rect key={i} x={p.x - 12} y={p.y - 4} width="24" height="8" rx="4" fill={p.dir === 1 ? hl : c.foreground} opacity={p.o * liveT} />
          ))}
        </svg>
        {/* Center node */}
        <div style={{ ...tw('flex items-center justify-center rounded-full'), position: 'absolute', left: 540 - 30, top: TY - 30, width: 60, height: 60, backgroundColor: liveT > 0.01 ? hl : c.border, opacity: draw > 0.45 ? 1 : 0, transform: `scale(${0.6 + 0.4 * ease((ms - 1500) / 400)})` }}>
          <svg width="28" height="28" viewBox="0 0 28 28">
            <path d="M6 11 H20 L16 7 M22 17 H8 L12 21" stroke={c['primary-foreground']} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        <Tile x={AX} name={appA} primary />
        <Tile x={BX} name={appB} />

        {/* Sync card */}
        <div style={{ ...tw('flex flex-col bg-card border border-border rounded-3xl px-10 py-8 ease-out enter-fade-in-up/1700/800'), position: 'absolute', left: 90, top: 668, width: 900 }}>
          <div style={tw('flex items-baseline gap-4')}>
            <div style={{ ...tw('flex font-bold tracking-tighter'), fontSize: 64, lineHeight: 1, color: hlCard }}>
              {count(synced, { start: 2000, duration: 4200, ease: 'out-cubic' })}
            </div>
            <span style={fit(counterLabel, { width: 520, max: 24, min: 14, className: 'text-muted-foreground' })}>{counterLabel}</span>
          </div>
          <div style={tw('flex flex-col mt-5')}>
            {items.slice(0, 3).map((it, i) => (
              <div key={i} style={tw(`flex items-center justify-between py-4 border-t border-border ease-out enter-fade-in-left/${2500 + i * 900}/600`)}>
                <span style={fit(it.title, { width: 520, max: 22, min: 13, className: 'text-foreground' })}>{it.title}</span>
                <span style={fit(it.meta, { width: 260, max: 19, min: 12, className: 'text-muted-foreground text-right' })}>{it.meta}</span>
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', position: 'absolute', left: 90, top: 1024, width: 900, justifyContent: 'center' }}>
          <span style={fit(footer, { width: 900, max: 22, min: 14, className: 'text-muted-foreground ease-out enter-fade-in/2200/600' })}>{footer}</span>
        </div>
      </div>
    </div>
  );
}
