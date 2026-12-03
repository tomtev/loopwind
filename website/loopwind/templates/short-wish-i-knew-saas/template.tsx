export const meta = {
  name: 'short-wish-i-knew-saas',
  description: 'A 9:16 "things I wish I knew before starting a SaaS" short: the hook pops in word by word, then hard-cuts to a notes page where each lesson types itself out with a blinking caret, its explanation fades in under it, and the camera follows down the page with a small punch-in on every new line. Text stays clear of the bottom fifth and right edge where the app buttons sit',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 11 },
  props: {
    hook: 'string?',
    noteTitle: 'string?',
    lessons: { type: 'list', label: 'Lessons', optional: true, min: 3, max: 4, item: { title: 'string', detail: 'text' } },
  },
};

const X0 = 64;
const SAFE_W = 930 - X0;

function rgb(c) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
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

const HOOK = 2200;
const ITEM = 2000;
const ROW = 390;

export default function ShortWishIKnewSaas({
  tw,
  fit,
  config,
  frame,
  hook = 'things I wish I knew before starting a SaaS',
  noteTitle = 'Before you start a SaaS',
  lessons = [
    { title: 'Charge from day one', detail: 'Free users give feedback on a product they would never pay for.' },
    { title: 'Distribution beats features', detail: 'The best product nobody hears about still loses.' },
    { title: 'Annual plans fund you', detail: 'Twelve months upfront paid for our first hire.' },
    { title: 'Talk to churned users', detail: 'They tell you what the happy ones are too polite to say.' },
  ],
}) {
  const c = config.colors;
  const hl = Math.abs(lum(c.primary) - lum(c.card)) > 0.25 ? c.primary : c['card-foreground'];
  const hlBg = Math.abs(lum(c.primary) - lum(c.background)) > 0.25 ? c.primary : c.foreground;
  const capShadow = lum(c.foreground) > 0.5 ? '0 5px 0 rgba(0,0,0,0.55), 0 0 22px rgba(0,0,0,0.45)' : 'none';
  const ms = (frame / 30) * 1000;
  const list = lessons.slice(0, 4);
  const notesEnd = HOOK + list.length * ITEM;
  const endFade = in2((ms - 10650) / 350);

  if (ms < HOOK) {
    // ---- Hook: big caption, word by word, centred ----
    const words = hook.split(' ');
    const st = fit(hook, { width: SAFE_W, lines: 4, max: 140, min: 60, className: 'font-bold tracking-tighter leading-[1.04]' });
    const leave = in2((ms - (HOOK - 150)) / 150);
    return (
      <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
        <div style={{ ...tw('flex flex-wrap absolute'), left: X0, top: 520, width: SAFE_W, columnGap: st.fontSize * 0.24, opacity: 1 - leave }}>
          {words.map((w, i) => {
            const at = 80 + i * 150;
            const t = (ms - at) / 200;
            const key = i === words.length - 1;
            return (
              <span key={i} style={{ ...st, display: 'flex', color: key ? c['primary-foreground'] : c.foreground, backgroundColor: key ? hlBg : 'transparent', padding: key ? '0 18px' : 0, borderRadius: 18, opacity: t < 0 ? 0 : 1, transform: `scale(${t < 0 ? 0.4 : 0.55 + 0.45 * back(t)}) rotate(${key ? -3 : 0}deg)`, textShadow: key ? 'none' : capShadow }}>
                {w}
              </span>
            );
          })}
        </div>
      </div>
    );
  }

  // ---- Notes page ----
  const t0 = ms - HOOK;
  const cur = Math.min(list.length - 1, Math.floor(t0 / ITEM));
  const local = t0 - cur * ITEM;
  // Camera keeps the current line in view: glides down one row per lesson
  const camFor = (i) => Math.max(0, i - 1) * ROW;
  const camY = cur === 0 ? 0 : camFor(cur - 1) + (camFor(cur) - camFor(cur - 1)) * inOut(local / 500);
  const punch = 1 + 0.05 * (1 - out3(local / 350));
  const cutIn = 1 + 0.08 * (1 - out3(t0 / 300));

  // One size for every lesson, so the rows match
  const titleSize = Math.min(...list.map((l) => fit(l.title, { width: 760, lines: 1, max: 80, min: 40, className: 'font-bold tracking-tight' }).fontSize));
  const detailSize = Math.min(...list.map((l) => fit(l.detail, { width: 760, lines: 3, max: 46, min: 28, className: 'leading-[1.3]' }).fontSize));
  const caret = Math.floor(ms / 400) % 2 === 0;
  const date = 'Today at 9:41';

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute inset-0'), opacity: 1 - endFade, transform: `scale(${cutIn * punch})`, transformOrigin: `50% ${700 + cur * ROW - camY}px` }}>
        <div style={{ ...tw('flex flex-col absolute bg-card rounded-[44px]'), left: 40, top: 180 - camY, width: 1000, minHeight: 2900, padding: '56px 60px', boxShadow: '0 30px 60px rgba(0,0,0,0.25)' }}>
          <span style={tw('text-3xl text-muted-foreground')}>{date}</span>
          <span style={{ ...fit(noteTitle, { width: 860, lines: 2, max: 92, min: 44, className: 'font-bold tracking-tight leading-[1.1]' }), color: c['card-foreground'], marginTop: 16 }}>{noteTitle}</span>
          <div style={tw('flex flex-col mt-12')}>
            {list.map((l, i) => {
              if (i > cur) return null;
              const lt = i < cur ? 99999 : local;
              const chars = Math.floor(clamp((lt - 120) / Math.max(500, l.title.length * 32)) * l.title.length);
              const typing = i === cur && chars < l.title.length;
              const det = out3((lt - 160 - l.title.length * 32 - 120) / 400);
              const tick = back((lt - 1500) / 300);
              return (
                <div key={i} style={{ ...tw('flex gap-6'), height: ROW }}>
                  <div style={{ ...tw('flex w-20 h-20 mt-1 rounded-3xl items-center justify-center'), backgroundColor: tick > 0 ? hl : c.muted }}>
                    {tick > 0 ? (
                      <svg width="50" height="50" viewBox="0 0 24 24" style={{ transform: `scale(${tick})` }}>
                        <path d="M5 12.5 L10 17.5 L19 7" stroke={hl === c.primary ? c['primary-foreground'] : c.card} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : (
                      <span style={tw('text-4xl font-bold text-muted-foreground')}>{`${i + 1}`}</span>
                    )}
                  </div>
                  <div style={tw('flex flex-col flex-1')}>
                    <div style={tw('flex items-center')}>
                      <span style={{ ...tw('font-bold tracking-tight'), fontSize: titleSize, color: c['card-foreground'] }}>{l.title.slice(0, chars) || ' '}</span>
                      {typing && <div style={{ ...tw('flex w-[6px] h-20 ml-1 rounded-full'), backgroundColor: hl, opacity: caret ? 1 : 0 }} />}
                    </div>
                    <span style={{ fontSize: detailSize, lineHeight: 1.3, color: c['muted-foreground'], marginTop: 12, opacity: det, transform: `translateY(${(1 - det) * 16}px)` }}>{l.detail}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
