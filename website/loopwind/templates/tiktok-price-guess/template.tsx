export const meta = {
  name: 'tiktok-price-guess',
  description: 'A 9:16 price-guessing game: the product spins in under the question, three guesses pop up, a 3-2-1 countdown runs, wrong answers shake and fade, then the real price slams down with a screen shake beside the struck-through old price, ending on a button.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 8.5 },
  props: {
    handle: 'string?',
    question: 'string?',
    product: 'string?',
    photo: 'string?',
    guesses: 'string[]?',
    answer: 'number?',
    oldPrice: 'string?',
    reveal: 'string?',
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
const backOut = (t) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);

export default function TiktokPriceGuess({
  tw,
  fit,
  image,
  config,
  frame,
  handle = '@pixelden',
  question = 'how much is it?',
  product = 'Retro Tube Mini Screen',
  photo = 'crt.jpg',
  guesses = ['$329', '$179', '$95'],
  // which guess (0, 1 or 2) is the real price
  answer = 2,
  oldPrice = '$139',
  reveal = 'just',
  cta = 'Get yours',
}) {
  const c = config.colors;
  const ms = (frame / 30) * 1000;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const src = image(photo);
  const hl = Math.abs(brightness(c.primary) - brightness(c.secondary)) > 0.25 ? 'primary' : 'foreground';
  const btn = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const btnFg = btn === 'primary' ? 'primary-foreground' : 'background';
  const opts = guesses.slice(0, 3);
  const right = Math.max(0, Math.min(opts.length - 1, answer));

  // Sizes worked out once, up front
  const qSize = fs(question, SAFE_W - 60, 84, 40, 'font-bold tracking-tight');
  const optSize = Math.min(...opts.map((o) => fs(o, 240, 88, 40, 'font-bold tracking-tighter')));
  const nameSize = fs(product, SAFE_W - 48, 52, 28, 'font-bold tracking-tight');
  const bigSize = fs(opts[right] || '', W - 2 * X, 300, 120, 'font-bold tracking-tighter');
  const revealSize = fs(reveal, SAFE_W - 48, 60, 30, 'font-bold tracking-tight');
  const ctaSize = fs(cta, 420, 44, 24, 'font-bold');

  // Beats
  const REVEAL = 5000;
  const intro = clamp(ms / 650);
  const countAt = [2300, 3200, 4100];
  const wrongT = clamp((ms - 4600) / 400);
  const slam = clamp((ms - REVEAL) / 260);
  // Screen shake right after the slam
  const shakeT = clamp((ms - REVEAL - 200) / 450);
  const shake = ms > REVEAL + 200 && shakeT < 1 ? Math.sin(shakeT * Math.PI * 9) * 22 * (1 - shakeT) : 0;
  const fadeOut = clamp(ms / 200) * (1 - clamp((ms - 8100) / 380));
  const revealed = ms >= REVEAL;

  // Product photo: spins in, then breathes; pushes in on the reveal
  const spin = (1 - easeOut(intro)) * -25;
  const photoScale = (0.6 + 0.4 * backOut(intro)) * (1 + 0.025 * Math.sin(ms / 400)) * (revealed ? 1 + 0.06 * easeOut(clamp((ms - REVEAL) / 600)) : 1);

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-secondary')}>
      <div style={{ ...tw('flex absolute inset-0'), opacity: fadeOut, transform: `translate(${shake}px, ${shake * 0.5}px)` }}>
        {/* Product */}
        <div style={{ ...tw('flex absolute rounded-[48px] overflow-hidden'), left: X, top: 390, width: W - 2 * X, height: 740, transform: `rotate(${spin}deg) scale(${photoScale})`, boxShadow: '0 30px 80px rgba(0,0,0,0.18)' }}>
          <img src={src} style={{ width: W - 2 * X, height: (W - 2 * X) * 1.25, objectFit: 'cover', marginTop: -((W - 2 * X) * 1.25 - 740) / 2 }} />
        </div>

        {/* The question */}
        <div style={{ ...tw('flex absolute justify-center'), left: X, top: 290, width: W - 2 * X, opacity: clamp((ms - 200) / 200), transform: `scale(${0.6 + 0.4 * backOut(clamp((ms - 200) / 380))})` }}>
          <div style={tw('flex px-8 py-3 rounded-2xl bg-foreground')}>
            <span style={{ ...tw('font-bold tracking-tight text-background'), fontSize: qSize, lineHeight: 1.15 }}>{question}</span>
          </div>
        </div>

        {/* Product name */}
        <div style={{ ...tw('flex absolute px-6 py-2 rounded-xl bg-background'), left: X, top: 1170, opacity: clamp((ms - 700) / 300) * (1 - clamp((ms - REVEAL) / 120)) }}>
          <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: nameSize }}>{product}</span>
        </div>

        {/* Three guesses, then the countdown, then the wrong ones shake out */}
        {!revealed && (
          <div style={{ ...tw('flex absolute gap-5'), left: X, top: 1280 }}>
            {opts.map((o, i) => {
              const t = clamp((ms - 1100 - i * 180) / 320);
              const wrong = i !== right;
              const wobble = wrong && wrongT > 0 && wrongT < 1 ? Math.sin(wrongT * Math.PI * 8) * 12 * (1 - wrongT) : 0;
              return (
                <div
                  key={i}
                  style={{
                    ...tw('flex items-center justify-center rounded-3xl bg-background'),
                    width: 260,
                    height: 150,
                    opacity: t * (wrong ? 1 - 0.75 * wrongT : 1),
                    transform: `translateX(${wobble}px) scale(${(0.5 + 0.5 * backOut(t)) * (wrong ? 1 - 0.1 * wrongT : 1)})`,
                    boxShadow: '0 12px 30px rgba(0,0,0,0.1)',
                  }}
                >
                  <span style={{ ...tw('font-bold tracking-tighter text-foreground'), fontSize: optSize, textDecoration: wrong && wrongT > 0.4 ? 'line-through' : 'none' }}>{o}</span>
                </div>
              );
            })}
          </div>
        )}

        {/* Countdown: each number punches in and fades */}
        {countAt.map((at, i) => {
          const t = (ms - at) / 850;
          if (t < 0 || t > 1) return null;
          return (
            <div key={i} style={{ ...tw('flex absolute items-center justify-center'), left: 0, top: 390, width: W, height: 740, opacity: 1 - clamp((t - 0.55) / 0.45), transform: `scale(${1.6 - 0.6 * easeOut(clamp(t / 0.35))})` }}>
              <span style={{ ...tw(`font-bold tracking-tighter text-${hl}`), fontSize: 460, lineHeight: 1, textShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>{3 - i}</span>
            </div>
          );
        })}

        {/* The reveal */}
        {revealed && (
          <div style={{ ...tw('flex flex-col absolute items-start'), left: X, top: 1160, width: W - 2 * X }}>
            <div style={{ ...tw('flex px-6 py-2 rounded-xl bg-background'), opacity: clamp(slam * 3) }}>
              <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: revealSize }}>{reveal}</span>
            </div>
            <div style={{ ...tw('flex items-end gap-6'), transform: `scale(${2.2 - 1.2 * easeOut(slam)})`, transformOrigin: '0px 100%', opacity: clamp(slam * 2) }}>
              <span style={{ ...tw(`font-bold tracking-tighter text-${hl}`), fontSize: Math.min(bigSize, 200), lineHeight: 1, textShadow: '0 10px 40px rgba(0,0,0,0.15)' }}>{opts[right]}</span>
              {oldPrice && (
                <span style={{ ...tw('font-bold text-muted-foreground line-through mb-6'), fontSize: 56, opacity: clamp((ms - REVEAL - 500) / 300) }}>{oldPrice}</span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* CTA, steady over the shake */}
      {ms > REVEAL + 900 && (
        <div style={{ ...tw('flex items-center gap-6 absolute'), left: X, top: 1440, opacity: clamp((ms - REVEAL - 900) / 300) * (1 - clamp((ms - 8100) / 380)), transform: `translateY(${(1 - easeOut(clamp((ms - REVEAL - 900) / 400))) * 40}px)` }}>
          <div style={tw(`flex items-center gap-3 px-10 py-4 rounded-full bg-${btn}`)}>
            <span style={{ ...tw(`font-bold text-${btnFg}`), fontSize: ctaSize }}>{cta}</span>
            <svg width="36" height="36" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[btnFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span style={{ ...tw('font-bold text-foreground'), fontSize: fs(handle, 340, 34, 20, 'font-bold') }}>{handle}</span>
        </div>
      )}
    </div>
  );
}
