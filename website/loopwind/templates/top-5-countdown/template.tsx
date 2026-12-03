export const meta = {
  name: 'top-5-countdown',
  description: 'A 9:16 TikTok and Reels countdown: a Top 5 hook, then #5 to #2 push up one by one as full-bleed product shots that slowly zoom in, each with its rank in a brand-colour box and a caption card with the name, reason and price, before #1 lands with Our pick and a Shop the list button. Colours come from loopwind.json: background, foreground, primary, primary-foreground, muted-foreground and card',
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
    pick: 'string?',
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
// Product photos are 4:5: each fills the width (1080x1350) and its own top and bottom edge rows are
// stretched over the bands above and below, so the studio backdrop runs full-bleed with no crop
const BAND = 110; // the photo sits high, so the caption card below covers only backdrop
const STRETCH = 13500;
const LOW = 1920 - BAND - 1350 + 2; // the band below the photo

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
  pick = 'Our pick',
}) {
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const list = items.slice(0, 5);
  const shots = list.map((p) => image(p.image));
  const n = list.length;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';

  // Full-bleed photo with a slow push-in; the whole composite scales so no seam shows
  const Photo = ({ tw, src, progress = 0 }) => (
    <div style={tw('flex absolute inset-0 overflow-hidden')}>
      <div style={{ ...tw('flex absolute inset-0'), transform: `scale(${1 + 0.08 * progress})`, transformOrigin: `540px ${BAND + 675}px` }}>
        <div style={{ ...tw('flex absolute overflow-hidden'), left: 0, top: 0, width: 1080, height: BAND }}>
          <img src={src} style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: STRETCH, objectFit: 'fill' }} />
        </div>
        <div style={{ ...tw('flex absolute overflow-hidden'), left: 0, top: BAND + 1350 - 2, width: 1080, height: LOW }}>
          <img src={src} style={{ position: 'absolute', left: 0, top: LOW - STRETCH, width: 1080, height: STRETCH, objectFit: 'fill' }} />
        </div>
        <div style={{ ...tw('flex absolute'), left: 0, top: BAND, width: 1080, height: 1350 }}>
          <img src={src} style={{ width: 1080, height: 1350, objectFit: 'cover' }} />
        </div>
      </div>
    </div>
  );

  // Rank number in a solid brand-colour box, top left (clear of the top bar)
  const RankBox = ({ tw, rank, label = '', delay = 60 }) => (
    <div style={{ ...tw(`flex items-center gap-5 absolute px-8 py-2 rounded-3xl bg-${hl} ease-spring enter-zoom-in/${delay}/600`), left: X, top: 240 }}>
      <span style={{ ...tw(`font-bold tracking-tighter text-${hlFg}`), fontSize: 150, lineHeight: 1.05 }}>#{rank}</span>
      {label ? <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: fs(label, 360, 48, 26, 'font-bold') }}>{label}</span> : null}
    </div>
  );

  // Name, price and reason in a solid caption card above the bottom UI
  const Card = ({ tw, p, top = 1310, delay = 180 }) => (
    <div style={{ ...tw(`flex flex-col absolute px-9 py-7 rounded-[36px] bg-background ease-out enter-fade-in-up/${delay}/600`), left: X, top, width: SAFE_W, boxShadow: '0 24px 60px rgba(0,0,0,0.18)' }}>
      <div style={tw('flex items-end justify-between gap-6')}>
        <span style={fit(p.name, { width: SAFE_W - 72 - 190, lines: 1, max: 58, min: 32, className: 'font-bold tracking-tight text-foreground leading-none' })}>{p.name}</span>
        <span style={{ ...tw('font-bold text-foreground'), fontSize: 48, lineHeight: 1, flexShrink: 0 }}>{money(p.price)}</span>
      </div>
      <div style={{ ...tw('flex mt-3'), width: SAFE_W - 72 }}>
        <span style={fit(p.reason, { width: SAFE_W - 72, lines: 2, max: 34, min: 24, className: 'text-muted-foreground leading-snug' })}>{p.reason}</span>
      </div>
    </div>
  );

  // #n down to #2: full-bleed product, rank box and caption card
  const Rank = (rank) => {
    const p = list[rank - 1];
    const src = shots[rank - 1];
    return {
      duration: STEP,
      transition: 'push-up',
      render: ({ tw, progress }) => (
        <div style={tw('flex w-full h-full relative')}>
          <Photo tw={tw} src={src} progress={progress} />
          <RankBox tw={tw} rank={rank} />
          <Card tw={tw} p={p} />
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
        // #1: the same full-bleed shot with "Our pick" beside the rank, and the CTA
        duration: TOP,
        transition: 'push-up',
        render: ({ tw, progress }) => (
          <div style={tw('flex w-full h-full relative')}>
            <Photo tw={tw} src={shots[0]} progress={progress} />
            <RankBox tw={tw} rank={1} label={pick} delay={0} />
            <Card tw={tw} p={top} top={1190} delay={300} />
            <div style={{ ...tw(`flex items-center gap-3 absolute px-10 py-5 rounded-full bg-${hl} ease-spring enter-zoom-in/750/600`), left: X, top: 1430 }}>
              <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: fs(cta, 700, 36, 22, 'font-bold') }}>{cta}</span>
              <svg width="36" height="36" viewBox="0 0 24 24">
                <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        ),
      },
    ],
    { background: 'bg-background', transitionDuration: T, loop: true }
  );
}
