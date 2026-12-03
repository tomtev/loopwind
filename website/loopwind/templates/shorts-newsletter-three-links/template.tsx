export const meta = {
  name: 'shorts-newsletter-three-links',
  description: 'A 9:16 newsletter teaser for Shorts and Reels: each of this week\'s links arrives as a big preview card with its source, title, why it is worth reading and the read time, then folds up into a numbered list at the top. When all three are listed, a subscribe card counts up the readers. The links are a list prop.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 10 },
  props: {
    newsletter: 'string?',
    issue: 'string?',
    title: 'string?',
    links: { type: 'list', label: 'Links', optional: true, min: 3, max: 3, item: { source: 'string', title: 'string', note: 'text', minutes: { type: 'number' } } },
    ctaTitle: 'string?',
    cta: 'string?',
    readers: 'number?',
    readersLabel: 'string?',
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
const lerp = (a, b, t) => a + (b - a) * t;

// Card positions: the big preview in the middle, compact rows at the top
const BIG = { x: X, y: 830, w: W, h: 740 };
const slot = (k) => ({ x: X, y: 440 + k * 118, w: W, h: 100 });

export default function ShortsNewsletterThreeLinks({
  tw,
  fit,
  config,
  frame,
  count,
  newsletter = 'Margin Notes',
  issue = 'Issue 48 · Friday',
  title = '3 links worth your time',
  links = [
    { source: 'fieldwork.blog', title: 'Why small teams should write fewer docs', note: 'A one-page rule that replaced their whole wiki.', minutes: 6 },
    { source: 'quietpixel.io', title: 'The pricing page nobody scrolls past', note: 'Five tests, one winner, and the numbers behind it.', minutes: 8 },
    { source: 'northloop.dev', title: 'A boring stack that just works', note: 'Postgres, a queue and cron. Three years, zero rewrites.', minutes: 4 },
  ],
  ctaTitle = 'Get three links every Friday',
  cta = 'Subscribe free',
  readers = 18240,
  readersLabel = 'readers',
}) {
  const c = config.colors;
  const f = frame % FRAMES;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.22 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const items = links.slice(0, 3);

  const intro = easeOut(f / 10);
  const outro = easeIn((f - (FRAMES - 14)) / 14);
  const enterAt = (k) => 22 + 68 * k;
  const foldAt = (k) => enterAt(k) + 58;
  const CTA = foldAt(items.length - 1) + 10;

  // A simple abstract thumbnail for each link, different per index
  const Thumb = ({ k, h }) => (
    <div style={{ ...tw('flex w-full rounded-[28px] bg-muted relative overflow-hidden'), height: h }}>
      {k === 0 &&
        [0, 1, 2, 3].map((r) => (
          <div key={r} style={{ ...tw('flex absolute rounded-full bg-muted-foreground'), left: 48, top: 48 + r * 44, width: 520 - r * 90, height: 16, opacity: 0.35 }} />
        ))}
      {k === 0 && <div style={{ ...tw(`flex absolute rounded-[20px] bg-${hl}`), right: 48, top: 40, width: 180, height: 180 }} />}
      {k === 1 &&
        [0, 1, 2].map((r) => (
          <div key={r} style={{ ...tw(`flex flex-col absolute rounded-[20px] ${r === 1 ? `bg-${hl}` : 'bg-card'}`), left: 48 + r * 270, top: r === 1 ? 30 : 56, width: 240, height: r === 1 ? 230 : 180, boxShadow: '0 12px 24px rgba(0,0,0,0.15)' }} />
        ))}
      {k === 2 &&
        [0, 1, 2, 3, 4, 5].map((r) => (
          <div key={r} style={{ ...tw(`flex absolute rounded-[14px] ${r === 3 ? `bg-${hl}` : 'bg-card'}`), left: 48 + (r % 3) * 270, top: 44 + Math.floor(r / 3) * 110, width: 240, height: 90 }} />
        ))}
    </div>
  );

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute w-full h-full'), opacity: intro * (1 - outro) }}>
        {/* Masthead */}
        <div style={{ ...tw('flex flex-col absolute'), left: X, top: 200, width: W }}>
          <div style={tw('flex items-center gap-4')}>
            <div style={tw(`flex items-center justify-center w-[64px] h-[64px] rounded-[16px] bg-${hl}`)}>
              <svg width="34" height="34" viewBox="0 0 24 24">
                <rect x="3" y="5" width="18" height="14" rx="2.5" stroke={c[hlFg]} strokeWidth="2" fill="none" />
                <path d="M4 7l8 6 8-6" stroke={c[hlFg]} strokeWidth="2" fill="none" strokeLinejoin="round" />
              </svg>
            </div>
            <span style={fit(newsletter, { width: 420, max: 36, min: 22, className: 'font-bold text-foreground' })}>{newsletter}</span>
            <span style={{ ...fit(issue, { width: 360, max: 30, min: 18, className: 'text-muted-foreground' }), marginLeft: 'auto' }}>{issue}</span>
          </div>
          <div style={{ ...tw('flex mt-8'), width: W, opacity: easeOut((f - 4) / 12), transform: `translateY(${(1 - easeOut((f - 4) / 12)) * 30}px)` }}>
            <span style={fit(title, { width: W, lines: 1, max: 92, min: 48, className: 'font-bold tracking-tighter leading-none text-foreground' })}>{title}</span>
          </div>
        </div>

        {/* Links */}
        {items.map((l, k) => {
          const inT = easeOut((f - enterAt(k)) / 16);
          const fold = inOut((f - foldAt(k)) / 16);
          if (f < enterAt(k)) return null;
          const s = slot(k);
          const x = lerp(BIG.x, s.x, fold);
          const y = lerp(BIG.y, s.y, fold) + (1 - inT) * 700;
          const w = lerp(BIG.w, s.w, fold);
          const h = lerp(BIG.h, s.h, fold);
          const big = 1 - clamp(fold * 2.2);
          const small = clamp((fold - 0.45) / 0.55);
          return (
            <div key={k} style={{ ...tw('flex absolute rounded-[36px] bg-card overflow-hidden'), left: x, top: y, width: w, height: h, opacity: inT, boxShadow: `0 30px 60px rgba(0,0,0,${0.25 * (1 - fold) + 0.06})` }}>
              {/* Big preview */}
              <div style={{ ...tw('flex flex-col absolute p-10'), left: 0, top: 0, width: BIG.w, height: BIG.h, opacity: big }}>
                <Thumb k={k} h={300} />
                <div style={tw('flex items-center gap-4 mt-8')}>
                  <div style={tw('flex items-center justify-center w-[48px] h-[48px] rounded-[12px] bg-secondary')}>
                    <span style={tw('text-[26px] font-bold text-secondary-foreground')}>{String(l.source)[0].toUpperCase()}</span>
                  </div>
                  <span style={fit(l.source, { width: 500, max: 30, min: 18, className: 'text-muted-foreground' })}>{l.source}</span>
                  <span style={{ ...tw(`text-[72px] font-bold tracking-tighter leading-none text-${hl}`), marginLeft: 'auto' }}>{`0${k + 1}`}</span>
                </div>
                <div style={{ ...tw('flex mt-4'), width: BIG.w - 80, height: 150 }}>
                  <span style={fit(l.title, { width: BIG.w - 80, height: 150, lines: 2, max: 64, min: 32, className: 'font-bold tracking-tight leading-tight text-card-foreground' })}>{l.title}</span>
                </div>
                <div style={{ ...tw('flex mt-2'), width: BIG.w - 80, height: 90 }}>
                  <span style={fit(l.note, { width: BIG.w - 80, height: 90, lines: 2, max: 34, min: 20, className: 'leading-snug text-muted-foreground' })}>{l.note}</span>
                </div>
                <div style={tw('flex items-center justify-between mt-auto')}>
                  <span style={tw('text-[28px] text-muted-foreground')}>{`${l.minutes} min read`}</span>
                  <svg width="40" height="40" viewBox="0 0 24 24">
                    <path d="M7 17L17 7M9 7h8v8" stroke={c[hl]} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </div>
              {/* Compact row */}
              <div style={{ ...tw('flex items-center gap-6 absolute px-8'), left: 0, top: 0, width: s.w, height: s.h, opacity: small }}>
                <span style={tw(`text-[40px] font-bold tracking-tighter text-${hl}`)}>{`0${k + 1}`}</span>
                <div style={{ ...tw('flex flex-col'), width: 640 }}>
                  <span style={fit(l.title, { width: 640, max: 32, min: 18, className: 'font-bold text-card-foreground' })}>{l.title}</span>
                  <span style={tw('text-[22px] text-muted-foreground')}>{l.source}</span>
                </div>
                <span style={{ ...tw('text-[24px] text-muted-foreground'), marginLeft: 'auto' }}>{`${l.minutes} min`}</span>
              </div>
            </div>
          );
        })}

        {/* Subscribe */}
        {f >= CTA && (
          <div style={{ ...tw('flex flex-col absolute rounded-[36px] bg-card p-12'), left: BIG.x, top: BIG.y, width: BIG.w, height: 560, opacity: easeOut((f - CTA) / 14), transform: `translateY(${(1 - easeOut((f - CTA) / 14)) * 80}px)`, boxShadow: '0 30px 60px rgba(0,0,0,0.25)' }}>
            <div style={{ ...tw('flex'), width: BIG.w - 96, height: 170 }}>
              <span style={fit(ctaTitle, { width: BIG.w - 96, height: 170, lines: 2, max: 72, min: 36, className: 'font-bold tracking-tight leading-tight text-card-foreground' })}>{ctaTitle}</span>
            </div>
            <div style={tw('flex items-baseline gap-4 mt-6')}>
              <span style={tw(`text-[64px] font-bold tracking-tighter text-card-foreground`)}>{count ? <span style={tw('flex')}>{count(readers, { start: ((CTA + 6) / 30) * 1000, duration: 1400 })}</span> : readers}</span>
              <span style={fit(readersLabel, { width: 400, max: 34, min: 20, className: 'text-muted-foreground' })}>{readersLabel}</span>
            </div>
            <div style={tw(`flex items-center justify-center gap-4 mt-auto h-[112px] rounded-[28px] bg-${hl}`)}>
              <span style={fit(cta, { width: 600, max: 40, min: 22, className: `font-bold text-${hlFg}` })}>{cta}</span>
              <svg width="34" height="34" viewBox="0 0 24 24">
                <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
