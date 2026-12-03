export const meta = {
  name: 'tiktok-ad',
  description: 'A punchy vertical product ad with bold caption blocks, a big-number payoff, a product card and a Shop now button. Colours come from loopwind.json; the mug keeps its own glaze colours',
  type: 'video',
  size: { width: 720, height: 1280 },
  // 1700 + 1800 + 2700 + 2200 - 3 x 400 (transition overlaps) = 7200ms
  video: { fps: 30, duration: 7.2 },
  props: {
    brand: 'string?',
    hook: 'string[]?',
    payoff: 'string?',
    payoffUnit: 'string?',
    payoffNote: 'string?',
    product: 'string?',
    details: 'string?',
    price: 'string?',
    rating: 'string?',
    offer: 'string?',
    cta: 'string?',
    url: 'string?',
    accent: 'string?',
  },
};

// Mix two hex colours: t=0 → a, t=1 → b (non-hex colours are returned as a)
function mix(a, b, t) {
  const p = (h) => {
    const x = String(h).replace('#', '');
    const f = x.length === 3 ? x.split('').map((v) => v + v).join('') : x;
    return /^[0-9a-f]{6}$/i.test(f) ? [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16)) : null;
  };
  const [x, y] = [p(a), p(b)];
  if (!x || !y) return a;
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

// Safe zone for 9:16 at 720 x 1280: top 12% (154px) and bottom 20% (256px) are covered by UI,
// and the right ~100px holds TikTok's like/comment/share column.
const SAFE_TOP = 170;
const PAD_X = 48;
const CONTENT_W = 720 - PAD_X - 112;

function Brand({ tw, brand, k }) {
  const { INK, PAPER, SOFT } = k;
  return (
    <div style={{ ...tw('flex items-center morph-[brand]'), position: 'absolute', left: PAD_X, top: SAFE_TOP, gap: 10 }}>
      <svg width="26" height="26" viewBox="0 0 26 26">
        <circle cx="13" cy="13" r="12" fill={INK} />
        <circle cx="13" cy="13" r="5" fill={PAPER} />
      </svg>
      <span style={{ fontSize: 24, fontWeight: 700, color: INK, letterSpacing: -0.5 }}>{brand}</span>
      <span style={{ fontSize: 20, color: SOFT, marginLeft: 4 }}>Sponsored</span>
    </div>
  );
}

function Mug({ size = 300, accent }) {
  return (
    <svg width={size} height={size} viewBox="0 0 300 300">
      {/* handle */}
      <path d="M212 120 C268 116 272 206 214 204" stroke="#d6d3d1" strokeWidth="24" fill="none" strokeLinecap="round" />
      {/* body */}
      <path d="M56 78 H220 V218 C220 246 202 262 176 262 H100 C74 262 56 246 56 218 Z" fill="#e7e5e4" />
      {/* glaze dip */}
      <path d="M56 176 C100 168 170 186 220 172 V218 C220 246 202 262 176 262 H100 C74 262 56 246 56 218 Z" fill="#292524" />
      {/* rim */}
      <ellipse cx="138" cy="78" rx="82" ry="16" fill="#d6d3d1" />
      <ellipse cx="138" cy="80" rx="72" ry="11" fill="#57534e" />
      {/* steam */}
      <path d="M118 52 C108 40 128 32 118 18" stroke={accent} strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M150 54 C140 42 160 34 150 20" stroke={accent} strokeWidth="5" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function Stars({ color }) {
  const star = 'M8 0.8 L10.1 5.4 L15.1 5.9 L11.3 9.2 L12.4 14.2 L8 11.6 L3.6 14.2 L4.7 9.2 L0.9 5.9 L5.9 5.4 Z';
  return (
    <div style={{ display: 'flex', gap: 3 }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} width="18" height="18" viewBox="0 0 16 16">
          <path d={star} fill={color} />
        </svg>
      ))}
    </div>
  );
}

