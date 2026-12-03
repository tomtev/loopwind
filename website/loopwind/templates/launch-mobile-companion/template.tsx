export const meta = {
  name: 'launch-mobile-companion',
  description: 'Mobile companion app launch: a phone slides out from behind the laptop, a tap approves an expense on the phone and the same row updates on the laptop dashboard, then the phone tucks back in',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 10 },
  props: {
    kicker: 'string?',
    headline: 'string?',
    platforms: 'string?',
    items: '{name: string, what: string, amount: string}[]?',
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
const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => 1 - Math.pow(1 - clamp(t), 3);
const inOut = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

const DEFAULT_ITEMS = [
  { name: 'Priya Raman', what: 'Client dinner, Oslo', amount: '$184.00' },
  { name: 'Jonas Berg', what: 'Train to Bergen', amount: '$96.50' },
  { name: 'Lea Novak', what: 'Conference ticket', amount: '$640.00' },
  { name: 'Sam Okafor', what: 'Team lunch', amount: '$212.40' },
];

const LAP = { x: 240, y: 250, w: 1020, h: 620 };
const PH = { w: 310, h: 640 };
const PH_IN = { x: LAP.x + LAP.w / 2 - PH.w / 2, y: LAP.y + 20 };
const PH_OUT = { x: 1420, y: 230 };

export default function LaunchMobileCompanion({
  tw, fit, frame, config,
  kicker = 'Now on mobile',
  headline = 'Approve expenses from anywhere',
  platforms = 'Free for iPhone and Android',
  items = DEFAULT_ITEMS,
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c.foreground;
  const bezel = brightness(c.background) < 0.5 ? mix(c.background, '#ffffff', 0.12) : mix(c.foreground, '#000000', 0.2);

  const outT = inOut((ms - 500) / 1300) * (1 - inOut((ms - 8400) / 1200));
  const px = PH_IN.x + (PH_OUT.x - PH_IN.x) * outT;
  const py = PH_IN.y + (PH_OUT.y - PH_IN.y) * outT;
  const scale = 0.86 + 0.14 * outT;

  const TAP = 3600;
  const approved = ms >= TAP + 120 && ms < 9600;
  const apT = ease((ms - TAP - 120) / 350) * (ms < 9600 ? 1 : 0);
  const slideT = inOut((ms - TAP - 1000) / 500) * (ms < 9600 ? 1 : 0);
  const lapT = ease((ms - TAP - 300) / 400) * (1 - ease((ms - 9300) / 300));
  const tapT = ms >= TAP - 300 && ms < TAP + 500 ? Math.sin(Math.PI * clamp((ms - TAP + 300) / 800)) : 0;
  const notifT = ease((ms - 2100) / 450) * (1 - ease((ms - 9200) / 300));

  return (
    <div style={{ ...tw('flex w-full h-full bg-background'), position: 'relative' }}>
      {/* Headline */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: LAP.x, top: 70, width: 1100 }}>
        <span style={{ ...tw('text-3xl font-medium'), color: hl }}>{kicker}</span>
        <span style={{ ...fit(headline, { width: 1100, max: 84, min: 40, className: 'font-bold text-foreground tracking-tighter leading-none' }), marginTop: 10 }}>{headline}</span>
      </div>

      {/* Phone (behind the laptop while it slides out) */}
      <div style={{ display: 'flex', position: 'absolute', left: px, top: py, width: PH.w, height: PH.h, transform: `scale(${scale})`, opacity: clamp(outT * 6), borderRadius: 52, backgroundColor: bezel, padding: 12, boxShadow: '0 40px 80px rgba(0,0,0,0.45)' }}>
        <div style={{ ...tw('flex flex-col bg-background'), width: PH.w - 24, height: PH.h - 24, borderRadius: 42, overflow: 'hidden', padding: '18px 18px' }}>
          <div style={tw('flex items-center justify-between px-3')}>
            <span style={tw('text-base font-semibold text-foreground')}>9:41</span>
            <div style={{ display: 'flex', width: 84, height: 26, borderRadius: 13, backgroundColor: '#000000' }} />
            <div style={{ display: 'flex', width: 26, height: 12, borderRadius: 4, border: `2px solid ${c.foreground}` }} />
          </div>
          <span style={tw('text-3xl font-bold text-foreground tracking-tight mt-6 px-1')}>Approvals</span>
          <span style={tw('text-base text-muted-foreground px-1 mt-1')}>{`${approved ? items.length - 1 : items.length} waiting for you`}</span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 16, position: 'relative' }}>
            {items.slice(0, 4).map((it, i) => {
              const first = i === 0;
              const y = first ? 0 : -slideT * 0;
              return (
                <div key={i} style={{ ...tw('flex flex-col bg-card border border-border rounded-2xl p-4'), opacity: first ? 1 - slideT : 1, transform: `translateX(${first ? slideT * 120 : 0}px) translateY(${!first ? -slideT * 142 : y}px)` }}>
                  <div style={tw('flex justify-between items-baseline')}>
                    <span style={fit(it.name, { width: 150, max: 17, min: 12, className: 'font-semibold text-foreground' })}>{it.name}</span>
                    <span style={tw('text-base font-semibold text-foreground')}>{it.amount}</span>
                  </div>
                  <span style={fit(it.what, { width: 220, max: 15, min: 11, className: 'text-muted-foreground mt-1' })}>{it.what}</span>
                  <div style={tw('flex gap-2 mt-3')}>
                    <div style={{ ...tw('flex flex-1 justify-center py-2 rounded-lg'), backgroundColor: c.muted }}>
                      <span style={tw('text-sm text-foreground')}>Decline</span>
                    </div>
                    <div style={{ ...tw('flex flex-1 justify-center items-center gap-1 py-2 rounded-lg'), backgroundColor: hl, transform: `scale(${first ? 1 - 0.06 * tapT : 1})` }}>
                      <span style={{ ...tw('text-sm font-semibold'), color: c['primary-foreground'] }}>{first && approved ? 'Approved' : 'Approve'}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {/* Tap */}
          <div style={{ display: 'flex', position: 'absolute', left: PH.w - 24 - 96, top: 236, width: 48, height: 48, borderRadius: 24, backgroundColor: alpha(c.foreground, 0.35), opacity: tapT, transform: `scale(${0.7 + 0.5 * tapT})` }} />
        </div>
      </div>

      {/* Laptop */}
      <div style={{ display: 'flex', position: 'absolute', left: LAP.x, top: LAP.y, width: LAP.w, height: LAP.h, borderRadius: 28, backgroundColor: bezel, padding: 16 }}>
        <div style={{ ...tw('flex bg-background'), width: LAP.w - 32, height: LAP.h - 32, borderRadius: 14, overflow: 'hidden' }}>
          {/* Sidebar */}
          <div style={tw('flex flex-col w-[200px] p-5 gap-2 border-r border-border bg-card')}>
            <div style={tw('flex items-center gap-2 mb-5')}>
              <div style={{ display: 'flex', width: 26, height: 26, borderRadius: 7, backgroundColor: hl }} />
              <span style={tw('text-lg font-bold text-foreground')}>Spendly</span>
            </div>
            {['Approvals', 'Cards', 'Reports', 'Team'].map((n, i) => (
              <div key={n} style={{ display: 'flex', padding: '8px 10px', borderRadius: 8, backgroundColor: i === 0 ? c.muted : 'transparent' }}>
                <span style={{ fontSize: 16, color: i === 0 ? c.foreground : c['muted-foreground'] }}>{n}</span>
              </div>
            ))}
          </div>
          <div style={tw('flex flex-col flex-1 p-7')}>
            <span style={tw('text-2xl font-bold text-foreground')}>Expense approvals</span>
            <span style={tw('text-base text-muted-foreground mt-1')}>This week</span>
            <div style={tw('flex flex-col mt-5')}>
              {items.map((it, i) => {
                const changed = i === 0 ? lapT : 0;
                return (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', height: 64, borderTop: `1px solid ${c.border}`, backgroundColor: alpha(hl, 0.12 * changed), paddingLeft: 10, paddingRight: 10 }}>
                    <span style={{ fontSize: 17, width: 200, color: c.foreground }}>{it.name}</span>
                    <span style={{ fontSize: 17, width: 230, color: c['muted-foreground'] }}>{it.what}</span>
                    <span style={{ fontSize: 17, width: 130, color: c.foreground }}>{it.amount}</span>
                    <div style={{ display: 'flex', position: 'relative', width: 120, height: 24 }}>
                      <span style={{ position: 'absolute', fontSize: 17, color: c['muted-foreground'], opacity: 1 - changed }}>Pending</span>
                      <span style={{ position: 'absolute', fontSize: 17, fontWeight: 600, color: hl, opacity: changed }}>Approved</span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={tw('flex gap-4 mt-6')}>
              {[['Approved this month', approved ? '$12,664' : '$12,480'], ['Waiting', `${approved ? items.length - 1 : items.length}`], ['Avg. time to approve', approved ? '6 min' : '2.1 days']].map(([l, v], i) => (
                <div key={i} style={tw('flex flex-col flex-1 bg-card border border-border rounded-xl p-4')}>
                  <span style={tw('text-sm text-muted-foreground')}>{l}</span>
                  <span style={tw('text-2xl font-bold text-foreground mt-1')}>{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      {/* Laptop base */}
      <div style={{ display: 'flex', position: 'absolute', left: LAP.x - 70, top: LAP.y + LAP.h, width: LAP.w + 140, height: 26, borderRadius: '0 0 22px 22px', backgroundColor: mix(bezel, c.background, 0.3) }} />
      <div style={{ display: 'flex', position: 'absolute', left: LAP.x + LAP.w / 2 - 90, top: LAP.y + LAP.h, width: 180, height: 10, borderRadius: '0 0 10px 10px', backgroundColor: mix(bezel, '#000000', 0.25) }} />

      {/* Platforms line under the phone */}
      <div style={{ display: 'flex', position: 'absolute', left: PH_OUT.x - 40, top: PH_OUT.y + PH.h + 40, width: PH.w + 80, justifyContent: 'center', opacity: notifT }}>
        <span style={fit(platforms, { width: PH.w + 80, max: 24, min: 14, className: 'text-muted-foreground text-center' })}>{platforms}</span>
      </div>
    </div>
  );
}
