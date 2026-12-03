export const meta = {
  name: 'tiktok-stitch-myth-busting',
  description: 'A 9:16 myth-busting clip: over a slow push-in on the product, three myths show up as cards that get crossed out and flip to reveal the fact, with a running score, ending on a wrap-up line with the product, price and a button.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  // hook 1400 + 3 myths x 2000 + end 2400
  video: { fps: 30, duration: 9.8 },
  props: {
    hook: 'string?',
    photo: 'string?',
    myths: { type: 'list', label: 'Myths', optional: true, min: 3, max: 3, item: { myth: 'string', fact: 'string' } },
    mythLabel: 'string?',
    factLabel: 'string?',
    done: 'string?',
    product: 'string?',
    price: 'string?',
    cta: 'string?',
  },
};

const W = 1080;
// TikTok and Reels UI covers the top ~220px, the right ~160px and the bottom ~380px
const X = 64;
const SAFE_W = W - X - 160;
const HOOK = 1400;
const MYTH = 2000;
const END_AT = HOOK + 3 * MYTH;
const CARD_W = W - 2 * X;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeIn = (t) => t * t * t;
const backOut = (t) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);

export default function TiktokStitchMythBusting({
  tw,
  fit,
  image,
  config,
  frame,
  hook = 'trackpad myths, debunked',
  photo = 'trackpad.jpg',
  myths = [
    { myth: 'trackpads are useless for games', fact: '1000 Hz polling. see for yourself.' },
    { myth: 'gestures are just for show', fact: 'jump between apps in 0.2s' },
    { myth: 'the battery won’t last a day', fact: '3 weeks on one charge' },
  ],
  mythLabel = 'Myth',
  factLabel = 'Fact',
  done = 'all debunked',
  product = 'Swift Trackpad',
  price = '$75',
  cta = 'Get Swift',
}) {
  const c = config.colors;
  const ms = (frame / 30) * 1000;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const src = image(photo);
  const list = myths.slice(0, 3);
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  // The fact side: the brand colour, else the page colour (so it never matches the dark myth side)
  const factIsBrand = Math.abs(brightness(c.primary) - brightness(c.foreground)) > 0.25;
  const factBg = factIsBrand ? 'primary' : 'background';
  const factFg = factIsBrand ? 'primary-foreground' : 'foreground';
  // The strike-through on the myth card: the brand colour when it shows on the card, else the page colour
  const strikeColor = Math.abs(brightness(c.primary) - brightness(c.foreground)) > 0.25 ? c.primary : c.background;

  // Sizes worked out once (both sides of every card share one size, so the flip doesn't jump)
  const cardSize = Math.min(...list.flatMap((m) => [fs(m.myth, CARD_W - 96, 72, 36, 'font-bold tracking-tight', 2), fs(m.fact, CARD_W - 96, 72, 36, 'font-bold tracking-tight', 2)]));
  // How many lines each myth takes at that size, so the strike-through crosses the text itself
  const mythLines = list.map((m) => (fs(m.myth, CARD_W - 96, cardSize, 8, 'font-bold tracking-tight') >= cardSize ? 1 : 2));
  const labelSize = Math.min(fs(mythLabel, 300, 40, 24, 'font-bold'), fs(factLabel, 300, 40, 24, 'font-bold'));
  const hookSize = fs(hook, SAFE_W - 56, 84, 40, 'font-bold tracking-tight', 2);
  const doneText = `${done} ${list.length}/${list.length}`;
  const doneSize = fs(doneText, SAFE_W - 56, 120, 48, 'font-bold tracking-tighter');

  const fadeOut = clamp(ms / 200) * (1 - clamp((ms - 9400) / 380));
  const endT = clamp((ms - END_AT) / 380);

  // Slow push in, with a little punch on each flip
  const punch = list.reduce((acc, _, i) => {
    const d = ms - (HOOK + i * MYTH + 1050);
    return acc + (d > 0 && d < 300 ? Math.sin((d / 300) * Math.PI) * 0.03 : 0);
  }, 0);
  const zoom = 1.02 + 0.1 * clamp(ms / 9800) + punch;

  // Busted count so far
  const busted = list.filter((_, i) => ms >= HOOK + i * MYTH + 1050).length;

  const Card = ({ m, i }) => {
    const d = ms - (HOOK + i * MYTH);
    if (d < 0 || d > MYTH) return null;
    const enter = clamp(d / 320);
    const strike = clamp((d - 550) / 300);
    // flip: scaleX 1 -> 0 (myth side), 0 -> 1 (fact side)
    const flip = clamp((d - 900) / 300);
    const front = flip < 0.5;
    const sx = front ? 1 - easeIn(flip * 2) : easeOut((flip - 0.5) * 2);
    const leave = clamp((d - MYTH + 260) / 260);
    return (
      <div
        style={{
          ...tw(`flex flex-col absolute px-12 py-10 rounded-[40px] ${front ? 'bg-foreground' : `bg-${factBg}`}`),
          left: X,
          top: 1000,
          width: CARD_W,
          opacity: enter * (1 - leave),
          transform: `translateY(${(1 - easeOut(enter)) * 120 - easeIn(leave) * 80}px) scaleX(${Math.max(0.001, sx)}) rotate(${(1 - easeOut(enter)) * -4}deg)`,
          boxShadow: '0 30px 70px rgba(0,0,0,0.25)',
        }}
      >
        <span style={{ ...tw(`font-bold ${front ? 'text-background' : `text-${factFg}`}`), fontSize: labelSize, opacity: 0.7 }}>{front ? mythLabel : factLabel}</span>
        <div style={tw('flex relative mt-3')}>
          <span style={{ ...tw(`font-bold tracking-tight ${front ? 'text-background' : `text-${factFg}`}`), fontSize: cardSize, lineHeight: 1.15, width: CARD_W - 96 }}>{front ? m.myth : m.fact}</span>
          {front && strike > 0 && (
            <svg width={CARD_W - 56} height={mythLines[i] * cardSize * 1.15} style={{ position: 'absolute', left: -20, top: 0 }}>
              <path
                d={`M 8 ${mythLines[i] * cardSize * 1.15 * (mythLines[i] > 1 ? 0.78 : 0.58)} L ${CARD_W - 72} ${mythLines[i] * cardSize * 1.15 * (mythLines[i] > 1 ? 0.22 : 0.38)}`}
                stroke={strikeColor}
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={CARD_W}
                strokeDashoffset={CARD_W * (1 - easeOut(strike))}
              />
            </svg>
          )}
        </div>
      </div>
    );
  };

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-secondary')}>
      <div style={{ ...tw('flex absolute inset-0'), opacity: fadeOut }}>
        {/* The product, full screen; the photo covers the frame so zooming never shows an edge */}
        <img src={src} style={{ position: 'absolute', left: (W - 1536) / 2, top: 0, width: 1536, height: 1920, objectFit: 'cover', transform: `scale(${zoom})` }} />

        {/* Hook */}
        <div style={{ ...tw('flex absolute justify-center'), left: X, top: 300, width: W - 2 * X, opacity: clamp((ms - 150) / 200) * (1 - endT), transform: `scale(${ms < 600 ? 0.6 + 0.4 * backOut(clamp((ms - 150) / 380)) : 1})` }}>
          <div style={{ ...tw('flex px-8 py-3 rounded-2xl bg-background'), maxWidth: SAFE_W }}>
            <span style={{ ...tw('font-bold tracking-tight text-foreground text-center'), fontSize: hookSize, lineHeight: 1.15 }}>{hook}</span>
          </div>
        </div>

        {/* Score */}
        {ms > HOOK && endT < 1 && (
          <div style={{ ...tw('flex absolute px-6 py-2 rounded-xl bg-background'), left: X, top: 900, opacity: clamp((ms - HOOK) / 250) * (1 - endT) }}>
            <span style={{ ...tw('font-bold text-foreground'), fontSize: 40 }}>
              {busted}/{list.length}
            </span>
          </div>
        )}

        {list.map((m, i) => (
          <Card key={i} m={m} i={i} />
        ))}

        {/* End */}
        {endT > 0 && (
          <div style={{ ...tw('flex flex-col absolute items-start'), left: X, top: 1040, width: SAFE_W }}>
            <div style={{ ...tw(`flex px-7 py-3 rounded-2xl bg-${hl}`), opacity: endT, transform: `scale(${0.6 + 0.4 * backOut(endT)})`, transformOrigin: '0px 50%' }}>
              <span style={{ ...tw(`font-bold tracking-tighter text-${hlFg}`), fontSize: doneSize, lineHeight: 1.05 }}>
                {doneText}
              </span>
            </div>
            <div style={{ ...tw('flex items-baseline gap-4 mt-5 px-6 py-2 rounded-xl bg-background'), opacity: clamp((ms - END_AT - 300) / 300) }}>
              <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: fs(product, SAFE_W - 200, 56, 30, 'font-bold tracking-tight') }}>{product}</span>
              <span style={{ ...tw('font-bold text-muted-foreground'), fontSize: fs(price, 180, 48, 28, 'font-bold') }}>{price}</span>
            </div>
            <div style={{ ...tw('flex items-center gap-3 mt-5 px-10 py-4 rounded-full bg-foreground'), opacity: clamp((ms - END_AT - 550) / 300), transform: `translateY(${(1 - easeOut(clamp((ms - END_AT - 550) / 400))) * 40}px)` }}>
              <span style={{ ...tw('font-bold text-background'), fontSize: fs(cta, 420, 42, 24, 'font-bold') }}>{cta}</span>
              <svg width="36" height="36" viewBox="0 0 24 24">
                <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c.background} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
