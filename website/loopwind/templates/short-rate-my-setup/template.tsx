export const meta = {
  name: 'short-rate-my-setup',
  description: 'A 9:16 "rate my setup" short: a founder desk built from simple shapes fills the frame, the camera pushes in on each piece in turn while its score pops up next to it and the caption names it, then pulls back out as the final score counts up with a meter filling. Text stays clear of the bottom fifth and right edge where the app buttons sit',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 10.5 },
  props: {
    hook: 'string?',
    items: { type: 'list', label: 'Scored items', optional: true, min: 4, max: 4, item: { name: 'string', score: 'number' } },
    finalLabel: 'string?',
  },
};

const X0 = 64;
const SAFE_W = 930 - X0;

function rgb(c) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
function mix(a, b, t) {
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
const lum = (c) => {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};
const clamp = (v) => Math.max(0, Math.min(1, v));
const out3 = (t) => 1 - Math.pow(1 - clamp(t), 3);
const in2 = (t) => Math.pow(clamp(t), 2.2);
const inOut = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const back = (t) => {
  t = clamp(t);
  return 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
};

const HOOK = 1500;
const ITEM = 1500;
// Focus points on the desk (scene px) for monitor, laptop, mug, plant
const FOCUS = [
  { x: 470, y: 820, z: 1.55 },
  { x: 300, y: 1130, z: 1.8 },
  { x: 720, y: 1150, z: 2.1 },
  { x: 880, y: 900, z: 1.8 },
];
const HOME = { x: 540, y: 900, z: 1 };

export default function ShortRateMySetup({
  tw,
  fit,
  config,
  frame,
  count,
  hook = 'rate my founder desk setup',
  items = [
    { name: 'the monitor with live MRR', score: 9 },
    { name: 'the laptop for deploys', score: 8 },
    { name: 'coffee number three', score: 10 },
    { name: 'the plant I keep alive', score: 7 },
  ],
  finalLabel = 'Setup score',
}) {
  const c = config.colors;
  const hl = Math.abs(lum(c.primary) - lum(c.background)) > 0.25 ? c.primary : c.foreground;
  const hlFg = hl === c.primary ? c['primary-foreground'] : c.background;
  const capShadow = lum(c.foreground) > 0.5 ? '0 5px 0 rgba(0,0,0,0.55), 0 0 22px rgba(0,0,0,0.45)' : 'none';
  const ms = (frame / 30) * 1000;
  const list = items.slice(0, 4);
  const finalAt = HOOK + list.length * ITEM;
  const avg = list.reduce((s, it) => s + Number(it.score || 0), 0) / list.length;
  const endFade = in2((ms - 10100) / 400);

  // Camera: home → each item → home
  const k = ms < HOOK ? -1 : ms < finalAt ? Math.floor((ms - HOOK) / ITEM) : list.length;
  const local = k < 0 ? ms : k < list.length ? ms - HOOK - k * ITEM : ms - finalAt;
  const from = k <= 0 ? HOME : FOCUS[k - 1];
  const to = k < 0 ? HOME : k < list.length ? FOCUS[k] : HOME;
  const m = inOut(local / 550);
  const cam = { x: from.x + (to.x - from.x) * m, y: from.y + (to.y - from.y) * m, z: from.z + (to.z - from.z) * m };
  const camT = `translate(${540 - cam.x * cam.z}px, ${1060 - cam.y * cam.z}px) scale(${cam.z})`;

  // Desk palette from tokens
  const wall = c.background;
  const desk = mix(c.card, c.foreground, 0.08);
  const dark = lum(c.background) < 0.5;
  const body = dark ? mix(c.card, c.foreground, 0.18) : mix(c.card, c.foreground, 0.75);
  const screen = c.card;
  const leaf = mix(c['muted-foreground'], c.card, 0.2);

  const bars = [0.35, 0.42, 0.4, 0.5, 0.58, 0.55, 0.66, 0.74, 0.8, 0.92];
  const scene = (
    <div style={{ ...tw('flex absolute'), left: 0, top: 0, width: 1080, height: 1920, transform: camT, transformOrigin: '0px 0px' }}>
      {/* Desk top */}
      <div style={{ ...tw('flex absolute rounded-[28px]'), left: 30, top: 1200, width: 1020, height: 70, backgroundColor: desk, boxShadow: '0 30px 60px rgba(0,0,0,0.3)' }} />
      {/* Monitor */}
      <div style={{ ...tw('flex absolute rounded-[26px] p-4'), left: 200, top: 620, width: 540, height: 360, backgroundColor: body }}>
        <div style={{ ...tw('flex flex-col flex-1 rounded-[14px] p-6'), backgroundColor: screen }}>
          <span style={{ ...tw('text-[20px] text-muted-foreground') }}>MRR</span>
          <span style={{ ...tw('text-[44px] font-bold tracking-tight leading-none'), color: c['card-foreground'] }}>$24,810</span>
          <div style={tw('flex items-end gap-2 mt-auto h-[140px]')}>
            {bars.map((b, i) => (
              <div key={i} style={{ ...tw('flex flex-1 rounded-t-md'), height: 140 * b, backgroundColor: i === bars.length - 1 ? hl : c['muted-foreground'], opacity: i === bars.length - 1 ? 1 : 0.4 }} />
            ))}
          </div>
        </div>
      </div>
      <div style={{ ...tw('flex absolute'), left: 445, top: 980, width: 50, height: 160, backgroundColor: body }} />
      <div style={{ ...tw('flex absolute rounded-t-[20px]'), left: 370, top: 1140, width: 200, height: 60, backgroundColor: body }} />
      {/* Laptop */}
      <div style={{ ...tw('flex absolute rounded-t-[16px] p-3'), left: 150, top: 1000, width: 300, height: 190, backgroundColor: body, transform: 'skewX(-6deg)' }}>
        <div style={{ ...tw('flex flex-col flex-1 rounded-[8px] p-3 gap-2'), backgroundColor: screen }}>
          {[0.8, 0.55, 0.7, 0.4].map((w, i) => (
            <div key={i} style={{ ...tw('flex h-3 rounded-full'), width: `${w * 100}%`, backgroundColor: i === 0 ? hl : c['muted-foreground'], opacity: i === 0 ? 1 : 0.35 }} />
          ))}
        </div>
      </div>
      <div style={{ ...tw('flex absolute rounded-b-[14px]'), left: 120, top: 1188, width: 360, height: 14, backgroundColor: body }} />
      {/* Mug */}
      <div style={{ ...tw('flex absolute rounded-b-[26px] rounded-t-[8px]'), left: 680, top: 1090, width: 90, height: 110, backgroundColor: c.foreground }} />
      <div style={{ ...tw('flex absolute rounded-full'), left: 750, top: 1110, width: 52, height: 60, border: `14px solid ${c.foreground}` }} />
      {[0, 1].map((i) => (
        <div key={i} style={{ ...tw('flex absolute rounded-full bg-muted-foreground'), left: 705 + i * 28, top: 1040 - ((ms / 12 + i * 20) % 40), width: 8, height: 30, opacity: 0.35 }} />
      ))}
      {/* Plant */}
      <div style={{ ...tw('flex absolute rounded-b-[30px] rounded-t-[10px]'), left: 830, top: 1080, width: 110, height: 120, backgroundColor: body }} />
      {[
        [880, 960, -30],
        [850, 900, -55],
        [910, 880, 20],
        [930, 950, 50],
        [885, 820, -5],
      ].map(([x, y, r], i) => (
        <div key={i} style={{ ...tw('flex absolute'), left: x - 30, top: y, width: 60, height: 150, borderRadius: '60px 60px 60px 60px / 120px 120px 30px 30px', backgroundColor: leaf, transform: `rotate(${r + Math.sin(ms / 500 + i) * 2}deg)`, transformOrigin: '50% 100%' }} />
      ))}
      {/* Lamp */}
      <div style={{ ...tw('flex absolute'), left: 70, top: 640, width: 10, height: 560, backgroundColor: body }} />
      <div style={{ ...tw('flex absolute rounded-t-[80px]'), left: 20, top: 600, width: 150, height: 70, backgroundColor: body }} />
    </div>
  );

  // Caption + score chip
  let caption = k < 0 ? hook : k < list.length ? list[k].name : finalLabel;
  const capLocal = k < 0 ? ms : local;
  const words = caption.split(' ');
  const st = fit(caption, { width: SAFE_W - 56, lines: 2, max: k < 0 ? 100 : 76, min: 40, className: 'font-bold tracking-tight leading-[1.08]' });
  const capLeave = k < 0 ? in2((ms - (HOOK - 150)) / 150) : k < list.length ? in2((local - (ITEM - 150)) / 150) : endFade;

  const chipIn = k >= 0 && k < list.length ? back((local - 520) / 350) : 0;
  const chipLeave = k >= 0 && k < list.length ? in2((local - (ITEM - 180)) / 180) : 0;

  const fin = k === list.length;
  const meter = fin ? out3((local - 300) / 1200) : 0;

  return (
    <div style={{ ...tw('flex w-full h-full relative overflow-hidden'), backgroundColor: wall }}>
      <div style={{ ...tw('flex absolute inset-0'), opacity: (1 - endFade) * out3(ms / 300) }}>
        {scene}
        <div style={{ ...tw('flex flex-col items-start absolute'), left: X0, top: 240, width: SAFE_W, opacity: 1 - capLeave }}>
          <div style={{ ...tw('flex flex-wrap px-7 py-3 rounded-3xl bg-foreground'), maxWidth: SAFE_W, columnGap: st.fontSize * 0.26, boxShadow: '0 16px 32px rgba(0,0,0,0.3)' }}>
            {words.map((w, i) => {
              const at = 60 + i * 100;
              const t = (capLocal - at) / 180;
              return (
                <span key={i} style={{ ...st, display: 'flex', color: c.background, opacity: t < 0 ? 0 : 1, transform: `scale(${t < 0 ? 0.4 : 0.55 + 0.45 * back(t)})` }}>
                  {w}
                </span>
              );
            })}
          </div>
        </div>
        {/* Score chip for the item in focus */}
        {chipIn > 0 && (
          <div style={{ ...tw('flex items-baseline absolute px-10 py-5 rounded-[36px]'), left: X0, top: 470, backgroundColor: hl, transform: `scale(${chipIn * (1 - 0.3 * chipLeave)}) rotate(${(1 - chipIn) * -10 - 3}deg)`, opacity: 1 - chipLeave, boxShadow: '0 20px 40px rgba(0,0,0,0.35)' }}>
            <span style={{ ...tw('text-[110px] font-bold tracking-tighter leading-none'), color: hlFg }}>{`${list[k].score}`}</span>
            <span style={{ ...tw('text-5xl font-bold'), color: hlFg, opacity: 0.8 }}>/10</span>
          </div>
        )}
        {/* Final score */}
        {fin && (
          <div style={{ ...tw('flex flex-col absolute'), left: X0, top: 380, width: SAFE_W, opacity: out3(local / 300) * (1 - endFade) }}>
            <div style={tw('flex items-baseline')}>
              <div style={{ ...tw('flex font-bold tracking-tighter leading-none'), fontSize: 160, color: hl }}>{count(avg, { start: finalAt + 300, duration: 1200, decimals: 1 })}</div>
              <span style={tw('text-6xl font-bold text-muted-foreground ml-3')}>/10</span>
            </div>
            <div style={tw('flex h-5 mt-8 rounded-full bg-muted')}>
              <div style={{ ...tw('flex h-5 rounded-full'), width: `${(avg / 10) * 100 * meter}%`, backgroundColor: hl }} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
