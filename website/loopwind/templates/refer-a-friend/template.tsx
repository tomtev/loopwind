export const meta = {
  name: 'refer-a-friend',
  description: "A 9:16 referral story: under the product sits the give-and-get offer with two avatars; a spinning coin arcs from you to your friend along a dotted path and another arcs back, each avatar squashes as it catches its coin, then the invite link types out and a fingertip taps Copy.",
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 8 },
  props: {
    brand: 'string?',
    give: 'string?',
    get: 'string?',
    amount: 'string?',
    you: 'string?',
    friend: 'string?',
    link: 'string?',
    copy: 'string?',
    copied: 'string?',
    terms: 'string?',
    photo: 'string?',
  },
};

const W = 1080;
const PAD = 72;
const DUR = 8000;
const AV = 150; // avatar size
const AY = 1210; // avatar centre line
const AX = [270, 810];
const COIN = 120;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const seg = (ms, start, dur) => clamp((ms - start) / dur);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const backOut = (t) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
// A squash that settles: 0 → overshoot → 0
const squash = (t) => (t <= 0 || t >= 1 ? 0 : Math.sin(t * Math.PI * 2.5) * Math.exp(-t * 4));

export default function ReferAFriend({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Dewly Skin',
  give = 'Send $15,',
  get = 'get $15.',
  amount = '$15',
  you = 'You',
  friend = 'Priya',
  link = 'dewly.co/r/hannah',
  copy = 'Copy',
  copied = 'Copied',
  terms = 'Friends save $15 on their first order. You get $15 once it ships.',
  photo = 'skin-tint.jpg',
}) {
  const c = config.colors;
  const src = image(photo);
  const ms = (frame / 30) * 1000;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';

  const enter = easeOut(seg(ms, 0, 800));
  const out = 1 - easeInOut(seg(ms, DUR - 650, 550));
  const head = easeOut(seg(ms, 350, 700));
  const avIn = [backOut(seg(ms, 800, 600)), backOut(seg(ms, 950, 600))];

  // The two throws: you → friend, then friend → you
  const THROWS = [
    { from: 0, to: 1, at: 1700 },
    { from: 1, to: 0, at: 3000 },
  ];
  const FLY = 950;
  const PEAK = 150;
  const arc = (t, from, to) => {
    const x = AX[from] + (AX[to] - AX[from]) * t;
    const y = AY - 70 - 4 * PEAK * t * (1 - t);
    return { x, y };
  };
  const caught = (i) => ms >= THROWS.find((th) => th.to === i).at + FLY;
  const catchT = (i) => seg(ms, THROWS.find((th) => th.to === i).at + FLY, 700);

  // Link types in, then a fingertip taps Copy
  const typed = Math.round(link.length * seg(ms, 4300, 900));
  const TAP = 5700;
  const done = ms >= TAP + 120;
  const tapPress = ms > TAP && ms < TAP + 180;
  const finger = seg(ms, 5100, 600) * (1 - seg(ms, 6300, 500));

  const initials = (n) => String(n).trim().slice(0, 1).toUpperCase();
  const linkTop = 1450;
  const BTN = { w: 230, h: 96 };
  const btnX = W - PAD - 16 - BTN.w;

  const Coin = ({ x, y, spin, scale = 1 }) => (
    <div style={{ ...tw(`flex absolute items-center justify-center rounded-full bg-${hl}`), left: x - COIN / 2, top: y - COIN / 2, width: COIN, height: COIN, transform: `scale(${Math.max(0.05, Math.abs(Math.cos(spin))) * scale}, ${scale})`, boxShadow: '0 14px 30px rgba(0,0,0,0.22)' }}>
      <div style={{ ...tw('flex absolute rounded-full'), left: 10, top: 10, width: COIN - 20, height: COIN - 20, border: `3px solid ${c[hlFg]}`, opacity: 0.35 }} />
      <span style={fit(amount, { width: COIN - 30, lines: 1, max: 40, min: 20, className: `font-bold tracking-tight text-${hlFg}` })}>{amount}</span>
    </div>
  );

  return (
    <div style={tw('flex w-full h-full relative bg-background overflow-hidden')}>
      <div style={{ ...tw('flex w-full h-full relative'), opacity: out }}>
        <span style={{ ...fit(brand, { width: 600, lines: 1, max: 34, min: 20, className: 'absolute font-bold tracking-tight text-foreground' }), left: PAD, top: 150, opacity: enter }}>{brand}</span>

        {/* Product */}
        <div style={{ ...tw('flex absolute rounded-[48px] overflow-hidden bg-muted'), left: PAD, top: 230, width: W - PAD * 2, height: 430, opacity: enter, transform: `translateY(${(1 - enter) * 40}px)` }}>
          <img src={src} style={{ width: W - PAD * 2, height: 430, objectFit: 'cover', transform: `scale(${1.08 + ms / 90000})` }} />
        </div>

        {/* Give $10, get $10. */}
        <div style={{ ...tw('flex flex-col absolute'), left: PAD, top: 700, width: W - PAD * 2, opacity: head, transform: `translateY(${(1 - head) * 30}px)` }}>
          {(() => {
            const size = Math.min(
              fit(give, { width: W - PAD * 2, lines: 1, max: 132, min: 56, className: 'font-bold tracking-tighter' }).fontSize,
              fit(get, { width: W - PAD * 2, lines: 1, max: 132, min: 56, className: 'font-bold tracking-tighter' }).fontSize
            );
            return (
              <div style={tw('flex flex-col')}>
                <span style={{ ...tw('font-bold tracking-tighter text-foreground'), fontSize: size, lineHeight: 0.98, whiteSpace: 'nowrap' }}>{give}</span>
                <span style={{ ...tw(`font-bold tracking-tighter text-${hl}`), fontSize: size, lineHeight: 0.98, whiteSpace: 'nowrap' }}>{get}</span>
              </div>
            );
          })()}
        </div>

        {/* Dotted throw paths, drawn on as each coin flies */}
        <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
          {THROWS.map((th, i) => {
            const t = seg(ms, th.at, FLY);
            if (t <= 0) return null;
            const pts = Array.from({ length: 24 }, (_, k) => arc((k / 23) * t, th.from, th.to));
            const d = pts.map((p, k) => `${k ? 'L' : 'M'}${p.x.toFixed(1)} ${(p.y + (i ? 26 : 0)).toFixed(1)}`).join(' ');
            return <path key={i} d={d} fill="none" stroke={c['muted-foreground']} strokeOpacity="0.5" strokeWidth="4" strokeDasharray="2 14" strokeLinecap="round" />;
          })}
        </svg>

        {/* Avatars */}
        {[you, friend].map((n, i) => {
          const sq = squash(catchT(i));
          return (
            <div key={i} style={{ ...tw('flex flex-col absolute items-center'), left: AX[i] - 150, top: AY - AV / 2, width: 300, opacity: clamp(avIn[i] * 2), transform: `scale(${avIn[i]})` }}>
              <div style={{ ...tw(`flex items-center justify-center rounded-full ${i === 0 ? 'bg-foreground' : 'bg-card'}`), width: AV, height: AV, boxShadow: '0 16px 36px rgba(0,0,0,0.14)', transform: `scale(${1 + sq * 0.14}, ${1 - sq * 0.14})` }}>
                <span style={{ ...tw(`font-bold ${i === 0 ? 'text-background' : 'text-foreground'}`), fontSize: 64 }}>{initials(n)}</span>
              </div>
              <span style={fit(n, { width: 280, lines: 1, max: 34, min: 20, className: 'font-bold text-foreground mt-4' })}>{n}</span>
              <span style={{ ...tw(`font-bold text-${hl}`), fontSize: 34, marginTop: 2, opacity: caught(i) ? 1 : 0, transform: `translateY(${(1 - easeOut(catchT(i))) * 16}px)` }}>+{amount}</span>
            </div>
          );
        })}

        {/* Coins in flight (resting on the thrower until thrown) */}
        {THROWS.map((th, i) => {
          const t = seg(ms, th.at, FLY);
          const appear = backOut(seg(ms, th.at - 450, 400));
          if (t >= 1 || appear <= 0) return null;
          const p = arc(easeInOut(t), th.from, th.to);
          return <Coin key={i} x={p.x} y={p.y + (i ? 26 : 0)} spin={t * Math.PI * 4} scale={appear * (1 - 0.35 * Math.sin(t * Math.PI) * 0)} />;
        })}

        {/* Invite link */}
        <div style={{ ...tw('flex absolute items-center rounded-[36px] bg-card'), left: PAD, top: linkTop, width: W - PAD * 2, height: 128, paddingLeft: 40, opacity: easeOut(seg(ms, 4000, 500)), transform: `translateY(${(1 - easeOut(seg(ms, 4000, 500))) * 30}px)`, boxShadow: '0 16px 40px rgba(0,0,0,0.08)' }}>
          {(() => {
            const size = fit(link, { width: W - PAD * 2 - BTN.w - 100, lines: 1, max: 40, min: 22, className: 'font-bold' }).fontSize;
            return (
              <span style={{ ...tw('font-bold text-foreground'), fontSize: size, whiteSpace: 'pre' }}>
                {link.slice(0, typed)}
                <span style={{ ...tw(`text-${hl}`), opacity: typed < link.length && Math.floor(ms / 250) % 2 === 0 ? 1 : 0 }}>|</span>
              </span>
            );
          })()}
          <div style={{ ...tw(`flex absolute items-center justify-center gap-2 rounded-full ${done ? 'bg-foreground' : `bg-${hl}`}`), left: btnX - PAD, top: 16, width: BTN.w, height: BTN.h, transform: `scale(${tapPress ? 0.93 : 1})` }}>
            {done && (
              <svg width="30" height="30" viewBox="0 0 24 24">
                <path d="M5 12.5 L10 17.5 L19 7" stroke={c.background} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
            <span style={{ ...fit(done ? copied : copy, { width: BTN.w - 70, lines: 1, max: 32, min: 18, className: `font-bold ${done ? 'text-background' : `text-${hlFg}`}` }) }}>{done ? copied : copy}</span>
          </div>
        </div>

        {/* Fingertip that taps Copy */}
        {finger > 0 && (
          <div
            style={{
              display: 'flex',
              position: 'absolute',
              left: btnX + BTN.w / 2 - 50 + (1 - easeOut(seg(ms, 5100, 600))) * 160,
              top: linkTop + 16 + BTN.h / 2 - 20 + (1 - easeOut(seg(ms, 5100, 600))) * 260,
              width: 100,
              height: 100,
              borderRadius: 999,
              backgroundColor: 'rgba(0,0,0,0.18)',
              border: '4px solid rgba(255,255,255,0.85)',
              opacity: finger,
              transform: `scale(${tapPress ? 0.82 : 1})`,
            }}
          />
        )}

        <div style={{ ...tw('flex absolute'), left: PAD, top: 1604, width: W - PAD * 2 - 80, opacity: easeOut(seg(ms, 4600, 600)) }}>
          <span style={fit(terms, { width: W - PAD * 2 - 80, lines: 2, max: 28, min: 18, className: 'text-muted-foreground leading-snug' })}>{terms}</span>
        </div>
      </div>
    </div>
  );
}
