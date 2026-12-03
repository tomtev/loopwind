export const meta = {
  name: 'changelog-bug-squash',
  description: 'A bug-fix release as a squash counter: issue rows are ticked off and collapse one after another while the fixed count races up and the open-issues bar shrinks. It crossfades back to the first issue, so it loops.',
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 9 },
  props: {
    product: 'string?',
    version: 'string?',
    fixed: { type: 'number', optional: true },
    label: 'string?',
    openBefore: { type: 'number', optional: true },
    openAfter: { type: 'number', optional: true },
    openLabel: 'string?',
    issues: { type: 'list', label: 'Issues', optional: true, min: 3, max: 12, item: { id: 'string', title: 'string', area: 'string?' } },
  },
};

const clamp = (v) => Math.max(0, Math.min(1, v));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const inOut = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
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

const defaultIssues = [
  { id: '#4821', title: 'Drag and drop loses the card on fast scroll', area: 'Boards' },
  { id: '#4790', title: 'Due dates shift by a day across time zones', area: 'Calendar' },
  { id: '#4766', title: 'Mentions don’t notify guests', area: 'Comments' },
  { id: '#4752', title: 'Export to CSV drops emoji', area: 'Export' },
  { id: '#4731', title: 'Filters reset after reload', area: 'Views' },
  { id: '#4719', title: 'Avatar upload fails over 4 MB', area: 'Profile' },
  { id: '#4702', title: 'Keyboard focus lost in modals', area: 'Accessibility' },
  { id: '#4688', title: 'Search ignores archived cards', area: 'Search' },
];

export default function ChangelogBugSquash({
  tw,
  fit,
  frame,
  counter,
  config,
  product = 'Kanbo',
  version = 'Kanbo 4.0',
  fixed = 214,
  label = 'bugs squashed',
  openBefore = 312,
  openAfter = 98,
  openLabel = 'Open issues',
  issues = defaultIssues,
}) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c.foreground;
  const hlFg = hl === c.primary ? c['primary-foreground'] : c.card;
  const msNow = (frame / 30) * 1000;
  const n = issues.length;
  const START = 700;
  const STEP = 430;
  const END = 6900;
  const RH = 91;
  const RG = 13;
  const OUT = 8300;
  const reset = inOut((msNow - OUT) / 600);
  const rule = mix(c.background, c.foreground, 0.1);
  const rowBg = c.card;

  const State = ({ ms, o }) => {
    const closes = Math.max(0, Math.min(Math.floor((END - START) / STEP), Math.floor((ms - START) / STEP) + 1));
    const runP = clamp((ms - START) / (END - START));
    const countP = inOut(runP);
    const value = Math.round(fixed * countP);
    const prevValue = Math.round(fixed * inOut(clamp((ms - 33 - START) / (END - START))));
    const openNow = Math.round(openBefore + (openAfter - openBefore) * countP);
    const k0 = Math.max(0, closes - 2);
    // scroll offset: sum of fully or partly collapsed rows before k
    const collapse = (k) => inOut((ms - START - k * STEP - 220) / 260);
    let y = 0;
    const rows = [];
    for (let k = 0; k < k0; k++) y += 0;
    for (let k = k0; k < k0 + 7; k++) {
      const it = issues[k % n];
      const cyc = Math.floor(k / n);
      const id = cyc === 0 ? it.id : `#${Math.max(1, parseInt(String(it.id).replace(/\D/g, ''), 10) - cyc * 9)}`;
      const ck = k < Math.floor((END - START) / STEP) ? easeOut((ms - START - k * STEP) / 220) : 0;
      const col = k < Math.floor((END - START) / STEP) ? collapse(k) : 0;
      const h = (RH + RG) * (1 - col);
      const AREA = 5 * (RH + RG) - RG;
      const fitO = clamp(1 - (y + RH - AREA) / (RH * 0.6));
      y += h;
      rows.push(
        <div key={k} style={{ display: 'flex', height: h, overflow: 'visible' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 24, width: '100%', height: RH, padding: '0 28px', borderRadius: 18, backgroundColor: rowBg, border: `1px solid ${rule}`, opacity: (1 - col) * fitO, transform: `translateX(${col * 120}px)` }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 40, height: 40, borderRadius: 10, backgroundColor: ck > 0 ? mix(rowBg, hl, ck) : 'transparent', border: `2px solid ${ck > 0.5 ? hl : mix(rowBg, c.foreground, 0.25)}` }}>
              <svg width="24" height="24" viewBox="0 0 24 24"><path d="M5 12.5 L10 17 L19 7.5" stroke={hlFg} strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="24" strokeDashoffset={24 * (1 - ck)} /></svg>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
              <div style={{ display: 'flex', position: 'relative' }}>
                <span style={{ ...fit(it.title, { width: 700, max: 28, min: 16, className: 'font-bold tracking-tight' }), color: mix(c['card-foreground'], c['muted-foreground'], ck) }}>{it.title}</span>
              </div>
              <span style={{ fontSize: 19, color: c['muted-foreground'], marginTop: 2 }}>{`${id}${it.area ? `  ·  ${it.area}` : ''}`}</span>
            </div>
          </div>
        </div>
      );
    }
    return (
      <div style={{ ...tw('flex flex-col absolute inset-0 px-[84px] pt-[80px] pb-[76px]'), opacity: o }}>
        <div style={tw('flex items-center justify-between')}>
          <span style={fit(product, { width: 440, max: 30, min: 18, className: 'font-bold text-foreground' })}>{product}</span>
          <span style={fit(version, { width: 440, max: 30, min: 18, className: 'text-muted-foreground' })}>{version}</span>
        </div>
        <div style={tw('flex items-end gap-6 mt-10')}>
          <div style={{ display: 'flex', fontSize: 190, fontWeight: 700, color: c.foreground, letterSpacing: -9, lineHeight: 0.9 }}>
            {counter(value, { previous: prevValue })}
          </div>
          <div style={{ display: 'flex', paddingBottom: 16, width: 360 }}>
            <span style={fit(label, { width: 360, lines: 2, max: 40, min: 22, className: 'font-bold tracking-tight text-muted-foreground', lineHeight: 1.05 })}>{label}</span>
          </div>
        </div>
        <div style={tw('flex flex-col mt-10')}>
          <div style={tw('flex justify-between')}>
            <span style={fit(openLabel, { width: 500, max: 24, min: 14, className: 'text-muted-foreground' })}>{openLabel}</span>
            <span style={{ fontSize: 24, fontWeight: 700, color: c.foreground }}>{String(openNow)}</span>
          </div>
          <div style={{ display: 'flex', height: 12, borderRadius: 6, backgroundColor: rule, marginTop: 12 }}>
            <div style={{ display: 'flex', height: 12, borderRadius: 6, width: `${(openNow / Math.max(openBefore, 1)) * 100}%`, backgroundColor: hl }} />
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', height: 5 * (RH + RG) - RG, marginTop: 'auto', overflow: 'hidden' }}>{rows}</div>
      </div>
    );
  };

  return (
    <div style={tw('flex w-full h-full bg-background relative')}>
      <State ms={msNow} o={1 - reset} />
      {reset > 0 && <State ms={0} o={reset} />}
    </div>
  );
}
