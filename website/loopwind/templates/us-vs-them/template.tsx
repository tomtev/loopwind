export const meta = {
  name: 'us-vs-them',
  description: 'A square comparison video ad: the headline and product photo arrive, your brand column rises in, then row by row your check draws itself while the Others column gets a greyed-out cross, and a Shop button lands last. Colours come from loopwind.json: background, foreground, primary, primary-foreground, muted, muted-foreground and border',
  type: 'video',
  size: { width: 1080, height: 1080 },
  // rows reveal every 380ms from 1300ms; the frame fades out at the end so the loop restarts cleanly
  video: { fps: 30, duration: 6.5 },
  props: {
    brand: 'string?',
    headline: 'string?',
    them: 'string?',
    rows: { type: 'list', label: 'Rows', optional: true, min: 2, max: 6, item: { feature: 'string', us: 'boolean', them: 'boolean' } },
    photo: 'string?',
    cta: 'string?',
    note: 'string?',
  },
};

// `draw` 0–1 draws the stroke on (a check mark is ~21 units long)
function Check({ size, color, draw = 1 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path d="M5 12.5l4.5 4.5L19 7.5" stroke={color} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="22" strokeDashoffset={22 * (1 - draw)} />
    </svg>
  );
}
function Cross({ size, color }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path d="M7 7l10 10M17 7L7 17" stroke={color} strokeWidth="2.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

const PAD = 64;
const LABEL_W = 472;
const COL_W = 236;
const ROW_H = 84;
const HEAD_H = 92;
const ROW_START = 1300;
const ROW_STEP = 380;
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

export default function UsVsThem({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Halden',
  headline = 'Why 40,000 people switched to Halden',
  them = 'Others',
  rows = [
    { feature: '40-hour battery', us: true, them: false },
    { feature: 'Adaptive noise cancelling', us: true, them: true },
    { feature: 'Replaceable ear cushions', us: true, them: false },
    { feature: '2-year warranty', us: true, them: false },
    { feature: 'Under $250', us: true, them: false },
  ],
  photo = 'headphones.jpg',
  cta = 'Shop Halden',
  note = 'Free shipping · 100-night trial',
}) {
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const src = image(photo);
  const list = rows.slice(0, 6);
  const tableH = HEAD_H + list.length * ROW_H + 24;

  const cell = { display: 'flex', alignItems: 'center', justifyContent: 'center', width: COL_W, height: ROW_H };
  const line = `2px solid ${c.border}`;
  const ms = (frame / 30) * 1000;
  const at = (i) => ROW_START + i * ROW_STEP;
  const ctaAt = at(list.length) + 150;

  return (
    <div style={tw('flex w-full h-full bg-background')}>
    <div style={tw('flex flex-col w-full h-full exit-fade-out/6000/500')}>
      {/* Headline + photo */}
      <div style={{ ...tw('flex items-center justify-between'), padding: `${PAD}px ${PAD}px 0` }}>
        <div style={{ ...tw('flex flex-col'), width: 600, height: 260 }}>
          <div style={{ ...tw('flex enter-fade-in-up/0/800'), width: 600, height: 260 }}>
            <span style={fit(headline, { lines: 3, max: 80, min: 40, className: 'font-bold tracking-tight text-foreground leading-tight' })}>{headline}</span>
          </div>
        </div>
        <div style={{ ...tw('flex rounded-3xl overflow-hidden bg-muted enter-fade-in-left/300/900'), width: 300, height: 260, transform: 'rotate(3deg)', boxShadow: '0 20px 50px rgba(0,0,0,0.16)' }}>
          <img src={src} style={{ width: 300, height: 260, objectFit: 'cover' }} />
        </div>
      </div>

      {/* Table */}
      <div style={{ ...tw('flex flex-col relative'), margin: `44px ${PAD}px 0`, height: tableH }}>
        {/* Highlighted brand column, drawn behind the rows */}
        <div style={{ ...tw('flex absolute top-0 rounded-3xl bg-primary enter-fade-in-up/700/800'), left: LABEL_W, width: COL_W, height: tableH, boxShadow: '0 18px 40px rgba(0,0,0,0.14)' }} />

        <div style={{ ...tw('flex items-center enter-fade-in/950/500'), height: HEAD_H }}>
          <div style={{ display: 'flex', width: LABEL_W }} />
          <div style={{ ...cell, height: HEAD_H }}>
            <span style={fit(brand, { width: COL_W - 40, lines: 1, max: 34, min: 20, className: 'font-bold text-primary-foreground' })}>{brand}</span>
          </div>
          <div style={{ ...cell, height: HEAD_H }}>
            <span style={{ ...tw('font-bold text-muted-foreground'), fontSize: fs(them, 200, 30, 16, 'font-bold') }}>{them}</span>
          </div>
        </div>

        {list.map((r, i) => (
          <div key={i} style={tw('flex items-center')}>
            <div style={{ ...tw(`flex items-center enter-fade-in-right/${at(i)}/700`), width: LABEL_W, height: ROW_H, borderTop: line }}>
              <span style={fit(r.feature, { width: LABEL_W - 24, lines: 1, max: 32, min: 20, className: 'font-bold text-foreground' })}>{r.feature}</span>
            </div>
            <div style={{ ...cell, ...tw(`ease-spring enter-zoom-in/${at(i) + 120}/500`) }}>
              {r.us ? <Check size={40} color={c['primary-foreground']} draw={easeOut(clamp((ms - at(i) - 120) / 380))} /> : <Cross size={36} color={c['primary-foreground']} />}
            </div>
            <div style={{ ...cell, ...tw(`enter-fade-in/${at(i) + 260}/500`), borderTop: line }}>
              {r.them ? <Check size={36} color={c['muted-foreground']} /> : <Cross size={34} color={c['muted-foreground']} />}
            </div>
          </div>
        ))}
      </div>

      {/* CTA */}
      <div style={{ ...tw('flex items-center justify-between'), padding: `0 ${PAD}px ${PAD}px`, marginTop: 'auto' }}>
        <span style={tw(`text-2xl text-muted-foreground enter-fade-in/${ctaAt + 200}/600`)}>{note}</span>
        <div style={tw(`flex items-center gap-3 px-10 py-5 rounded-full bg-foreground ease-spring enter-zoom-in/${ctaAt}/600`)}>
          <span style={{ ...tw('font-bold text-background'), fontSize: fs(cta, 520, 30, 18, 'font-bold') }}>{cta}</span>
          <svg width="28" height="28" viewBox="0 0 24 24">
            <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c.background} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
    </div>
  );
}
