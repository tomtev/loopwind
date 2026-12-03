export const meta = {
  name: 'reels-snap-transition',
  description: "A 9:16 pick-one transition video: three products cut into each other with creator-style moves (a blurred whip pan, a spin and a zoom straight through) under a pinned question, each with a big number, name and price, ending on all three side by side with a comment prompt and a shop button.",
  type: 'video',
  size: { width: 1080, height: 1920 },
  // 3 shots x 1700 + 3 transitions x 380 + end card 2500 = 8740ms
  video: { fps: 30, duration: 8.74 },
  props: {
    handle: 'string?',
    question: 'string?',
    products: { type: 'list', label: 'Products', optional: true, min: 3, max: 3, item: { name: 'string', price: 'string', image: 'string' } },
    prompt: 'string?',
    cta: 'string?',
  },
};

const W = 1080;
// TikTok and Reels UI covers the top ~220px, the right ~160px and the bottom ~380px
const X = 64;
const SAFE_W = W - X - 160;
const SHOT = 1700;
const TR = 380;
const END = 2500;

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
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const backOut = (t) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);

export default function ReelsSnapTransition({
  tw,
  fit,
  image,
  config,
  frame,
  handle = '@keyboard.corner',
  question = 'which one would you pick?',
  products = [
    { name: 'Candy Retro', price: '$129', image: 'bubblegum.jpg' },
    { name: 'Vanilla Low', price: '$119', image: 'creamwave.jpg' },
    { name: 'Mint Mini', price: '$109', image: 'mint.jpg' },
  ],
  prompt = 'drop 1, 2 or 3 below',
  cta = 'See all three',
}) {
  const c = config.colors;
  const ms = (frame / 30) * 1000;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const list = products.slice(0, 3);
  const shots = list.map((p) => image(p.image));
  const hl = Math.abs(brightness(c.primary) - brightness(c.secondary)) > 0.25 ? 'primary' : 'foreground';
  const btn = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const btnFg = btn === 'primary' ? 'primary-foreground' : 'background';

  // Timeline: shot i runs from S(i) for SHOT ms; transition k (into shot k, or into the end card when k = 3)
  // runs TR ms right after shot k-1
  const S = (i) => i * (SHOT + TR);
  const endAt = S(3);

  // Full-bleed photo (see tiktok-hook-product): the 4:5 shot mid-frame, its edge rows stretch to fill the bands
  const BAND = 285;
  const STRETCH = 13500;
  const Photo = ({ src }) => (
    <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: W, height: 1920 }}>
      <div style={{ display: 'flex', position: 'absolute', overflow: 'hidden', left: 0, top: 0, width: W, height: BAND }}>
        <img src={src} style={{ position: 'absolute', left: 0, top: 0, width: W, height: STRETCH, objectFit: 'fill' }} />
      </div>
      <div style={{ display: 'flex', position: 'absolute', overflow: 'hidden', left: 0, top: BAND + 1350 - 2, width: W, height: BAND + 2 }}>
        <img src={src} style={{ position: 'absolute', left: 0, top: BAND + 2 - STRETCH, width: W, height: STRETCH, objectFit: 'fill' }} />
      </div>
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: BAND, width: W, height: 1350 }}>
        <img src={src} style={{ width: W, height: 1350, objectFit: 'cover' }} />
      </div>
    </div>
  );

  // Where each shot is: { x, rot, scale, blur, opacity } from the transitions around it
  const shotState = (i) => {
    const st = { x: 0, rot: 0, scale: 1, blur: 0, opacity: 1, visible: true };
    const local = ms - S(i);
    // Leaving: the transition after this shot
    const out = clamp((local - SHOT) / TR);
    // Arriving: the transition before this shot
    const inn = i === 0 ? 1 : clamp((local + TR) / TR);
    if (inn <= 0 || out >= 1) return { ...st, visible: false };
    if (i > 0 && inn < 1) {
      if (i === 1) {
        // whip pan in from the right
        const e = easeInOut(inn);
        st.x = (1 - e) * W * 1.3;
        st.blur = Math.sin(Math.PI * inn) * 36;
      } else if (i === 2) {
        // spin in
        const e = easeOut(clamp(inn * 2 - 1));
        st.rot = -(1 - e) * 200;
        st.scale = 0.35 + 0.65 * e;
        st.opacity = inn < 0.5 ? 0 : 1;
        st.blur = (1 - e) * 24;
      }
    }
    if (out > 0) {
      if (i === 0) {
        const e = easeInOut(out);
        st.x = -e * W * 1.3;
        st.blur = Math.sin(Math.PI * out) * 36;
      } else if (i === 1) {
        const e = easeIn(clamp(out * 2));
        st.rot = e * 200;
        st.scale = 1 - 0.65 * e;
        st.opacity = out < 0.5 ? 1 : 0;
        st.blur = e * 24;
      } else {
        // zoom straight through the last product into the end card
        const e = easeIn(out);
        st.scale = 1 + 3.2 * e;
        st.opacity = 1 - clamp(out * 1.4 - 0.4);
        st.blur = e * 30;
      }
    }
    // a slow push-in while the shot holds (never below 100%, so the photo's edges stay out of frame)
    st.y = 0;
    st.scale *= 1.01 + 0.04 * clamp(local / SHOT);
    return st;
  };

  const endT = ms - endAt + TR * 0.6;

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-secondary')}>
      {list.map((p, i) => {
        const st = shotState(i);
        if (!st.visible) return null;
        const local = ms - S(i);
        return (
          <div
            key={i}
            style={{
              display: 'flex',
              position: 'absolute',
              left: 0,
              top: 0,
              width: W,
              height: 1920,
              opacity: st.opacity,
              transform: `translate(${st.x}px, ${st.y}px) rotate(${st.rot}deg) scale(${st.scale})`,
              transformOrigin: '540px 960px',
              filter: st.blur > 0.5 ? `blur(${st.blur}px)` : 'none',
            }}
          >
            <Photo src={shots[i]} />
            {/* Number, name and price */}
            <div style={{ ...tw('flex flex-col absolute items-start gap-2'), left: X, top: 1210, width: SAFE_W }}>
              <span style={{ ...tw(`font-bold tracking-tighter text-${hl}`), fontSize: 200, lineHeight: 0.9, opacity: clamp(local / 150), transform: `scale(${local < 300 ? 0.7 + 0.3 * backOut(clamp(local / 300)) : 1})`, transformOrigin: '0px 100%' }}>{i + 1}</span>
              <div style={tw('flex items-baseline gap-4 px-6 py-2 rounded-xl bg-background')}>
                <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: fs(p.name, SAFE_W - 260, 64, 34, 'font-bold tracking-tight') }}>{p.name}</span>
                <span style={{ ...tw('font-bold text-muted-foreground'), fontSize: fs(p.price, 200, 56, 30, 'font-bold') }}>{p.price}</span>
              </div>
            </div>
          </div>
        );
      })}

      {/* End card: all three, side by side */}
      {endT > 0 && (
        <div style={{ ...tw('flex flex-col absolute inset-0 items-center bg-background'), opacity: clamp(endT / 220), transform: `scale(${0.9 + 0.1 * easeOut(clamp(endT / 450))})` }}>
          <div style={{ ...tw('flex gap-5 absolute'), left: X, top: 560 }}>
            {list.map((p, i) => {
              const t = clamp((endT - 120 - i * 110) / 420);
              return (
                <div key={i} style={{ ...tw('flex flex-col items-start'), width: 270, opacity: t, transform: `translateY(${(1 - easeOut(t)) * 80}px)` }}>
                  <span style={{ ...tw(`font-bold tracking-tighter text-${hl}`), fontSize: 110, lineHeight: 1 }}>{i + 1}</span>
                  <div style={{ ...tw('flex rounded-3xl overflow-hidden mt-3'), width: 270, height: 338, boxShadow: '0 20px 40px rgba(0,0,0,0.14)' }}>
                    <img src={shots[i]} style={{ width: 270, height: 338, objectFit: 'cover' }} />
                  </div>
                  <span style={{ ...tw('font-bold text-foreground mt-4'), fontSize: fs(p.name, 270, 34, 20, 'font-bold') }}>{p.name}</span>
                  <span style={{ ...tw('text-muted-foreground'), fontSize: fs(p.price, 270, 32, 20, '') }}>{p.price}</span>
                </div>
              );
            })}
          </div>
          <div style={{ ...tw('flex flex-col absolute items-start'), left: X, top: 1150, width: SAFE_W, opacity: clamp((endT - 500) / 300) }}>
            <div style={tw('flex px-6 py-2 rounded-xl bg-foreground')}>
              <span style={{ ...tw('font-bold tracking-tight text-background'), fontSize: fs(prompt, SAFE_W - 48, 64, 34, 'font-bold tracking-tight'), lineHeight: 1.15 }}>{prompt}</span>
            </div>
            <div style={tw('flex items-center gap-6 mt-8')}>
              <div style={tw(`flex items-center gap-3 px-10 py-5 rounded-full bg-${btn}`)}>
                <span style={{ ...tw(`font-bold text-${btnFg}`), fontSize: fs(cta, 440, 42, 24, 'font-bold') }}>{cta}</span>
                <svg width="36" height="36" viewBox="0 0 24 24">
                  <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[btnFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <span style={{ ...tw('font-bold text-foreground'), fontSize: fs(handle, 340, 34, 20, 'font-bold') }}>{handle}</span>
            </div>
          </div>
        </div>
      )}

      {/* The question stays pinned over every shot */}
      <div style={{ ...tw('flex absolute justify-center'), left: X, top: 300, width: W - 2 * X, opacity: clamp((ms - 150) / 200), transform: `scale(${ms < 500 ? 0.7 + 0.3 * backOut(clamp((ms - 150) / 350)) : 1})` }}>
        <div style={tw('flex px-7 py-3 rounded-2xl bg-background')}>
          <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: fs(question, SAFE_W - 56, 76, 38, 'font-bold tracking-tight'), lineHeight: 1.15 }}>{question}</span>
        </div>
      </div>
    </div>
  );
}
