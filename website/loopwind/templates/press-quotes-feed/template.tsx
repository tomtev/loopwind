export const meta = {
  name: 'press-quotes-feed',
  description: 'A 4:5 "As seen in" ad: outlet wordmarks deal in big, then shrink into a strip that lights up each outlet in turn while its quote is set word by word under the product, ending on the product, price, Shop now and the press strip. Colours come from loopwind.json: background, foreground, muted-foreground, card and primary',
  type: 'video',
  size: { width: 1080, height: 1350 },
  // 2200 + 3 x 2600 + 3000 - 4 x 500 (transition overlaps) = 11000ms
  video: { fps: 30, duration: 11 },
  props: {
    brand: 'string?',
    intro: 'string?',
    quotes: { type: 'list', label: 'Press quotes', optional: true, min: 1, max: 4, item: { outlet: 'string', quote: 'string' } },
    product: '{name: string, price: number, image: string}?',
    cta: 'string?',
  },
};

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));

// Each outlet gets its own typographic wordmark (plain text, no real logos)
const MARKS = [
  { transform: (s) => s.toUpperCase(), weight: 800, spacing: -0.04 },
  { transform: (s) => s.toUpperCase(), weight: 400, spacing: 0.22 },
  { transform: (s) => s, weight: 700, spacing: -0.03 },
  { transform: (s) => s.toLowerCase(), weight: 300, spacing: 0.02 },
];

