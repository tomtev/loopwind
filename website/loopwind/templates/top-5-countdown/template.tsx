export const meta = {
  name: 'top-5-countdown',
  description: 'A 9:16 TikTok and Reels countdown: a Top 5 hook, then #5 to #2 slide up one by one, each with a huge rank number, the product, a one-line reason and the price, before #1 lands with a bigger spring reveal, an Our pick badge and a Shop the list button. Colours come from loopwind.json: background, foreground, primary, primary-foreground, muted-foreground and card',
  type: 'video',
  size: { width: 1080, height: 1920 },
  // 1500 + 4 x 1250 + 2600 - 5 x 300 (transitions) = 7600ms
  video: { fps: 30, duration: 7.6 },
  props: {
    brand: 'string?',
    title: 'string?',
    topic: 'string?',
    items: { type: 'list', label: 'Ranked products (#1 first)', optional: true, min: 3, max: 5, item: { name: 'string', reason: 'string', price: { type: 'number' }, image: 'string' } },
    cta: 'string?',
  },
};

const HOOK = 1500;
const STEP = 1250;
const TOP = 2600;
const T = 300;
// TikTok UI covers the top ~220px, bottom ~400px and right ~150px
const X = 64;
const SAFE_W = 1080 - X - 150;
const W = 1080 - 2 * X;
// Product photos are 4:5: cards keep that shape so nothing is cropped
const CW = 600;
const CH = 750;

