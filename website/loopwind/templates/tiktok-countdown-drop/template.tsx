export const meta = {
  name: 'tiktok-countdown-drop',
  description: 'A 9:16 launch teaser: huge 3, 2, 1 numbers whip across with motion trails, each on its own colour panel, then the product crashes down from above with a shake, the headline snaps in and the name, price and button rise.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 5.5 },
  props: {
    brand: 'string?',
    label: 'string?',
    headline: 'string?',
    name: 'string?',
    price: 'string?',
    cta: 'string?',
    photo: 'string?',
  },
};

const FRAMES = 165;
const X = 72;
const SAFE_W = 848;
const CX = X + SAFE_W / 2;
const NUM = 13; // frames per numeral
const START = 6;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => Math.pow(clamp(t), 2.6);

export default function TiktokCountdownDrop({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Keyforge',
  label = 'Live in',
  headline = 'It’s here.',
  name = 'Gummy Keycap Set',
  price = '$55',
  cta = 'Grab the set',
  photo = 'keycaps.jpg',
}) {
  const c = config.colors;
  const f = frame % FRAMES;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const darkBg = brightness(c.background) < brightness(c.foreground);
  const ink = darkBg ? 'background' : 'foreground'; // darkest colour
  const paper = darkBg ? 'foreground' : 'background';
  // Each numeral gets its own panel: dark, brand, light
  const PANELS = [
    { bg: ink, fg: paper },
    { bg: hl, fg: hlFg },
    { bg: paper, fg: ink },
  ];

  const DROP = START + 3 * NUM;
  const out = easeIn((f - (FRAMES - 12)) / 12);
  const src = image(photo);

  // The numeral on screen and its whip in / hold / whip out
  const ni = Math.floor((f - START) / NUM);
  const nk = f - START - ni * NUM;
  const inT = easeOut(nk / 5);
  const outT = easeIn((nk - NUM + 4) / 4);
  const nx = (1 - inT) * 1100 - outT * 1100;
  const skew = (1 - inT) * -22 + outT * 22;

  // The drop: product falls in, lands with a squash and a shake
  const dk = f - DROP - 4;
  const fall = easeIn(clamp(dk / 7));
  const squash = dk > 7 ? Math.exp(-(dk - 7) / 3) * Math.sin((dk - 7) * 1.3) * 0.08 : 0;
  const shake = dk > 7 && dk < 16 ? Math.sin(dk * 3.1) * (16 - dk) * 1.6 : 0;
  const head = easeOut((f - DROP - 9) / 6);
  const rise = (d) => easeOut((f - DROP - d) / 12);
  const labelIn = easeOut(f / 8) * (1 - clamp((f - DROP) / 4));

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      {/* Countdown */}
      {ni >= 0 && ni < 3 && (
        <div style={tw(`flex absolute inset-0 bg-${PANELS[ni].bg}`)}>
          {[3, 2, 1].map((g) => (
            <div key={g} style={{ ...tw('flex absolute items-center justify-center'), left: 0, top: 360, width: 2 * CX, height: 1100, transform: `translateX(${nx + (g - 1) * Math.sign(nx || 1) * 90 * (1 - Math.abs(inT - outT))}px) skewX(${skew}deg)`, opacity: g === 1 ? 1 : 0.18 * (1 - inT + outT) }}>
              <span style={{ ...tw(`font-bold tracking-tighter leading-none text-${PANELS[ni].fg}`), fontSize: 1000 }}>{3 - ni}</span>
            </div>
          ))}
        </div>
      )}
      <div style={{ ...tw('flex absolute'), left: X, top: 280, width: SAFE_W, opacity: labelIn }}>
        <span style={{ ...fit(label, { width: SAFE_W, lines: 1, max: 64, min: 32, className: 'font-bold tracking-tight' }), color: ni >= 0 && ni < 3 ? c[PANELS[ni].fg] : c.foreground }}>{label}</span>
      </div>

      {/* The drop */}
      {f >= DROP && (
        <div style={{ ...tw('flex absolute w-full h-full'), opacity: 1 - out, transform: `translate(${shake}px, ${shake * 0.5}px)` }}>
          <span style={{ ...tw('absolute font-bold tracking-tight text-foreground'), left: X, top: 230, ...fit(brand, { width: 500, lines: 1, max: 36, min: 22, className: 'font-bold tracking-tight' }) }}>{brand}</span>
          <div style={{ ...tw('flex absolute'), left: X, top: 290, width: SAFE_W, opacity: head, transform: `translateX(${(1 - head) * 400}px) skewX(${(1 - head) * -18}deg)` }}>
            <span style={fit(headline, { width: SAFE_W, lines: 1, max: 170, min: 80, className: `font-bold tracking-tighter leading-none text-${hl}` })}>{headline}</span>
          </div>
          <div
            style={{
              ...tw('flex absolute rounded-[56px] overflow-hidden'),
              left: CX - 360,
              top: 500,
              width: 720,
              height: 720,
              transform: `translateY(${(fall - 1) * 1400}px) scale(${1 + squash}, ${1 - squash})`,
              transformOrigin: '50% 100%',
              boxShadow: '0 40px 90px rgba(0,0,0,0.22)',
            }}
          >
            <img src={src} style={{ width: 720, height: 900, objectFit: 'cover', marginTop: -90 }} />
          </div>
          <div style={{ ...tw('flex flex-col absolute'), left: X, top: 1265, width: SAFE_W, opacity: rise(14), transform: `translateY(${(1 - rise(14)) * 40}px)` }}>
            <span style={fit(name, { width: SAFE_W, lines: 1, max: 64, min: 36, className: 'font-bold tracking-tight text-foreground' })}>{name}</span>
          </div>
          <div style={{ ...tw('flex items-center justify-between absolute'), left: X, top: 1365, width: SAFE_W, opacity: rise(19), transform: `translateY(${(1 - rise(19)) * 40}px)` }}>
            <span style={fit(price, { width: 300, lines: 1, max: 80, min: 44, className: 'font-bold tracking-tighter text-foreground' })}>{price}</span>
            <div style={tw(`flex items-center gap-3 px-10 py-6 rounded-full bg-${hl}`)}>
              <span style={fit(cta, { width: 360, lines: 1, max: 36, min: 22, className: `font-bold text-${hlFg}` })}>{cta}</span>
              <svg width="30" height="30" viewBox="0 0 24 24">
                <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
