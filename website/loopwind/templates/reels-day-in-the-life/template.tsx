export const meta = {
  name: 'reels-day-in-the-life',
  description: "A 9:16 day-in-the-life vlog: big clock times roll from morning to night with flipping digits, each moment showing a full-screen product shot and a caption as the light dims toward evening, ending on every product used that day with prices and a shop button.",
  type: 'video',
  size: { width: 1080, height: 1920 },
  // 3 moments x 2200 + end 2600
  video: { fps: 30, duration: 9.2 },
  props: {
    handle: 'string?',
    title: 'string?',
    moments: { type: 'list', label: 'Moments', optional: true, min: 3, max: 3, item: { time: 'string', caption: 'string', name: 'string', price: 'string', image: 'string' } },
    endTitle: 'string?',
    cta: 'string?',
  },
};

const W = 1080;
const H = 1920;
// TikTok and Reels UI covers the top ~220px, the right ~160px and the bottom ~380px
const X = 64;
const SAFE_W = W - X - 160;
const MOMENT = 2200;
const END_AT = 3 * MOMENT;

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

export default function ReelsDayInTheLife({
  tw,
  fit,
  image,
  config,
  frame,
  handle = '@desk.with.jo',
  title = 'my workday setup',
  moments = [
    { time: '7:00', caption: 'coffee in hand, mic on', name: 'Studio Arm Mic', price: '$139', image: 'mic.jpg' },
    { time: '12:30', caption: 'heads down until noon', name: 'Mint Mini Board', price: '$109', image: 'keyboard.jpg' },
    { time: '21:00', caption: 'late night, lamp on', name: 'Halo Lamp', price: '$69', image: 'lamp.jpg' },
  ],
  endTitle = 'all the gear from today',
  cta = 'Shop my setup',
}) {
  const c = config.colors;
  const ms = (frame / 30) * 1000;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const list = moments.slice(0, 3);
  const shots = list.map((m) => image(m.image));
  const btn = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const btnFg = btn === 'primary' ? 'primary-foreground' : 'background';

  // Sizes worked out once
  const timeSize = Math.min(...list.map((m) => fs(m.time, SAFE_W - 80, 200, 90, 'font-bold tracking-tighter')));
  const capSize = Math.min(...list.map((m) => fs(m.caption, SAFE_W - 56, 60, 32, 'font-bold tracking-tight')));
  const nameSize = Math.min(...list.map((m) => fs(m.name, SAFE_W - 220, 40, 24, 'font-bold')));
  const titleSize = fs(title, SAFE_W - 56, 56, 30, 'font-bold tracking-tight');
  const endSize = fs(endTitle, SAFE_W, 76, 38, 'font-bold tracking-tight', 2);

  const idx = Math.min(2, Math.floor(ms / MOMENT));
  const local = ms - idx * MOMENT;
  const endT = clamp((ms - END_AT) / 350);
  const fadeOut = clamp(ms / 200) * (1 - clamp((ms - 8800) / 380));

  // The clock: each digit that changes rolls up from below
  const prev = idx > 0 ? list[idx - 1].time : '';
  const cur = list[idx].time;
  const len = Math.max(prev.length, cur.length);
  const a = prev.padStart(len, ' ');
  const b = cur.padStart(len, ' ');
  const roll = idx === 0 ? 1 : easeInOut(clamp(local / 420));
  const ROW = timeSize * 1.05;

  // Light dims toward the evening shot
  const dim = [0, 0.08, 0.3][idx] * clamp(local / 500);
  // A quick punch in on each cut, then a slow drift
  const zoom = (local < 200 ? 1.14 - 0.1 * easeOut(local / 200) : 1.04) + 0.03 * clamp(local / MOMENT);

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-secondary')}>
      <div style={{ ...tw('flex absolute inset-0'), opacity: fadeOut }}>
        {endT < 1 && (
          <div style={tw('flex absolute inset-0')}>
            {/* The moment's photo fills the frame */}
            <img src={shots[idx]} style={{ position: 'absolute', left: (W - H * 0.8) / 2, top: 0, width: H * 0.8, height: H, objectFit: 'cover', transform: `scale(${zoom})` }} />
            <div style={{ ...tw('flex absolute inset-0 bg-foreground'), opacity: dim }} />

            {/* Title, on the first moment */}
            {idx === 0 && (
              <div style={{ ...tw('flex absolute px-6 py-2 rounded-xl bg-foreground'), left: X, top: 280, opacity: clamp((ms - 150) / 250) * (1 - clamp((ms - MOMENT + 250) / 250)) }}>
                <span style={{ ...tw('font-bold tracking-tight text-background'), fontSize: titleSize }}>{title}</span>
              </div>
            )}

            {/* The clock */}
            <div style={{ ...tw('flex absolute px-10 rounded-3xl bg-background overflow-hidden'), left: X, top: 380, height: ROW + 20, opacity: endT < 1 ? 1 - endT : 0 }}>
              {b.split('').map((ch, k) => {
                const changed = a[k] !== ch;
                const y = changed ? (1 - roll) * ROW : 0;
                return (
                  <div key={k} style={{ ...tw('flex flex-col relative'), height: ROW + 20 }}>
                    {changed && roll < 1 && (
                      <span style={{ ...tw('font-bold tracking-tighter text-foreground absolute'), left: 0, top: 10 + y - ROW, fontSize: timeSize, lineHeight: 1.05 }}>{a[k]}</span>
                    )}
                    <span style={{ ...tw('font-bold tracking-tighter text-foreground'), marginTop: 10 + y, fontSize: timeSize, lineHeight: 1.05, opacity: ch === ' ' ? 0 : 1 }}>{ch === ' ' ? '0' : ch}</span>
                  </div>
                );
              })}
            </div>

            {/* Caption and product */}
            <div style={{ ...tw('flex flex-col absolute items-start gap-3'), left: X, top: 1180, width: SAFE_W }}>
              <div key={`c${idx}`} style={{ ...tw('flex px-6 py-2 rounded-xl bg-background'), opacity: clamp((local - 250) / 220), transform: `scale(${0.7 + 0.3 * backOut(clamp((local - 250) / 320))})`, transformOrigin: '0px 50%' }}>
                <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: capSize, lineHeight: 1.15 }}>{list[idx].caption}</span>
              </div>
              <div style={{ ...tw('flex items-baseline gap-4 px-5 py-2 rounded-xl bg-foreground'), opacity: clamp((local - 600) / 250) }}>
                <span style={{ ...tw('font-bold text-background'), fontSize: nameSize }}>{list[idx].name}</span>
                <span style={{ ...tw('font-bold text-background'), fontSize: nameSize, opacity: 0.7 }}>{list[idx].price}</span>
              </div>
            </div>
          </div>
        )}

        {/* End: everything from the day */}
        {endT > 0 && (
          <div style={{ ...tw('flex flex-col absolute inset-0 bg-background'), opacity: endT }}>
            <div style={{ ...tw('flex flex-col absolute'), left: X, top: 280, width: SAFE_W }}>
              <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: endSize, lineHeight: 1.1 }}>{endTitle}</span>
              <div style={tw('flex flex-col gap-7 mt-10')}>
                {list.map((m, i) => {
                  const t = clamp((ms - END_AT - 200 - i * 130) / 380);
                  return (
                    <div key={i} style={{ ...tw('flex items-center gap-7'), opacity: t, transform: `translateX(${(1 - easeOut(t)) * 80}px)` }}>
                      <div style={{ ...tw('flex rounded-2xl overflow-hidden'), width: 240, height: 300 }}>
                        <img src={shots[i]} style={{ width: 240, height: 300, objectFit: 'cover' }} />
                      </div>
                      <div style={tw('flex flex-col')}>
                        <span style={{ ...tw('text-muted-foreground'), fontSize: 36 }}>{m.time}</span>
                        <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: fs(m.name, SAFE_W - 280, 60, 30, 'font-bold tracking-tight') }}>{m.name}</span>
                        <span style={{ ...tw('font-bold text-muted-foreground'), fontSize: fs(m.price, 300, 48, 26, 'font-bold') }}>{m.price}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div style={{ ...tw('flex items-center gap-6 mt-12'), opacity: clamp((ms - END_AT - 750) / 300), transform: `translateY(${(1 - easeOut(clamp((ms - END_AT - 750) / 400))) * 40}px)` }}>
                <div style={tw(`flex items-center gap-3 px-10 py-4 rounded-full bg-${btn}`)}>
                  <span style={{ ...tw(`font-bold text-${btnFg}`), fontSize: fs(cta, 420, 42, 24, 'font-bold') }}>{cta}</span>
                  <svg width="36" height="36" viewBox="0 0 24 24">
                    <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[btnFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <span style={{ ...tw('font-bold text-foreground'), fontSize: fs(handle, 320, 34, 20, 'font-bold') }}>{handle}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
