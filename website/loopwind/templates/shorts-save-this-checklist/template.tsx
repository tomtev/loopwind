export const meta = {
  name: 'shorts-save-this-checklist',
  description: 'A 9:16 "save this for later" checklist short: a tall checklist card ticks its items off one by one and scrolls along with the progress count, then a finger taps the save button, the bookmark fills and a saved toast slides up. The title and items are props.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 10 },
  props: {
    hook: 'string?',
    title: 'string?',
    author: 'string?',
    items: { type: 'list', label: 'Items', optional: true, min: 4, max: 12, item: { text: 'string', detail: 'string?' } },
    saveLabel: 'string?',
    savedLabel: 'string?',
  },
};

const FRAMES = 300;
const X = 72;
const W = 936;
const CARD_Y = 400;
const CARD_H = 1160;
const ROW = 124;
const HEAD = 190;

function rgb(c) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
const brightness = (c) => {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => Math.pow(clamp(t), 2.4);
const inOut = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const back = (t) => {
  t = clamp(t);
  return 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
};

export default function ShortsSaveThisChecklist({
  tw,
  fit,
  config,
  frame,
  pointer,
  hook = 'Save this before your next launch',
  title = 'Pre-launch checklist',
  author = 'from the Shipwright team',
  items = [
    { text: 'Write the one-line pitch', detail: 'If it takes two lines, cut it' },
    { text: 'Set up the waitlist page', detail: 'One field: email' },
    { text: 'Record a 30-second demo', detail: 'No music, just the product' },
    { text: 'Draft the launch post', detail: 'Problem, demo, ask' },
    { text: 'Line up five early users', detail: 'Ask them to reply, not like' },
    { text: 'Test signup on a phone', detail: 'Most people will' },
    { text: 'Add an onboarding email', detail: 'Sent ten minutes after signup' },
    { text: 'Pick one metric to watch', detail: 'Activation beats signups' },
    { text: 'Schedule the follow-up', detail: 'Day 3 and day 7' },
    { text: 'Sleep the night before', detail: 'Seriously' },
  ],
  saveLabel = 'Save',
  savedLabel = 'Saved to your collection',
}) {
  const c = config.colors;
  const f = frame % FRAMES;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.22 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const hlBg = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.22 ? 'primary' : 'foreground';
  const hlBgFg = hlBg === 'primary' ? 'primary-foreground' : 'background';
  const list = items.slice(0, 12);
  const n = list.length;

  const T0 = 22;
  const PER = Math.min(18, Math.floor(170 / n));
  const checkAt = (k) => T0 + k * PER;
  const done = list.filter((_, k) => f >= checkAt(k) + 4).length;
  // Scroll so the item being checked stays about a third of the way down
  const visible = (CARD_H - HEAD) / ROW;
  const maxScroll = Math.max(0, n * ROW - (CARD_H - HEAD) + 40);
  const pos = clamp((f - T0) / (n * PER)) * n;
  const target = Math.min(maxScroll, Math.max(0, (pos - visible * 0.35) * ROW));
  const back2top = inOut((f - (T0 + n * PER + 10)) / 26);
  const scroll = target * (1 - back2top);

  const TAP = T0 + n * PER + 40;
  const saved = f >= TAP;
  const tapPop = back((f - TAP) / 10);
  const toast = easeOut((f - TAP - 6) / 14) * (1 - easeIn((f - (FRAMES - 30)) / 14));
  const intro = easeOut(f / 10);
  const outro = easeIn((f - (FRAMES - 14)) / 14);

  const BTN = { x: X + W - 230, y: 196, w: 230, h: 96 };

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute w-full h-full'), opacity: intro * (1 - outro) }}>
        {/* Hook + save button */}
        <div style={{ ...tw('flex absolute items-center'), left: X, top: 190, width: W - 260, height: 180 }}>
          <span style={fit(hook, { width: W - 260, height: 180, lines: 3, max: 56, min: 28, className: 'font-bold tracking-tight leading-tight text-foreground' })}>{hook}</span>
        </div>
        <div
          style={{
            ...tw(`flex items-center justify-center gap-3 absolute rounded-[28px] ${saved ? `bg-${hlBg}` : 'bg-card'}`),
            left: BTN.x,
            top: BTN.y + 40,
            width: BTN.w,
            height: BTN.h,
            transform: `scale(${saved ? 0.9 + 0.1 * tapPop : 1})`,
          }}
        >
          <svg width="40" height="40" viewBox="0 0 24 24">
            <path d="M6 3h12v18l-6-4.5L6 21z" stroke={saved ? c[hlBgFg] : c['card-foreground']} fill={saved ? c[hlBgFg] : 'none'} strokeWidth="2" strokeLinejoin="round" />
          </svg>
          <span style={fit(saveLabel, { width: 120, max: 34, min: 18, className: `font-bold ${saved ? `text-${hlBgFg}` : 'text-card-foreground'}` })}>{saveLabel}</span>
        </div>

        {/* The checklist */}
        <div style={{ ...tw('flex flex-col absolute rounded-[40px] bg-card overflow-hidden'), left: X, top: CARD_Y, width: W, height: CARD_H, boxShadow: '0 30px 60px rgba(0,0,0,0.25)', opacity: easeOut((f - 2) / 12), transform: `translateY(${(1 - easeOut((f - 2) / 14)) * 60}px)` }}>
          <div style={{ ...tw('flex items-center justify-between px-12'), height: HEAD }}>
            <div style={tw('flex flex-col')}>
              <span style={fit(title, { width: 600, max: 56, min: 28, className: 'font-bold tracking-tight text-card-foreground' })}>{title}</span>
              <span style={fit(author, { width: 600, max: 28, min: 18, className: 'text-muted-foreground' })}>{author}</span>
            </div>
            <span style={tw(`text-[48px] font-bold tracking-tight text-${hl}`)}>{`${done}/${n}`}</span>
          </div>
          <div style={tw('flex w-full h-[8px] bg-border')}>
            <div style={{ ...tw(`flex h-full bg-${hl}`), width: `${(done / n) * 100}%` }} />
          </div>
          <div style={tw('flex flex-col relative flex-1 overflow-hidden')}>
            <div style={{ ...tw('flex flex-col absolute px-12 pt-4'), left: 0, top: -scroll, width: W }}>
              {list.map((it, k) => {
                const t = back((f - checkAt(k)) / 10);
                const on = f >= checkAt(k);
                const strike = easeOut((f - checkAt(k) - 4) / 10);
                return (
                  <div key={k} style={{ ...tw('flex items-center gap-8'), height: ROW }}>
                    <div style={tw(`flex items-center justify-center w-[64px] h-[64px] rounded-[18px] ${on ? `bg-${hl}` : 'bg-border'}`)}>
                      <svg width="38" height="38" viewBox="0 0 24 24" style={{ opacity: on ? 1 : 0, transform: `scale(${on ? t : 0})` }}>
                        <path d="M5 12.5l4.5 4.5L19 7.5" stroke={c[hlFg]} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <div style={tw('flex flex-col flex-1')}>
                      <div style={tw('flex relative self-start')}>
                        <span style={{ ...fit(it.text, { width: 720, max: 40, min: 22, className: 'font-bold text-card-foreground' }), opacity: 1 - 0.45 * strike }}>{it.text}</span>
                        <div style={{ ...tw('flex absolute bg-muted-foreground'), left: 0, top: '52%', height: 3, width: `${strike * 100}%`, opacity: 0.8 }} />
                      </div>
                      {it.detail ? <span style={{ ...fit(it.detail, { width: 720, max: 28, min: 18, className: 'text-muted-foreground' }), opacity: 1 - 0.3 * strike }}>{it.detail}</span> : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Saved toast */}
        <div style={{ ...tw(`flex items-center gap-5 absolute px-10 rounded-[28px] bg-${hlBg}`), left: X + 60, top: 1420, width: W - 120, height: 110, opacity: toast, transform: `translateY(${(1 - toast) * 80}px)`, boxShadow: '0 24px 50px rgba(0,0,0,0.3)' }}>
          <svg width="40" height="40" viewBox="0 0 24 24">
            <path d="M6 3h12v18l-6-4.5L6 21z" fill={c[hlBgFg]} />
          </svg>
          <span style={fit(savedLabel, { width: W - 280, max: 36, min: 20, className: `font-bold text-${hlBgFg}` })}>{savedLabel}</span>
        </div>

        <div style={{ ...tw('flex absolute w-full h-full'), left: 0, top: 0, opacity: easeOut((f - TAP + 28) / 8) * (1 - easeOut((f - TAP - 22) / 10)) }}>
        {pointer([
          { x: 900, y: 1700 },
          { x: 900, y: 1700, at: ((TAP - 26) / 30) * 1000 },
          { x: BTN.x + BTN.w / 2 + 10, y: BTN.y + 40 + BTN.h / 2 + 6, at: (TAP / 30) * 1000, click: true },
          { x: 960, y: 1760, at: ((TAP + 30) / 30) * 1000 },
        ], { type: 'touch', size: 64, color: c.foreground, outline: c.background })}
        </div>
      </div>
    </div>
  );
}
