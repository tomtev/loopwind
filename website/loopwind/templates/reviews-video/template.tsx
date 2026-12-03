export const meta = {
  name: 'reviews-video',
  description: 'Star rating that counts up, cycling review cards, customer wordmarks and a CTA',
  type: 'video',
  size: { width: 1200, height: 630 },
  // 3000 + (9100 − 700) + (3000 − 600) + (3200 − 600) = 16400ms (reviews scene: 700 + 3 × 2800)
  video: { fps: 30, duration: 16.4 },
  props: {
    product: 'string?',
    rating: 'number?',
    reviewCount: 'number?',
    reviews: { type: 'list', label: 'Reviews', optional: true, min: 1, max: 6, item: { quote: { type: 'text' }, name: 'string', role: 'string', company: 'string' } },
    logos: 'string[]?',
    logosTitle: 'string?',
    cta: 'string?',
    url: 'string?',
  },
};

// Colour helpers for the loopwind.json tokens (hex)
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

// Palette from loopwind.json. Designed light: the lighter of background/foreground is the paper, primary colors the stars.
let PAPER, INK, MUTED, RULE, ACCENT, LOGO, AVATAR;
function setBrand(c) {
  const [canvas, ink] = brightness(c.background) >= brightness(c.foreground) ? [c.background, c.foreground] : [c.foreground, c.background];
  // primary unless it is too close to the canvas, then the text color
  const hl = Math.abs(brightness(c.primary) - brightness(canvas)) > 0.25 ? c.primary : ink;
  PAPER = canvas;
  INK = ink;
  MUTED = mix(canvas, ink, 0.55);
  RULE = mix(canvas, ink, 0.14);
  ACCENT = hl;
  LOGO = mix(ink, canvas, 0.15);
  AVATAR = mix(canvas, ink, 0.08);
}

const defaultReviews = [
  {
    quote: 'We used to build the rota on a whiteboard every Sunday night. Now it takes ten minutes, and nobody texts me asking when they’re on.',
    name: 'Inês Duarte',
    role: 'General manager',
    company: 'Casa Bairro',
  },
  {
    quote: 'Shift swaps just happen. I approve them from my phone between services, and payroll matches the clock to the minute.',
    name: 'Tom Achterberg',
    role: 'Operations lead',
    company: 'De Kade',
  },
  {
    quote: 'Labour went from 34% to 29% of sales in one quarter, mostly because we could see the quiet Tuesdays coming.',
    name: 'Priya Natarajan',
    role: 'Owner',
    company: 'Saffron Lane',
  },
];

const defaultLogos = ['Casa Bairro', 'De Kade', 'Saffron Lane', 'Ostra', 'Northside Bakery', 'Pico & Sal'];

const STAR = 'M12 1.6l3.09 6.26 6.91 1-5 4.87 1.18 6.88L12 17.36l-6.18 3.25L7 13.73 2 8.86l6.91-1L12 1.6z';

function StarRow({ size, gap, fill = 1, color = ACCENT, empty = RULE }) {
  const width = size * 5 + gap * 4;
  const row = (c) => (
    <div style={{ display: 'flex', gap, width }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24">
          <path d={STAR} fill={c} />
        </svg>
      ))}
    </div>
  );
  return (
    <div style={{ display: 'flex', position: 'relative', width, height: size }}>
      {row(empty)}
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, height: size, width: width * fill, overflow: 'hidden' }}>
        {row(color)}
      </div>
    </div>
  );
}

// Simple wordmarks: a different typographic treatment per slot
function Wordmark({ name, i }) {
  const c = LOGO;
  const style = i % 6;
  if (style === 0)
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ display: 'flex', width: 16, height: 16, borderRadius: 8, backgroundColor: c }} />
        <span style={{ fontSize: 30, fontWeight: 700, color: c, letterSpacing: -1 }}>{name.toLowerCase()}</span>
      </div>
    );
  if (style === 1)
    return <span style={{ fontSize: 22, fontWeight: 700, color: c, letterSpacing: 7 }}>{name.toUpperCase()}</span>;
  if (style === 2)
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ display: 'flex', width: 3, height: 26, backgroundColor: c, transform: 'rotate(20deg)' }} />
        <span style={{ fontSize: 28, color: c, letterSpacing: -0.6 }}>{name}</span>
      </div>
    );
  if (style === 3)
    return (
      <div style={{ display: 'flex', padding: '4px 12px', border: `2px solid ${c}` }}>
        <span style={{ fontSize: 24, fontWeight: 700, color: c, letterSpacing: 4 }}>{name.toUpperCase()}</span>
      </div>
    );
  if (style === 4) {
    const [first, ...rest] = name.split(' ');
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <span style={{ fontSize: 28, fontWeight: 700, color: c, letterSpacing: -1.2, lineHeight: 1 }}>{first}</span>
        {rest.length > 0 && <span style={{ fontSize: 11, color: c, letterSpacing: 5, marginTop: 4 }}>{rest.join(' ').toUpperCase()}</span>}
      </div>
    );
  }
  return <span style={{ fontSize: 31, fontWeight: 700, color: c, letterSpacing: -1.5 }}>{name.toLowerCase().replace(/ /g, '')}</span>;
}

