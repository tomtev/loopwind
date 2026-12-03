export const meta = {
  name: 'story-link-cta',
  description: 'A 9:16 story with a swipe-up link: the headline and a fanned stack of page previews sit above a solid link card with chevrons nudging upward. A finger swipes up, the link opens as a sheet with an address bar and a landing page, then the sheet slides away again so the story loops. Headline, previews, link text and landing page copy are props.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 8 },
  props: {
    account: 'string?',
    time: 'string?',
    headline: 'string?',
    previews: 'string[]?',
    linkLabel: 'string?',
    domain: 'string?',
    pageTitle: 'string?',
    pageBody: 'string?',
    pageButton: 'string?',
    swipeHint: 'string?',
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
const inOut = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

export default function StoryLinkCta({
  tw,
  fit,
  config,
  frame,
  pointer,
  account = 'paperform.studio',
  time = '20m',
  headline = 'The 2026 planning kit is out. Free.',
  previews = ['Year at a glance', 'Quarterly goals', 'Weekly review'],
  linkLabel = 'Get the kit',
  domain = 'paperform.studio/kit',
  pageTitle = 'Plan the year in one afternoon',
  pageBody = 'Twelve printable pages and a guide. Works in any notes app.',
  pageButton = 'Download free',
  swipeHint = 'Swipe up',
}) {
  const c = config.colors;
  const f = frame % FRAMES;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.22 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const hlC = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.22 ? 'primary' : 'card-foreground';
  const hlCFg = hlC === 'primary' ? 'primary-foreground' : 'card';

  const SW = 96; // swipe starts
  const open = inOut((f - SW - 8) / 22);
  const close = inOut((f - (FRAMES - 44)) / 24);
  const outro = 1 - clamp((f - (FRAMES - 12)) / 12);
  const sheet = open * (1 - close);
  const drag = f >= SW && f < SW + 26 ? inOut((f - SW) / 22) : 0;
  const bob = Math.sin((f / 30) * Math.PI * 2) * 0.5 + 0.5;
  const ent = (d) => easeOut((f - d) / 14);
  const list = previews.slice(0, 3);

  const SHEET_TOP = 300;
  const sheetY = SHEET_TOP + (1 - sheet) * (1920 - SHEET_TOP + 40);

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      {/* Story content, pushed back while the sheet is open */}
      <div style={{ ...tw('flex absolute w-full h-full'), transform: `scale(${1 - 0.06 * sheet})`, opacity: (1 - 0.5 * sheet) * outro }}>
        <div style={{ ...tw('flex absolute'), left: X, top: 270, width: W, height: 340 }}>
          <span style={{ ...fit(headline, { width: W, height: 340, lines: 3, max: 120, min: 52, className: 'font-bold tracking-tighter leading-none text-foreground' }), opacity: ent(2), transform: `translateY(${(1 - ent(2)) * 40}px)` }}>{headline}</span>
        </div>

        {/* Fanned page previews */}
        {list.map((p, k) => {
          const t = ent(8 + k * 5);
          const ang = (k - 1) * 6;
          return (
            <div
              key={k}
              style={{
                ...tw('flex flex-col absolute rounded-[32px] bg-card p-8 gap-4'),
                left: 540 - 160 + (k - 1) * 300,
                top: 700 + Math.abs(k - 1) * 40,
                width: 320,
                height: 520,
                transform: `translateY(${(1 - t) * 200}px) rotate(${ang * t}deg)`,
                opacity: t,
                boxShadow: '0 24px 50px rgba(0,0,0,0.35)',
              }}
            >
              <span style={fit(p, { width: 256, max: 34, min: 18, className: 'font-bold text-card-foreground' })}>{p}</span>
              {k === 0 && (
                <div style={tw('flex flex-wrap gap-2')}>
                  {Array.from({ length: 12 }, (_, j) => (
                    <div key={j} style={tw(`flex w-[76px] h-[70px] rounded-[10px] ${j === 4 ? `bg-${hlC}` : 'bg-muted'}`)} />
                  ))}
                </div>
              )}
              {k === 1 &&
                [0.8, 0.55, 0.9, 0.35].map((w, j) => (
                  <div key={j} style={tw('flex flex-col gap-2')}>
                    <div style={{ ...tw('flex h-[14px] rounded-full bg-muted'), width: 250 }}>
                      <div style={{ ...tw(`flex h-full rounded-full ${j === 2 ? `bg-${hlC}` : 'bg-muted-foreground'}`), width: `${w * 100}%` }} />
                    </div>
                    <div style={tw('flex w-[180px] h-[10px] rounded-full bg-muted')} />
                  </div>
                ))}
              {k === 2 &&
                [0, 1, 2, 3, 4, 5].map((j) => (
                  <div key={j} style={tw('flex items-center gap-3')}>
                    <div style={tw(`flex w-[26px] h-[26px] rounded-[7px] ${j < 3 ? `bg-${hlC}` : 'bg-muted'}`)} />
                    <div style={{ ...tw('flex h-[12px] rounded-full bg-muted'), width: 120 + ((j * 47) % 90) }} />
                  </div>
                ))}
            </div>
          );
        })}

        {/* Swipe hint + link card */}
        <div style={{ ...tw('flex flex-col items-center absolute'), left: X, top: 1400 - drag * 300, width: W, opacity: ent(24) * (1 - drag) }}>
          <div style={{ ...tw('flex flex-col items-center'), transform: `translateY(${-bob * 14}px)` }}>
            {[0, 1].map((k) => (
              <svg key={k} width="44" height="26" viewBox="0 0 24 14" style={{ marginTop: k ? -6 : 0, opacity: k ? 0.5 : 1 }}>
                <path d="M3 11l9-8 9 8" stroke={c.foreground} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ))}
          </div>
          <span style={{ ...fit(swipeHint, { width: 400, max: 28, min: 18, className: 'text-muted-foreground' }), marginTop: 8 }}>{swipeHint}</span>
          <div style={{ ...tw(`flex items-center gap-5 mt-6 px-8 h-[124px] rounded-[30px] bg-${hl}`), boxShadow: '0 20px 44px rgba(0,0,0,0.35)', transform: `scale(${1 + 0.02 * bob})` }}>
            <svg width="44" height="44" viewBox="0 0 24 24">
              <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" stroke={c[hlFg]} strokeWidth="2.2" fill="none" strokeLinecap="round" />
            </svg>
            <span style={fit(linkLabel, { width: 520, max: 44, min: 22, className: `font-bold text-${hlFg}` })}>{linkLabel}</span>
          </div>
        </div>
      </div>

      {/* The opened link */}
      <div style={{ ...tw('flex flex-col absolute rounded-t-[44px] bg-card overflow-hidden'), left: 0, top: sheetY, width: 1080, height: 1920 - SHEET_TOP, boxShadow: '0 -20px 60px rgba(0,0,0,0.35)' }}>
        <div style={tw('flex justify-center pt-5')}>
          <div style={tw('flex w-[120px] h-[10px] rounded-full bg-border')} />
        </div>
        <div style={tw('flex items-center gap-4 mx-10 mt-6 px-8 h-[88px] rounded-[24px] bg-secondary')}>
          <svg width="30" height="30" viewBox="0 0 24 24">
            <rect x="5" y="10" width="14" height="10" rx="2" stroke={c['muted-foreground']} strokeWidth="2" fill="none" />
            <path d="M8 10V7a4 4 0 0 1 8 0v3" stroke={c['muted-foreground']} strokeWidth="2" fill="none" />
          </svg>
          <span style={fit(domain, { width: 800, max: 32, min: 18, className: 'text-secondary-foreground' })}>{domain}</span>
        </div>
        <div style={{ ...tw('flex mx-10 mt-8 rounded-[3px] h-[6px] bg-border overflow-hidden') }}>
          <div style={{ ...tw(`flex h-full bg-${hlC}`), width: `${clamp((f - SW - 20) / 26) * 100}%`, opacity: f > SW + 50 ? 0 : 1 }} />
        </div>
        <div style={{ ...tw('flex flex-col px-14 pt-12'), opacity: easeOut((f - SW - 30) / 14) }}>
          <div style={{ ...tw('flex'), height: 300 }}>
            <span style={fit(pageTitle, { width: 952, height: 300, lines: 3, max: 96, min: 44, className: 'font-bold tracking-tighter leading-none text-card-foreground' })}>{pageTitle}</span>
          </div>
          <div style={{ ...tw('flex mt-6'), height: 110 }}>
            <span style={fit(pageBody, { width: 952, height: 110, lines: 2, max: 38, min: 22, className: 'leading-snug text-muted-foreground' })}>{pageBody}</span>
          </div>
          <div style={tw(`flex items-center justify-center mt-10 h-[120px] rounded-[28px] bg-${hlC}`)}>
            <span style={fit(pageButton, { width: 700, max: 42, min: 22, className: `font-bold text-${hlCFg}` })}>{pageButton}</span>
          </div>
          <div style={tw('flex gap-5 mt-12')}>
            {[0, 1, 2].map((k) => (
              <div key={k} style={tw('flex flex-1 h-[300px] rounded-[24px] bg-muted')} />
            ))}
          </div>
        </div>
      </div>

      <div style={{ ...tw('flex absolute w-full h-full'), left: 0, top: 0, opacity: easeOut((f - SW + 16) / 8) * (1 - easeOut((f - SW - 26) / 8)) }}>
        {pointer([
          { x: 760, y: 1800 },
          { x: 760, y: 1800, at: ((SW - 16) / 30) * 1000 },
          { x: 560, y: 1640, at: (SW / 30) * 1000 },
          { x: 560, y: 1000, at: ((SW + 22) / 30) * 1000 },
        ], { type: 'touch', size: 64, color: c.foreground, outline: c.background, ripple: false })}
      </div>

      {/* Story chrome (top) */}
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
    </div>
  );
}
