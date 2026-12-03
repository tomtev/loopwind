export const meta = {
  name: 'seasonal-sale-link',
  description: 'A 1.91:1 seasonal sale link video on a brand gradient: four product photos drop in one after another and settle at their tilts, then sway gently, the season name fades in, the giant percentage rolls up from zero as % and OFF slide in beside it, and the CTA springs in and is pressed beside the sale dates. Holds, then fades out so the loop restarts. Colours from loopwind.json: primary, primary-foreground, foreground, background, card',
  type: 'video',
  size: { width: 1200, height: 628, scale: 2 },
  // the percentage rolls 0.6–1.8s, the CTA is pressed at 3.2s, fade out from 5.4s
  video: { fps: 30, duration: 6 },
  props: {
    offLabel: 'string?',
    brand: 'string?',
    season: 'string?',
    discount: 'number?',
    subline: 'string?',
    dates: 'string?',
    cta: 'string?',
    images: 'string[]?',
  },
};

export default function SeasonalSaleLink({
  tw,
  image,
  fit,
  config,
  count,
  frame,
  offLabel = 'OFF',
  brand = 'Northwind',
  season = 'Summer sale',
  discount = 40,
  subline = 'Off sunglasses, sneakers, bags and more',
  dates = 'June 12 – June 30',
  cta = 'Shop the sale',
  images = ['sunglasses-round.jpg', 'sneaker.jpg', 'tote.jpg', 'watch.jpg'],
}) {
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const shots = images.slice(0, 4).map((src) => image(src));
  const ms = (frame / 30) * 1000;
  const PRESS = 3200;
  const pressed = ms > PRESS - 80 && ms < PRESS + 160;
  const bigSize = fs(String(discount), 330, 220, 110, 'font-bold tracking-tighter');
  const tiles = [
    { x: 0, y: 34, w: 250, h: 300, r: -6 },
    { x: 232, y: 0, w: 230, h: 260, r: 5 },
    { x: 20, y: 320, w: 230, h: 230, r: 4 },
    { x: 262, y: 262, w: 220, h: 280, r: -4 },
  ];

  return (
    <div style={tw('flex w-full h-full bg-foreground relative overflow-hidden')}>
      {/* Brand gradient: primary deepening a little towards the foreground colour */}
      <div style={tw('flex absolute inset-0 bg-gradient-to-br from-primary via-primary to-primary/80')} />
      <div style={tw('flex absolute inset-0 exit-fade-out/5400/500')}>
      {/* Decorative rings */}

      {/* Left: copy */}
      <div style={tw('flex flex-col w-[600px] h-full pl-16 py-14')}>
        <div style={tw('flex items-center gap-3 ease-out enter-fade-in/0/600')}>
          <div style={tw('flex w-8 h-8 rounded-full bg-primary-foreground items-center justify-center')}>
            <div style={tw('flex w-3 h-3 rounded-full bg-primary')} />
          </div>
          <span style={{ ...tw('font-bold tracking-tight text-primary-foreground'), fontSize: fs(brand, 440, 24, 14, 'font-bold tracking-tight') }}>{brand}</span>
        </div>

        <div style={tw('flex mt-9 w-[520px] ease-out enter-fade-in-up/300/600')}>
          <span style={fit(season, { width: 520, lines: 1, max: 44, min: 22, className: 'font-bold tracking-tight text-primary-foreground/80' })}>{season}</span>
        </div>
        <div style={tw('flex items-start mt-1')}>
          <span style={{ ...tw('flex font-bold text-primary-foreground tracking-tighter ease-out enter-fade-in/500/300'), fontSize: bigSize, lineHeight: 0.86 }}>
            {count(discount, { from: 0, start: 600, duration: 1200, ease: 'out-cubic' })}
          </span>
          <div style={tw('flex flex-col mt-3 ml-2 ease-spring enter-fade-in-left/1300/700')}>
            <span style={{ ...tw('font-bold text-primary-foreground'), fontSize: Math.round(bigSize * 0.44), lineHeight: 0.9 }}>%</span>
            <span style={{ ...tw('font-bold text-primary-foreground tracking-tight'), fontSize: Math.min(Math.round(bigSize * 0.26), fs(offLabel, 160, 56, 24, 'font-bold tracking-tight')), lineHeight: 0.95 }}>{offLabel}</span>
          </div>
        </div>
        <div style={tw('flex mt-4 w-[520px] ease-out enter-fade-in-up/1700/600')}>
          <span style={fit(subline, { width: 520, lines: 1, max: 26, min: 16, className: 'text-primary-foreground/80 leading-snug' })}>{subline}</span>
        </div>

        <div style={tw('flex items-center gap-6 mt-10')}>
          <div style={tw('flex ease-spring enter-zoom-in/2100/600')}>
          <div style={{ ...tw('flex items-center gap-3 px-8 py-4 rounded-full bg-primary-foreground'), transform: pressed ? 'scale(0.94)' : 'none' }}>
            <span style={{ ...tw('font-bold text-primary'), fontSize: fs(cta, 280, 24, 14, 'font-bold') }}>{cta}</span>
            <svg width="24" height="24" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c.primary} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          </div>
          <div style={tw('flex items-center gap-2 ease-out enter-fade-in/2400/600')}>
            <svg width="22" height="22" viewBox="0 0 24 24">
              <rect x="3.5" y="5" width="17" height="15" rx="2.5" fill="none" stroke={c['primary-foreground']} strokeWidth="2" />
              <path d="M3.5 10 H20.5 M8 3 V7 M16 3 V7" stroke={c['primary-foreground']} strokeWidth="2" strokeLinecap="round" />
            </svg>
            <span style={{ ...tw('font-bold text-primary-foreground'), fontSize: fs(dates, 230, 20, 13, 'font-bold') }}>{dates}</span>
          </div>
        </div>
      </div>

      {/* Right: product collage */}
      <div style={{ ...tw('flex absolute'), left: 660, top: 44, width: 500, height: 560 }}>
        {shots.map((src, i) => {
          const t = tiles[i];
          return (
            <div key={i} style={{ ...tw(`flex absolute ease-spring enter-fade-in-down/${150 + i * 170}/900`), left: t.x, top: t.y }}>
            <div
              style={{
                ...tw('flex rounded-3xl bg-card overflow-hidden'),
                width: t.w,
                height: t.h,
                transform: `rotate(${t.r + Math.sin((ms / 6000) * Math.PI * 2 + i * 1.6) * 1.2}deg)`,
                border: `6px solid ${c.card}`,
                boxShadow: '0 20px 44px rgba(0,0,0,0.28)',
              }}
            >
              <img src={src} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            </div>
          );
        })}
      </div>
      </div>
    </div>
  );
}
