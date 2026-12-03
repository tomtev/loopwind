export const meta = {
  name: 'story-new-post-alert',
  description: 'A 9:16 "new post" story: a big new-post line slides in, then the post itself rises in as a tilted card with its image, caption and action row. A double-tap heart pops over the image, the like count ticks up, and a finger taps the solid See post card underneath. Generic story chrome stays in the safe zones. Account, caption, likes and labels are props.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 8 },
  props: {
    account: 'string?',
    time: 'string?',
    kicker: 'string?',
    caption: 'string?',
    likes: 'number?',
    likesLabel: 'string?',
    chartTitle: 'string?',
    chartValue: 'string?',
    cta: 'string?',
    replyPlaceholder: 'string?',
  },
};

const FRAMES = 240;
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
const back = (t) => {
  t = clamp(t);
  return 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
};

export default function StoryNewPostAlert({
  tw,
  fit,
  config,
  frame,
  pointer,
  counter,
  account = 'tallyhouse',
  time = 'now',
  kicker = 'New post',
  caption = 'We rebuilt invoicing from scratch. Here is what got faster, and what we cut.',
  likes = 2318,
  likesLabel = 'likes',
  chartTitle = 'Time to send an invoice',
  chartValue = '−64%',
  cta = 'See post',
  replyPlaceholder = 'Send message',
}) {
  const c = config.colors;
  const f = frame % FRAMES;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.22 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const hlC = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.22 ? 'primary' : 'card-foreground';
  const hlCFg = hlC === 'primary' ? 'primary-foreground' : 'card';

  const intro = easeOut(f / 8);
  const outro = easeIn((f - (FRAMES - 12)) / 12);
  const kin = easeOut((f - 2) / 14);
  const rise = back((f - 12) / 20);
  const LIKE = 72;
  const heart = f >= LIKE ? back((f - LIKE) / 10) * (1 - easeIn((f - LIKE - 22) / 10)) : 0;
  const liked = f >= LIKE + 2;
  const TAP = 150;
  const ctaIn = easeOut((f - 96) / 14);
  const press = f >= TAP - 2 && f < TAP + 6 ? 0.95 : 1;
  const likeVal = liked ? likes + Math.min(40, Math.floor((f - LIKE) / 3)) : likes;
  const prevLike = liked ? likes + Math.min(40, Math.floor((f - LIKE - 1) / 3)) : likes;

  const PC = { x: 132, y: 520, w: 816 };
  const bars = [0.95, 0.82, 0.7, 0.52, 0.41, 0.34];

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute w-full h-full'), opacity: intro * (1 - outro) }}>
        <div style={{ ...tw('flex items-center gap-6 absolute'), left: X, top: 270, width: W, opacity: kin, transform: `translateX(${(1 - kin) * -80}px)` }}>
          <span style={fit(kicker, { width: 760, lines: 1, max: 150, min: 60, className: 'font-bold tracking-tighter leading-none text-foreground' })}>{kicker}</span>
          <svg width="90" height="90" viewBox="0 0 24 24">
            <path d="M12 4v15M6 13l6 6 6-6" stroke={c[hl]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        {/* The post */}
        <div
          style={{
            ...tw('flex flex-col absolute rounded-[40px] bg-card overflow-hidden'),
            left: PC.x,
            top: PC.y,
            width: PC.w,
            opacity: clamp(rise * 2),
            transform: `translateY(${(1 - rise) * 500}px) rotate(${-3 * rise}deg)`,
            boxShadow: '0 40px 80px rgba(0,0,0,0.45)',
          }}
        >
          <div style={tw('flex items-center gap-4 px-8 h-[110px]')}>
            <div style={tw(`flex items-center justify-center w-[64px] h-[64px] rounded-[18px] bg-${hlC}`)}>
              <span style={tw(`text-[30px] font-bold text-${hlCFg}`)}>{String(account)[0].toUpperCase()}</span>
            </div>
            <span style={fit(account, { width: 500, max: 32, min: 20, className: 'font-bold text-card-foreground' })}>{account}</span>
            <svg width="40" height="40" viewBox="0 0 24 24" style={{ marginLeft: 'auto' }}>
              <circle cx="5" cy="12" r="1.8" fill={c['muted-foreground']} />
              <circle cx="12" cy="12" r="1.8" fill={c['muted-foreground']} />
              <circle cx="19" cy="12" r="1.8" fill={c['muted-foreground']} />
            </svg>
          </div>
          {/* Image: a chart that reads as the post's picture */}
          <div style={tw('flex flex-col relative bg-muted px-12 pt-10 pb-10 h-[620px]')}>
            <span style={fit(chartTitle, { width: PC.w - 96, max: 36, min: 20, className: 'font-bold text-foreground' })}>{chartTitle}</span>
            <span style={tw(`text-[120px] font-bold tracking-tighter leading-none text-${hlC} mt-2`)}>{chartValue}</span>
            <div style={tw('flex items-end gap-4 flex-1 mt-6')}>
              {bars.map((b, k) => {
                const g = easeOut((f - 24 - k * 3) / 16);
                return <div key={k} style={{ ...tw(`flex flex-1 rounded-[14px] ${k === bars.length - 1 ? `bg-${hlC}` : 'bg-border'}`), height: Math.max(0, 260 * b * g) }} />;
              })}
            </div>
            {/* Double-tap heart */}
            {heart > 0 && (
              <div style={{ ...tw('flex absolute items-center justify-center'), left: 0, top: 0, width: PC.w, height: 620 }}>
                <svg width="260" height="260" viewBox="0 0 24 24" style={{ transform: `scale(${heart})`, opacity: clamp(heart * 1.5), filter: 'drop-shadow(0 10px 20px rgba(0,0,0,0.3))' }}>
                  <path d="M12 20.5s-8-4.9-8-11a4.5 4.5 0 0 1 8-2.8 4.5 4.5 0 0 1 8 2.8c0 6.1-8 11-8 11z" fill={c.foreground} />
                </svg>
              </div>
            )}
          </div>
          <div style={tw('flex items-center gap-7 px-8 pt-6')}>
            <svg width="50" height="50" viewBox="0 0 24 24" style={{ transform: liked ? `scale(${back((f - LIKE - 2) / 8)})` : 'none' }}>
              <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" stroke={liked ? c[hlC] : c['card-foreground']} fill={liked ? c[hlC] : 'none'} strokeWidth="1.8" strokeLinejoin="round" />
            </svg>
            <svg width="50" height="50" viewBox="0 0 24 24">
              <path d="M4 5h16v11H9l-5 4z" stroke={c['card-foreground']} strokeWidth="1.8" fill="none" strokeLinejoin="round" />
            </svg>
            <svg width="50" height="50" viewBox="0 0 24 24">
              <path d="M21 3L10 14M21 3l-7 18-4-7-7-4z" stroke={c['card-foreground']} strokeWidth="1.8" fill="none" strokeLinejoin="round" />
            </svg>
            <div style={tw('flex items-baseline gap-2 ml-auto')}>
              <span style={tw('flex text-[32px] font-bold text-card-foreground')}>{counter(likeVal, { previous: prevLike, decimals: 0 })}</span>
              <span style={tw('text-[28px] text-muted-foreground')}>{likesLabel}</span>
            </div>
          </div>
          <div style={{ ...tw('flex px-8 pt-4 pb-8'), height: 130 }}>
            <span style={fit(caption, { width: PC.w - 64, height: 100, lines: 2, max: 32, min: 18, className: 'leading-snug text-card-foreground' })}>{caption}</span>
          </div>
        </div>

        {/* See post */}
        <div style={{ ...tw(`flex items-center justify-center gap-4 absolute rounded-[30px] bg-${hl}`), left: 300, top: 1560, width: 480, height: 120, opacity: ctaIn, transform: `translateY(${(1 - ctaIn) * 40}px) scale(${press})`, boxShadow: '0 20px 40px rgba(0,0,0,0.35)' }}>
          <span style={fit(cta, { width: 340, max: 44, min: 22, className: `font-bold text-${hlFg}` })}>{cta}</span>
          <svg width="40" height="40" viewBox="0 0 24 24">
            <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        <div style={{ ...tw('flex absolute w-full h-full'), left: 0, top: 0, opacity: easeOut((f - LIKE + 22) / 6) * (1 - easeOut((f - TAP - 16) / 10)) }}>
          {pointer([
            { x: 540, y: 880 },
            { x: 540, y: 880, at: ((LIKE - 6) / 30) * 1000, click: true },
            { x: 540, y: 880, at: (LIKE / 30) * 1000, click: true },
            { x: 560, y: 1630, at: (TAP / 30) * 1000, click: true },
            { x: 820, y: 1760, at: ((TAP + 26) / 30) * 1000 },
          ], { type: 'touch', size: 64, color: c.foreground, outline: c.background })}
        </div>
      </div>

      {/* Story chrome */}
      <div style={{ ...tw('flex absolute h-[8px] rounded-full overflow-hidden'), left: 32, top: 40, width: 1016 }}>
        <div style={{ ...tw('flex absolute w-full h-full bg-foreground'), left: 0, top: 0, opacity: 0.25 }} />
        <div style={{ ...tw('flex h-full bg-foreground'), width: `${(f / FRAMES) * 100}%` }} />
      </div>
      <div style={{ ...tw('flex items-center gap-5 absolute'), left: 32, top: 82, width: 1016 }}>
        <div style={tw(`flex items-center justify-center w-[76px] h-[76px] rounded-[22px] bg-${hl}`)}>
          <span style={tw(`text-[38px] font-bold text-${hlFg}`)}>{String(account)[0].toUpperCase()}</span>
        </div>
        <span style={fit(account, { width: 500, max: 36, min: 22, className: 'font-bold text-foreground' })}>{account}</span>
        <span style={tw('text-[32px] text-muted-foreground')}>{time}</span>
        <svg width="44" height="44" viewBox="0 0 24 24" style={{ marginLeft: 'auto' }}>
          <path d="M6 6l12 12M18 6L6 18" stroke={c.foreground} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </div>
      <div style={{ ...tw('flex items-center gap-6 absolute'), left: 32, top: 1770, width: 1016 }}>
        <div style={tw('flex items-center flex-1 h-[100px] px-10 rounded-[32px] bg-card')}>
          <span style={fit(replyPlaceholder, { width: 600, max: 32, min: 20, className: 'text-muted-foreground' })}>{replyPlaceholder}</span>
        </div>
        <svg width="56" height="56" viewBox="0 0 24 24">
          <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" stroke={c.foreground} strokeWidth="1.8" fill="none" strokeLinejoin="round" />
        </svg>
        <svg width="56" height="56" viewBox="0 0 24 24">
          <path d="M21 3L10 14M21 3l-7 18-4-7-7-4z" stroke={c.foreground} strokeWidth="1.8" fill="none" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}
