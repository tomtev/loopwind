export const meta = {
  name: 'tiktok-comment-reply',
  description: 'A 9:16 comment-reply video: a viewer question appears as a reply card and shrinks to the corner while the answer plays out over the product, a cable drawing into a laptop that lights up, answers ticking in one at a time, a short payoff line, then the price and a button.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 9 },
  props: {
    replyLabel: 'string?',
    commenter: 'string?',
    comment: 'string?',
    photo: 'string?',
    points: 'string[]?',
    payoff: 'string?',
    product: 'string?',
    price: 'string?',
    cta: 'string?',
  },
};

const W = 1080;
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
const lerp = (a, b, t) => a + (b - a) * t;

export default function TiktokCommentReply({
  tw,
  fit,
  image,
  config,
  frame,
  replyLabel = 'Reply to',
  commenter = '@nora.setup',
  comment = 'will this really work with my laptop??',
  photo = 'dock.jpg',
  points = ['a single USB-C cable, that’s it', 'full-speed charging included', 'runs two 4K displays, no setup'],
  payoff = 'so, yep.',
  product = 'Slim Travel Dock',
  price = '$85',
  cta = 'Get the dock',
}) {
  const c = config.colors;
  const ms = (frame / 30) * 1000;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const src = image(photo);
  const hl = Math.abs(brightness(c.primary) - brightness(c.secondary)) > 0.25 ? 'primary' : 'foreground';
  const btn = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const btnFg = btn === 'primary' ? 'primary-foreground' : 'background';
  const list = points.slice(0, 3);

  // Sizes worked out once
  const commentSize = fs(comment, 700, 56, 30, 'font-bold tracking-tight', 2);
  const pointSize = Math.min(...list.map((p) => fs(p, SAFE_W - 90, 44, 24, 'font-bold tracking-tight')));
  const payoffSize = fs(payoff, SAFE_W, 150, 70, 'font-bold tracking-tighter');
  const nameSize = fs(product, SAFE_W - 200, 48, 28, 'font-bold tracking-tight');
  const ctaSize = fs(cta, 420, 42, 24, 'font-bold');

  // Beats
  const cardIn = clamp((ms - 150) / 380);
  const dock = easeInOut(clamp((ms - 1900) / 550));
  const sceneIn = clamp((ms - 1950) / 450);
  const cable = easeInOut(clamp((ms - 2500) / 900));
  const lit = clamp((ms - 3350) / 300);
  const pointAt = (i) => 3700 + i * 750;
  const payT = clamp((ms - 6050) / 320);
  const endT = clamp((ms - 6750) / 400);
  const fadeOut = clamp(ms / 200) * (1 - clamp((ms - 8600) / 380));

  // The reply card: centred and big, then docked to the top left
  const cardScale = lerp(1, 0.76, dock) * (0.6 + 0.4 * backOut(cardIn));
  const cardX = lerp(X + 20, X, dock);
  const cardY = lerp(640, 250, dock);

  // Cable path from the dock (left) to the laptop (right)
  const CABLE = 'M 440 980 C 500 1120, 580 1060, 606 897';

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-secondary')}>
      <div style={{ ...tw('flex absolute inset-0'), opacity: fadeOut }}>
        {/* The answer scene: the product on the left, a laptop on the right, a cable between */}
        <div style={{ ...tw('flex absolute inset-0'), opacity: sceneIn, transform: `scale(${0.94 + 0.06 * easeOut(sceneIn)})` }}>
          <div style={{ ...tw('flex absolute rounded-[40px] overflow-hidden'), left: X, top: 560, width: 420, height: 525, boxShadow: '0 24px 60px rgba(0,0,0,0.16)', transform: `rotate(${-3 + 3 * easeOut(sceneIn)}deg)` }}>
            <img src={src} style={{ width: 420, height: 525, objectFit: 'cover' }} />
          </div>
          {/* A simple laptop */}
          <svg width="420" height="320" viewBox="0 0 420 320" style={{ position: 'absolute', left: 600, top: 640 }}>
            <rect x="40" y="10" width="340" height="220" rx="18" fill={c.foreground} />
            <rect x="56" y="26" width="308" height="188" rx="8" fill={lit > 0 ? c[hl] : c.muted} opacity={lit > 0 ? 0.25 + 0.75 * lit : 1} />
            <path d="M 0 240 H 420 L 400 268 H 20 Z" fill={c.foreground} />
            {lit > 0 && <path d="M 175 120 L 200 145 L 245 95" stroke={c.background} strokeWidth="12" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="120" strokeDashoffset={120 * (1 - lit)} />}
          </svg>
          <svg width={W} height={1300} style={{ position: 'absolute', left: 0, top: 0 }}>
            <path d={CABLE} stroke={c.foreground} strokeWidth="14" fill="none" strokeLinecap="round" strokeDasharray="420" strokeDashoffset={420 * (1 - cable)} opacity={cable > 0 ? 1 : 0} />
          </svg>
        </div>

        {/* The answers tick in, one by one */}
        <div style={{ ...tw('flex flex-col absolute gap-4'), left: X, top: 1140, width: SAFE_W, opacity: 1 - payT }}>
          {list.map((p, i) => {
            const t = clamp((ms - pointAt(i)) / 320);
            return (
              <div key={i} style={{ ...tw('flex items-center gap-4 px-5 py-3 rounded-xl bg-background self-start'), opacity: t, transform: `translateX(${(1 - easeOut(t)) * -60}px)` }}>
                <svg width="40" height="40" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="11" fill={c[btn]} />
                  <path d="M7 12.5 L10.5 16 L17 8.5" stroke={c[btnFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="20" strokeDashoffset={20 * (1 - clamp((ms - pointAt(i) - 150) / 250))} />
                </svg>
                <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: pointSize }}>{p}</span>
              </div>
            );
          })}
        </div>

        {/* "so yes." then product, price and CTA */}
        {payT > 0 && (
          <div style={{ ...tw('flex flex-col absolute items-start'), left: X, top: 1120, width: SAFE_W }}>
            <span style={{ ...tw(`font-bold tracking-tighter text-${hl}`), fontSize: payoffSize, lineHeight: 1, opacity: payT, transform: `scale(${0.6 + 0.4 * backOut(payT)})`, transformOrigin: '0px 100%' }}>{payoff}</span>
            <div style={{ ...tw('flex items-baseline gap-4 mt-5 px-6 py-2 rounded-xl bg-background'), opacity: endT }}>
              <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: nameSize }}>{product}</span>
              <span style={{ ...tw('font-bold text-muted-foreground'), fontSize: fs(price, 180, 44, 26, 'font-bold') }}>{price}</span>
            </div>
            <div style={{ ...tw(`flex items-center gap-3 mt-5 px-10 py-4 rounded-full bg-${btn}`), opacity: clamp((ms - 7000) / 300), transform: `translateY(${(1 - easeOut(clamp((ms - 7000) / 400))) * 40}px)` }}>
              <span style={{ ...tw(`font-bold text-${btnFg}`), fontSize: ctaSize }}>{cta}</span>
              <svg width="36" height="36" viewBox="0 0 24 24">
                <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[btnFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        )}

        {/* The reply card (a generic comment bubble: initial avatar, handle, comment) */}
        <div
          style={{
            ...tw('flex items-start gap-5 absolute px-7 py-6 rounded-3xl bg-background'),
            left: cardX,
            top: cardY,
            width: 820,
            opacity: clamp(cardIn * 2),
            transform: `scale(${cardScale})`,
            transformOrigin: '0px 0px',
            boxShadow: '0 20px 50px rgba(0,0,0,0.16)',
          }}
        >
          <div style={tw(`flex items-center justify-center rounded-full bg-${hl}`)}>
            <span style={{ ...tw(`flex items-center justify-center font-bold text-${hl === 'primary' ? 'primary-foreground' : 'background'}`), width: 88, height: 88, fontSize: 44 }}>{(commenter.replace('@', '')[0] || '?').toUpperCase()}</span>
          </div>
          <div style={{ ...tw('flex flex-col'), width: 660 }}>
            <span style={{ ...tw('text-muted-foreground'), fontSize: fs(`${replyLabel} ${commenter}`, 660, 32, 20, '') }}>
              {replyLabel} <span style={tw('font-bold text-foreground')}>{commenter}</span>
            </span>
            <span style={{ ...tw('font-bold tracking-tight text-foreground mt-2'), fontSize: commentSize, lineHeight: 1.2 }}>{comment}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