const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export default function Top5Countdown({
  scenes,
  image,
  fit,
  config,
  brand = 'Northwind',
  title = 'Top 5',
  topic = 'desk upgrades under $200',
  items = [
    { name: 'Halo Monitor', reason: 'A floating screen that makes every desk look bigger', price: 189, image: 'monitor.jpg' },
    { name: 'Candy CRT Display', reason: 'Retro look, crisp modern panel', price: 149, image: 'crt-display.jpg' },
    { name: 'Lilac Pen Tablet', reason: 'Sketch straight into any app', price: 79, image: 'pen-tablet.jpg' },
    { name: 'Orbit Macro Pad', reason: 'Nine keys for your most-used shortcuts', price: 59, image: 'macro-pad.jpg' },
    { name: 'Soda Pop Headset Stand', reason: 'Gets the cable mess off your desk', price: 29, image: 'headset-stand.jpg' },
  ],
  cta = 'Shop the list',
}) {
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const list = items.slice(0, 5);
  const shots = list.map((p) => image(p.image));
  const n = list.length;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';

  // #n down to #2: rank number, product card, name, reason and price
  const Rank = (rank) => {
    const p = list[rank - 1];
    const src = shots[rank - 1];
    return {
      duration: STEP,
      transition: 'push-up',
      render: ({ tw }) => (
        <div style={tw('flex w-full h-full relative')}>
          <div style={{ ...tw('flex items-baseline absolute'), left: X - 8, top: 210 }}>
            <span style={{ ...tw(`font-bold tracking-tighter text-${hl} ease-spring enter-zoom-in/60/600`), fontSize: 260, lineHeight: 1 }}>#{rank}</span>
          </div>
          <div style={{ ...tw('flex absolute rounded-[44px] overflow-hidden bg-card ease-out enter-fade-in-up/80/700'), left: 1080 - X - CW, top: 500, width: CW, height: CH }}>
            <img src={src} style={{ width: CW, height: CH, objectFit: 'cover' }} />
          </div>
          <div style={{ ...tw('flex flex-col absolute'), left: X, top: 1290, width: SAFE_W }}>
            <div style={{ ...tw('flex items-end justify-between ease-out enter-fade-in-up/180/600'), width: SAFE_W }}>
              <div style={{ display: 'flex', width: SAFE_W - 200, height: 72 }}>
                <span style={fit(p.name, { lines: 1, max: 64, min: 36, className: 'font-bold tracking-tight text-foreground leading-none' })}>{p.name}</span>
              </div>
              <span style={tw('text-5xl font-bold text-foreground')}>{money(p.price)}</span>
            </div>
            <div style={{ ...tw('flex mt-3 ease-out enter-fade-in/320/500'), width: SAFE_W, height: 90 }}>
              <span style={fit(p.reason, { lines: 2, max: 36, min: 26, className: 'text-muted-foreground leading-snug' })}>{p.reason}</span>
            </div>
          </div>
        </div>
      ),
    };
  };

  const ranks = [];
  for (let r = n; r >= 2; r--) ranks.push(Rank(r));
  const top = list[0];

  return scenes(
    [
      {
        // Hook: Top 5 + the topic
        duration: HOOK,
        transition: 'fade',
        render: ({ tw, split }) => (
          <div style={tw('flex flex-col w-full h-full relative')}>
            <span style={{ ...tw('absolute font-bold text-foreground ease-out enter-fade-in/0/500'), left: X, top: 250, fontSize: fs(brand, SAFE_W, 36, 20, 'font-bold') }}>{brand}</span>
            <div style={{ ...tw('flex absolute'), left: X - 8, top: 560 }}>
              <div style={{ ...tw(`flex font-bold tracking-tighter text-${hl}`), fontSize: fs(title, SAFE_W, 280, 110, 'font-bold tracking-tighter'), lineHeight: 1 }}>
                {split(title, { by: 'chars', preset: 'rise', stagger: 45 })}
              </div>
            </div>
            <div style={{ ...tw('flex absolute ease-out enter-fade-in-up/350/700'), left: X, top: 880, width: SAFE_W, height: 230 }}>
              <span style={fit(topic, { lines: 2, max: 104, min: 56, className: 'font-bold tracking-tight text-foreground leading-none' })}>{topic}</span>
            </div>
          </div>
        ),
      },
      ...ranks,
      {
        // #1: a bigger reveal with the one badge and the CTA
        duration: TOP,
        transition: 'push-up',
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full relative')}>
            <div style={{ ...tw('flex items-center absolute'), left: X - 8, top: 200 }}>
              <span style={{ ...tw(`font-bold tracking-tighter text-${hl} ease-spring enter-zoom-in/0/700`), fontSize: 300, lineHeight: 1 }}>#1</span>
            </div>
            <div style={{ ...tw(`flex absolute px-8 py-4 rounded-full bg-${hl} ease-spring enter-zoom-in/450/600`), left: X, top: 520, transform: 'rotate(-4deg)' }}>
              <span style={tw(`text-4xl font-bold text-${hlFg}`)}>Our pick</span>
            </div>
            <div style={{ ...tw('flex absolute rounded-[44px] overflow-hidden bg-card ease-spring enter-scale-in/150/800'), left: 1080 - X - CW, top: 480, width: CW, height: CH }}>
              <img src={shots[0]} style={{ width: CW, height: CH, objectFit: 'cover' }} />
            </div>
            <div style={{ ...tw('flex flex-col absolute'), left: X, top: 1270, width: SAFE_W }}>
              <div style={{ ...tw('flex items-end justify-between ease-out enter-fade-in-up/400/600'), width: SAFE_W }}>
                <div style={{ display: 'flex', width: SAFE_W - 200, height: 72 }}>
                  <span style={fit(top.name, { lines: 1, max: 64, min: 36, className: 'font-bold tracking-tight text-foreground leading-none' })}>{top.name}</span>
                </div>
                <span style={tw('text-5xl font-bold text-foreground')}>{money(top.price)}</span>
              </div>
              <div style={{ ...tw(`flex self-start items-center gap-3 mt-5 px-10 py-5 rounded-full bg-foreground ease-spring enter-zoom-in/750/600`) }}>
                <span style={{ ...tw('font-bold text-background'), fontSize: fs(cta, 700, 36, 22, 'font-bold') }}>{cta}</span>
                <svg width="36" height="36" viewBox="0 0 24 24">
                  <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c.background} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </div>
          </div>
        ),
      },
    ],
    { background: 'bg-background', transitionDuration: T, loop: true }
  );
}
