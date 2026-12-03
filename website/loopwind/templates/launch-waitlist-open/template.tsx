export const meta = {
  name: 'launch-waitlist-open',
  description: 'Waitlist opening: the waitlist card counts people joining and your place in line counting down to next, then the card splits open like two doors to reveal the welcome screen and the get-started button',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 9 },
  props: {
    product: 'string?',
    headline: 'string?',
    sub: 'string?',
    waiting: 'number?',
    startSpot: 'number?',
    welcome: 'string?',
    button: 'string?',
  },
};

function rgb(c) {
  const h = String(c || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return [128, 128, 128];
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
}
const brightness = (c) => { const [r, g, b] = rgb(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
const alpha = (c, a) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${a})`; };
const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => 1 - Math.pow(1 - clamp(t), 3);
const inOut = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

const CARD = { x: 600, y: 56, w: 540, h: 518 };

export default function LaunchWaitlistOpen({
  tw, fit, frame, config, counter,
  product = 'Beacon',
  headline = 'The waitlist is open',
  sub = 'Everyone in line gets in today, in the order they joined.',
  waiting = 14206,
  startSpot = 3482,
  welcome = 'You are in',
  button = 'Open Beacon',
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c.foreground;
  const hlBg = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.2 ? c.primary : c.foreground;

  const run = inOut((ms - 300) / 3000);
  const people = Math.round(waiting * (0.86 + 0.14 * run));
  const prevPeople = Math.round(waiting * (0.86 + 0.14 * inOut((ms - 333) / 3000)));
  const spot = Math.max(1, Math.round(startSpot * (1 - run) + 1 * run));
  const prevSpot = Math.max(1, Math.round(startSpot * (1 - inOut((ms - 333) / 3000)) + inOut((ms - 333) / 3000)));
  const nextT = ease((ms - 3200) / 300);
  const open = inOut((ms - 3700) / 900) * (1 - inOut((ms - 7900) / 800));
  const numFade = Math.min(ease(ms / 300), 1 - ease((ms - 8700) / 250));
  const btnT = ease((ms - 4300) / 500) * (1 - ease((ms - 7700) / 300));
  const press = ms > 5600 && ms < 5780 ? 0.95 : 1;

  const COLS = 22, ROWS = 6;
  const filled = Math.round(COLS * ROWS * (0.55 + 0.45 * run));

  const DoorFace = () => (
    <div style={{ display: 'flex', flexDirection: 'column', width: CARD.w, height: CARD.h, padding: 36 }}>
      <div style={tw('flex items-center justify-between')}>
        <span style={tw('text-xl font-semibold text-foreground')}>Waitlist</span>
        <div style={tw('flex items-center gap-2')}>
          <div style={{ display: 'flex', width: 10, height: 10, borderRadius: 5, backgroundColor: hl }} />
          <span style={tw('text-lg text-muted-foreground')}>Opens today, 10:00</span>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14, marginTop: 30, opacity: numFade }}>
        <div style={{ display: 'flex', fontSize: 76, fontWeight: 700, letterSpacing: -3, color: c.foreground, lineHeight: 1 }}>{counter(people, { previous: prevPeople })}</div>
        <span style={tw('text-xl text-muted-foreground mb-2')}>people waiting</span>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 30, width: COLS * 20 }}>
        {Array.from({ length: COLS * ROWS }).map((_, i) => (
          <div key={i} style={{ display: 'flex', width: 12, height: 12, borderRadius: 6, backgroundColor: i < filled ? c['muted-foreground'] : c.border }} />
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto', padding: '18px 22px', borderRadius: 16, backgroundColor: c.muted }}>
        <span style={tw('text-xl text-muted-foreground')}>Your place in line</span>
        <div style={{ display: 'flex', position: 'relative', height: 40, width: 200, justifyContent: 'flex-end', alignItems: 'center', opacity: numFade }}>
          <div style={{ display: 'flex', position: 'absolute', right: 0, fontSize: 34, fontWeight: 700, color: c.foreground, opacity: 1 - nextT }}>{counter(spot, { previous: prevSpot, prefix: '#' })}</div>
          <span style={{ position: 'absolute', right: 0, fontSize: 34, fontWeight: 700, color: hl, opacity: nextT }}>Next</span>
        </div>
      </div>
    </div>
  );

  const half = CARD.w / 2;
  return (
    <div style={{ ...tw('flex w-full h-full bg-background'), position: 'relative' }}>
      {/* Left copy */}
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', position: 'absolute', left: 64, top: 56, width: 470, height: CARD.h }}>
        <div style={tw('flex items-center gap-3')}>
          <svg width="30" height="30" viewBox="0 0 30 30"><circle cx="15" cy="15" r="13" fill={hlBg} /><circle cx="15" cy="15" r="5" fill={hlBg === c.primary ? c['primary-foreground'] : c.background} /></svg>
          <span style={tw('text-2xl font-bold text-foreground tracking-tight')}>{product}</span>
        </div>
        <span style={{ ...fit(headline, { width: 470, lines: 3, max: 76, min: 36, className: 'font-bold text-foreground tracking-tighter leading-none' }), marginTop: 26 }}>{headline}</span>
        <span style={{ ...fit(sub, { width: 440, lines: 3, max: 24, min: 15, className: 'text-muted-foreground leading-snug' }), marginTop: 20 }}>{sub}</span>
      </div>

      {/* Behind the doors */}
      <div style={{ ...tw('flex flex-col items-center justify-center bg-card border border-border rounded-3xl'), position: 'absolute', left: CARD.x, top: CARD.y, width: CARD.w, height: CARD.h }}>
        <div style={{ display: 'flex', width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center', backgroundColor: hl, opacity: btnT, transform: `scale(${0.7 + 0.3 * btnT})` }}>
          <svg width="40" height="40" viewBox="0 0 20 20"><path d="M4 10.5 L8.5 15 L16 6" stroke={c['primary-foreground']} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
        <span style={{ ...fit(welcome, { width: 440, max: 60, min: 28, className: 'font-bold text-foreground tracking-tighter text-center' }), marginTop: 26, opacity: btnT }}>{welcome}</span>
        <span style={{ ...tw('text-xl text-muted-foreground mt-3'), opacity: btnT }}>{`Your ${product} workspace is ready`}</span>
        <div style={{ display: 'flex', marginTop: 34, padding: '16px 36px', borderRadius: 14, backgroundColor: hl, opacity: btnT, transform: `scale(${press}) translateY(${(1 - btnT) * 12}px)` }}>
          <span style={{ ...fit(button, { width: 300, max: 24, min: 15, className: 'font-semibold' }), color: c['primary-foreground'] }}>{button}</span>
        </div>
      </div>

      {/* Doors, clipped to the card */}
      <div style={{ display: 'flex', position: 'absolute', left: CARD.x, top: CARD.y, width: CARD.w, height: CARD.h, overflow: 'hidden', borderRadius: 24 }}>
      {[0, 1].map((side) => (
        <div key={side} style={{ display: 'flex', position: 'absolute', left: side * half + (side ? 1 : -1) * open * (half + 10), top: 0, width: half, height: CARD.h, overflow: 'hidden', backgroundColor: c.card, border: `1px solid ${c.border}`, borderRadius: side ? '0 24px 24px 0' : '24px 0 0 24px', boxShadow: open > 0.02 ? '0 20px 50px rgba(0,0,0,0.35)' : 'none' }}>
          <div style={{ display: 'flex', position: 'absolute', left: side ? -half : 0, top: -1 }}>
            <DoorFace />
          </div>
        </div>
      ))}
      </div>
    </div>
  );
}
