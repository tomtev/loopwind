export const meta = {
  name: 'sustainability-impact',
  description: 'A 4:5 eco ad: plastic bottles fall in and pile up next to the product as the headline counts them, then three impact figures such as recycled share and CO2 saved count up underneath, above the product name and a button.',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 8 },
  props: {
    brand: 'string?',
    // {n} is replaced by the bottle count as it rolls
    headline: 'string?',
    bottles: 'number?',
    stats: {
      type: 'list',
      label: 'Impact numbers',
      optional: true,
      min: 3,
      max: 3,
      item: { value: { type: 'number' }, decimals: { type: 'number' }, suffix: 'string', label: 'string' },
    },
    name: 'string?',
    cta: 'string?',
    photo: 'string?',
  },
};

const W = 1080;
const ROW_Y = 330;
const ROW_H = 500;
const PHOTO = { x: 60, s: 470 };
const PILE = { x: 580, w: 440 };
const COLS = 6;
const DROP_START = 900;
const DROP_GAP = 75;
const STATS_AT = 3500;
const OUT = 7300;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
// Falls, bounces once, rests
const fall = (t) => {
  const x = clamp(t);
  if (x < 0.62) return Math.pow(x / 0.62, 2);
  const b = (x - 0.62) / 0.38;
  return 1 - Math.sin(b * Math.PI) * 0.08 * (1 - b);
};
// Repeatable pseudo-random 0..1
const rand = (i) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export default function SustainabilityImpact({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Greenline',
  headline = '{n} bottles, given a new life.',
  bottles = 24,
  stats = [
    { value: 82, decimals: 0, suffix: '%', label: 'recycled material' },
    { value: 3.2, decimals: 1, suffix: ' kg', label: 'less CO2 per bag' },
    { value: 0, decimals: 0, suffix: '', label: 'plastic in the box' },
  ],
  name = 'Everyday Canvas Pack',
  cta = 'Shop the pack',
  photo = 'canvas-backpack.jpg',
}) {
  const c = config.colors;
  const ms = (frame / 30) * 1000;
  const src = image(photo);
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const n = Math.max(1, Math.min(36, Math.round(bottles)));
  const out = 1 - easeOut((ms - OUT) / 600);
  const head = easeOut((ms - 100) / 600);

  // Bottles land bottom row first; the count rolls with each landing
  const landedAt = (i) => DROP_START + i * DROP_GAP + 520;
  const landed = Array.from({ length: n }, (_, i) => i).filter((i) => ms >= landedAt(i)).length;

  // Headline: the number is drawn in the highlight colour
  const [pre, post] = String(headline).split('{n}');
  const full = `${pre}${n}${post ?? ''}`;
  const hs = fit(full, { width: 940, lines: 2, max: 92, min: 46, className: 'font-bold tracking-tighter leading-none' }).fontSize;

  // Pile layout
  const rows = Math.ceil(n / COLS);
  const BW = 54;
  const BH = 104;
  const colW = PILE.w / COLS;
  const floor = ROW_Y + ROW_H;

  const Bottle = () => (
    <svg width={BW} height={BH} viewBox="0 0 54 104">
      <rect x="19" y="0" width="16" height="10" rx="3" fill={c.foreground} />
      <path d="M21 10 L33 10 L33 22 C33 28 46 32 46 44 L46 94 C46 99 42 103 37 103 L17 103 C12 103 8 99 8 94 L8 44 C8 32 21 28 21 22 Z" fill={c[hl]} />
      <rect x="8" y="56" width="38" height="22" fill={c[hlFg]} opacity="0.35" />
      <path d="M14 46 L14 90" stroke={c[hlFg]} strokeOpacity="0.45" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );

  const statLabelSize = Math.min(...stats.map((s) => fit(s.label, { width: 280, lines: 2, max: 26, min: 16, className: '' }).fontSize));
  const statSize = Math.min(...stats.map((s) => fit(`${Number(s.value).toFixed(s.decimals ?? 0)}${s.suffix ?? ''}`, { width: 280, lines: 1, max: 84, min: 40, className: 'font-bold tracking-tighter' }).fontSize));

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: W, height: 1350, opacity: out }}>
        {/* Header */}
        <div style={{ ...tw('flex flex-col absolute'), left: 70, top: 80, width: 940, opacity: head, transform: `translateY(${(1 - head) * 20}px)` }}>
          <span style={fit(brand, { width: 600, lines: 1, max: 28, min: 18, className: 'font-bold tracking-tight text-muted-foreground' })}>{brand}</span>
          <div style={{ ...tw('flex flex-wrap font-bold tracking-tighter text-foreground mt-2'), fontSize: hs, lineHeight: 1.02, width: 940 }}>
            {/* word by word, so a wrapped line never starts with a space; {n} is the rolling count */}
            {`${pre}\u0000${post ?? ''}`.split(/\s+/).filter(Boolean).map((w, i) => {
              const parts = w.split('\u0000');
              return (
                <span key={i} style={{ display: 'flex', marginRight: '0.24em' }}>
                  {parts[0]}
                  {parts.length > 1 && <span style={tw(`text-${hl}`)}>{landed}</span>}
                  {parts.length > 1 && parts[1]}
                </span>
              );
            })}
          </div>
        </div>

        {/* Product */}
        <div
          style={{
            ...tw('flex absolute rounded-[40px] overflow-hidden'),
            left: PHOTO.x,
            top: ROW_Y + (ROW_H - PHOTO.s),
            width: PHOTO.s,
            height: PHOTO.s,
            opacity: clamp((ms - 200) / 400),
            transform: `translateY(${(1 - easeOut((ms - 200) / 700)) * 40}px)`,
            boxShadow: '0 30px 60px rgba(0,0,0,0.14)',
          }}
        >
          <img src={src} style={{ width: PHOTO.s, height: PHOTO.s, objectFit: 'cover' }} />
        </div>

        {/* The bottle pile */}
        {Array.from({ length: n }, (_, i) => {
          const row = Math.floor(i / COLS);
          const col = i % COLS;
          const start = DROP_START + i * DROP_GAP;
          const t = (ms - start) / 520;
          if (t <= 0) return null;
          const restX = PILE.x + col * colW + (colW - BW) / 2 + (row % 2 ? colW * 0.22 : 0) - colW * 0.11 + (rand(i + 21) - 0.5) * 18;
          const restY = floor - (row + 1) * (BH - 14) - rand(i + 5) * 10;
          const fromY = ROW_Y - 380 - rand(i) * 120;
          const y = fromY + (restY - fromY) * fall(t);
          const tilt = (rand(i + 9) - 0.5) * 34;
          const spin = (1 - clamp(t)) * (rand(i + 3) > 0.5 ? 70 : -70);
          return (
            <div key={i} style={{ display: 'flex', position: 'absolute', left: restX, top: y, transform: `rotate(${tilt + spin}deg)` }}>
              <Bottle />
            </div>
          );
        })}

        {/* Impact numbers */}
        <div style={{ ...tw('flex absolute'), left: 70, top: 900, width: 940, gap: 30 }}>
          {stats.slice(0, 3).map((s, i) => {
            const t = easeOut((ms - STATS_AT - i * 250) / 1100);
            const shown = (Number(s.value) * t).toFixed(s.decimals ?? 0);
            const vis = clamp((ms - STATS_AT - i * 250) / 300);
            return (
              <div key={i} style={{ ...tw('flex flex-col'), width: 293, opacity: vis, transform: `translateY(${(1 - vis) * 20}px)` }}>
                <span style={{ ...tw('font-bold tracking-tighter text-foreground'), fontSize: statSize, lineHeight: 1, whiteSpace: 'nowrap' }}>
                  {shown}
                  {s.suffix}
                </span>
                <span style={{ ...tw('text-muted-foreground mt-2 leading-snug'), fontSize: statLabelSize }}>{s.label}</span>
              </div>
            );
          })}
        </div>

        {/* Product and CTA */}
        {(() => {
          const t = easeOut((ms - STATS_AT - 1000) / 600);
          return (
            <div style={{ ...tw('flex items-center justify-between absolute'), left: 70, top: 1170, width: 940, opacity: t, transform: `translateY(${(1 - t) * 20}px)` }}>
              <span style={fit(name, { width: 560, lines: 1, max: 44, min: 24, className: 'font-bold tracking-tight text-foreground' })}>{name}</span>
              <div style={tw(`flex items-center gap-3 px-10 py-5 rounded-full bg-${hl}`)}>
                <span style={fit(cta, { width: 280, lines: 1, max: 30, min: 20, className: `font-bold text-${hlFg}` })}>{cta}</span>
                <svg width="26" height="26" viewBox="0 0 24 24">
                  <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
