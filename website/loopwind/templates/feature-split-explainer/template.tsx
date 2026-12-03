export const meta = {
  name: 'feature-split-explainer',
  description: 'Three features explained side by side: the headline and copy change on the left while the product UI on the right slides from a board to a chart to a timeline, each one animating as it arrives',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 10.5 },
  props: {
    product: 'string?',
    features: { type: 'list', label: 'Features (board, chart, timeline)', min: 3, max: 3, optional: true, item: { label: 'string', title: 'string', body: 'text' } },
  },
};

// ── Colour helpers for the loopwind.json tokens ────────────────────────────
function rgb(c: string) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
function mix(a: string, b: string, t: number) {
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
function brightness(c: string) {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}
const hl = (c: Record<string, string>, surface: string) => (Math.abs(brightness(c.primary) - brightness(surface)) > 0.2 ? c.primary : c.foreground);
const onHl = (c: Record<string, string>, surface: string) => (hl(c, surface) === c.primary ? c['primary-foreground'] : c.background);

// ── Motion helpers ──────────────────────────────────────────────────────────
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outBack = (t: number) => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const ramp = (t: number, from: number, ms: number) => clamp((t - from) / ms);

const defaultFeatures = [
  { label: 'Plan', title: 'Every task, one board', body: 'Drag work from idea to done. Everyone sees the same board, so nobody asks for status.' },
  { label: 'Track', title: 'See where the hours go', body: 'Time rolls up by project automatically. Spot the work that runs over before it does.' },
  { label: 'Ship', title: 'Hit the date you promised', body: 'The timeline moves when the work moves, and flags the tasks that put the launch at risk.' },
];

export default function FeatureSplitExplainer({ tw, fit, split, counter, frame, config, product = 'Cadenza', features = defaultFeatures }) {
  const c = config.colors;
  const t = (frame / meta.video.fps) * 1000;
  const A = hl(c, c.card);
  const onA = onHl(c, c.card);
  const MF = c['muted-foreground'];
  const raised = mix(c.card, c.foreground, 0.05);
  const line = mix(c.card, c.foreground, 0.09);
  const soft = mix(c.card, c.foreground, 0.16);

  const SEG = 3500, PUSH = 650, TOTAL = SEG * 3;
  const swaps = [SEG - PUSH, SEG * 2 - PUSH, SEG * 3 - PUSH]; // 2850, 6350, 9850
  const slot = swaps.reduce((s, at) => s + inOut(ramp(t, at, PUSH)), 0);
  const featureAt = (ms: number) => Math.min(2, Math.floor((ms + PUSH / 2) / SEG)) % 3;
  const activeNow = t >= TOTAL - PUSH / 2 ? 0 : featureAt(t);

  // UI card
  const UX = 900, UY = 150, UW = 900, UH = 780, PAD = 44;
  const IW = UW - 2; // inner width (border)

  // ── Board ──
  const Board = ({ lt }) => {
    const cols = ['To do', 'In progress', 'Done'];
    const cards = [
      ['Onboarding emails', 'Copy'], ['Pricing page A/B', 'Growth'], ['Billing webhooks', 'API'],
      ['Search filters', 'Web'], ['Invite flow polish', 'Design'],
      ['Weekly report', 'Data'], ['Dark mode icons', 'Design'],
    ];
    const colOf = [0, 0, 0, 1, 1, 2, 2];
    const CW = (IW - PAD * 2 - 32) / 3;
    const CARD_H = 136;
    const move = inOut(ramp(lt, 900, 800));
    const lift = Math.sin(Math.PI * clamp((lt - 900) / 800));
    const pos = (col: number, row: number) => ({ x: PAD + col * (CW + 16), y: 150 + row * (CARD_H + 14) });
    const doneCount = 2 + (move > 0.5 ? 1 : 0);
    const rows = [0, 0, 0];
    return (
      <div style={{ display: 'flex', position: 'relative', width: IW, height: UH - 2 }}>
        <div style={{ display: 'flex', position: 'absolute', left: PAD, top: 40, right: PAD, alignItems: 'center' }}>
          <span style={{ fontSize: 30, fontWeight: 700, color: c.foreground, flex: 1 }}>Sprint 14</span>
          {[0, 1, 2].map((k) => (
            <div key={k} style={{ display: 'flex', width: 40, height: 40, borderRadius: 20, marginLeft: -10, backgroundColor: mix(c.card, c.foreground, 0.14 + k * 0.07), border: `3px solid ${c.card}` }} />
          ))}
        </div>
        {cols.map((col, i) => (
          <div key={i} style={{ display: 'flex', position: 'absolute', left: PAD + i * (CW + 16), top: 104, width: CW, alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 20, fontWeight: 600, color: MF }}>{col}</span>
            <span style={{ fontSize: 20, color: MF }}>{i === 2 ? doneCount : i === 1 ? 2 - (move > 0.5 ? 1 : 0) : 3}</span>
          </div>
        ))}
        {cols.map((_, i) => (
          <div key={i} style={{ display: 'flex', position: 'absolute', left: PAD + i * (CW + 16) - 8, top: 140, width: CW + 16, height: UH - 190, borderRadius: 18, backgroundColor: raised }} />
        ))}
        {cards.map(([title, tag], k) => {
          const moving = k === 3;
          let col = colOf[k];
          const row = rows[col]++;
          let { x, y } = pos(col, row);
          if (moving) {
            const to = pos(2, 2);
            x = x + (to.x - x) * move;
            y = y + (to.y - y) * move;
          }
          if (k === 4 && move > 0) y = pos(1, 1).y + (pos(1, 0).y - pos(1, 1).y) * inOut(ramp(lt, 1500, 400));
          return (
            <div key={k} style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: x, top: y, width: CW - 16, height: CARD_H, padding: '18px 20px', justifyContent: 'space-between', borderRadius: 14, backgroundColor: c.card, border: `${moving ? 2 : 1}px solid ${moving ? mix(c.border, A, Math.max(lift, move > 0.99 ? 0 : lift)) : c.border}`, transform: `rotate(${moving ? lift * 3 : 0}deg) scale(${1 + (moving ? lift * 0.04 : 0)})`, boxShadow: moving ? `0 ${10 + lift * 24}px ${20 + lift * 30}px rgba(0,0,0,${0.12 + lift * 0.2})` : 'none' }}>
              <span style={{ fontSize: 21, fontWeight: 600, color: c.foreground }}>{title}</span>
              <div style={tw('flex items-center gap-2')}>
                <div style={{ display: 'flex', width: 10, height: 10, borderRadius: 5, backgroundColor: k === 3 || colOf[k] === 2 ? A : soft }} />
                <span style={{ fontSize: 16, color: MF }}>{tag}</span>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  // ── Chart ──
  const Chart = ({ lt }) => {
    const bars = [46, 62, 38, 88, 54, 30, 70];
    const names = ['Web', 'API', 'Data', 'Launch', 'Design', 'Ops', 'Mobile'];
    const HI = 3;
    const total = 412;
    const n = Math.round(total * outCubic(ramp(lt, 300, 1500)));
    const np = Math.round(total * outCubic(ramp(lt - 33, 300, 1500)));
    const tip = outBack(ramp(lt, 1500, 400));
    const CH = 400, BW = 72;
    const gap = (IW - PAD * 2 - bars.length * BW) / (bars.length - 1);
    return (
      <div style={{ display: 'flex', position: 'relative', width: IW, height: UH - 2 }}>
        <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: PAD, top: 40 }}>
          <span style={{ fontSize: 22, color: MF }}>Hours this month</span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, marginTop: 6 }}>
            <div style={{ display: 'flex', fontSize: 72, fontWeight: 700, letterSpacing: -3, color: c.foreground }}>{counter(n, { previous: np })}</div>
            <span style={{ fontSize: 22, fontWeight: 600, color: A }}>+12% vs October</span>
          </div>
        </div>
        {[0, 1, 2, 3].map((g) => (
          <div key={g} style={{ display: 'flex', position: 'absolute', left: PAD, right: PAD, top: 250 + g * (CH / 3), height: 1, backgroundColor: line }} />
        ))}
        {bars.map((h, i) => {
          const k = outCubic(ramp(lt, 250 + i * 90, 700));
          const bh = (h / 100) * CH * k;
          return (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: PAD + i * (BW + gap), top: 250, width: BW, height: CH + 50 }}>
              <div style={{ display: 'flex', position: 'absolute', bottom: 50, width: BW, height: bh, borderRadius: 10, backgroundColor: i === HI ? A : soft }} />
              <span style={{ position: 'absolute', bottom: 8, fontSize: 18, color: i === HI ? c.foreground : MF, fontWeight: i === HI ? 600 : 400 }}>{names[i]}</span>
            </div>
          );
        })}
        {/* Tooltip on the highlighted bar */}
        <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: PAD + HI * (BW + gap) + BW / 2 - 110, top: 250 + CH - (bars[HI] / 100) * CH - 104, width: 220, padding: '14px 18px', borderRadius: 14, backgroundColor: c.foreground, opacity: clamp(tip), transform: `translateY(${(1 - tip) * 10}px) scale(${0.9 + 0.1 * tip})` }}>
          <span style={{ fontSize: 17, color: c.background, opacity: 0.7 }}>Launch</span>
          <span style={{ fontSize: 22, fontWeight: 700, color: c.background }}>96 h · 6 over plan</span>
        </div>
      </div>
    );
  };

  // ── Timeline ──
  const Timeline = ({ lt }) => {
    const rows = [['Research', 0, 0.22], ['Design', 0.14, 0.42], ['Build', 0.32, 0.78], ['QA', 0.66, 0.9], ['Launch', 0.9, 0.97]];
    const LX = PAD + 150, TW = IW - LX - PAD;
    const today = 0.58 + 0.06 * outCubic(ramp(lt, 1300, 900));
    return (
      <div style={{ display: 'flex', position: 'relative', width: IW, height: UH - 2 }}>
        <div style={{ display: 'flex', position: 'absolute', left: PAD, top: 40, right: PAD, alignItems: 'center' }}>
          <span style={{ fontSize: 30, fontWeight: 700, color: c.foreground, flex: 1 }}>Q1 launch</span>
          <span style={{ fontSize: 20, color: MF }}>Jan – Mar</span>
        </div>
        {['Jan', 'Feb', 'Mar'].map((m, i) => (
          <div key={m} style={{ display: 'flex', position: 'absolute', left: LX + (i * TW) / 3, top: 120, width: TW / 3, height: UH - 200, borderLeft: `1px solid ${line}`, paddingLeft: 12 }}>
            <span style={{ fontSize: 18, color: MF }}>{m}</span>
          </div>
        ))}
        {rows.map(([name, a, b], i) => {
          const k = outCubic(ramp(lt, 250 + i * 140, 700));
          const done = (b as number) < today;
          const y = 190 + i * 96;
          const isLaunch = i === rows.length - 1;
          return (
            <div key={i} style={{ display: 'flex', position: 'absolute', left: 0, top: y, width: IW, height: 60 }}>
              <span style={{ position: 'absolute', left: PAD, top: 16, fontSize: 21, fontWeight: 600, color: c.foreground }}>{name as string}</span>
              {isLaunch ? (
                <div style={{ display: 'flex', position: 'absolute', left: LX + (a as number) * TW - 18, top: 12, width: 36, height: 36, transform: `rotate(45deg) scale(${outBack(k)})`, borderRadius: 6, backgroundColor: A }} />
              ) : (
                <div style={{ display: 'flex', position: 'absolute', left: LX + (a as number) * TW, top: 8, height: 44, width: ((b as number) - (a as number)) * TW * k, borderRadius: 12, backgroundColor: done ? soft : mix(soft, A, 0.85), alignItems: 'center', paddingLeft: 14, overflow: 'hidden' }}>
                  {done && <svg width="18" height="18" viewBox="0 0 20 20"><path d="M4.5 10.5 L8.5 14.5 L15.5 6" stroke={c.foreground} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                </div>
              )}
            </div>
          );
        })}
        {/* Today marker */}
        <div style={{ display: 'flex', position: 'absolute', left: LX + today * TW - 1, top: 150, width: 3, height: UH - 230, backgroundColor: A, opacity: ramp(lt, 600, 300) }} />
        <div style={{ display: 'flex', position: 'absolute', left: LX + today * TW - 40, top: 136, width: 80, height: 30, borderRadius: 8, backgroundColor: A, alignItems: 'center', justifyContent: 'center', opacity: ramp(lt, 600, 300) }}>
          <span style={{ fontSize: 16, fontWeight: 700, color: onA }}>Today</span>
        </div>
      </div>
    );
  };

  const views = [Board, Chart, Timeline];
  // Each view's local clock: starts when it begins pushing in. The board appears twice: at the start and again at the loop.
  const viewStart = [0, swaps[0], swaps[1], swaps[2] + PUSH];

  // Left copy: feature 0 is on screen at the start and comes back in for the loop
  const copy = [
    { f: 0, start: -1, exit: swaps[0] },
    { f: 1, start: swaps[0] + 250, exit: swaps[1] },
    { f: 2, start: swaps[1] + 250, exit: swaps[2] },
    { f: 0, start: swaps[2] + 250, exit: null },
  ];
  const TX = 120, TWID = 680;

  return (
    <div style={tw('flex w-full h-full relative bg-background')}>
      {/* Brand */}
      <div style={tw('flex items-center gap-3 absolute left-[120px] top-[96px]')}>
        <div style={{ display: 'flex', width: 36, height: 36, borderRadius: 10, backgroundColor: hl(c, c.background), alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ display: 'flex', width: 16, height: 8, borderRadius: 4, backgroundColor: onHl(c, c.background) }} />
        </div>
        <span style={tw('text-[26px] font-bold text-foreground tracking-tight')}>{product}</span>
      </div>

      {/* Copy */}
      {copy.map(({ f, start, exit }, i) => {
        const feat = features[f];
        const first = start < 0;
        const bodyCls = `${first ? '' : `ease-out enter-fade-in-up/${start + 300}/600`} ${exit ? `ease-in exit-fade-out/${exit - 100}/350` : ''}`;
        const titleStyle = fit(feat.title, { width: TWID, height: 260, lines: 3, max: 96, min: 44, className: 'font-bold tracking-tight leading-none' });
        return (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: TX, top: 300, width: TWID }}>
            <div style={{ display: 'flex', height: 270, alignItems: 'flex-end' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', width: TWID, ...titleStyle, color: c.foreground }}>
                {first
                  ? split(feat.title, { preset: 'fade-up', start: -2000, exit: { at: exit - 150, preset: 'fade-up', stagger: 40, duration: 350 } })
                  : split(feat.title, { preset: 'rise', start, stagger: 70, duration: 650, ...(exit ? { exit: { at: exit - 150, preset: 'fade-up', stagger: 40, duration: 350 } } : {}) })}
              </div>
            </div>
            <div style={{ display: 'flex', marginTop: 36, width: 600, ...tw(bodyCls) }}>
              <span style={{ ...fit(feat.body, { width: 600, lines: 4, max: 30, min: 18, className: 'leading-snug' }), color: MF }}>{feat.body}</span>
            </div>
          </div>
        );
      })}

      {/* Feature progress */}
      <div style={{ display: 'flex', position: 'absolute', left: TX, bottom: 120, width: 600, gap: 20 }}>
        {features.slice(0, 3).map((f, i) => {
          const segStart = i === 0 ? 0 : swaps[i - 1] + PUSH / 2;
          const segEnd = swaps[i] + PUSH / 2;
          const fill = t >= TOTAL - PUSH / 2 ? 0 : clamp((t - segStart) / (segEnd - segStart));
          const on = i === activeNow;
          return (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 14 }}>
              <div style={{ display: 'flex', height: 4, borderRadius: 2, backgroundColor: mix(c.background, c.foreground, 0.14), overflow: 'hidden' }}>
                <div style={{ display: 'flex', width: `${(i < activeNow ? 1 : on ? fill : 0) * 100}%`, height: 4, backgroundColor: i < activeNow ? mix(c.background, c.foreground, 0.4) : hl(c, c.background) }} />
              </div>
              <span style={{ fontSize: 22, fontWeight: on ? 600 : 400, color: on ? c.foreground : MF }}>{f.label}</span>
            </div>
          );
        })}
      </div>

      {/* UI card: views push through it */}
      <div style={{ ...tw('flex absolute bg-card border border-border rounded-[32px] overflow-hidden'), left: UX, top: UY, width: UW, height: UH, boxShadow: '0 40px 90px rgba(0,0,0,0.3)' }}>
        {[0, 1, 2, 3].map((slotIdx) => {
          const x = (slotIdx - slot) * IW;
          if (Math.abs(x) >= IW) return null;
          const View = views[slotIdx % 3];
          return (
            <div key={slotIdx} style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: IW, height: UH - 2, transform: `translateX(${x}px)` }}>
              <View lt={t - viewStart[slotIdx]} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
