export const meta = {
  name: 'before-after',
  description: 'A plain card is wiped away by its polished redesign, then both morph into a side-by-side comparison',
  type: 'video',
  size: { width: 1200, height: 630 },
  // 2400 + 2600 + 3200 - 700 - 700 (transition overlaps) = 6800ms
  video: { fps: 30, duration: 6.8 },
  props: {
    product: 'string?',
    tagline: 'string?',
    price: 'string?',
    headline: 'string?',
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

const W = 540;
const H = 380;
const SMALL = 0.82;

// Check mark drawn with borders (inline SVG can drop out while a scene is mid-transition)
function Check({ size = 18, color }) {
  return (
    <div style={{ display: 'flex', width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <div
        style={{
          display: 'flex',
          width: size * 0.32,
          height: size * 0.6,
          marginTop: -size * 0.12,
          borderRight: `${size * 0.15}px solid ${color}`,
          borderBottom: `${size * 0.15}px solid ${color}`,
          transform: 'rotate(45deg)',
        }}
      />
    </div>
  );
}

function Arrow({ color }) {
  return (
    <svg width="56" height="56" viewBox="0 0 24 24" fill="none">
      <path d="M4 12h15M13 6l6 6-6 6" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// The "before" card: cramped, misaligned and plain. Its colors stay hard-coded on purpose: it shows an off-brand design.
// Designed at W x H, drawn at scale `s`.
function BeforeCard({ tw, s = 1, product, price, morph, style }) {
  const px = (n) => n * s;
  return (
    <div
      style={{
        ...tw(`flex flex-col ${morph ? `morph-[${morph}]` : ''}`),
        width: px(W),
        height: px(H),
        padding: px(14),
        backgroundColor: '#d4d4d4',
        border: `${px(3)}px solid #8a8a8a`,
        ...style,
      }}
    >
      <span style={{ fontSize: px(30), color: '#111', fontWeight: 400, transform: 'rotate(-1.5deg)' }}>{product.toLowerCase()}</span>
      <span style={{ fontSize: px(15), color: '#333', marginTop: px(4), lineHeight: 1.15 }}>
        our product is the best product. it does many things like reports, charts, sharing, exports and more!!! sign up today to
        get started with all the features you need for your team and your business
      </span>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: px(8) }}>
        <span style={{ fontSize: px(34), color: '#d40000', fontWeight: 700, transform: 'rotate(3deg)' }}>{`ONLY ${price}.00`}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: px(6), gap: px(2) }}>
        {['- reports', '- charts', '- exports'].map((t) => (
          <span key={t} style={{ fontSize: px(16), color: '#222' }}>
            {t}
          </span>
        ))}
      </div>
      <div style={{ display: 'flex', marginTop: 'auto', marginLeft: px(30) }}>
        <div style={{ display: 'flex', padding: `${px(6)}px ${px(10)}px`, backgroundColor: '#1d4ed8', border: `${px(2)}px solid #0b2a8f` }}>
          {/* Underline drawn as a div: Satori's textDecoration lands in the wrong place under transforms */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: px(15), color: '#fff' }}>Click here to buy now!!</span>
            <div style={{ display: 'flex', height: Math.max(1, px(1)), backgroundColor: '#fff', marginTop: -px(1) }} />
          </div>
        </div>
      </div>
    </div>
  );
}

// The "after" card: same content, polished, in the loopwind.json colors
function AfterCard({ tw, c, s = 1, product, tagline, price, morph }) {
  const px = (n) => n * s;
  return (
    <div
      style={{
        ...tw(`flex flex-col overflow-hidden ${morph ? `morph-[${morph}]` : ''}`),
        width: px(W),
        height: px(H),
        borderRadius: px(28),
        backgroundColor: c.card,
        border: `${Math.max(1, px(1.5))}px solid ${c.border}`,
      }}
    >
      <div style={{ display: 'flex', height: px(8), backgroundImage: `linear-gradient(90deg, ${c.primary}, ${mix(c.primary, c.accent || c.primary, 0.5)}, ${c.accent || c.primary})` }} />
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: px(32) }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: px(16) }}>
          <div
            style={{
              display: 'flex',
              width: px(56),
              height: px(56),
              borderRadius: px(16),
              backgroundImage: `linear-gradient(135deg, ${c.primary}, ${mix(c.primary, '#ffffff', 0.3)})`,
            }}
          />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: px(30), fontWeight: 700, color: c.foreground, letterSpacing: -0.5 * s }}>{product}</span>
            <span style={{ fontSize: px(18), color: c['muted-foreground'] }}>{tagline}</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: px(10), marginTop: px(28) }}>
          {['Reports', 'Charts', 'Exports'].map((t) => (
            <div
              key={t}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: px(8),
                padding: `${px(8)}px ${px(14)}px`,
                borderRadius: px(999),
                backgroundColor: mix(c.card, c.foreground, 0.05),
                border: `${Math.max(1, px(1))}px solid ${c.border}`,
              }}
            >
              <Check size={px(18)} color={c.primary} />
              <span style={{ fontSize: px(18), color: c.foreground }}>{t}</span>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 'auto' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: px(6) }}>
            <span style={{ fontSize: px(52), fontWeight: 800, color: c.foreground, lineHeight: 1 }}>{price}</span>
            <span style={{ fontSize: px(18), color: c['muted-foreground'], marginBottom: px(6) }}>/ month</span>
          </div>
          <div style={{ display: 'flex', padding: `${px(14)}px ${px(26)}px`, borderRadius: px(999), backgroundColor: c.foreground }}>
            <span style={{ fontSize: px(20), fontWeight: 600, color: c.background }}>Get started</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Label({ tw, text, accent, className = '' }) {
  return (
    <div style={tw(`flex items-center gap-3 px-5 py-2 rounded-full border border-border bg-card ${className}`)}>
      <div style={{ display: 'flex', width: 10, height: 10, borderRadius: 5, backgroundColor: accent }} />
      <span style={tw('text-xl font-semibold text-foreground')}>{text}</span>
    </div>
  );
}

