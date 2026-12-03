export const meta = {
  name: 'snap-ad',
  description: 'A playful vertical ad with sticker labels, a menu of dishes, a discount sticker and a swipe-up call to action. Colours come from loopwind.json; dish tones and plates keep their own colours',
  type: 'video',
  size: { width: 720, height: 1280 },
  // 1900 + 2500 + 2000 + 2400 - 3 x 400 (transition overlaps) = 7600ms
  video: { fps: 30, duration: 7.6 },
  props: {
    brand: 'string?',
    hook: 'string?',
    dishes: { type: 'list', label: 'Dishes', optional: true, min: 1, max: 6, item: { name: 'string', meta: 'string', tag: 'string', tone: { type: 'color' } } },
    discount: 'string?',
    discountNote: 'string?',
    cta: 'string?',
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

// Safe zone at 720 x 1280: top 154px and bottom 256px stay free of key content.
const PAD_X = 56;

function Sticker({ text, bg = '#ffffff', color = '#0a0a0a', rotate = 0, size = 28, style = {} }) {
  return (
    <div
      style={{
        display: 'flex',
        padding: `${size * 0.32}px ${size * 0.6}px`,
        borderRadius: size * 0.55,
        backgroundColor: bg,
        border: '4px solid #ffffff',
        boxShadow: '0 2px 6px rgba(0,0,0,0.14)',
        transform: `rotate(${rotate}deg)`,
        ...style,
      }}
    >
      <span style={{ fontSize: size, fontWeight: 700, color, letterSpacing: -0.4, lineHeight: 1.1 }}>{text}</span>
    </div>
  );
}

function Brand({ tw, brand, k }) {
  const { INK, PAPER } = k;
  return (
    <div style={{ ...tw('flex items-center morph-[brand]'), position: 'absolute', left: PAD_X, top: 176, gap: 10 }}>
      <svg width="28" height="28" viewBox="0 0 28 28">
        <rect width="28" height="28" rx="7" fill={INK} />
        <rect x="7" y="11" width="14" height="10" rx="2" fill={PAPER} />
        <rect x="9" y="7" width="10" height="3" rx="1.5" fill={PAPER} />
      </svg>
      <span style={{ fontSize: 26, fontWeight: 700, color: INK, letterSpacing: -0.6 }}>{brand}</span>
    </div>
  );
}

// Flat top-down bowl: base, two toppings and a garnish line, arranged in wedges
function Bowl({ tone }) {
  return (
    <svg width="96" height="96" viewBox="0 0 96 96">
      <circle cx="48" cy="48" r="46" fill="#ffffff" stroke="#e7e5e4" strokeWidth="2" />
      <circle cx="48" cy="48" r="36" fill="#efebe4" />
      <path d="M48 48 L48 12 A36 36 0 0 1 82.2 59.1 Z" fill={tone} />
      <path d="M48 48 L82.2 59.1 A36 36 0 0 1 30 79.2 Z" fill={tone} opacity="0.55" />
      <path d="M22 34 L36 30 M20 46 L34 44 M24 58 L36 56" stroke="#a8a29e" strokeWidth="3" strokeLinecap="round" />
      <circle cx="48" cy="48" r="8" fill="#ffffff" stroke="#e7e5e4" strokeWidth="1.5" />
    </svg>
  );
}

export default function SnapAd({
  scenes,
  brand = 'Saltbox',
  hook = 'Dinner in 20 minutes.',
  dishes = [
    { name: 'Gochujang chicken rice bowl', meta: '20 min · 640 kcal', tag: 'Spicy', tone: '#c2410c' },
    { name: 'Lemon orzo with charred greens', meta: '18 min · 520 kcal', tag: 'Veggie', tone: '#65a30d' },
    { name: 'Miso salmon, sesame cucumbers', meta: '22 min · 590 kcal', tag: 'Kids ate it', tone: '#d97706' },
  ],
  discount = '50% off',
  discountNote = 'your first box. Skip or cancel any week.',
  cta = 'Swipe up to pick your meals',
  accent,
  config,
}) {
  const c = config.colors;
  const INK = c.foreground;
  const PAPER = c.background;
  // Accent: the prop, else primary when it stands out on the background, else the text colour
  const hl = Math.abs(brightness(c.primary) - brightness(PAPER)) > 0.25 ? c.primary : INK;
  const onAccent = accent ? '#ffffff' : hl === c.primary ? c['primary-foreground'] : PAPER;
  accent = accent || hl;
  const k = { INK, PAPER };
  const rotations = [-3, 2, -1.5];
  return scenes(
    [
      {
        // Hook
        duration: 1900,
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full')}>
            <Brand tw={tw} brand={brand} k={k} />
            <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: PAD_X, top: 390, width: 600 }}>
              <span style={{ ...tw('ease-out enter-fade-in/100/350 enter-slide-up/100/450'), fontSize: 104, fontWeight: 700, color: INK, letterSpacing: -5, lineHeight: 0.96 }}>
                {hook}
              </span>
              <div style={{ ...tw('flex self-start ease-spring enter-zoom-in/700/500'), marginTop: 36 }}>
                <Sticker text="Actually 20." bg={accent} color={onAccent} rotate={-5} size={40} />
              </div>
            </div>
          </div>
        ),
      },
      {
        // Menu with sticker labels
        duration: 2500,
        transition: 'slide-up',
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full')}>
            <Brand tw={tw} brand={brand} k={k} />
            <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: PAD_X, top: 260, width: 608 }}>
              <span style={{ ...tw('ease-out enter-fade-in/0/300'), fontSize: 40, fontWeight: 700, color: INK, letterSpacing: -1.4 }}>This week’s menu</span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 26, marginTop: 34 }}>
                {dishes.map((d, i) => (
                  <div
                    key={d.name}
                    style={{
                      ...tw(`flex ease-spring enter-fade-in/${150 + i * 160}/250 enter-slide-up/${150 + i * 160}/550`),
                      position: 'relative',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 22,
                        width: 560,
                        padding: 20,
                        borderRadius: 22,
                        backgroundColor: c.card,
                        border: `1px solid ${c.border}`,
                        boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
                        transform: `rotate(${rotations[i % 3] * 0.4}deg)`,
                      }}
                    >
                      <Bowl tone={d.tone} />
                      <div style={{ display: 'flex', flexDirection: 'column', width: 380 }}>
                        <span style={{ fontSize: 27, fontWeight: 700, color: INK, letterSpacing: -0.6, lineHeight: 1.15 }}>{d.name}</span>
                        <span style={{ fontSize: 20, color: mix(c['muted-foreground'], c.card, 0.15), marginTop: 6 }}>{d.meta}</span>
                      </div>
                    </div>
                    <div style={{ ...tw(`flex ease-spring enter-zoom-in/${450 + i * 160}/450`), position: 'absolute', right: 0, top: -18 }}>
                      <Sticker text={d.tag} bg={i === 0 ? accent : INK} color={i === 0 ? onAccent : PAPER} rotate={rotations[i % 3] * 2.5} size={22} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ),
      },
      {
        // Offer
        duration: 2000,
        transition: 'zoom',
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full')}>
            <Brand tw={tw} brand={brand} k={k} />
            <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: PAD_X, top: 380, width: 608 }}>
              <div style={{ ...tw('flex self-start ease-spring enter-zoom-in/100/600') }}>
                <Sticker text={discount} bg={accent} color={onAccent} rotate={-4} size={108} />
              </div>
              <span style={{ ...tw('ease-out enter-fade-in/500/400 enter-slide-up/500/400'), fontSize: 46, fontWeight: 700, color: INK, letterSpacing: -1.6, lineHeight: 1.12, marginTop: 44, width: 540 }}>
                {discountNote}
              </span>
            </div>
          </div>
        ),
      },
      {
        // CTA: swipe up, kept above the bottom 20%
        duration: 2400,
        transition: 'push-up',
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full')}>
            <Brand tw={tw} brand={brand} k={k} />
            <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: PAD_X, top: 330, width: 608 }}>
              <span style={{ ...tw('ease-out enter-fade-in/100/350 enter-slide-up/100/450'), fontSize: 84, fontWeight: 700, color: INK, letterSpacing: -3.8, lineHeight: 0.98 }}>
                Three dinners. Zero planning.
              </span>
              <div style={{ ...tw('flex items-center ease-out enter-fade-in/350/400'), gap: 14, marginTop: 30 }}>
                <Sticker text={`${discount} first box`} bg={accent} color={onAccent} rotate={-3} size={24} />
                <span style={{ fontSize: 22, color: c['muted-foreground'] }}>From €4.90 a serving</span>
              </div>
            </div>
            <div
              style={{
                ...tw('flex flex-col items-center ease-out enter-fade-in/500/400'),
                position: 'absolute',
                left: 0,
                top: 820,
                width: 720,
                gap: 14,
              }}
            >
              <div style={{ ...tw('flex loop-translate-y-[-10px]/900'), width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: INK }}>
                <svg width="26" height="26" viewBox="0 0 26 26">
                  <path d="M5 16 L13 8 L21 16" stroke={PAPER} strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <span style={{ fontSize: 28, fontWeight: 700, color: INK, letterSpacing: -0.6 }}>{cta}</span>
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
