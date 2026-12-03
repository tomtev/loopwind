export const meta = {
  name: 'customer-map-pins',
  description: 'A dotted world map fades in, then customer pins drop city by city with a soft pulse and a label on the newest one, while the country count rolls up',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 9 },
  props: {
    product: 'string?',
    title: 'string?',
    countries: 'number?',
    countriesLabel: 'string?',
    teams: 'string?',
    pins: { type: 'list', optional: true, max: 14, item: { city: 'string', x: 'number', y: 'number' } },
    newestLabel: 'string?',
  },
};

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const outBack = (t: number) => 1 + 2.6 * Math.pow(t - 1, 3) + 1.6 * Math.pow(t - 1, 2);

// A coarse land mask, 66 × 23 cells
const MAP = [
  '        ###########  #####           ##########################  ',
  '   ##########################      ################################',
  '  ######################  ##     ##################################',
  '       ##################        ################################# ',
  '        ###############          ###############################   ',
  '         #############          #############################      ',
  '          ###########          ###########################  #      ',
  '           ########             ####  ##################   ##      ',
  '            #####              #########  ###########       #      ',
  '             ####             ###########  #######  #              ',
  '              ###             ############   ####    ##            ',
  '               ##              ###########    ##      ###          ',
  '                ####            #########      #       ##  ###     ',
  '                 #######          #######             #######      ',
  '                 ########          ######               ######     ',
  '                  #######          ######                ####      ',
  '                   ######          #####  #                  #     ',
  '                    #####          ####  #           #######       ',
  '                    ####            ###             #########      ',
  '                    ###             ##              ##########     ',
  '                    ##                               ########      ',
  '                    ##                                 ##     #    ',
  '                    #                                           ## ',
];

const defaultPins = [
  { city: 'San Francisco', x: 11, y: 6 },
  { city: 'London', x: 33, y: 3 },
  { city: 'New York', x: 19, y: 6 },
  { city: 'Berlin', x: 36, y: 3 },
  { city: 'São Paulo', x: 23, y: 16 },
  { city: 'Lagos', x: 34, y: 12 },
  { city: 'Dubai', x: 44, y: 9 },
  { city: 'Mumbai', x: 46, y: 10 },
  { city: 'Singapore', x: 56, y: 13 },
  { city: 'Seoul', x: 56, y: 6 },
  { city: 'Sydney', x: 60, y: 19 },
  { city: 'Lisbon', x: 31, y: 6 },
];

export default function CustomerMapPins({
  tw,
  fit,
  count,
  frame,
  config,
  product = 'Tidepool',
  title = 'Teams on every continent',
  countries = 84,
  countriesLabel = 'countries',
  teams = '6,200 teams and counting',
  pins = defaultPins,
  newestLabel = 'Newest',
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const out = 1 - inOut(clamp((ms - 8450) / 500));
  const k = (d: number, dur = 600) => outCubic(clamp((ms - d) / dur));

  const CELL = 16.4;
  const MX = (1200 - 66 * CELL) / 2;
  const MY = 188;
  const px = (x: number) => MX + x * CELL + CELL / 2;
  const py = (y: number) => MY + y * CELL + CELL / 2;

  const dots = [];
  MAP.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] !== '#') continue;
      const d = clamp((ms - 100 - x * 14 - y * 6) / 400);
      dots.push(
        <div
          key={`${x}-${y}`}
          style={{ display: 'flex', position: 'absolute', left: px(x) - 4.5, top: py(y) - 4.5, width: 9, height: 9, borderRadius: 5, backgroundColor: c['muted-foreground'], opacity: 0.32 * d }}
        />
      );
    }
  });

  const P0 = 1500;
  const STEP = 420;
  const list = pins.slice(0, 14);
  const latest = Math.min(list.length - 1, Math.floor((ms - P0) / STEP));

  return (
    <div style={tw('flex w-full h-full bg-background relative')}>
      <div style={{ display: 'flex', position: 'absolute', inset: 0, opacity: out }}>
        {dots}

        {/* Pins */}
        {list.map((p, i) => {
          const t0 = P0 + i * STEP;
          const d = clamp((ms - t0) / 500);
          if (d <= 0) return null;
          const pulse = ((ms - t0) % 1800) / 1800;
          const x = px(p.x);
          const y = py(p.y);
          return (
            <div key={i} style={{ display: 'flex', position: 'absolute', left: 0, top: 0 }}>
              <div style={{ display: 'flex', position: 'absolute', left: x - 40 * pulse, top: y - 40 * pulse, width: 80 * pulse, height: 80 * pulse, borderRadius: 40, backgroundColor: c.primary, opacity: 0.35 * (1 - pulse) * Math.min(1, d * 2) }} />
              <div
                style={{
                  display: 'flex',
                  position: 'absolute',
                  left: x - 10,
                  top: y - 10 - (1 - outBack(d)) * 40,
                  width: 20,
                  height: 20,
                  borderRadius: 10,
                  backgroundColor: c.primary,
                  border: `3px solid ${c.background}`,
                  opacity: Math.min(1, d * 3),
                }}
              />
            </div>
          );
        })}

        {/* Label on the newest pin */}
        {latest >= 0 &&
          list.map((p, i) => {
            if (i !== latest) return null;
            const t0 = P0 + i * STEP;
            const a = clamp((ms - t0 - 150) / 250) * (i === list.length - 1 ? 1 : 1 - clamp((ms - t0 - STEP + 100) / 120));
            const x = px(p.x);
            const y = py(p.y);
            const left = Math.min(1200 - 40 - 220, Math.max(40, x - 110));
            return (
              <div key={i} style={{ ...tw('flex flex-col absolute bg-foreground rounded-xl px-4 py-2 w-[220px]'), left, top: y - 78, opacity: a, transform: `translateY(${(1 - a) * 8}px)`, boxShadow: '0 10px 24px rgba(0,0,0,0.3)' }}>
                <span style={fit(newestLabel, { width: 188, height: 22, max: 14, min: 10, className: 'text-background/70' })}>{newestLabel}</span>
                <span style={fit(p.city, { width: 188, height: 28, max: 20, min: 12, className: 'font-semibold text-background' })}>{p.city}</span>
              </div>
            );
          })}

        {/* Header */}
        <div style={tw('flex absolute left-[56px] right-[56px] top-[44px] items-start justify-between')}>
          <div style={{ ...tw('flex flex-col'), opacity: k(0) }}>
            <span style={fit(product, { width: 520, height: 30, max: 22, min: 13, className: 'font-semibold text-muted-foreground' })}>{product}</span>
            <span style={fit(title, { width: 640, height: 56, max: 46, min: 24, className: 'font-bold text-foreground tracking-tight mt-1' })}>{title}</span>
          </div>
          <div style={{ ...tw('flex flex-col items-end'), opacity: k(200) }}>
            <div style={tw('flex items-baseline gap-3')}>
              <div style={tw('flex text-[52px] font-bold text-primary tracking-tighter leading-none')}>
                {count(countries, { start: 1400, duration: list.length * STEP + 300, ease: 'out-cubic' })}
              </div>
              <span style={fit(countriesLabel, { width: 160, height: 36, max: 24, min: 13, className: 'font-medium text-foreground' })}>{countriesLabel}</span>
            </div>
            <span style={fit(teams, { width: 380, height: 30, max: 20, min: 12, className: 'text-muted-foreground mt-2 text-right' })}>{teams}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
