export const meta = {
  name: 'short-this-or-that-poll',
  description: 'A 9:16 "this or that" poll short: for each round two option cards slam in from the top and bottom with "or" between them, a finger taps one, and both cards fill with poll bars and counting percentages while the pick grows and the other dims. Three quick rounds with a round counter. Text stays clear of the bottom fifth and right edge where the app buttons sit',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 9.6 },
  props: {
    title: 'string?',
    orWord: 'string?',
    rounds: { type: 'list', label: 'Rounds', optional: true, min: 2, max: 3, item: { a: 'string', b: 'string', pick: { type: 'select', options: ['a', 'b'] }, share: 'number' } },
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
const back = (t) => {
  t = clamp(t);
  return 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
};

const ROUND = 3200;
const TAP = 1250;
const CARD_H = 440;
const A_Y = 440;
const B_Y = 1000;

export default function ShortThisOrThatPoll({
  tw,
  fit,
  config,
  frame,
  counter,
  pointer,
  title = 'this or that: founder edition',
  orWord = 'or',
  rounds = [
    { a: 'Free trial', b: 'Freemium', pick: 'a', share: 64 },
    { a: 'Build in public', b: 'Build in stealth', pick: 'a', share: 71 },
    { a: 'Monthly billing', b: 'Annual billing', pick: 'b', share: 58 },
  ],
}) {
  const c = config.colors;
  const hl = Math.abs(lum(c.primary) - lum(c.card)) > 0.25 ? c.primary : c['card-foreground'];
  const hlFg = hl === c.primary ? c['primary-foreground'] : c.card;
  const capShadow = lum(c.foreground) > 0.5 ? '0 5px 0 rgba(0,0,0,0.55), 0 0 22px rgba(0,0,0,0.45)' : 'none';
  const ms = (frame / 30) * 1000;
  const list = rounds.slice(0, 3);
  const k = Math.min(list.length - 1, Math.floor(ms / ROUND));
  const local = ms - k * ROUND;
  const r = list[k];
  const leave = in2((local - (ROUND - 260)) / 260);

  const pickA = r.pick !== 'b';
  const pickShare = Math.max(0, Math.min(100, Number(r.share) || 50));
  const shares = pickA ? [pickShare, 100 - pickShare] : [100 - pickShare, pickShare];
  const tapped = local >= TAP;
  const fill = out3((local - TAP - 100) / 800);

  const size = Math.min(
    fit(r.a, { width: SAFE_W - 120, lines: 2, max: 104, min: 44, className: 'font-bold tracking-tight leading-[1.05]' }).fontSize,
    fit(r.b, { width: SAFE_W - 120, lines: 2, max: 104, min: 44, className: 'font-bold tracking-tight leading-[1.05]' }).fontSize
  );

  const Card = ({ text, i }) => {
    const isPick = (i === 0) === pickA;
    const slam = back((local - 60 - i * 120) / 380);
    const from = i === 0 ? -900 : 900;
    const y = i === 0 ? A_Y : B_Y;
    const grow = tapped && isPick ? 1 + 0.04 * back((local - TAP) / 300) - 0.04 * (local - TAP < 300 ? 0 : 0) : 1;
    const dim = tapped && !isPick ? 0.55 : 1;
    const press = local > TAP - 80 && local < TAP + 60 && isPick ? 0.96 : 1;
    const pct = shares[i] * fill;
    return (
      <div style={{ ...tw('flex flex-col justify-between absolute rounded-[48px] p-[56px] overflow-hidden'), left: X0, top: y, width: SAFE_W, height: CARD_H, backgroundColor: tapped && isPick ? hl : c.card, opacity: (slam > 0 ? 1 : 0) * dim * (1 - leave), transform: `translateY(${(1 - slam) * from}px) scale(${grow * press})`, boxShadow: '0 30px 60px rgba(0,0,0,0.3)' }}>
        <span style={{ ...tw('font-bold tracking-tight leading-[1.05]'), fontSize: size, color: tapped && isPick ? hlFg : c['card-foreground'] }}>{text}</span>
        <div style={{ ...tw('flex items-center gap-6'), opacity: tapped ? 1 : 0 }}>
          <div style={{ ...tw('flex flex-1 h-5 rounded-full'), backgroundColor: tapped && isPick ? 'rgba(255,255,255,0.25)' : c.muted }}>
            <div style={{ ...tw('flex h-5 rounded-full'), width: `${pct}%`, backgroundColor: tapped && isPick ? hlFg : c['muted-foreground'] }} />
          </div>
          <div style={{ ...tw('flex text-6xl font-bold'), color: tapped && isPick ? hlFg : c['card-foreground'], width: 170, justifyContent: 'flex-end' }}>
            {counter(Math.round(pct), { suffix: '%', previous: Math.round(shares[i] * out3((local - TAP - 133) / 800)) })}
          </div>
        </div>
      </div>
    );
  };

  const tx = X0 + SAFE_W * 0.62;
  const ty = (pickA ? A_Y : B_Y) + CARD_H * 0.42;

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex items-end justify-between absolute'), left: X0, top: 240, width: SAFE_W, opacity: out3(ms / 300) * (k === list.length - 1 ? 1 - leave : 1) }}>
        <span style={{ ...fit(title, { width: SAFE_W - 160, lines: 2, max: 64, min: 30, className: 'font-bold tracking-tight leading-[1.08]' }), color: c.foreground, textShadow: capShadow }}>{title}</span>
        <span style={tw('text-4xl font-bold text-muted-foreground')}>{`${k + 1}/${list.length}`}</span>
      </div>
      <Card text={r.a} i={0} />
      <Card text={r.b} i={1} />
      <div style={{ ...tw('flex items-center justify-center absolute'), left: X0, top: A_Y + CARD_H, width: SAFE_W, height: B_Y - A_Y - CARD_H, opacity: out3((local - 300) / 200) * (1 - leave) }}>
        <span style={{ ...fit(orWord, { width: 300, lines: 1, max: 56, min: 28, className: 'font-bold' }), color: c['muted-foreground'] }}>{orWord}</span>
      </div>
      <div style={{ ...tw('flex absolute inset-0'), opacity: clamp((local - 500) / 200) * (1 - clamp((local - TAP - 350) / 250)) }}>
        {pointer(
          [
            { x: 820, y: 1540 },
            { x: 820, y: 1540, at: k * ROUND + 550 },
            { x: tx, y: ty, at: k * ROUND + TAP, click: true },
            { x: tx + 80, y: ty + 200, at: k * ROUND + TAP + 500 },
          ],
          { type: 'touch', size: 50 }
        )}
      </div>
    </div>
  );
}
