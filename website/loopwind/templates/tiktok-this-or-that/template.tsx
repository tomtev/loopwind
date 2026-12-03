export const meta = {
  name: 'tiktok-this-or-that',
  description: 'A 9:16 two-way poll: two products slide in as a split screen with names and prices, a finger votes, a poll bar fills as percentages count up, then the losing half folds away and the winner fills the screen with its vote share, price and a button.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 8 },
  props: {
    handle: 'string?',
    question: 'string?',
    left: { type: 'object', optional: true, fields: { name: 'string', price: 'string', image: 'string' } },
    right: { type: 'object', optional: true, fields: { name: 'string', price: 'string', image: 'string' } },
    winner: 'number?',
    share: 'number?',
    resultLine: 'string?',
    cta: 'string?',
  },
};

const W = 1080;
const H = 1920;
// TikTok and Reels UI covers the top ~220px, the right ~160px and the bottom ~380px
const X = 64;
const SAFE_W = W - X - 160;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const backOut = (t) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);

export default function TiktokThisOrThat({
  tw,
  fit,
  image,
  pointer,
  config,
  frame,
  handle = '@audionook',
  question = 'which one?',
  left = { name: 'Lunar Over-Ears', price: '$139', image: 'headphones.jpg' },
  right = { name: 'Gumdrop Speakers', price: '$115', image: 'speakers.jpg' },
  // 0 = the top product wins, 1 = the bottom one
  winner = 1,
  // the winner's share of the votes, in %
  share = 64,
  resultLine = '{share}% voted for',
  cta = 'Get the winner',
}) {
  const c = config.colors;
  const ms = (frame / 30) * 1000;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const items = [left, right];
  const shots = items.map((p) => image(p.image));
  const win = winner === 0 ? 0 : 1;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const winShare = Math.max(1, Math.min(99, Math.round(share)));
  const shares = win === 1 ? [100 - winShare, winShare] : [winShare, 100 - winShare];

  // Beats
  const slide = easeOut(clamp(ms / 550));
  const pollT = easeInOut(clamp((ms - 2900) / 1100));
  const fold = easeInOut(clamp((ms - 4400) / 700));
  const fadeOut = 1 - clamp((ms - 7550) / 420);

  // Each half: the loser shrinks to nothing, the winner grows to the full frame
  const half = H / 2;
  const hTop = win === 0 ? half + fold * half : half * (1 - fold);
  const hBottom = H - hTop;
  const halves = [
    { top: -(1 - slide) * half, height: hTop },
    { top: hTop + (1 - slide) * half, height: hBottom },
  ];

  // Label sizes are worked out once, up front, for both products (one size for both reads as a pair)
  const nameSize = Math.min(...items.map((p) => fs(p.name, SAFE_W - 240, 56, 30, 'font-bold tracking-tight')));
  const priceSize = Math.min(...items.map((p) => fs(p.price, 200, 48, 26, 'font-bold')));
  const questionSize = fs(question, SAFE_W - 64, 84, 40, 'font-bold tracking-tight');
  const Label = ({ p, top, at, dim }) => {
    const t = clamp((ms - at) / 300);
    return (
      <div style={{ ...tw('flex items-baseline gap-4 absolute px-6 py-2 rounded-xl bg-background'), left: X, top, opacity: t * (1 - dim * 0.6), transform: `scale(${0.7 + 0.3 * backOut(t)})`, transformOrigin: '0px 50%' }}>
        <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: nameSize }}>{p.name}</span>
        <span style={{ ...tw('font-bold text-muted-foreground'), fontSize: priceSize }}>{p.price}</span>
      </div>
    );
  };

  // The loser dims once the poll is in
  const dim = (i) => (i === win ? 0 : clamp((ms - 3700) / 400));
  const result = resultLine.replace('{share}', String(winShare));
  const winT = clamp((ms - 5000) / 400);

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-secondary')}>
      <div style={{ ...tw('flex absolute inset-0'), opacity: fadeOut }}>
        {halves.map((hv, i) => (
          <div key={i} style={{ ...tw('flex absolute overflow-hidden bg-secondary'), left: 0, top: hv.top, width: W, height: Math.max(0, hv.height) }}>
            {/* The photo covers its half: 4:5 at full width, taller (cropping the sides) once the half grows past it */}
            <img src={shots[i]} style={{ position: 'absolute', left: (W - Math.max(1350, hv.height) * 0.8) / 2, top: Math.max(0, hv.height) / 2 - Math.max(1350, hv.height) / 2, width: Math.max(1350, hv.height) * 0.8, height: Math.max(1350, hv.height), objectFit: 'cover', transform: `scale(${1.02 + 0.04 * clamp(ms / 8000)})` }} />
            <div style={{ ...tw('flex absolute inset-0 bg-foreground'), opacity: dim(i) * 0.35 }} />
          </div>
        ))}

        {/* Names and prices on each half, until the fold */}
        {fold < 0.05 && (
          <div style={tw('flex absolute inset-0')}>
            <Label p={items[0]} top={half - 260} at={600} dim={dim(0)} />
            <Label p={items[1]} top={half + 150} at={750} dim={dim(1)} />
          </div>
        )}

        {/* The question, then the poll bar, across the seam */}
        {fold < 0.05 && (
          <div style={{ ...tw('flex absolute items-center justify-center'), left: X, top: half - 70, width: W - 2 * X, height: 140 }}>
            {pollT <= 0 ? (
              <div style={{ ...tw('flex px-8 py-3 rounded-2xl bg-foreground'), opacity: clamp((ms - 300) / 200), transform: `scale(${0.6 + 0.4 * backOut(clamp((ms - 300) / 380))})` }}>
                <span style={{ ...tw('font-bold tracking-tight text-background'), fontSize: questionSize, lineHeight: 1.1 }}>{question}</span>
              </div>
            ) : (
              <div style={{ ...tw('flex w-full rounded-full overflow-hidden'), height: 110, boxShadow: '0 16px 40px rgba(0,0,0,0.2)' }}>
                {[0, 1].map((i) => {
                  const pct = 50 + (shares[i] - 50) * pollT;
                  const won = i === win;
                  return (
                    <div key={i} style={{ ...tw(`flex items-center ${i === 0 ? 'justify-start pl-10' : 'justify-end pr-10'} ${won ? `bg-${hl}` : 'bg-background'}`), width: `${pct}%`, height: 110 }}>
                      <span style={{ ...tw(`font-bold ${won ? `text-${hlFg}` : 'text-foreground'}`), fontSize: 52 }}>{Math.round(pct)}%</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* The winner, full screen */}
        {winT > 0 && (
          <div style={{ ...tw('flex flex-col absolute items-start'), left: X, top: 1150, width: SAFE_W }}>
            <div style={{ ...tw('flex px-6 py-2 rounded-xl bg-foreground'), opacity: winT, transform: `scale(${0.7 + 0.3 * backOut(winT)})`, transformOrigin: '0px 50%' }}>
              <span style={{ ...tw('font-bold tracking-tight text-background'), fontSize: fs(result, SAFE_W - 48, 52, 28, 'font-bold tracking-tight'), lineHeight: 1.15 }}>{result}</span>
            </div>
            <div style={{ ...tw('flex items-baseline gap-4 mt-3 px-6 py-2 rounded-xl bg-background'), opacity: clamp((ms - 5200) / 300) }}>
              <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: fs(items[win].name, SAFE_W - 240, 64, 32, 'font-bold tracking-tight') }}>{items[win].name}</span>
              <span style={{ ...tw('font-bold text-muted-foreground'), fontSize: fs(items[win].price, 200, 56, 30, 'font-bold') }}>{items[win].price}</span>
            </div>
            <div style={{ ...tw('flex items-center gap-6 mt-8'), opacity: clamp((ms - 5500) / 300), transform: `translateY(${(1 - easeOut(clamp((ms - 5500) / 400))) * 40}px)` }}>
              <div style={tw(`flex items-center gap-3 px-10 py-5 rounded-full bg-${hl}`)}>
                <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: fs(cta, 460, 42, 24, 'font-bold') }}>{cta}</span>
                <svg width="36" height="36" viewBox="0 0 24 24">
                  <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <span style={{ ...tw('font-bold text-foreground'), fontSize: fs(handle, 320, 34, 20, 'font-bold') }}>{handle}</span>
            </div>
          </div>
        )}

        {/* A vote: a finger taps the winner's half */}
        {pointer(
          [
            { x: 1000, y: 2000 },
            { x: 560, y: win === 1 ? half + 460 : half - 460, at: 2100, click: true },
            { x: 1040, y: 2060, at: 2900 },
          ],
          { type: 'touch', size: 120 }
        )}
      </div>
    </div>
  );
}