export default function TiktokAd({
  scenes,
  brand = 'Oddhill',
  hook = ['Your coffee', 'goes cold in', '9 minutes.'],
  payoff = '40',
  payoffUnit = 'min',
  payoffNote = 'That’s how long ours stays hot. No lid, no battery.',
  product = 'The Everyday Mug',
  details = 'Double-walled stoneware · 350 ml',
  price = '$34',
  rating = '4.9 · 2,140 reviews',
  offer = 'Free shipping over $50',
  cta = 'Shop now',
  url = 'oddhill.co',
  accent,
  config,
}) {
  const c = config.colors;
  const INK = c.foreground;
  const PAPER = c.background;
  const MUTED = c['muted-foreground'];
  const SOFT = mix(MUTED, PAPER, 0.2);
  const BODY = mix(INK, MUTED, 0.5);
  // Accent: the prop, else primary when it stands out on the background, else the text colour
  const hl = Math.abs(brightness(c.primary) - brightness(PAPER)) > 0.25 ? c.primary : INK;
  const onAccent = accent ? '#ffffff' : hl === c.primary ? c['primary-foreground'] : PAPER;
  accent = accent || hl;
  const k = { INK, PAPER, SOFT };
  return scenes(
    [
      {
        // Hook: stacked caption blocks pop in line by line
        duration: 1700,
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full')}>
            <Brand tw={tw} brand={brand} k={k} />
            <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: PAD_X, top: 420, gap: 10 }}>
              {hook.map((l, i) => (
                <div
                  key={l}
                  style={{
                    ...tw(`flex self-start ease-spring enter-fade-in/${100 + i * 180}/200 enter-slide-up/${100 + i * 180}/450`),
                    padding: '6px 18px 12px',
                    backgroundColor: i === hook.length - 1 ? accent : INK,
                    borderRadius: 10,
                  }}
                >
                  <span style={{ fontSize: 76, fontWeight: 700, color: i === hook.length - 1 ? onAccent : PAPER, letterSpacing: -3, lineHeight: 1.05 }}>{l}</span>
                </div>
              ))}
            </div>
          </div>
        ),
      },
      {
        // Value: one big number
        duration: 1800,
        transition: 'push-up',
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full')}>
            <Brand tw={tw} brand={brand} k={k} />
            <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: PAD_X, top: 360, width: CONTENT_W }}>
              <span style={{ ...tw('ease-out enter-fade-in/100/300'), fontSize: 30, color: MUTED }}>Ours stays hot for</span>
              <div style={{ ...tw('flex items-end ease-spring enter-scale-in/200/600 enter-fade-in/200/250'), gap: 12 }}>
                <span style={{ fontSize: 300, fontWeight: 700, color: INK, letterSpacing: -16, lineHeight: 0.95 }}>{payoff}</span>
                <span style={{ fontSize: 72, fontWeight: 700, color: accent, letterSpacing: -2, marginBottom: 40 }}>{payoffUnit}</span>
              </div>
              <div style={{ ...tw('flex ease-out enter-fade-in/350/300'), width: CONTENT_W, height: 1, backgroundColor: c.border, marginTop: 28 }} />
              <span style={{ ...tw('ease-out enter-fade-in/400/300 enter-slide-up/400/400'), fontSize: 30, color: BODY, lineHeight: 1.35, marginTop: 24 }}>
                {payoffNote}
              </span>
            </div>
          </div>
        ),
      },
      {
        // Product card
        duration: 2700,
        transition: 'zoom',
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full')}>
            <Brand tw={tw} brand={brand} k={k} />
            <div
              style={{
                ...tw('flex flex-col ease-out enter-slide-up/0/500 enter-fade-in/0/300'),
                position: 'absolute',
                left: PAD_X,
                top: 250,
                width: CONTENT_W,
                borderRadius: 24,
                backgroundColor: c.card,
                border: `1px solid ${c.border}`,
                boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                overflow: 'hidden',
              }}
            >
              <div style={{ display: 'flex', height: 400, alignItems: 'center', justifyContent: 'center', backgroundColor: c.muted, position: 'relative' }}>
                <div style={tw('flex ease-spring enter-scale-in/250/700')}>
                  <Mug size={300} accent={accent} />
                </div>
                <div style={{ display: 'flex', position: 'absolute', left: 18, top: 18, padding: '6px 12px', borderRadius: 999, backgroundColor: INK }}>
                  <span style={{ fontSize: 17, fontWeight: 700, color: PAPER }}>Bestseller</span>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', padding: 28 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 36, fontWeight: 700, color: INK, letterSpacing: -1 }}>{product}</span>
                  <span style={{ fontSize: 36, fontWeight: 700, color: INK, letterSpacing: -1 }}>{price}</span>
                </div>
                <span style={{ fontSize: 22, color: SOFT, marginTop: 8 }}>{details}</span>
                <div style={{ ...tw('flex items-center ease-out enter-fade-in/700/400'), gap: 10, marginTop: 18 }}>
                  <Stars color={accent} />
                  <span style={{ fontSize: 20, color: BODY }}>{rating}</span>
                </div>
              </div>
            </div>
          </div>
        ),
      },
      {
        // CTA
        duration: 2200,
        transition: 'push-up',
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full')}>
            <Brand tw={tw} brand={brand} k={k} />
            <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: PAD_X, top: 400, width: CONTENT_W }}>
              <span style={{ ...tw('ease-out enter-fade-in/100/300 enter-slide-up/100/400'), fontSize: 86, fontWeight: 700, color: INK, letterSpacing: -3.5, lineHeight: 1.0 }}>
                Hot coffee, the whole meeting.
              </span>
              <span style={{ ...tw('ease-out enter-fade-in/300/400'), fontSize: 28, color: MUTED, marginTop: 24 }}>{offer}</span>
              <div
                style={{
                  ...tw('flex items-center justify-between ease-spring enter-scale-in/450/600 enter-fade-in/450/200'),
                  marginTop: 48,
                  padding: '26px 32px',
                  borderRadius: 16,
                  backgroundColor: INK,
                }}
              >
                <span style={{ fontSize: 34, fontWeight: 700, color: PAPER, letterSpacing: -0.5 }}>{cta}</span>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 52, height: 52, borderRadius: 26, backgroundColor: accent }}>
                  <svg width="24" height="20" viewBox="0 0 24 20">
                    <path d="M2 10 H21 M13 2 L21 10 L13 18" stroke={onAccent} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </div>
              <span style={{ ...tw('ease-out enter-fade-in/700/400'), fontSize: 22, color: SOFT, marginTop: 18 }}>{url}</span>
            </div>
          </div>
        ),
      },
    ],
    {
      background: () => <div style={{ display: 'flex', width: '100%', height: '100%', backgroundColor: PAPER }} />,
      loop: true,
      transitionDuration: 400,
    }
  );
}
