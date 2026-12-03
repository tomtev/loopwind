export const meta = {
  name: 'story-bts-slideshow',
  description: 'A 9:16 behind-the-scenes story slideshow: four illustrated shots (a whiteboard full of sticky notes, a desk with code and charts, a team call grid, and the moment it ships) each drift in slowly under their own progress segment, with a solid caption card that swaps for every shot. No photos needed; captions are a list prop.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 10 },
  props: {
    account: 'string?',
    time: 'string?',
    title: 'string?',
    slides: { type: 'list', label: 'Slides', optional: true, min: 2, max: 4, item: { caption: 'string', note: 'string?' } },
    shipLabel: 'string?',
  },
};

const FRAMES = 300;
const X = 72;
const W = 936;
const PH = { x: 48, y: 300, w: 984, h: 1180 };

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
const inOut = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const back = (t) => {
  t = clamp(t);
  return 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
};

export default function StoryBtsSlideshow({
  tw,
  fit,
  config,
  frame,
  account = 'fieldwork',
  time = '6h',
  title = 'Behind the scenes of v3',
  slides = [
    { caption: 'Week 1: the whiteboard phase', note: '47 sticky notes, 3 survived' },
    { caption: 'Week 4: making it fast', note: 'Load time from 2.1s to 0.4s' },
    { caption: 'Every Friday: show and tell', note: 'Six people, one shared screen' },
    { caption: 'Today: it ships', note: 'Thank you for waiting' },
  ],
  shipLabel = 'Deployed to production',
}) {
  const c = config.colors;
  const f = frame % FRAMES;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.22 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const hlC = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.22 ? 'primary' : 'card-foreground';
  const hlCFg = hlC === 'primary' ? 'primary-foreground' : 'card';
  const list = slides.slice(0, 4);
  const n = list.length;
  const PER = FRAMES / n;
  const idx = Math.min(n - 1, Math.floor(f / PER));
  const lf = f - idx * PER;
  const XF = 10; // crossfade frames

  // Shot illustrations, each drawn inside the photo frame (PH.w x PH.h)
  const Whiteboard = ({ t }) => {
    const notes = [
      [90, 140, -6, 'primary'], [330, 110, 4, 'secondary'], [580, 160, -3, 'secondary'], [130, 420, 5, 'secondary'],
      [400, 390, -4, 'primary'], [650, 450, 6, 'secondary'], [220, 700, -5, 'secondary'], [520, 690, 3, 'secondary'], [740, 760, -2, 'primary'],
    ];
    return (
      <div style={tw('flex w-full h-full relative bg-muted')}>
        <div style={{ ...tw('flex absolute rounded-[28px] bg-card'), left: 50, top: 60, width: PH.w - 100, height: PH.h - 220, boxShadow: '0 20px 40px rgba(0,0,0,0.25)' }} />
        {notes.map(([x, y, r, tone], k) => {
          const pop = back((t - 4 - k * 2) / 10);
          const solid = tone === 'primary' ? `bg-${hlC}` : 'bg-secondary';
          return (
            <div key={k} style={{ ...tw(`flex flex-col gap-3 absolute rounded-[10px] p-5 ${solid}`), left: x, top: y, width: 200, height: 200, transform: `rotate(${r}deg) scale(${pop})`, boxShadow: '0 10px 20px rgba(0,0,0,0.25)' }}>
              {[0.9, 0.7, 0.5].map((w, j) => (
                <div key={j} style={{ ...tw(`flex h-[12px] rounded-full ${tone === 'primary' ? `bg-${hlCFg}` : 'bg-muted-foreground'}`), width: `${w * 100}%`, opacity: 0.7 }} />
              ))}
            </div>
          );
        })}
        <svg width={PH.w} height={PH.h} viewBox={`0 0 ${PH.w} ${PH.h}`} style={{ position: 'absolute', left: 0, top: 0 }}>
          <path d="M300 250 C 360 300, 380 330, 420 400" stroke={c['muted-foreground']} strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M560 560 C 520 620, 500 650, 470 690" stroke={c['muted-foreground']} strokeWidth="5" fill="none" strokeLinecap="round" />
        </svg>
        <div style={{ ...tw('flex absolute rounded-[10px] bg-secondary'), left: 120, top: PH.h - 140, width: 260, height: 40 }} />
      </div>
    );
  };

  const Desk = ({ t }) => (
    <div style={tw('flex w-full h-full relative bg-muted')}>
      {/* Two monitors */}
      {[0, 1].map((m) => (
        <div key={m} style={{ ...tw('flex flex-col absolute rounded-[24px] bg-card p-7 gap-4'), left: 50 + m * 450, top: 120 + m * 30, width: 430, height: 560, transform: `rotate(${m ? 3 : -2}deg)`, boxShadow: '0 24px 50px rgba(0,0,0,0.3)' }}>
          {m === 0
            ? Array.from({ length: 11 }, (_, k) => {
                const show = clamp((t - 4 - k * 2) / 4);
                return <div key={k} style={{ ...tw(`flex h-[14px] rounded-full ${k % 4 === 1 ? `bg-${hlC}` : 'bg-muted-foreground'}`), width: `${30 + ((k * 37) % 55)}%`, marginLeft: (k % 3) * 24, opacity: 0.8 * show }} />;
              })
            : [
                <span key="t" style={tw('text-[30px] font-bold text-card-foreground')}>p95 load</span>,
                <div key="c" style={tw('flex items-end gap-3 flex-1')}>
                  {[1, 0.9, 0.75, 0.5, 0.32, 0.2].map((v, k) => (
                    <div key={k} style={{ ...tw(`flex flex-1 rounded-[8px] ${k === 5 ? `bg-${hlC}` : 'bg-border'}`), height: Math.max(0, 360 * v * easeOut((t - 6 - k * 3) / 12)) }} />
                  ))}
                </div>,
              ]}
        </div>
      ))}
      {/* Keyboard */}
      <div style={{ ...tw('flex flex-wrap absolute rounded-[20px] bg-card p-5 gap-2'), left: 160, top: 790, width: 640, height: 210, transform: 'rotate(-1deg)', boxShadow: '0 16px 30px rgba(0,0,0,0.25)' }}>
        {Array.from({ length: 36 }, (_, k) => (
          <div key={k} style={tw(`flex w-[44px] h-[44px] rounded-[8px] ${k === 22 && Math.floor(t / 6) % 2 ? `bg-${hlC}` : 'bg-secondary'}`)} />
        ))}
      </div>
      {/* Mug */}
      <div style={{ ...tw('flex absolute rounded-[22px] bg-secondary'), left: 840, top: 830, width: 100, height: 130 }} />
      <div style={{ ...tw('flex absolute rounded-[14px] bg-secondary'), left: 920, top: 860, width: 46, height: 60 }} />
    </div>
  );

  const Call = ({ t }) => {
    const names = ['MO', 'DP', 'LH', 'AO', 'JK', 'RB'];
    const speaking = Math.floor(t / 22) % names.length;
    return (
      <div style={tw('flex w-full h-full relative bg-muted')}>
        <div style={{ ...tw('flex flex-wrap absolute gap-5'), left: 50, top: 80, width: PH.w - 100 }}>
          {names.map((nm, k) => (
            <div key={k} style={{ ...tw('flex items-center justify-center relative rounded-[28px] bg-card'), width: (PH.w - 100 - 20) / 2, height: 300, opacity: easeOut((t - 2 - k * 2) / 10) }}>
              <div style={tw(`flex items-center justify-center w-[130px] h-[130px] rounded-[36px] ${k === speaking ? `bg-${hlC}` : 'bg-secondary'}`)}>
                <span style={tw(`text-[52px] font-bold ${k === speaking ? `text-${hlCFg}` : 'text-secondary-foreground'}`)}>{nm}</span>
              </div>
              {k === speaking && (
                <div style={{ ...tw('flex items-end gap-[5px] absolute'), right: 30, bottom: 30, height: 40 }}>
                  {[0, 1, 2].map((b) => (
                    <div key={b} style={{ ...tw(`flex w-[8px] rounded-full bg-${hlC}`), height: 12 + 26 * (0.5 + 0.5 * Math.sin(t * 0.9 + b * 2)) }} />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  const Ship = ({ t }) => {
    const lines = ['Building', 'Running 1,284 tests', 'Migrating database', 'Warming caches'];
    const doneAll = t > 26;
    const pop = back((t - 26) / 12);
    return (
      <div style={tw('flex w-full h-full relative bg-muted')}>
        <div style={{ ...tw('flex flex-col absolute rounded-[28px] bg-card p-10 gap-6'), left: 70, top: 120, width: PH.w - 140, boxShadow: '0 24px 50px rgba(0,0,0,0.3)' }}>
          {lines.map((l, k) => {
            const ok = t > 4 + k * 5;
            return (
              <div key={k} style={tw('flex items-center gap-5')}>
                <div style={tw(`flex items-center justify-center w-[48px] h-[48px] rounded-[14px] ${ok ? `bg-${hlC}` : 'bg-secondary'}`)}>
                  {ok && (
                    <svg width="28" height="28" viewBox="0 0 24 24">
                      <path d="M5 12.5l4.5 4.5L19 7.5" stroke={c[hlCFg]} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
                <span style={{ fontSize: 34, fontFamily: 'monospace', color: c['card-foreground'], opacity: ok ? 1 : 0.5 }}>{l}</span>
              </div>
            );
          })}
        </div>
        <div style={{ ...tw(`flex items-center justify-center absolute rounded-[32px] bg-${hlC}`), left: 120, top: 620, width: PH.w - 240, height: 200, opacity: clamp(pop), transform: `scale(${doneAll ? pop : 0}) rotate(-2deg)`, boxShadow: '0 24px 50px rgba(0,0,0,0.35)' }}>
          <span style={fit(shipLabel, { width: PH.w - 320, max: 56, min: 28, className: `font-bold text-${hlCFg}` })}>{shipLabel}</span>
        </div>
        {doneAll &&
          Array.from({ length: 18 }, (_, k) => {
            const tt = (t - 28) / 40;
            const a = (k / 18) * Math.PI * 2;
            const x = PH.w / 2 + Math.cos(a) * 520 * easeOut(tt);
            const y = 720 + Math.sin(a) * 300 * easeOut(tt) + 300 * tt * tt;
            return <div key={k} style={{ ...tw(`flex absolute rounded-[3px] ${k % 2 ? `bg-${hlC}` : 'bg-card-foreground'}`), left: x, top: y, width: 16, height: 26, opacity: 1 - clamp((tt - 0.7) / 0.4), transform: `rotate(${k * 40 + tt * 400}deg)` }} />;
          })}
      </div>
    );
  };

  const shots = [Whiteboard, Desk, Call, Ship];

  const Shot = ({ k, lt, alpha }) => {
    const S = shots[k % shots.length];
    const zoom = 1 + 0.07 * inOut(lt / PER);
    return (
      <div style={{ ...tw('flex absolute rounded-[44px] overflow-hidden'), left: PH.x, top: PH.y, width: PH.w, height: PH.h, opacity: alpha }}>
        <div style={{ ...tw('flex w-full h-full'), transform: `scale(${zoom})` }}>
          <S t={lt} />
        </div>
      </div>
    );
  };

  const prevAlpha = lf < XF && idx > 0 ? 1 : 0;
  const capIn = back((lf - 6) / 14);

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      {prevAlpha > 0 && <Shot k={idx - 1} lt={PER + lf} alpha={1} />}
      <Shot k={idx} lt={lf} alpha={idx === 0 && f < XF ? easeOut(f / XF) : easeOut(lf / XF)} />

      {/* Caption card */}
      <div
        style={{
          ...tw('flex flex-col absolute rounded-[28px] bg-card px-10 py-8'),
          left: X,
          top: PH.y + PH.h - 90,
          width: 760,
          opacity: clamp(capIn * 2),
          transform: `translateY(${(1 - capIn) * 40}px) rotate(-1.5deg)`,
          boxShadow: '0 24px 50px rgba(0,0,0,0.35)',
        }}
      >
        <span style={fit(list[idx].caption, { width: 680, max: 46, min: 24, className: 'font-bold tracking-tight text-card-foreground' })}>{list[idx].caption}</span>
        {list[idx].note ? <span style={fit(list[idx].note, { width: 680, max: 30, min: 18, className: 'text-muted-foreground' })}>{list[idx].note}</span> : null}
      </div>

      {/* Story chrome: one segment per shot */}
      <div style={{ ...tw('flex gap-3 absolute'), left: 32, top: 40, width: 1016 }}>
        {list.map((_, k) => {
          const fill = k < idx ? 1 : k === idx ? clamp(lf / PER) : 0;
          return (
            <div key={k} style={tw('flex flex-1 h-[8px] rounded-full relative overflow-hidden')}>
              <div style={{ ...tw('flex absolute w-full h-full bg-foreground'), left: 0, top: 0, opacity: 0.25 }} />
              <div style={{ ...tw('flex h-full bg-foreground'), width: `${fill * 100}%` }} />
            </div>
          );
        })}
      </div>
      <div style={{ ...tw('flex items-center gap-5 absolute'), left: 32, top: 82, width: 1016 }}>
        <div style={tw(`flex items-center justify-center w-[76px] h-[76px] rounded-[22px] bg-${hl}`)}>
          <span style={tw(`text-[38px] font-bold text-${hlFg}`)}>{String(account)[0].toUpperCase()}</span>
        </div>
        <div style={tw('flex flex-col flex-1')}>
          <div style={tw('flex items-center gap-4')}>
            <span style={fit(account, { width: 400, max: 36, min: 22, className: 'font-bold text-foreground' })}>{account}</span>
            <span style={tw('text-[32px] text-muted-foreground')}>{time}</span>
          </div>
          <span style={fit(title, { width: 760, max: 28, min: 18, className: 'text-muted-foreground' })}>{title}</span>
        </div>
        <svg width="44" height="44" viewBox="0 0 24 24">
          <path d="M6 6l12 12M18 6L6 18" stroke={c.foreground} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
}
