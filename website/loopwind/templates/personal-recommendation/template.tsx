export const meta = {
  name: 'personal-recommendation',
  description: 'A personal recommendation ad: "Picked for you, {name}" rises in, the product they bought appears under "Because you bought", then it shrinks into a header as three recommendations rise in with names and prices above a Shop your picks button. Colours come from loopwind.json: background, foreground, primary, primary-foreground, card, card-foreground and muted-foreground',
  type: 'video',
  size: { width: 1080, height: 1350 },
  // 2200 + 2400 + 3600 - 2 x 500 (transition overlaps) = 7200ms
  video: { fps: 30, duration: 7.2 },
  props: {
    name: 'string?',
    brand: 'string?',
    bought: '{name: string, image: string}?',
    picks: { type: 'list', label: 'Picks', optional: true, min: 1, max: 3, item: { name: 'string', price: { type: 'number' }, image: 'string' } },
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

export default function PersonalRecommendation({
  scenes,
  image,
  fit,
  config,
  name = 'Lucas',
  brand = 'Northwind',
  bought = { name: 'Taffy Keyboard', image: 'keyboard.jpg' },
  picks = [
    { name: 'Bubble Track Mouse', price: 49, image: 'mouse.jpg' },
    { name: 'Cloud Wrist Rest', price: 29, image: 'wrist-rest.jpg' },
    { name: 'Lo-Fi Cube Speakers', price: 89, image: 'speakers.jpg' },
  ],
  cta = 'Shop your picks',
}) {
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const boughtSrc = image(bought.image);
  const shots = picks.map((p) => image(p.image));
  const list = picks.slice(0, 3);
  const CARD = 296;

  const Brand = ({ tw }) => (
    <span style={{ ...tw('absolute left-20 top-20 font-bold tracking-tight text-foreground'), fontSize: fs(brand, 920, 30, 18, 'font-bold tracking-tight') }}>{brand}</span>
  );

  return scenes(
    [
      {
        // 1. Picked for you, {name}
        duration: 2200,
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full relative')}>
            <div style={tw('flex absolute inset-0 enter-fade-in/0/600')}>
              <Brand tw={tw} />
            </div>
            <div style={{ ...tw('flex flex-col absolute left-20'), top: 440, width: 920 }}>
              <span style={{ ...tw('font-bold tracking-tight text-foreground enter-fade-in-up/100/800'), fontSize: 110, lineHeight: 1 }}>Picked for you,</span>
              <div style={{ ...tw('flex mt-3 enter-fade-in-up/300/800'), width: 920, height: 200 }}>
                <span style={fit(`${name}.`, { lines: 1, max: 190, min: 80, className: `font-bold tracking-tighter text-${hl} leading-none` })}>{name}.</span>
              </div>
            </div>
          </div>
        ),
      },
      {
        // 2. Because you bought…
        duration: 2400,
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full relative')}>
            <Brand tw={tw} />
            <span style={{ ...tw('absolute left-20 text-5xl text-muted-foreground enter-fade-in-up/0/700'), top: 230 }}>Because you bought</span>
            <div style={{ ...tw('flex absolute left-20 morph-[bought]'), top: 310, width: 920, height: 80 }}>
              <span style={fit(`${bought.name}`, { width: 920, lines: 1, max: 80, min: 44, className: 'font-bold tracking-tight text-foreground leading-none' })}>{bought.name}</span>
            </div>
            <div style={{ ...tw('flex absolute left-20 rounded-[48px] overflow-hidden bg-card morph-[boughtimg] ease-out enter-fade-in-up/150/900'), top: 440, width: 920, height: 760 }}>
              <img src={boughtSrc} style={{ width: 920, height: 760, objectFit: 'cover' }} />
            </div>
          </div>
        ),
      },
      {
        // 3. Three picks rise in
        duration: 3600,
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full relative')}>
            <Brand tw={tw} />
            <div style={{ ...tw('flex items-center absolute left-20'), top: 220, gap: 24 }}>
              <div style={{ ...tw('flex rounded-2xl overflow-hidden bg-card morph-[boughtimg]'), width: 96, height: 96 }}>
                <img src={boughtSrc} style={{ width: 96, height: 96, objectFit: 'cover' }} />
              </div>
              <div style={tw('flex flex-col')}>
                <span style={tw('text-2xl text-muted-foreground')}>Goes well with your</span>
                <div style={{ ...tw('flex morph-[bought]'), width: 700, height: 44 }}>
                  <span style={fit(bought.name, { width: 700, lines: 1, max: 40, min: 26, className: 'font-bold text-foreground leading-none' })}>{bought.name}</span>
                </div>
              </div>
            </div>

            <div style={{ ...tw('flex absolute left-20'), top: 400, gap: 16 }}>
              {list.map((p, i) => (
                <div key={i} style={{ ...tw(`flex flex-col ease-out enter-fade-in-up/${250 + i * 140}/900`), width: CARD }}>
                  <div style={{ ...tw('flex rounded-3xl overflow-hidden bg-card'), width: CARD, height: 400 }}>
                    <img src={shots[i]} style={{ width: CARD, height: 400, objectFit: 'cover' }} />
                  </div>
                  <span style={{ ...fit(p.name, { width: CARD, lines: 2, max: 34, min: 22, className: 'font-bold text-foreground leading-tight' }), marginTop: 22 }}>{p.name}</span>
                  <span style={tw('text-3xl text-muted-foreground mt-2')}>${p.price}</span>
                </div>
              ))}
            </div>

            <div style={{ ...tw(`flex items-center absolute left-20 gap-4 px-14 py-7 rounded-full bg-primary ease-spring enter-zoom-in/${350 + list.length * 140 + 300}/700`), top: 1080 }}>
              <span style={{ ...tw('font-bold text-primary-foreground'), fontSize: fs(cta, 760, 36, 20, 'font-bold') }}>{cta}</span>
              <svg width="36" height="36" viewBox="0 0 24 24">
                <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c['primary-foreground']} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        ),
      },
    ],
    { background: 'bg-background', transition: 'fade', transitionDuration: 500, loop: true }
  );
}
