export const meta = {
  name: 'youtube-short-ad',
  description: 'A vertical app ad that moves from a hook question through three quick benefit scenes to Learn more and Subscribe buttons. Colours come from loopwind.json (the darker of background and foreground is the canvas)',
  type: 'video',
  size: { width: 720, height: 1280 },
  // 1900 + 3 x 2000 + 2600 - 4 x 400 (transition overlaps) = 8900ms
  video: { fps: 30, duration: 8.9 },
  props: {
    brand: 'string?',
    hook: 'string?',
    hookNote: 'string?',
    benefits: 'string[]?',
    closer: 'string?',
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

// A hex colour at the given opacity, as rgba() (non-hex colours are returned unchanged)
function alpha(color, a) {
  const x = String(color).replace('#', '');
  const f = x.length === 3 ? x.split('').map((v) => v + v).join('') : x;
  if (!/^[0-9a-f]{6}$/i.test(f)) return color;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
  return `rgba(${r},${g},${b},${a})`;
}

// Safe zone at 720 x 1280: keep key content between y 154 and y 1024, and clear of the right-side buttons.
const PAD_X = 48;
const CONTENT_W = 720 - PAD_X - 108;

function Logo({ size = 28, accent, k }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28">
      <rect width="28" height="28" rx="8" fill={accent} />
      <path d="M8 17 C8 10 20 10 20 17" stroke={k.onAccent} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <circle cx="14" cy="19" r="2.2" fill={k.onAccent} />
    </svg>
  );
}

function Step({ tw, index, total, accent, k }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
      <span style={{ ...tw('morph-[step]'), fontSize: 22, color: k.DIM, letterSpacing: 1 }}>{`0${index + 1} / 0${total}`}</span>
      <div style={{ ...tw('flex morph-[progress]'), gap: 6 }}>
        {Array.from({ length: total }).map((_, i) => (
          <div key={i} style={{ display: 'flex', width: 44, height: 4, borderRadius: 2, backgroundColor: i <= index ? accent : k.TRACK }} />
        ))}
      </div>
    </div>
  );
}

function Benefit({ tw, index, title, accent, k, children }) {
  return (
    <div style={tw('flex w-full h-full')}>
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: PAD_X, top: 250, width: CONTENT_W }}>
        <Step tw={tw} index={index} total={3} accent={accent} k={k} />
        <span
          style={{
            ...tw('ease-out enter-fade-in/150/300 enter-slide-up/150/400'),
            fontSize: 62,
            fontWeight: 700,
            color: k.INK,
            letterSpacing: -2.4,
            lineHeight: 1.04,
            marginTop: 40,
          }}
        >
          {title}
        </span>
        <div style={{ ...tw('flex flex-col ease-out enter-fade-in/350/350 enter-slide-up/350/450'), marginTop: 48 }}>{children}</div>
      </div>
    </div>
  );
}

function Row({ name, meta, amount, tag, accent, last, k }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px', borderBottom: last ? 'none' : `1px solid ${k.LINE}` }}>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <span style={{ fontSize: 24, color: k.INK, fontWeight: 700 }}>{name}</span>
        <span style={{ fontSize: 18, color: k.FAINT, marginTop: 4 }}>{meta}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
        <span style={{ fontSize: 24, color: k.INK }}>{amount}</span>
        <div style={{ display: 'flex', padding: '3px 10px', borderRadius: 999, backgroundColor: tag === 'Takeaway' ? alpha(accent, 0.18) : k.CHIP }}>
          <span style={{ fontSize: 15, color: tag === 'Takeaway' ? mix(accent, k.INK, 0.45) : k.DIM }}>{tag}</span>
        </div>
      </div>
    </div>
  );
}

