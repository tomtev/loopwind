export const meta = {
  name: 'changelog-whats-new-modal',
  description: "A What's new modal inside a product: the app UI dims, the modal pops in and shows the first new feature, the pointer clicks Next through a carousel of features, each with its own illustration, then clicks Got it and the modal closes. The pointer returns to where it started, so it loops.",
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 11 },
  props: {
    product: 'string?',
    heading: 'string?',
    slides: {
      type: 'list',
      label: 'Features',
      optional: true,
      min: 3,
      max: 3,
      item: { title: 'string', text: { type: 'text', optional: true } },
    },
    next: 'string?',
    done: 'string?',
    skip: 'string?',
  },
};

const clamp = (v) => Math.max(0, Math.min(1, v));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => Math.pow(clamp(t), 2.2);
const inOut = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const back = (t) => {
  t = clamp(t);
  const c1 = 1.4;
  return 1 + (c1 + 1) * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
function rgb(c) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
function mix(a, b, t) {
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
const brightness = (c) => {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

const defaultSlides = [
  { title: 'Dashboards you can share', text: 'Pin any chart to a dashboard and send the link. It stays live for everyone who opens it.' },
  { title: 'Comments on every row', text: 'Mention a teammate on a single record. They get the context, not a screenshot.' },
  { title: 'Automations without code', text: 'When a deal moves stage, assign it, post to the channel and set a reminder.' },
];

function Illustration({ k, c, hl, hlFg, t }) {
  const soft = mix(c.muted, c.foreground, 0.08);
  const line = mix(c.muted, c.foreground, 0.16);
  if (k === 0) {
    const hs = [0.45, 0.7, 0.55, 0.9, 0.65, 1];
    return (
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 18, height: 170 }}>
        {hs.map((h, i) => (
          <div key={i} style={{ display: 'flex', width: 46, height: 170 * h * easeOut(t * 2.2 - i * 0.12), borderRadius: 10, backgroundColor: i === hs.length - 1 ? hl : line }} />
        ))}
      </div>
    );
  }
  if (k === 1) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, width: 460 }}>
        {[0, 1].map((i) => {
          const a = easeOut(t * 2.4 - i * 0.5);
          const me = i === 1;
          return (
            <div key={i} style={{ display: 'flex', justifyContent: me ? 'flex-end' : 'flex-start', opacity: a, transform: `translateY(${(1 - a) * 16}px)` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                {!me && <div style={{ display: 'flex', width: 40, height: 40, borderRadius: 20, backgroundColor: line }} />}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '16px 20px', borderRadius: 16, backgroundColor: me ? hl : soft }}>
                  <div style={{ display: 'flex', width: me ? 180 : 240, height: 10, borderRadius: 5, backgroundColor: me ? hlFg : line, opacity: me ? 0.85 : 1 }} />
                  <div style={{ display: 'flex', width: me ? 120 : 170, height: 10, borderRadius: 5, backgroundColor: me ? hlFg : line, opacity: me ? 0.6 : 1 }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }
  // flow: three nodes connected
  return (
    <div style={{ display: 'flex', alignItems: 'center' }}>
      {[0, 1, 2].map((i) => {
        const a = easeOut(t * 2.4 - i * 0.35);
        return (
          <div key={i} style={{ display: 'flex', alignItems: 'center' }}>
            {i > 0 && (
              <div style={{ display: 'flex', width: 70, height: 3, backgroundColor: line }}>
                <div style={{ display: 'flex', width: 70 * a, height: 3, backgroundColor: hl }} />
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, width: 120, padding: 16, borderRadius: 14, backgroundColor: i === 0 ? hl : soft, opacity: 0.3 + 0.7 * a }}>
              <div style={{ display: 'flex', width: 28, height: 28, borderRadius: 8, backgroundColor: i === 0 ? hlFg : line, opacity: i === 0 ? 0.9 : 1 }} />
              <div style={{ display: 'flex', width: 70, height: 8, borderRadius: 4, backgroundColor: i === 0 ? hlFg : line, opacity: i === 0 ? 0.7 : 1 }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function ChangelogWhatsNewModal({
  tw,
  fit,
  frame,
  pointer,
  config,
  product = 'Ledgerly',
  heading = "What's new",
  slides = defaultSlides,
  next = 'Next',
  done = 'Got it',
  skip = 'Skip',
}) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c['card-foreground'];
  const hlFg = hl === c.primary ? c['primary-foreground'] : c.card;
  const ms = (frame / 30) * 1000;
  const list = slides.slice(0, 3);
  const n = list.length;
  const rule = mix(c.background, c.foreground, 0.1);

  // Timeline
  const OPEN = 600;
  const clicks = [3200, 6000, 8700]; // next, next, done
  const close = clicks[n - 1] + 120;
  const openT = clamp((ms - OPEN) / 520);
  const closeT = clamp((ms - close) / 380);
  const modalA = easeOut(openT) * (1 - easeIn(closeT));
  const modalS = (0.92 + 0.08 * back(openT)) * (1 - 0.05 * easeIn(closeT));
  const dim = 0.55 * inOut(openT) * (1 - inOut(closeT));
  let slidePos = 0;
  for (let i = 0; i < n - 1; i++) slidePos += inOut((ms - clicks[i] - 60) / 520);
  const cur = Math.round(slidePos);

  // Modal geometry
  const MW = 780;
  const MH = 700;
  const MX = (1920 - MW) / 2;
  const MY = (1080 - MH) / 2;
  const BW = 170;
  const BH = 60;
  const bx = MX + MW - 44 - BW / 2;
  const by = MY + MH - 44 - BH / 2;
  const pressing = clicks.findIndex((t) => ms - t > -60 && ms - t < 140);

  const rows = [
    ['Northwind renewal', 'Won', 'AK', 'Dec 2'],
    ['Halcyon pilot', 'Open', 'JT', 'Dec 1'],
    ['Brightline expansion', 'Open', 'MR', 'Nov 29'],
    ['Copperleaf annual', 'Won', 'SL', 'Nov 28'],
    ['Juniper onboarding', 'Lost', 'AK', 'Nov 27'],
    ['Marlow seats +40', 'Open', 'DP', 'Nov 26'],
    ['Quill & Co trial', 'Open', 'JT', 'Nov 24'],
    ['Saltmarsh upgrade', 'Won', 'MR', 'Nov 22'],
    ['Tidewater support plan', 'Open', 'SL', 'Nov 20'],
    ['Everly team seats', 'Won', 'DP', 'Nov 18'],
    ['Foxglove migration', 'Open', 'AK', 'Nov 17'],
  ];

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      {/* App */}
      <div style={tw('flex w-full h-full')}>
        <div style={{ ...tw('flex flex-col w-[300px] h-full bg-card px-7 py-8'), borderRight: `1px solid ${rule}` }}>
          <div style={tw('flex items-center gap-3')}>
            <div style={{ display: 'flex', width: 34, height: 34, borderRadius: 9, backgroundColor: c['card-foreground'], alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ display: 'flex', width: 14, height: 14, borderRadius: 4, backgroundColor: c.card }} />
            </div>
            <span style={fit(product, { width: 200, max: 24, min: 14, className: 'font-bold text-card-foreground' })}>{product}</span>
          </div>
          <div style={tw('flex flex-col mt-10 gap-1')}>
            {['Home', 'Deals', 'Contacts', 'Reports', 'Settings'].map((x, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 14px', borderRadius: 10, backgroundColor: i === 1 ? mix(c.card, c.foreground, 0.07) : 'transparent' }}>
                <div style={{ display: 'flex', width: 18, height: 18, borderRadius: 5, backgroundColor: mix(c.card, c.foreground, i === 1 ? 0.6 : 0.25) }} />
                <span style={{ fontSize: 20, fontWeight: i === 1 ? 700 : 400, color: i === 1 ? c['card-foreground'] : c['muted-foreground'] }}>{x}</span>
              </div>
            ))}
          </div>
        </div>
        <div style={tw('flex flex-col flex-1 px-14 py-10')}>
          <div style={tw('flex items-center justify-between')}>
            <span style={{ fontSize: 40, fontWeight: 700, color: c.foreground, letterSpacing: -1 }}>Deals</span>
            <div style={tw('flex items-center gap-4')}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, width: 300, padding: '12px 16px', borderRadius: 10, backgroundColor: c.card, border: `1px solid ${rule}` }}>
                <svg width="18" height="18" viewBox="0 0 24 24"><circle cx="10" cy="10" r="6" stroke={c['muted-foreground']} strokeWidth="2.4" fill="none" /><path d="M15 15 L20 20" stroke={c['muted-foreground']} strokeWidth="2.4" strokeLinecap="round" /></svg>
                <span style={{ fontSize: 17, color: c['muted-foreground'] }}>Search deals</span>
              </div>
              <div style={{ display: 'flex', padding: '12px 22px', borderRadius: 10, backgroundColor: hl }}>
                <span style={{ fontSize: 17, fontWeight: 700, color: hlFg }}>New deal</span>
              </div>
            </div>
          </div>
          <div style={{ ...tw('flex flex-col mt-8 rounded-2xl bg-card'), border: `1px solid ${rule}` }}>
            <div style={{ display: 'flex', padding: '16px 28px', borderBottom: `1px solid ${rule}` }}>
              {['Deal', 'Stage', 'Owner', 'Updated'].map((h, i) => (
                <span key={i} style={{ fontSize: 16, color: c['muted-foreground'], width: i === 0 ? 640 : 230 }}>{h}</span>
              ))}
            </div>
            {rows.map((r, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', padding: '0 28px', height: 76, borderBottom: i < rows.length - 1 ? `1px solid ${rule}` : 'none' }}>
                <span style={{ fontSize: 19, fontWeight: 700, color: c['card-foreground'], width: 640 }}>{r[0]}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, width: 230 }}>
                  <div style={{ display: 'flex', width: 9, height: 9, borderRadius: 5, backgroundColor: r[1] === 'Won' ? hl : mix(c.card, c.foreground, r[1] === 'Lost' ? 0.25 : 0.5) }} />
                  <span style={{ fontSize: 18, color: c['card-foreground'] }}>{r[1]}</span>
                </div>
                <div style={{ display: 'flex', width: 230 }}>
                  <div style={{ display: 'flex', width: 34, height: 34, borderRadius: 17, backgroundColor: mix(c.card, c.foreground, 0.14), alignItems: 'center', justifyContent: 'center' }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: c['card-foreground'] }}>{r[2]}</span>
                  </div>
                </div>
                <span style={{ fontSize: 18, color: c['muted-foreground'], width: 230 }}>{r[3]}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Dim */}
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, backgroundColor: `rgba(0,0,0,${dim})` }} />

      {/* Modal */}
      {modalA > 0.001 && (
        <div style={{ ...tw('flex flex-col absolute rounded-[28px] bg-card border border-border overflow-hidden'), left: MX, top: MY, width: MW, height: MH, opacity: modalA, transform: `scale(${modalS})`, boxShadow: '0 40px 100px rgba(0,0,0,0.45)' }}>
          {/* Illustration strip */}
          <div style={{ display: 'flex', position: 'relative', width: MW, height: 320, backgroundColor: c.muted, overflow: 'hidden' }}>
            <div style={{ display: 'flex', position: 'absolute', left: -slidePos * MW, top: 0, width: MW * n, height: 320 }}>
              {list.map((s, i) => {
                const local = i === 0 ? (ms - OPEN - 200) / 1600 : (ms - clicks[i - 1] - 200) / 1600;
                return (
                  <div key={i} style={{ display: 'flex', width: MW, height: 320, alignItems: 'center', justifyContent: 'center' }}>
                    <Illustration k={i % 3} c={c} hl={hl} hlFg={hlFg} t={clamp(local)} />
                  </div>
                );
              })}
            </div>
          </div>
          <div style={tw('flex flex-col flex-1 px-11 pt-9 pb-11')}>
            <div style={tw('flex items-center justify-between')}>
              <span style={fit(heading, { width: 400, max: 20, min: 13, className: 'font-bold text-card-foreground' })}>
                {heading}
              </span>
              <span style={{ fontSize: 18, color: c['muted-foreground'] }}>{`${cur + 1} of ${n}`}</span>
            </div>
            <div style={{ display: 'flex', position: 'relative', width: MW - 88, height: 150, marginTop: 14, overflow: 'hidden' }}>
              {list.map((s, i) => {
                const o = 1 - Math.min(1, Math.abs(slidePos - i) * 1.6);
                const x = (i - slidePos) * 120;
                return (
                  <div key={i} style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 0, top: 0, width: MW - 88, opacity: Math.max(0, o), transform: `translateX(${x}px)` }}>
                    <span style={fit(s.title, { width: MW - 88, max: 40, min: 22, className: 'font-bold tracking-tight text-card-foreground' })}>{s.title}</span>
                    <span style={{ ...fit(s.text || '', { width: MW - 88, height: 72, lines: 2, max: 21, min: 14, className: 'text-muted-foreground', lineHeight: 1.45 }), marginTop: 10 }}>{s.text || ''}</span>
                  </div>
                );
              })}
            </div>
            <div style={tw('flex flex-1')} />
            <div style={tw('flex items-center justify-between')}>
              <div style={tw('flex items-center gap-2')}>
                {list.map((_, i) => {
                  const on = 1 - Math.min(1, Math.abs(slidePos - i));
                  return <div key={i} style={{ display: 'flex', width: 10 + 22 * on, height: 10, borderRadius: 5, backgroundColor: mix(mix(c.card, c.foreground, 0.2), hl, on) }} />;
                })}
              </div>
              <div style={tw('flex items-center gap-8')}>
                <span style={fit(skip, { width: 120, max: 19, min: 13, className: 'text-muted-foreground' })}>{skip}</span>
                <div style={{ display: 'flex', width: BW, height: BH, borderRadius: 12, backgroundColor: hl, alignItems: 'center', justifyContent: 'center', transform: `scale(${pressing >= 0 ? 0.95 : 1})` }}>
                  <span style={{ ...fit(cur >= n - 1 ? done : next, { width: BW - 30, max: 20, min: 13, className: 'font-bold' }), color: hlFg }}>{cur >= n - 1 ? done : next}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {pointer([
        { x: 1560, y: 940 },
        { x: 1560, y: 940, at: 1600 },
        { x: bx, y: by, at: clicks[0], click: true },
        { x: bx + 230, y: by + 110, at: 4300 },
        { x: bx, y: by, at: clicks[1], click: true },
        { x: bx + 260, y: by - 60, at: 7100 },
        { x: bx, y: by, at: clicks[2], click: true },
        { x: 1560, y: 940, at: 10500 },
      ])}
    </div>
  );
}
