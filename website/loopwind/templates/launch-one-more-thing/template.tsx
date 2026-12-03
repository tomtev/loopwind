export const meta = {
  name: 'launch-one-more-thing',
  description: 'Keynote-style "one more thing" reveal in three scenes: the line types in with its dots, a new app window rises out of the dark under a soft spotlight with a sheen passing over it, then the product name, availability and download button land',
  type: 'video',
  size: { width: 1920, height: 1080 },
  // 2600 + 3800 + 3200 − 2 × 600 = 8400ms
  video: { fps: 30, duration: 8.4 },
  props: {
    teaser: 'string?',
    product: 'string?',
    availability: 'string?',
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

const MAIL = [
  ['Halden & Co.', 'Contract signed, see attached', '9:41'],
  ['Priya Raman', 'Notes from the design review', '9:12'],
  ['Northwind Labs', 'Invoice INV-2041 paid', '8:58'],
  ['Theo Marsh', 'Can we move standup to 10?', '8:30'],
  ['Kestrel Health', 'Renewal for next year', 'Yesterday'],
  ['Lea Novak', 'Launch checklist, final pass', 'Yesterday'],
];

export default function LaunchOneMoreThing({
  scenes, config, fit,
  teaser = 'One more thing',
  product = 'Relay for Desktop',
  availability = 'Available today for Mac and Windows',
  button = 'Download free',
}) {
  const c = config?.colors || {};
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.2 ? c.primary : c.foreground;
  const hlCard = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c.foreground;
  const lightBrand = brightness(c.background) > 0.5;
  const glow = lightBrand ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.07)';

  const AppWindow = ({ sheen }) => (
    <div style={{ display: 'flex', flexDirection: 'column', position: 'relative', width: 1080, height: 640, borderRadius: 22, backgroundColor: c.card, border: `1px solid ${c.border}`, overflow: 'hidden', boxShadow: lightBrand ? '0 40px 90px rgba(0,0,0,0.18)' : '0 60px 120px rgba(0,0,0,0.55)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, height: 52, padding: '0 22px', borderBottom: `1px solid ${c.border}` }}>
        {[0, 1, 2].map((i) => <div key={i} style={{ display: 'flex', width: 14, height: 14, borderRadius: 7, backgroundColor: c.border }} />)}
        <span style={{ fontSize: 17, color: c['muted-foreground'], marginLeft: 14 }}>Inbox</span>
      </div>
      <div style={{ display: 'flex', flex: 1 }}>
        <div style={{ display: 'flex', flexDirection: 'column', width: 230, padding: 18, gap: 6, borderRight: `1px solid ${c.border}` }}>
          {['Inbox', 'Assigned to me', 'Snoozed', 'Sent', 'Done'].map((n, i) => (
            <div key={n} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 12px', borderRadius: 8, backgroundColor: i === 0 ? c.muted : 'transparent' }}>
              <span style={{ fontSize: 16, color: i === 0 ? c.foreground : c['muted-foreground'] }}>{n}</span>
              {i === 0 && <span style={{ fontSize: 15, fontWeight: 600, color: hlCard }}>6</span>}
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
          {MAIL.map(([from, subj, t], i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 16, height: 88, padding: '0 26px', borderBottom: `1px solid ${c.border}`, backgroundColor: i === 0 ? alpha(hlCard, 0.1) : 'transparent' }}>
              <div style={{ display: 'flex', width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: i === 0 ? hlCard : c.border }}>
                <span style={{ fontSize: 16, fontWeight: 700, color: i === 0 ? c['primary-foreground'] : c.foreground }}>{from[0]}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                <span style={{ fontSize: 18, fontWeight: 600, color: c.foreground }}>{from}</span>
                <span style={{ fontSize: 16, color: c['muted-foreground'] }}>{subj}</span>
              </div>
              <span style={{ fontSize: 15, color: c['muted-foreground'] }}>{t}</span>
            </div>
          ))}
        </div>
      </div>
      {/* Sheen */}
      <div style={{ display: 'flex', position: 'absolute', top: -200, left: -600 + sheen * 2400, width: 360, height: 1100, transform: 'rotate(20deg)', backgroundImage: 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.09) 50%, rgba(255,255,255,0) 100%)' }} />
    </div>
  );

  return scenes(
    [
      {
        duration: 2600,
        render: ({ tw, split, progress, durationMs }) => {
          const ms = progress * durationMs;
          const dots = [0, 1, 2].map((i) => ease((ms - 1000 - i * 220) / 250));
          return (
            <div style={tw('flex w-full h-full items-center justify-center')}>
              <div style={{ ...fit(teaser, { width: 1300, max: 150, min: 60, className: 'font-bold text-foreground tracking-tighter' }), display: 'flex', alignItems: 'baseline' }}>
                {split(teaser, { by: 'chars', preset: 'blur', stagger: 40, duration: 700 })}
                {dots.map((d, i) => <span key={i} style={{ opacity: d, color: hl }}>.</span>)}
              </div>
            </div>
          );
        },
      },
      {
        duration: 3800,
        transition: 'fade',
        render: ({ progress, durationMs }) => {
          const ms = progress * durationMs;
          const rise = inOut((ms - 150) / 1600);
          const sheen = inOut((ms - 1500) / 1500);
          return (
            <div style={{ display: 'flex', width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
              <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, backgroundImage: `radial-gradient(circle at 960px 120px, ${glow} 0px, rgba(0,0,0,0) 700px)`, opacity: ease((ms - 100) / 900) }} />
              <div style={{ display: 'flex', opacity: ease(ms / 700), transform: `translateY(${(1 - rise) * 260}px) scale(${1.08 + 0.14 * rise})` }}>
                <AppWindow sheen={sheen} />
              </div>
            </div>
          );
        },
      },
      {
        duration: 3200,
        transition: 'fade',
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center justify-center')}>
            <div style={tw('flex w-[1500px] justify-center')}>
              <span style={fit(product, { width: 1500, max: 170, min: 64, className: 'font-bold text-foreground tracking-tighter leading-none text-center ease-out enter-fade-in-up/100/900' })}>{product}</span>
            </div>
            <span style={fit(availability, { width: 1200, max: 44, min: 22, className: 'text-muted-foreground mt-8 text-center ease-out enter-fade-in/450/800' })}>{availability}</span>
            <div style={{ ...tw('flex mt-14 px-12 py-6 rounded-2xl ease-out enter-fade-in-up/750/800'), backgroundColor: hl }}>
              <span style={{ ...fit(button, { width: 500, max: 34, min: 18, className: 'font-semibold' }), color: hl === c.primary ? c['primary-foreground'] : c.background }}>{button}</span>
            </div>
          </div>
        ),
      },
    ],
    {
      loop: true,
      transition: 'fade',
      transitionDuration: 600,
      background: ({ tw }) => <div style={tw('flex w-full h-full bg-background')} />,
    }
  );
}
