export const meta = {
  name: 'welcome-message-story',
  description: 'A personal welcome for new members in Stories: "Welcome to the club," and the name, then a member card with their name and number slides in beside three perks, and it ends on their first-order code and a Start shopping button. Colours come from loopwind.json: background, foreground, primary, primary-foreground, muted-foreground and border',
  type: 'video',
  size: { width: 1080, height: 1920 },
  // 2200 + 3400 + 2800 - 2 x 500 (transition overlaps) = 7400ms
  video: { fps: 30, duration: 7.4 },
  props: {
    name: 'string?',
    brand: 'string?',
    memberNo: 'string?',
    since: 'string?',
    perks: 'string[]?',
    code: 'string?',
    offer: 'string?',
    cta: 'string?',
  },
};

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export default function WelcomeMessageStory({
  scenes,
  fit,
  config,
  name = 'Amara',
  brand = 'Northwind',
  memberNo = 'No. 04 218',
  since = 'Member since Dec 2026',
  perks = ['Free shipping on every order', 'Early access to new drops', 'A birthday gift, every year'],
  code = 'WELCOME10',
  offer = '10% off your first order',
  cta = 'Start shopping',
}) {
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';

  const Brand = ({ tw }) => <span style={{ ...tw('absolute left-20 top-[260px] font-bold tracking-tight text-foreground'), fontSize: fs(brand, 920, 36, 20, 'font-bold tracking-tight') }}>{brand}</span>;

  // The member card: one element in scenes 2 and 3 so it morphs smaller
  const Card = ({ tw, w, top, className = '' }) => {
    const s = w / 920;
    return (
      <div
        style={{
          ...tw(`flex flex-col absolute left-20 justify-between bg-${hl} morph-[card] ${className}`),
          top,
          width: w,
          height: 560 * s,
          borderRadius: 48 * s,
          padding: 56 * s,
          boxShadow: '0 40px 80px rgba(0,0,0,0.22)',
        }}
      >
        <div style={tw('flex items-center justify-between')}>
          <span style={{ ...tw(`font-bold tracking-tight text-${hlFg}`), fontSize: fs(brand, (w - 112 * s) * 0.75, 44 * s, 20 * s, 'font-bold tracking-tight') }}>{brand}</span>
          <span style={{ ...tw(`text-${hlFg}/70`), fontSize: 32 * s }}>Club</span>
        </div>
        <div style={tw('flex flex-col')}>
          <div style={{ ...tw('flex'), width: w - 112 * s, height: 110 * s }}>
            <span style={fit(name, { width: w - 112 * s, height: 110 * s, lines: 1, max: 100 * s, min: 40 * s, className: `font-bold tracking-tight text-${hlFg} leading-none` })}>{name}</span>
          </div>
          <div style={{ ...tw('flex justify-between'), marginTop: 16 * s }}>
            <span style={{ ...tw(`text-${hlFg}/80`), fontSize: Math.min(30 * s, fs(`${since}  ${memberNo}`, w - 112 * s - 24 * s, 30 * s, 14 * s, '')) }}>{since}</span>
            <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: Math.min(30 * s, fs(`${since}  ${memberNo}`, w - 112 * s - 24 * s, 30 * s, 14 * s, '')), letterSpacing: 2 * s }}>{memberNo}</span>
          </div>
        </div>
      </div>
    );
  };

  return scenes(
    [
      {
        // 1. Welcome to the club, {name}
        duration: 2200,
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full relative')}>
            <div style={tw('flex absolute inset-0 enter-fade-in/0/600')}>
              <Brand tw={tw} />
            </div>
            <div style={{ ...tw('flex flex-col absolute left-20'), top: 660, width: 920 }}>
              <span style={{ ...tw('font-bold tracking-tight text-foreground enter-fade-in-up/100/800'), fontSize: 120, lineHeight: 1.02 }}>Welcome to the club,</span>
              <div style={{ ...tw('flex mt-4 enter-fade-in-up/350/800'), width: 920, height: 200 }}>
                <span style={fit(`${name}.`, { lines: 1, max: 190, min: 80, className: `font-bold tracking-tighter text-${hl} leading-none` })}>{name}.</span>
              </div>
            </div>
          </div>
        ),
      },
      {
        // 2. The member card slides in with the perks
        duration: 3400,
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full relative')}>
            <Brand tw={tw} />
            <Card tw={tw} w={920} top={400} className="ease-out enter-slide-up/0/900 enter-fade-in/0/500" />
            <span style={{ ...tw('absolute left-20 text-5xl font-bold text-foreground enter-fade-in-up/700/700'), top: 1040 }}>Your perks</span>
            <div style={{ ...tw('flex flex-col absolute left-20'), top: 1130, width: 920 }}>
              {perks.slice(0, 4).map((p, i) => (
                <div key={i} style={{ ...tw(`flex items-center py-6 ease-out enter-fade-in-up/${900 + i * 160}/700`), borderTop: `2px solid ${c.border}` }}>
                  <svg width="48" height="48" viewBox="0 0 24 24">
                    <path d="M5 12.5l4.5 4.5L19 7.5" stroke={c[hl]} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span style={{ ...tw('text-foreground ml-6'), fontSize: fs(p, 840, 48, 28, '') }}>{p}</span>
                </div>
              ))}
            </div>
          </div>
        ),
      },
      {
        // 3. First-order code and CTA
        duration: 2800,
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full relative')}>
            <Brand tw={tw} />
            <Card tw={tw} w={520} top={400} />
            <span style={{ ...tw('absolute left-20 text-muted-foreground enter-fade-in-up/200/700'), top: 840, fontSize: fs(offer, 920, 48, 26, '') }}>{offer}</span>
            <div style={{ ...tw('flex absolute left-20 enter-fade-in-up/350/800'), top: 910, width: 920, height: 160 }}>
              <span style={fit(code, { width: 920, lines: 1, max: 150, min: 70, className: 'font-bold tracking-tight text-foreground leading-none' })}>{code}</span>
            </div>
            <div style={{ ...tw('flex absolute left-20 enter-fade-in/600/600'), top: 1110, width: 920, height: 2 }}>
              <div style={tw('flex w-full h-full bg-border')} />
            </div>
            <span style={{ ...tw('absolute left-20 text-3xl text-muted-foreground enter-fade-in/700/600'), top: 1150 }}>Use it at checkout · valid for 30 days</span>
            <div style={{ ...tw(`flex absolute left-20 items-center justify-center gap-5 rounded-full bg-${hl} ease-spring enter-zoom-in/800/700`), top: 1330, width: 920, height: 130 }}>
              <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: fs(cta, 760, 48, 24, 'font-bold') }}>{cta}</span>
              <svg width="44" height="44" viewBox="0 0 24 24">
                <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        ),
      },
    ],
    { background: 'bg-background', transition: 'fade', transitionDuration: 500, loop: true }
  );
}