export default function BeforeAfter({
  scenes,
  product = 'Acme Widget',
  tagline = 'Reports your team will read',
  price = '$49',
  headline = 'Same content. Better design.',
  config,
}) {
  const c = config?.colors || {};
  const cardProps = { product, tagline, price };
  return scenes(
    [
      {
        // Scene 1: the plain "before" card
        duration: 2400,
        transition: 'fade',
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center justify-center gap-8')}>
            <Label tw={tw} text="Before" accent={c.destructive} className="ease-out enter-fade-in/0/400 enter-slide-down/0/400" />
            {/* morph-[loop] catches the card flying back from the summary when the video loops */}
            <BeforeCard tw={tw} {...cardProps} morph="loop" />
          </div>
        ),
      },
      {
        // Scene 2: the polished card wipes in over it
        duration: 2600,
        transition: 'slide-left',
        transitionDuration: 700,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center justify-center gap-8')}>
            <Label tw={tw} text="After" accent={c.primary} />
            <div style={tw('flex')}>
              {/* Invisible copy of the "before" card behind the new one, so it can morph out in the summary */}
              <BeforeCard tw={tw} {...cardProps} morph="before" style={{ position: 'absolute', opacity: 0 }} />
              <AfterCard tw={tw} c={c} {...cardProps} morph="after" />
            </div>
          </div>
        ),
      },
      {
        // Scene 3: side by side; both cards morph into place
        duration: 3200,
        transition: 'fade',
        transitionDuration: 700,
        morphDuration: 1000,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center justify-center')}>
            <span style={tw('text-5xl font-bold text-foreground tracking-tight mb-10 ease-out enter-fade-in/800/500 enter-slide-up/800/500')}>
              {headline}
            </span>
            <div style={tw('flex items-center gap-6')}>
              <div style={tw('flex flex-col items-center gap-5')}>
                <Label tw={tw} text="Before" accent={c.destructive} className="ease-out enter-fade-in/900/400" />
                <div style={tw('flex morph-[before]')}>
                  <BeforeCard tw={tw} s={SMALL} {...cardProps} morph="loop" />
                </div>
              </div>
              <div style={tw('flex mt-14 ease-out enter-fade-in/1000/400 enter-scale-in/1000/400')}>
                <Arrow color={c['muted-foreground']} />
              </div>
              <div style={tw('flex flex-col items-center gap-5')}>
                <Label tw={tw} text="After" accent={c.primary} className="ease-out enter-fade-in/900/400" />
                <AfterCard tw={tw} c={c} s={SMALL} {...cardProps} morph="after" />
              </div>
            </div>
          </div>
        ),
      },
    ],
    { background: 'bg-background', loop: true, transitionDuration: 700 }
  );
}
