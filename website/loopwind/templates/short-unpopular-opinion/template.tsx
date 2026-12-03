export const meta = {
  name: 'short-unpopular-opinion',
  description: 'A 9:16 "unpopular opinion" short: the lead-in pops, then the take slams in word by word on a big card with a shake, a heat gauge swings up to how spicy it is, and three "hear me out" reasons deal in as a stacked deck before the card comes back asking if you agree. Text stays clear of the bottom fifth and right edge where the app buttons sit',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 11 },
  props: {
    lead: 'string?',
    take: 'string?',
    heat: 'number?',
    heatLabel: 'string?',
    hearMeOut: 'string?',
    reasons: 'string[]?',
    question: 'string?',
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

// Timeline (ms)
const LEAD_AT = 100;
const TAKE_AT = 700;
const GAUGE_AT = 2700;
const SHRINK_AT = 3900;
const R_AT = 4400;
const R_STEP = 1600;
const BACK_AT = 9300;

export default function ShortUnpopularOpinion({
  tw,
  fit,
  config,
  frame,
  lead = 'unpopular opinion:',
  take = 'your startup does not need a mobile app yet',
  heat = 82,
  heatLabel = 'spicy',
  hearMeOut = 'hear me out',
  reasons = ['your users are at their desks when they pay', 'two codebases halve your shipping speed', 'a fast web app on a phone is good enough'],
  question = 'agree or disagree?',
}) {
  const c = config.colors;
  const hl = Math.abs(lum(c.primary) - lum(c.background)) > 0.25 ? c.primary : c.foreground;
  const hlFg = hl === c.primary ? c['primary-foreground'] : c.background;
  const capShadow = lum(c.foreground) > 0.5 ? '0 5px 0 rgba(0,0,0,0.55), 0 0 22px rgba(0,0,0,0.45)' : 'none';
  const ms = (frame / 30) * 1000;
  const endFade = in2((ms - 10550) / 400);
  const cardBg = lum(c.card) < 0.5 ? mix(c.card, c.foreground, 0.06) : c.card;
  const list = reasons.slice(0, 3);

  // Lead line
  const leadSt = fit(lead, { width: SAFE_W, lines: 1, max: 72, min: 36, className: 'font-bold tracking-tight' });
  const leadT = back((ms - LEAD_AT) / 300);

  // Take card: big, then shrinks to the top while the reasons play, then returns
  const takeWords = take.split(' ');
  const TW = SAFE_W - 112;
  const takeSt = fit(take, { width: TW, lines: 4, max: 112, min: 52, className: 'font-bold tracking-tight leading-[1.05]' });
  const shrink = inOut((ms - SHRINK_AT) / 500) * (1 - inOut((ms - BACK_AT) / 500));
  const cardScale = 1 - 0.48 * shrink;
  const cardY = 640 + (360 - 640) * shrink;
  const slamT = ms - TAKE_AT - takeWords.length * 110;
  const shake = slamT > 0 && slamT < 300 ? Math.sin(slamT / 18) * 10 * (1 - slamT / 300) : 0;
  const cardIn = out3((ms - TAKE_AT + 150) / 300);

  // Heat gauge (semi-circle)
  const heatN = Math.max(0, Math.min(100, Number(heat) || 0));
  const swing = back((ms - GAUGE_AT) / 700);
  const gaugeShow = out3((ms - GAUGE_AT + 100) / 250) * (1 - out3((ms - SHRINK_AT) / 250));
  const ang = -90 + 180 * (heatN / 100) * swing;
  const GR = 210;
  const arc = (from, to) => {
    const p = (a) => [GR + 20 + Math.cos(((a - 90) * Math.PI) / 180) * GR, GR + 20 + Math.sin(((a - 90) * Math.PI) / 180) * GR];
    const [x1, y1] = p(from);
    const [x2, y2] = p(to);
    return `M ${x1} ${y1} A ${GR} ${GR} 0 ${to - from > 180 ? 1 : 0} 1 ${x2} ${y2}`;
  };

  // Reasons deal in as a stacked deck
  const rSize = Math.min(...list.map((r) => fit(r, { width: SAFE_W - 200, lines: 3, max: 84, min: 36, className: 'font-bold tracking-tight leading-[1.1]' }).fontSize));
  const hmoT = back((ms - (R_AT - 250)) / 300);
  const deckOut = in2((ms - (BACK_AT - 200)) / 350);

  const qWords = String(question || '').split(' ');
  const qSt = fit(question || '', { width: SAFE_W, lines: 2, max: 88, min: 44, className: 'font-bold tracking-tight leading-[1.06]' });

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute inset-0'), opacity: 1 - endFade }}>
        {/* Lead-in */}
        <div style={{ ...tw('flex absolute'), left: X0, top: 300, opacity: ms < LEAD_AT ? 0 : 1 - out3((ms - SHRINK_AT) / 300) + out3((ms - BACK_AT) / 300), transform: `scale(${0.6 + 0.4 * leadT})`, transformOrigin: '0% 50%' }}>
          <span style={{ ...leadSt, color: hl, textShadow: capShadow }}>{lead}</span>
        </div>

        {/* Take card */}
        <div style={{ ...tw('flex absolute rounded-[52px] p-14'), left: X0, top: cardY, width: SAFE_W, backgroundColor: cardBg, opacity: ms < TAKE_AT - 150 ? 0 : cardIn, transform: `translateX(${shake}px) scale(${(0.9 + 0.1 * cardIn) * cardScale}) rotate(${-1.5 * (1 - shrink)}deg)`, transformOrigin: '0% 0%', boxShadow: '0 40px 80px rgba(0,0,0,0.35)' }}>
          <div style={{ ...tw('flex flex-wrap'), width: TW, columnGap: takeSt.fontSize * 0.26 }}>
            {takeWords.map((w, i) => {
              const t = (ms - TAKE_AT - i * 110) / 180;
              return (
                <span key={i} style={{ ...takeSt, display: 'flex', color: c['card-foreground'], opacity: t < 0 ? 0 : 1, transform: `scale(${t < 0 ? 0.4 : 0.55 + 0.45 * back(t)})` }}>
                  {w}
                </span>
              );
            })}
          </div>
        </div>

        {/* Heat gauge */}
        {gaugeShow > 0.01 && (
          <div style={{ ...tw('flex items-center gap-10 absolute'), left: X0, top: 1260, opacity: gaugeShow }}>
            <div style={{ ...tw('flex relative'), width: GR * 2 + 40, height: GR + 40 }}>
              <svg width={GR * 2 + 40} height={GR + 40} viewBox={`0 0 ${GR * 2 + 40} ${GR + 40}`}>
                <path d={arc(-90, 90)} stroke={c.muted} strokeWidth="26" fill="none" strokeLinecap="round" />
                {ang > -88 && <path d={arc(-90, ang)} stroke={hl} strokeWidth="26" fill="none" strokeLinecap="round" />}
              </svg>
              <div style={{ ...tw('flex absolute rounded-full'), left: GR + 20 - 4, top: 20 + 10, width: 8, height: GR - 10, backgroundColor: c.foreground, transform: `rotate(${ang}deg)`, transformOrigin: '50% 100%' }} />
              <div style={{ ...tw('flex absolute rounded-full bg-foreground'), left: GR + 20 - 16, top: GR + 20 - 16, width: 32, height: 32 }} />
            </div>
            <div style={tw('flex flex-col')}>
              <span style={{ ...tw('text-[150px] font-bold leading-none'), color: c.foreground }}>{`${Math.round(heatN * clamp(swing))}`}</span>
              <span style={{ ...fit(heatLabel, { width: 300, lines: 1, max: 64, min: 28, className: 'font-bold' }), color: hl }}>{heatLabel}</span>
            </div>
          </div>
        )}

        {/* Hear me out + reasons */}
        <div style={{ ...tw('flex absolute'), left: X0, top: 760, opacity: ms < R_AT - 250 ? 0 : 1 - deckOut, transform: `scale(${0.6 + 0.4 * hmoT})`, transformOrigin: '0% 50%' }}>
          <span style={{ ...fit(hearMeOut, { width: SAFE_W, lines: 1, max: 64, min: 32, className: 'font-bold tracking-tight' }), color: c.foreground, textShadow: capShadow }}>{hearMeOut}</span>
        </div>
        {list.map((r, i) => {
          const local = ms - (R_AT + i * R_STEP);
          if (local < 0) return null;
          const deal = back(local / 420);
          const depth = list.filter((_, j) => ms >= R_AT + j * R_STEP).length - 1 - i;
          const y = 960;
          const s = 1 - depth * 0.05;
          return (
            <div key={i} style={{ ...tw('flex items-start gap-8 absolute rounded-[44px] p-12'), left: X0, top: y, width: SAFE_W, height: 420, backgroundColor: depth === 0 ? hl : cardBg, opacity: (1 - deckOut) * (depth > 1 ? 0.6 : 1), transform: `translateX(${(1 - deal) * 1100}px) translateY(${-depth * 44}px) rotate(${(1 - deal) * 12 + (i % 2 ? 1.5 : -1.5)}deg) scale(${s})`, transformOrigin: '50% 0%', boxShadow: '0 30px 60px rgba(0,0,0,0.35)' }}>
              <span style={{ ...tw('text-[88px] font-bold leading-none'), color: depth === 0 ? hlFg : c['muted-foreground'] }}>{`${i + 1}`}</span>
              <span style={{ ...tw('font-bold tracking-tight leading-[1.1] flex-1'), fontSize: rSize, color: depth === 0 ? hlFg : c['card-foreground'] }}>{r}</span>
            </div>
          );
        })}

        {/* Question */}
        <div style={{ ...tw('flex flex-wrap absolute'), left: X0, top: 1290, width: SAFE_W, columnGap: qSt.fontSize * 0.26 }}>
          {qWords.map((w, i) => {
            const t = (ms - BACK_AT - 400 - i * 130) / 180;
            return (
              <span key={i} style={{ ...qSt, display: 'flex', color: i === qWords.length - 1 ? hl : c.foreground, opacity: t < 0 ? 0 : 1, transform: `scale(${t < 0 ? 0.4 : 0.55 + 0.45 * back(t)})`, textShadow: capShadow }}>
                {w}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
