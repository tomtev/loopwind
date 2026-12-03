export const meta = {
  name: 'shorts-expectation-vs-reality',
  description: 'A 9:16 expectation-vs-reality short for founders and makers: two cards side by side, and for each topic the expectation side draws a big confident chart while the reality side lands a beat later with a flat line, tiny bars or a much smaller number. Three topics swap in turn, each with its own chart style. The topics are a list prop.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 10 },
  props: {
    title: 'string?',
    leftLabel: 'string?',
    rightLabel: 'string?',
    rounds: {
      type: 'list',
      label: 'Topics',
      optional: true,
      min: 3,
      max: 3,
      item: { topic: 'string', expect: 'string', expectNote: 'string', reality: 'string', realityNote: 'string' },
    },
  },
};

const FRAMES = 300;
const X = 72;
const W = 936;
const COL_W = 450;
const GAP = 36;
const CARD_Y = 520;
const CARD_H = 980;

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
  return 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
};

export default function ShortsExpectationVsReality({
  tw,
  fit,
  config,
  frame,
  title = 'Launching a side project',
  leftLabel = 'Expectation',
  rightLabel = 'Reality',
  rounds = [
    { topic: 'Launch day traffic', expect: '50k', expectNote: 'Front page everywhere', reality: '212', realityNote: 'Mostly you, refreshing' },
    { topic: 'Signups in week one', expect: '1,200', expectNote: 'The waitlist converts', reality: '9', realityNote: 'Three are test accounts' },
    { topic: 'Time to build it', expect: '2 weeks', expectNote: 'A weekend MVP, tops', reality: '4 months', realityNote: 'Auth alone took a month' },
  ],
}) {
  const c = config.colors;
  const f = frame % FRAMES;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.22 ? c.primary : c['card-foreground'];
  const list = rounds.slice(0, 3);
  const R0 = 12;
  const PER = 92;
  const intro = easeOut(f / 10);
  const outro = easeIn((f - (FRAMES - 14)) / 14);

  // Each side's content for round r, with its own clock (reality lands a beat later)
  const Side = ({ r, side, lf }) => {
    const rd = list[r];
    const good = side === 0;
    const value = good ? rd.expect : rd.reality;
    const note = good ? rd.expectNote : rd.realityNote;
    const draw = inOut((lf - 6) / 34);
    const col = good ? hl : c['muted-foreground'];
    const kind = r % 3;
    const CH = 540;
    let chart = null;
    if (kind === 0) {
      // Line chart
      const pts = Array.from({ length: 21 }, (_, k) => {
        const x = (k / 20) * (COL_W - 80);
        const y = good ? CH - 30 - Math.pow(k / 20, 2.6) * (CH - 70) : CH - 40 - Math.abs(Math.sin(k * 1.7)) * 14 - (k === 3 ? 30 : 0);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      }).join(' ');
      chart = (
        <div style={{ ...tw('flex overflow-hidden'), width: (COL_W - 80) * draw + 6, height: CH }}>
          <svg width={COL_W - 80} height={CH} viewBox={`0 0 ${COL_W - 80} ${CH}`}>
            <polyline points={pts} stroke={col} strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      );
    } else if (kind === 1) {
      const hs = good ? [0.25, 0.4, 0.58, 0.78, 1] : [0.06, 0.03, 0.05, 0.02, 0.04];
      chart = (
        <div style={{ ...tw('flex items-end gap-4'), width: COL_W - 80, height: CH }}>
          {hs.map((h, k) => {
            const g = good ? back((lf - 6 - k * 4) / 14) : easeOut((lf - 6 - k * 4) / 14);
            return <div key={k} style={{ ...tw('flex flex-1 rounded-[14px]'), height: Math.max(8, (CH - 20) * h * g), backgroundColor: col }} />;
          })}
        </div>
      );
    } else {
      // Progress: a calendar of weeks filling up
      const weeks = good ? 2 : 16;
      chart = (
        <div style={{ ...tw('flex flex-wrap content-end gap-3'), width: COL_W - 80, height: CH }}>
          {Array.from({ length: 16 }, (_, k) => {
            const on = k < weeks && clamp((lf - 6 - k * 2) / 6) > 0;
            return <div key={k} style={{ ...tw(`flex rounded-[14px] ${on ? '' : 'bg-muted'}`), width: (COL_W - 80 - 36) / 4, height: 112, backgroundColor: on ? col : undefined, opacity: on ? 1 : 0.6 }} />;
          })}
        </div>
      );
    }
    const vIn = back((lf - 26) / 14);
    return (
      <div style={tw('flex flex-col w-full h-full')}>
        <div style={{ ...tw('flex'), height: CH }}>{chart}</div>
        <div style={{ ...tw('flex mt-10'), height: 130, opacity: clamp(vIn), transform: `scale(${0.7 + 0.3 * vIn})`, transformOrigin: '0 50%' }}>
          <span style={{ ...fit(value, { width: COL_W - 80, height: 130, lines: 1, max: 120, min: 40, className: 'font-bold tracking-tighter leading-none' }), color: good ? hl : c['card-foreground'] }}>{value}</span>
        </div>
        <div style={{ ...tw('flex mt-4'), height: 110, opacity: easeOut((lf - 34) / 12) }}>
          <span style={fit(note, { width: COL_W - 80, height: 110, lines: 2, max: 36, min: 20, className: 'leading-snug text-muted-foreground' })}>{note}</span>
        </div>
      </div>
    );
  };

  const cur = Math.max(0, Math.min(list.length - 1, Math.floor((f - R0) / PER)));
  const rf = f - R0 - cur * PER;
  const topicIn = easeOut(rf / 12);

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute w-full h-full'), opacity: intro * (1 - outro) }}>
        <div style={{ ...tw('flex flex-col absolute'), left: X, top: 200, width: W }}>
          <span style={fit(title, { width: W, max: 40, min: 22, className: 'text-muted-foreground' })}>{title}</span>
          <div style={{ ...tw('flex mt-2'), height: 120, opacity: topicIn, transform: `translateY(${(1 - topicIn) * 30}px)` }}>
            <span style={fit(list[cur].topic, { width: W, height: 120, lines: 1, max: 96, min: 44, className: 'font-bold tracking-tighter leading-tight text-foreground' })}>{list[cur].topic}</span>
          </div>
        </div>

        {[0, 1].map((side) => {
          const lag = side === 1 ? 14 : 0;
          const left = X + side * (COL_W + GAP);
          const ent = easeOut((f - 2 - side * 4) / 14);
          return (
            <div key={side} style={{ ...tw('flex flex-col absolute rounded-[40px] bg-card overflow-hidden'), left, top: CARD_Y, width: COL_W, height: CARD_H, opacity: ent, transform: `translateY(${(1 - ent) * 60}px)`, boxShadow: '0 30px 60px rgba(0,0,0,0.25)' }}>
              <div style={tw('flex items-center gap-4 px-10 pt-10')}>
                <div style={{ ...tw('flex w-[18px] h-[18px] rounded-[5px]'), backgroundColor: side === 0 ? hl : c['muted-foreground'] }} />
                <span style={fit(side === 0 ? leftLabel : rightLabel, { width: COL_W - 120, max: 38, min: 20, className: 'font-bold text-card-foreground' })}>{side === 0 ? leftLabel : rightLabel}</span>
              </div>
              <div style={tw('flex relative flex-1 mx-10 mt-8 overflow-hidden')}>
                {list.map((_, r) => {
                  const lf = f - R0 - r * PER - lag;
                  const show = r === cur || (r === cur - 1 && rf < 20);
                  if (!show) return null;
                  const outT = r < cur ? inOut((rf - lag * 0.5) / 14) : 0;
                  const inT = r === cur && r > 0 ? inOut((rf - lag * 0.5) / 14) : 1;
                  const y = r < cur ? -outT * 900 : (1 - inT) * 900;
                  return (
                    <div key={r} style={{ ...tw('flex absolute'), left: 0, top: 0, width: COL_W - 80, height: 800, transform: `translateY(${y}px)` }}>
                      <Side r={r} side={side} lf={r === cur && r > 0 ? lf - 4 : lf} />
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        {/* Round dots */}
        <div style={{ ...tw('flex gap-3 absolute justify-center'), left: X, top: CARD_Y + CARD_H + 44, width: W }}>
          {list.map((_, r) => (
            <div key={r} style={{ ...tw(`flex h-[8px] rounded-full ${r === cur ? 'bg-foreground' : 'bg-muted'}`), width: r === cur ? 56 : 24 }} />
          ))}
        </div>
      </div>
    </div>
  );
}