export default function YoutubeShortAd({
  scenes,
  brand = 'Cove',
  hook = 'Where did €412 go last month?',
  hookNote = 'Most couples can’t say. Cove can.',
  benefits = ['Every purchase, sorted for you.', 'Bills flagged three days early.', 'One budget for the two of you.'],
  closer = 'Know where it all goes.',
  offer = 'Free for 30 days. Cancel in two taps.',
  cta = 'Learn more',
  url = 'cove.money',
  accent,
  config,
}) {
  const c = config.colors;
  // Designed dark: the darker of the brand's background and foreground is the canvas
  const dark = brightness(c.background) <= brightness(c.foreground);
  const BG = dark ? c.background : c.foreground;
  const INK = dark ? c.foreground : c.background;
  const LINE = dark ? c.border : mix(BG, INK, 0.16);
  const DIM = dark ? c['muted-foreground'] : mix(INK, BG, 0.42);
  const FAINT = mix(DIM, BG, 0.3);
  // Accent: the prop, else primary when it stands out on the canvas, else the text colour
  const hl = Math.abs(brightness(c.primary) - brightness(BG)) > 0.25 ? c.primary : INK;
  const onAccent = accent ? '#ffffff' : hl === c.primary ? c['primary-foreground'] : BG;
  accent = accent || hl;
  const CARDBG = dark ? c.card : mix(BG, INK, 0.05);
  const CARD = { backgroundColor: CARDBG, border: `1px solid ${LINE}`, borderRadius: 20 };
  const k = { BG, INK, DIM, FAINT, LINE, onAccent, TRACK: mix(BG, INK, 0.14), CHIP: mix(CARDBG, INK, 0.06) };
  return scenes(
    [
      {
        // Hook question
        duration: 1900,
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full')}>
            <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: PAD_X, top: 380, width: CONTENT_W }}>
              <span style={{ ...tw('ease-out enter-fade-in/100/400 enter-slide-up/100/500'), fontSize: 96, fontWeight: 700, color: INK, letterSpacing: -4.5, lineHeight: 0.98 }}>
                {hook}
              </span>
              <div style={{ ...tw('flex ease-out enter-fade-in/550/400'), width: 56, height: 4, backgroundColor: accent, marginTop: 44, borderRadius: 2 }} />
              <span style={{ ...tw('ease-out enter-fade-in/650/400 enter-slide-up/650/400'), fontSize: 30, color: DIM, marginTop: 24 }}>{hookNote}</span>
            </div>
          </div>
        ),
      },
      {
        duration: 2000,
        transition: 'push-left',
        render: ({ tw }) => (
          <Benefit tw={tw} index={0} title={benefits[0]} accent={accent} k={k}>
            <div style={{ display: 'flex', flexDirection: 'column', ...CARD }}>
              <Row name="Lantern Noodle Bar" meta="Today, 19:42" amount="−€38.60" tag="Takeaway" accent={accent} k={k} />
              <Row name="Brisa Grocers" meta="Yesterday" amount="−€71.15" tag="Groceries" accent={accent} k={k} />
              <Row name="Northline Transit" meta="Mon" amount="−€24.00" tag="Transport" accent={accent} last k={k} />
            </div>
          </Benefit>
        ),
      },
      {
        duration: 2000,
        transition: 'push-left',
        render: ({ tw }) => (
          <Benefit tw={tw} index={1} title={benefits[1]} accent={accent} k={k}>
            <div style={{ display: 'flex', flexDirection: 'column', padding: 28, ...CARD }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 18, color: DIM, letterSpacing: 1.5 }}>UPCOMING</span>
                <div style={{ display: 'flex', padding: '5px 12px', borderRadius: 999, backgroundColor: accent }}>
                  <span style={{ fontSize: 16, color: onAccent, fontWeight: 700 }}>In 3 days</span>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 22 }}>
                <span style={{ fontSize: 34, fontWeight: 700, color: INK, letterSpacing: -1 }}>Rent</span>
                <span style={{ fontSize: 34, fontWeight: 700, color: INK, letterSpacing: -1 }}>€1,250.00</span>
              </div>
              <span style={{ fontSize: 20, color: FAINT, marginTop: 6 }}>Due Friday, 1 March · Joint account</span>
              <div style={{ display: 'flex', height: 1, backgroundColor: LINE, marginTop: 24, marginBottom: 20 }} />
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 20, color: DIM }}>Balance after</span>
                <span style={{ fontSize: 20, color: INK }}>€2,318.40</span>
              </div>
            </div>
          </Benefit>
        ),
      },
      {
        duration: 2000,
        transition: 'push-left',
        render: ({ tw }) => (
          <Benefit tw={tw} index={2} title={benefits[2]} accent={accent} k={k}>
            <div style={{ display: 'flex', flexDirection: 'column', padding: 28, ...CARD }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex' }}>
                  {[['M', mix(BG, INK, 0.22)], ['J', mix(BG, INK, 0.3)]].map(([l, bg], i) => (
                    <div key={l} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 48, height: 48, borderRadius: 24, backgroundColor: bg, border: `2px solid ${CARDBG}`, marginLeft: i ? -12 : 0 }}>
                      <span style={{ fontSize: 20, fontWeight: 700, color: INK }}>{l}</span>
                    </div>
                  ))}
                </div>
                <span style={{ fontSize: 20, color: DIM }}>Maya & Jonas</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 26 }}>
                <span style={{ fontSize: 48, fontWeight: 700, color: INK, letterSpacing: -1.8 }}>€1,904</span>
                <span style={{ fontSize: 22, color: FAINT }}>of €2,800 this month</span>
              </div>
              <div style={{ display: 'flex', height: 10, borderRadius: 5, backgroundColor: LINE, marginTop: 18 }}>
                <div style={{ ...tw('flex ease-out enter-scale-x-0/500/900'), width: '68%', height: 10, borderRadius: 5, backgroundColor: accent, transformOrigin: 'left' }} />
              </div>
              <span style={{ fontSize: 18, color: FAINT, marginTop: 14 }}>€896 left · on track</span>
            </div>
          </Benefit>
        ),
      },
      {
        // CTA, YouTube-style channel row + button
        duration: 2600,
        transition: 'fade',
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full')}>
            <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: PAD_X, top: 330, width: CONTENT_W }}>
              <div style={{ ...tw('flex items-center ease-spring enter-scale-in/100/600 enter-fade-in/100/250'), gap: 16 }}>
                <Logo size={64} accent={accent} k={k} />
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: 34, fontWeight: 700, color: INK, letterSpacing: -1 }}>{brand}</span>
                  <span style={{ fontSize: 20, color: FAINT }}>{url}</span>
                </div>
              </div>
              <span style={{ ...tw('ease-out enter-fade-in/300/400 enter-slide-up/300/450'), fontSize: 76, fontWeight: 700, color: INK, letterSpacing: -3.2, lineHeight: 1.0, marginTop: 48 }}>
                {closer}
              </span>
              <span style={{ ...tw('ease-out enter-fade-in/450/400'), fontSize: 28, color: DIM, marginTop: 20 }}>{offer}</span>
              <div
                style={{
                  ...tw('flex items-center justify-center ease-spring enter-scale-in/650/600 enter-fade-in/650/200'),
                  marginTop: 48,
                  height: 84,
                  borderRadius: 42,
                  backgroundColor: accent,
                  gap: 12,
                }}
              >
                <span style={{ fontSize: 30, fontWeight: 700, color: onAccent }}>{cta}</span>
                <svg width="22" height="22" viewBox="0 0 22 22">
                  <path d="M6 16 L16 6 M8 6 H16 V14" stroke={onAccent} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div style={{ ...tw('flex items-center justify-center ease-out enter-fade-in/850/400'), marginTop: 14, height: 84, borderRadius: 42, border: `1px solid ${mix(BG, INK, 0.2)}`, gap: 10 }}>
                <span style={{ fontSize: 28, fontWeight: 700, color: INK }}>Subscribe</span>
              </div>
            </div>
          </div>
        ),
      },
    ],
    {
      background: () => <div style={{ display: 'flex', width: '100%', height: '100%', backgroundColor: BG }} />,
      loop: true,
      transitionDuration: 400,
    }
  );
}
