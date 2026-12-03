export const meta = {
  name: 'shorts-explain-like-five',
  description: 'A 9:16 explain-like-I\'m-five short: a simple three-box diagram (you, the messenger, the kitchen) where an order slip travels down one lane and the answer travels back up the other, each box lighting up as it gets involved while a plain-language caption narrates every step. The question, boxes, slips and captions are props.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 10 },
  props: {
    kicker: 'string?',
    question: 'string?',
    nodes: { type: 'list', label: 'Boxes', optional: true, min: 3, max: 3, item: { name: 'string', role: 'string' } },
    request: 'string?',
    response: 'string?',
    captions: 'string[]?',
  },
};

const FRAMES = 300;
const X = 72;
const W = 936;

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

const NODE_X = 150;
const NODE_W = 780;
const NODE_H = 210;
const NODE_Y = [560, 900, 1240];
const LANE_DOWN = 540 - 110;
const LANE_UP = 540 + 110;

export default function ShortsExplainLikeFive({
  tw,
  fit,
  config,
  frame,
  kicker = "Explain like I'm five",
  question = 'What is an API?',
  nodes = [
    { name: 'You', role: 'the app on your phone' },
    { name: 'The API', role: 'the waiter' },
    { name: 'The server', role: 'the kitchen' },
  ],
  request = 'One pizza, please',
  response = 'Pizza!',
  captions = [
    'You want something, but you can\'t go into the kitchen.',
    'So you give your order to the waiter.',
    'The waiter takes it to the kitchen, where it gets made.',
    'Then the waiter brings back exactly what you asked for.',
    'That waiter is the API.',
  ],
}) {
  const c = config.colors;
  const f = frame % FRAMES;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.22 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';

  // Steps: 0 you, 1 to API, 2 to kitchen, 3 back, 4 done
  const STEP = [0, 54, 108, 168, 236];
  const step = STEP.filter((s) => f >= s).length - 1;
  const intro = easeOut(f / 10);
  const outro = easeIn((f - (FRAMES - 14)) / 14);

  const cy = (k) => NODE_Y[k] + NODE_H / 2;
  // The slips rest in the gaps between the boxes, never over their labels
  const gap0 = NODE_Y[0] + NODE_H + (NODE_Y[1] - NODE_Y[0] - NODE_H) / 2;
  const gap1 = NODE_Y[1] + NODE_H + (NODE_Y[2] - NODE_Y[1] - NODE_H) / 2;
  const slipY = gap0 + (gap1 - gap0) * inOut((f - 112) / 26);
  const slipShow = back((f - 22) / 12) * (1 - easeIn((f - 146) / 10));
  const u = inOut((f - 180) / 36);
  const ansY = gap1 + (gap0 - gap1) * u;
  const ansShow = back((f - 160) / 12) * (1 - easeIn((f - 230) / 10));
  const active = [step === 0 || (f >= 226 && f < 240), f >= 240 || (step === 1 && f >= 40) || (f >= 180 && f < 226 && u > 0.15 && u < 0.85), step === 2 || (f >= 108 && f < 180)];
  const cooking = f > 140 && f < 176;

  const Icon = ({ k, color }) => {
    if (k === 0)
      return (
        <svg width="64" height="64" viewBox="0 0 24 24">
          <rect x="7" y="2.5" width="10" height="19" rx="2.5" stroke={color} strokeWidth="2" fill="none" />
          <path d="M11 18.5h2" stroke={color} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    if (k === 1)
      return (
        <svg width="64" height="64" viewBox="0 0 24 24">
          <path d="M4 15h16M6 15a6 6 0 0 1 12 0M12 7V5.5M3 18h18" stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" />
        </svg>
      );
    return (
      <svg width="64" height="64" viewBox="0 0 24 24">
        <rect x="3" y="9" width="18" height="12" rx="2" stroke={color} strokeWidth="2" fill="none" />
        <path d="M3 13h18M8 9V6M12 9V4M16 9V6" stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
    );
  };

  const Token = ({ y, show, text, solid }) => (
    <div
      style={{
        ...tw(`flex items-center gap-3 absolute px-7 rounded-[22px] ${solid ? `bg-${hl}` : 'bg-card'}`),
        left: 540 - 170,
        top: y - 42,
        width: 340,
        height: 84,
        opacity: clamp(show),
        transform: `scale(${0.6 + 0.4 * show})`,
        boxShadow: '0 18px 40px rgba(0,0,0,0.35)',
      }}
    >
      <svg width="34" height="34" viewBox="0 0 24 24">
        {solid ? (
          <path d="M5 12.5l4.5 4.5L19 7.5" stroke={c[hlFg]} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6" stroke={c['card-foreground']} strokeWidth="2" fill="none" strokeLinejoin="round" />
        )}
      </svg>
      <span style={fit(text, { width: 240, max: 30, min: 16, className: `font-bold ${solid ? `text-${hlFg}` : 'text-card-foreground'}` })}>{text}</span>
    </div>
  );

  const cap = captions[Math.min(captions.length - 1, step)] || '';
  const capIn = easeOut((f - STEP[step] - 2) / 12);

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute w-full h-full'), opacity: intro * (1 - outro) }}>
        <div style={{ ...tw('flex flex-col absolute'), left: X, top: 200, width: W }}>
          <span style={fit(kicker, { width: W, max: 38, min: 22, className: 'text-muted-foreground' })}>{kicker}</span>
          <span style={fit(question, { width: W, lines: 1, max: 112, min: 50, className: 'font-bold tracking-tighter leading-tight text-foreground' })}>{question}</span>
        </div>

        {/* Lanes */}
        {[0, 1].map((k) => (
          <div key={k} style={tw('flex absolute')}>
            <div style={{ ...tw('flex absolute rounded-full bg-muted'), left: LANE_DOWN - 4, top: NODE_Y[k] + NODE_H, width: 8, height: NODE_Y[k + 1] - NODE_Y[k] - NODE_H }} />
            <div style={{ ...tw('flex absolute rounded-full bg-muted'), left: LANE_UP - 4, top: NODE_Y[k] + NODE_H, width: 8, height: NODE_Y[k + 1] - NODE_Y[k] - NODE_H }} />
            <svg width="36" height="36" viewBox="0 0 24 24" style={{ position: 'absolute', left: LANE_DOWN - 18, top: NODE_Y[k + 1] - 40 }}>
              <path d="M6 9l6 6 6-6" stroke={c['muted-foreground']} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <svg width="36" height="36" viewBox="0 0 24 24" style={{ position: 'absolute', left: LANE_UP - 18, top: NODE_Y[k] + NODE_H + 4 }}>
              <path d="M6 15l6-6 6 6" stroke={c['muted-foreground']} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        ))}

        {/* Boxes */}
        {nodes.slice(0, 3).map((n, k) => {
          const on = active[k];
          const ent = easeOut((f - 4 - k * 6) / 14);
          return (
            <div
              key={k}
              style={{
                ...tw('flex items-center gap-8 absolute px-10 rounded-[40px] bg-card'),
                left: NODE_X,
                top: NODE_Y[k],
                width: NODE_W,
                height: NODE_H,
                opacity: ent * (on ? 1 : 0.55),
                transform: `translateY(${(1 - ent) * 40}px) scale(${on ? 1.03 : 1})`,
                boxShadow: on ? '0 30px 60px rgba(0,0,0,0.3)' : 'none',
              }}
            >
              <div style={tw(`flex items-center justify-center w-[120px] h-[120px] rounded-[32px] ${on ? `bg-${hl}` : 'bg-secondary'}`)}>
                <Icon k={k} color={on ? c[hlFg] : c['secondary-foreground']} />
              </div>
              <div style={tw('flex flex-col flex-1')}>
                <span style={fit(n.name, { width: 520, max: 56, min: 28, className: 'font-bold tracking-tight text-card-foreground' })}>{n.name}</span>
                <span style={fit(n.role, { width: 520, max: 34, min: 20, className: 'text-muted-foreground' })}>{n.role}</span>
              </div>
              {k === 2 && (
                <div style={{ ...tw('flex gap-2 items-end h-[60px]'), opacity: cooking ? 1 : 0 }}>
                  {[0, 1, 2].map((s) => (
                    <div key={s} style={{ ...tw(`flex w-[8px] rounded-full bg-${hl}`), height: 18 + 30 * (0.5 + 0.5 * Math.sin(f * 0.5 + s * 1.8)) }} />
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {slipShow > 0.01 && <Token y={slipY} show={slipShow} text={request} solid={false} />}
        {ansShow > 0.01 && <Token y={ansY} show={ansShow} text={response} solid={true} />}

        {/* Caption */}
        <div style={{ ...tw('flex absolute justify-center'), left: X, top: 1500, width: W, height: 150, opacity: capIn, transform: `translateY(${(1 - capIn) * 24}px)` }}>
          <span style={{ ...fit(cap, { width: W, height: 150, lines: 2, max: 52, min: 26, className: 'font-bold leading-tight text-foreground text-balance' }), textAlign: 'center' }}>{cap}</span>
        </div>
      </div>
    </div>
  );
}