export default function PressQuotesFeed({
  scenes,
  image,
  fit,
  config,
  brand = 'Cloud Desk',
  intro = 'As seen in',
  quotes = [
    { outlet: 'Gadgetly', quote: 'The most comfortable wrist rest we have tested this year.' },
    { outlet: 'Desk Review', quote: 'Soft as a pillow, firm where it counts. An instant upgrade.' },
    { outlet: 'Modern Office', quote: 'Finally, desk gear that looks as good as it feels.' },
    { outlet: 'Setup Weekly', quote: 'A small purchase that changed every workday.' },
  ],
  product = { name: 'Cloud Wrist Rest Set', price: 39, image: 'wrist-rest.jpg' },
  cta = 'Shop now',
}) {
  const photo = image(product.image || 'wrist-rest.jpg');
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const outlets = quotes.slice(0, 4);

  const Mark = ({ tw, i, size, className = '' }) => {
    const m = MARKS[i % MARKS.length];
    return (
      <span style={{ ...tw(`flex ${className}`), fontSize: size, fontWeight: m.weight, letterSpacing: `${m.spacing}em`, lineHeight: 1.1, whiteSpace: 'nowrap' }}>
        {m.transform(outlets[i].outlet)}
      </span>
    );
  };

  // The press strip: every outlet small, the active one in full colour
  const Strip = ({ tw, active = -1, top }) => (
    <div style={{ ...tw('flex items-center justify-center absolute left-0'), top, width: 1080, gap: 44 }}>
      {outlets.map((_, i) => (
        <div key={i} style={tw(`flex morph-[outlet${i}]`)}>
          <Mark tw={tw} i={i} size={30} className={active === -1 || active === i ? 'text-foreground' : 'text-muted-foreground/50'} />
        </div>
      ))}
    </div>
  );

  const Brand = ({ tw }) => (
    <div style={tw('flex items-center gap-3')}>
      <div style={tw(`flex w-9 h-9 rounded-full bg-${hl} items-center justify-center`)}>
        <div style={tw(`flex w-3 h-3 rounded-full bg-${hlFg}`)} />
      </div>
      <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: fs(brand, 700, 30, 18, 'font-bold tracking-tight') }}>{brand}</span>
    </div>
  );

  const quoteScenes = [0, 1, 2].map((k) => {
    const qi = k % outlets.length;
    const q = outlets[qi];
    return {
      duration: 2600,
      render: ({ tw, split }) => (
        <div style={tw('flex w-full h-full relative')}>
          <div style={tw('flex absolute top-16 left-0 w-full justify-center')}>
            <Brand tw={tw} />
          </div>
          <Strip tw={tw} active={qi} top={170} />
          <div
            style={{
              ...tw(`flex absolute rounded-3xl overflow-hidden bg-card morph-[product] ${k === 0 ? 'ease-out enter-fade-in-up/0/800' : ''}`),
              left: 290,
              top: 270,
              width: 500,
              height: 500,
              boxShadow: '0 30px 60px rgba(0,0,0,0.12)',
            }}
          >
            <img src={photo} style={{ width: 500, height: 500, objectFit: 'cover' }} />
          </div>
          <div style={tw('flex flex-col items-center absolute left-0 top-[830px] w-full')}>
            <svg width="56" height="44" viewBox="0 0 56 44" style={tw('ease-out enter-fade-in/0/500')}>
              <path d="M0 44 V26 C0 10 8 2 22 0 L24 7 C15 10 12 15 12 22 H22 V44 Z M32 44 V26 C32 10 40 2 54 0 L56 7 C47 10 44 15 44 22 H54 V44 Z" fill={c[hl]} />
            </svg>
            <div style={{ ...tw('flex mt-8'), width: 900, ...fit(q.quote, { lines: 3, max: 64, min: 34, width: 900, className: 'font-bold tracking-tight leading-tight' }) }}>
              <div style={tw('flex w-full text-foreground')}>
                {split(q.quote, { by: 'words', preset: 'fade-up', start: 150, stagger: 45, align: 'center' })}
              </div>
            </div>
            <span style={tw(`text-2xl font-bold text-${hl} mt-8 ease-out enter-fade-in/700/500`)}>— {q.outlet}</span>
          </div>
        </div>
      ),
    };
  });

  return scenes(
    [
      {
        // 1. The outlets deal in big
        duration: 2200,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center relative')}>
            <div style={tw('flex absolute top-16 ease-out enter-fade-in/0/600')}>
              <Brand tw={tw} />
            </div>
            <span style={{ ...tw('font-bold text-muted-foreground mt-[400px] ease-out enter-fade-in-up/100/700'), fontSize: fs(intro, 900, 36, 22, 'font-bold') }}>{intro}</span>
            <div style={tw('flex flex-col items-center mt-14 gap-12')}>
              {outlets.map((_, i) => (
                <div key={i} style={tw(`flex morph-[outlet${i}] ease-out enter-fade-in-up/${250 + i * 120}/800`)}>
                  <Mark tw={tw} i={i} size={72} className="text-foreground" />
                </div>
              ))}
            </div>
          </div>
        ),
      },
      ...quoteScenes,
      {
        // 5. End card
        duration: 3000,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center relative')}>
            <div style={tw('flex absolute top-16')}>
              <Brand tw={tw} />
            </div>
            <div
              style={{
                ...tw('flex absolute rounded-3xl overflow-hidden bg-card morph-[product]'),
                left: 315,
                top: 190,
                width: 450,
                height: 450,
                boxShadow: '0 30px 60px rgba(0,0,0,0.12)',
              }}
            >
              <img src={photo} style={{ width: 450, height: 450, objectFit: 'cover' }} />
            </div>
            <div style={{ ...tw('flex justify-center absolute top-[700px] ease-out enter-fade-in-up/150/700'), width: 940 }}>
              <span style={fit(product.name, { width: 940, lines: 1, max: 68, min: 36, className: 'font-bold tracking-tight text-foreground' })}>{product.name}</span>
            </div>
            <div style={tw('flex items-center gap-8 absolute top-[820px] ease-out enter-fade-in-up/300/700')}>
              <span style={tw('text-6xl font-bold text-foreground')}>{money(product.price)}</span>
              <div style={tw(`flex items-center gap-3 px-10 py-5 rounded-full bg-${hl}`)}>
                <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: fs(cta, 380, 30, 18, 'font-bold') }}>{cta}</span>
                <svg width="30" height="30" viewBox="0 0 24 24">
                  <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </div>
            <span style={{ ...tw('flex absolute top-[1036px] text-muted-foreground ease-out enter-fade-in/500/600'), fontSize: fs(intro, 900, 24, 16, '') }}>{intro}</span>
            <Strip tw={tw} top={1100} />
          </div>
        ),
      },
    ],
    { background: 'bg-background', transition: 'fade', transitionDuration: 500, loop: true }
  );
}