function Initials({ name }) {
  const initials = name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('');
  return (
    <div style={{ display: 'flex', width: 52, height: 52, borderRadius: 26, backgroundColor: AVATAR, alignItems: 'center', justifyContent: 'center' }}>
      <span style={{ fontSize: 18, fontWeight: 700, color: INK }}>{initials}</span>
    </div>
  );
}

const fmt = (n: number) => n.toLocaleString('en-US');

// A small drawn arrow (Inter has no arrow glyph)
function Arrow({ color, size = 18 }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', width: size, height: size * 0.6, position: 'relative' }}>
      <div style={{ display: 'flex', width: size - 1, height: 2, backgroundColor: color }} />
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          right: 1,
          width: size * 0.42,
          height: size * 0.42,
          borderTop: `2px solid ${color}`,
          borderRight: `2px solid ${color}`,
          transform: 'rotate(45deg)',
        }}
      />
    </div>
  );
}

export default function ReviewsVideo({
  scenes,
  counter,
  product = 'Rota',
  rating = 4.9,
  reviewCount = 2431,
  reviews = defaultReviews,
  logos = defaultLogos,
  logosTitle = 'Running the floor in 1,100 kitchens',
  cta = 'Start a free month',
  url = 'rota-app.com',
  config,
}) {
  setBrand(config?.colors || {});
  const CARD = 2800;
  const LEAD = 700; // header morph settles before the first card
  const reviewsMs = LEAD + reviews.length * CARD;

  // The compact header used once the big score has morphed into place
  const Header = ({ tw }) => (
    <div style={tw('flex items-center gap-4')}>
      {/* Same odometer markup as the big score, so the morph lines up */}
      <div style={tw('flex morph-[score]')}>
        <div style={{ display: 'flex', fontSize: 40, fontWeight: 700, color: INK, letterSpacing: -1.9, lineHeight: 1 }}>
          {counter(rating, { decimals: 1 })}
        </div>
      </div>
      <div style={tw('flex ease-out enter-fade-in/550/400')}>
        <StarRow size={22} gap={3} fill={rating / 5} />
      </div>
      <span style={{ ...tw('ease-out enter-fade-in/500/400'), fontSize: 18, color: MUTED }}>{`${fmt(reviewCount)} reviews of ${product}`}</span>
    </div>
  );

  return scenes(
    [
      {
        // 1. The score counts up and the stars fill with it
        duration: 3000,
        render: ({ tw, count, progress, durationMs }) => {
          const ms = progress * durationMs;
          const t = Math.max(0, Math.min(1, (ms - 300) / 1600));
          const fill = (1 - Math.pow(1 - t, 4)) * (rating / 5);
          return (
            <div style={tw('flex flex-col w-full h-full items-center justify-center')}>
              <span style={{ ...tw('ease-out enter-fade-in/0/500'), fontSize: 17, fontWeight: 700, color: MUTED, letterSpacing: 3 }}>
                {`WHAT TEAMS SAY ABOUT ${product}`.toUpperCase()}
              </span>
              <div style={tw('flex items-baseline mt-4')}>
                <div style={tw('flex morph-[score] ease-out enter-fade-in/0/400')}>
                  <div style={{ display: 'flex', fontSize: 190, fontWeight: 700, color: INK, letterSpacing: -9, lineHeight: 1 }}>
                    {count(rating, { decimals: 1, duration: 1600, start: 300 })}
                  </div>
                </div>
                <span style={{ ...tw('ease-out enter-fade-in/400/600'), fontSize: 56, fontWeight: 700, color: RULE, marginLeft: 14, letterSpacing: -2 }}>/ 5</span>
              </div>
              <div style={tw('flex mt-6 ease-out enter-fade-in/150/400')}>
                <StarRow size={46} gap={8} fill={fill} />
              </div>
              <div style={{ ...tw('flex items-center gap-2 mt-7 ease-out enter-fade-in/500/600'), fontSize: 22, color: MUTED }}>
                <span>from</span>
                <div style={{ display: 'flex', color: INK, fontWeight: 700 }}>{count(reviewCount, { duration: 1700, start: 400 })}</div>
                <span>verified reviews</span>
              </div>
            </div>
          );
        },
      },
      {
        // 2. Review cards cycle under a compact header
        duration: reviewsMs,
        transitionDuration: 700,
        morphDuration: 900,
        render: ({ tw, progress, durationMs }) => {
          const ms = progress * durationMs;
          const OUT = `exit-fade-out/${durationMs - 950}/400`;
          return (
            <div style={tw(`flex flex-col w-full h-full px-[90px] py-[64px] ease-in ${OUT}`)}>
              <div style={tw('flex items-center justify-between')}>
                <Header tw={tw} />
                <div style={tw('flex gap-2 ease-out enter-fade-in/500/400')}>
                  {reviews.map((_, i) => {
                    const p = Math.max(0, Math.min(1, (ms - LEAD - i * CARD) / CARD));
                    return (
                      <div key={i} style={{ display: 'flex', width: 44, height: 3, backgroundColor: RULE }}>
                        <div style={{ display: 'flex', width: 44 * p, height: 3, backgroundColor: INK }} />
                      </div>
                    );
                  })}
                </div>
              </div>
              <div style={{ ...tw('flex mt-7 ease-out enter-fade-in/300/500'), height: 1, backgroundColor: RULE }} />
              <div style={tw('flex flex-1 relative')}>
                {reviews.map((r, i) => {
                  const at = LEAD + i * CARD;
                  const last = i === reviews.length - 1;
                  const out = last ? '' : `exit-fade-out-up/${at + CARD - 350}/350`;
                  // (the last card leaves with the whole scene)
                  return (
                    <div key={i} style={tw(`flex flex-col absolute inset-0 pt-10`)}>
                      <div style={tw('flex flex-col')}>
                        <span style={{ ...tw(`ease-out enter-fade-in/${at}/400 ${out}`), fontSize: 60, fontWeight: 700, color: ACCENT, lineHeight: 0.6, height: 30 }}>“</span>
                        <span style={{ ...tw(`ease-out-cubic enter-fade-in-up/${at + 60}/600 ${out}`), fontSize: 40, color: INK, letterSpacing: -1.1, lineHeight: 1.25, maxWidth: 1000 }}>
                          {r.quote}
                        </span>
                      </div>
                      <div style={tw(`flex items-center gap-4 mt-10 ease-out-cubic enter-fade-in/${at + 300}/500 ${out}`)}>
                        <Initials name={r.name} />
                        <div style={tw('flex flex-col')}>
                          <span style={{ fontSize: 21, fontWeight: 700, color: INK }}>{r.name}</span>
                          <span style={{ fontSize: 18, color: MUTED, marginTop: 2 }}>{`${r.role}, ${r.company}`}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        },
      },
      {
        // 3. Customer wordmarks in a hairline grid
        duration: 3000,
        transitionDuration: 600,
        render: ({ tw }) => {
          const rows = [logos.slice(0, 3), logos.slice(3, 6)];
          return (
            <div style={tw('flex flex-col w-full h-full px-[90px] justify-center ease-in-out exit-fade-out/2400/600')}>
              <span style={{ ...tw('ease-out-cubic enter-fade-in-up/100/600'), fontSize: 44, fontWeight: 700, color: INK, letterSpacing: -1.4 }}>{logosTitle}</span>
              <div style={tw('flex flex-col mt-10')}>
                {rows.map((row, r) => (
                  <div key={r} style={tw('flex flex-col')}>
                    <div style={{ ...tw(`flex ease-out enter-fade-in/${250 + r * 120}/500`), height: 1, backgroundColor: RULE }} />
                    <div style={tw('flex')}>
                      {row.map((name, c) => {
                        const i = r * 3 + c;
                        return (
                          <div key={c} style={tw('flex flex-1')}>
                            {c > 0 && <div style={{ ...tw(`flex ease-out enter-fade-in/${250 + r * 120}/500`), width: 1, backgroundColor: RULE }} />}
                            <div style={tw(`flex flex-1 h-[120px] items-center justify-center ease-out-cubic enter-fade-in/${400 + i * 110}/500 enter-fade-in-up/${400 + i * 110}/500`)}>
                              <Wordmark name={name} i={i} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
                <div style={{ ...tw('flex ease-out enter-fade-in/490/500'), height: 1, backgroundColor: RULE }} />
              </div>
            </div>
          );
        },
      },
      {
        // 4. Call to action
        duration: 3200,
        transitionDuration: 600,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center justify-center ease-in-out exit-fade-out/2600/600')}>
            <div style={tw('flex items-center gap-3 ease-out enter-fade-in/450/500')}>
              <span style={{ fontSize: 22, fontWeight: 700, color: INK }}>{rating.toFixed(1)}</span>
              <StarRow size={20} gap={3} fill={rating / 5} />
              <span style={{ fontSize: 18, color: MUTED }}>{`${fmt(reviewCount)} reviews`}</span>
            </div>
            <span style={{ ...tw('ease-out-cubic enter-fade-in-up/550/700'), fontSize: 84, fontWeight: 700, color: INK, letterSpacing: -3.5, marginTop: 22 }}>
              {cta}
            </span>
            <div style={tw('flex items-center gap-5 mt-9 ease-out-cubic enter-fade-in/850/600')}>
              <div style={{ ...tw('flex items-center gap-3 px-7 py-4 rounded-full'), backgroundColor: INK }}>
                <span style={{ fontSize: 21, fontWeight: 700, color: PAPER }}>{url}</span>
                <Arrow color={ACCENT} />
              </div>
              <span style={{ fontSize: 19, color: MUTED }}>No card needed</span>
            </div>
          </div>
        ),
      },
    ],
    { loop: true, transition: 'fade', transitionDuration: 600, background: () => <div style={{ display: "flex", width: "100%", height: "100%", backgroundColor: PAPER }} /> }
  );
}
