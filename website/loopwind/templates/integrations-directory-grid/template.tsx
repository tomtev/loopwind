export const meta = {
  name: 'integrations-directory-grid',
  description: 'Seamless loop: four columns of integration tiles scroll past in opposite directions next to the integration count, with newly added apps marked and a highlight sweeping across the grid',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 8 },
  props: {
    product: 'string?',
    headline: 'string?',
    total: 'string?',
    totalLabel: 'string?',
    added: 'string?',
    link: 'string?',
    apps: 'string[]?',
    newApps: 'string[]?',
    newLabel: 'string?',
  },
};

const defaultApps = [
  'Pipewise', 'Mailbloom', 'Taskhive', 'Sheetly', 'Paylane', 'Driftbox',
  'Calendo', 'Signbird', 'Metricly', 'Cloudnest', 'Supportly', 'Docuflow',
  'Bugnet', 'Shipkit', 'Formcraft', 'Leadloop', 'Vaultly', 'Chatterly',
  'Notably', 'Deployr', 'Inboxly', 'Quillpad', 'Trackwise', 'Hirebase',
];

// A small, distinct mark per app, from simple shapes
function Mark({ i, c, size = 46 }) {
  const fg = c.foreground;
  const mu = c['muted-foreground'];
  const pr = c.primary;
  const s = size;
  const kinds = [
    <svg width={s} height={s} viewBox="0 0 46 46"><circle cx="23" cy="23" r="20" fill={pr} /><circle cx="23" cy="23" r="8" fill={c.card} /></svg>,
    <svg width={s} height={s} viewBox="0 0 46 46"><rect x="3" y="3" width="40" height="40" rx="11" fill={fg} /><rect x="13" y="13" width="20" height="20" rx="4" fill={c.card} /></svg>,
    <svg width={s} height={s} viewBox="0 0 46 46"><path d="M23 3 L43 40 H3 Z" fill={mu} /></svg>,
    <svg width={s} height={s} viewBox="0 0 46 46"><circle cx="15" cy="23" r="12" fill={fg} /><circle cx="31" cy="23" r="12" fill={pr} opacity="0.85" /></svg>,
    <svg width={s} height={s} viewBox="0 0 46 46"><rect x="3" y="3" width="18" height="18" rx="4" fill={pr} /><rect x="25" y="3" width="18" height="18" rx="4" fill={mu} /><rect x="3" y="25" width="18" height="18" rx="4" fill={mu} /><rect x="25" y="25" width="18" height="18" rx="4" fill={fg} /></svg>,
    <svg width={s} height={s} viewBox="0 0 46 46"><path d="M4 34 Q23 -6 42 34" stroke={fg} strokeWidth="7" fill="none" strokeLinecap="round" /><circle cx="23" cy="36" r="6" fill={pr} /></svg>,
    <svg width={s} height={s} viewBox="0 0 46 46"><rect x="4" y="8" width="38" height="30" rx="8" fill={mu} /><path d="M4 14 L23 26 L42 14" stroke={c.card} strokeWidth="4" fill="none" /></svg>,
    <svg width={s} height={s} viewBox="0 0 46 46"><path d="M23 3 L41 13 V33 L23 43 L5 33 V13 Z" fill={pr} /><path d="M23 14 L32 19 V29 L23 34 L14 29 V19 Z" fill={c.card} /></svg>,
  ];
  return kinds[i % kinds.length];
}

export default function IntegrationsDirectoryGrid({
  tw,
  fit,
  progress,
  config,
  product = 'Relayboard',
  headline = 'Connect the tools you already use',
  total = '120+',
  totalLabel = 'integrations',
  added = '12 new this month',
  link = 'relayboard.com/integrations',
  apps = defaultApps,
  newApps = ['Signbird', 'Quillpad', 'Hirebase', 'Deployr'],
  newLabel = 'New',
}) {
  const c = config?.colors || {};
  const COLS = 4;
  const TILE = 136;
  const GAP = 14;
  const STEP = TILE + GAP;
  const perCol = Math.max(4, Math.ceil(apps.length / COLS));
  const setH = perCol * STEP;
  const GX = 568;

  // Highlight sweeps diagonally across the grid once per loop
  const sweep = progress * 1.6 - 0.3;

  const columns = Array.from({ length: COLS }, (_, col) => {
    const items = Array.from({ length: perCol }, (_, r) => apps[(col + r * COLS) % apps.length]);
    const dir = col % 2 === 0 ? -1 : 1;
    const base = dir < 0 ? -progress * setH : -setH + progress * setH;
    const offset = base - 30 + col * 38;
    return (
      <div key={col} style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: GX + col * (TILE + GAP), top: offset, width: TILE }}>
        {[0, 1, 2].map((rep) =>
          items.map((name, r) => {
            const idx = col + r * COLS;
            const isNew = newApps.includes(name);
            const y = offset + rep * setH + r * STEP;
            const gx = (col + 0.5) / COLS;
            const gy = (y + TILE / 2) / 630;
            const d = (gx * 0.6 + gy * 0.4) - sweep;
            const glow = Math.max(0, 1 - Math.abs(d) / 0.12);
            return (
              <div
                key={`${rep}-${r}`}
                style={{
                  ...tw('flex flex-col items-center justify-center bg-card rounded-[26px] relative'),
                  width: TILE,
                  height: TILE,
                  marginBottom: GAP,
                  border: `2px solid ${glow > 0.02 ? c.primary : c.border}`,
                  borderColor: glow > 0.02 ? c.primary : c.border,
                  opacity: 1,
                  transform: `scale(${1 + glow * 0.04})`,
                }}
              >
                <Mark i={col + r * 5} c={c} />
                <span style={fit(name, { width: TILE - 24, max: 16, min: 11, className: 'font-medium text-card-foreground mt-3' })}>{name}</span>
                {isNew && (
                  <div style={tw('flex absolute top-[10px] right-[10px] bg-primary rounded-md px-[7px] h-[20px] items-center')}>
                    <span style={fit(newLabel, { width: 44, max: 12, min: 9, className: 'font-semibold text-primary-foreground' })}>{newLabel}</span>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    );
  });

  return (
    <div style={tw('flex w-full h-full bg-background relative')}>
      {columns}
      {/* Fades top and bottom of the grid into the page */}
      <div style={{ display: 'flex', position: 'absolute', left: GX - 20, top: 0, width: 1200 - GX + 20, height: 110, backgroundImage: `linear-gradient(to bottom, ${c.background}, ${c.background}00)` }} />
      <div style={{ display: 'flex', position: 'absolute', left: GX - 20, bottom: 0, width: 1200 - GX + 20, height: 110, backgroundImage: `linear-gradient(to top, ${c.background}, ${c.background}00)` }} />

      {/* Copy */}
      <div style={tw('flex flex-col absolute left-[64px] top-0 bottom-0 w-[440px] justify-center')}>
        <div style={tw('flex items-center gap-3')}>
          <div style={tw('flex w-9 h-9 rounded-xl bg-primary items-center justify-center')}>
            <svg width="20" height="20" viewBox="0 0 20 20">
              <path d="M3 7 H13 M9 3 L13 7 L9 11 M17 13 H7 M11 9 L7 13 L11 17" stroke={c['primary-foreground']} strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span style={fit(product, { width: 380, max: 24, min: 15, className: 'font-semibold text-foreground tracking-tight' })}>{product}</span>
        </div>
        <div style={tw('flex mt-8')}>
          <span style={fit(headline, { width: 440, lines: 3, max: 50, min: 28, className: 'font-bold text-foreground tracking-tight leading-tight text-balance' })}>{headline}</span>
        </div>
        <div style={tw('flex items-baseline gap-3 mt-8')}>
          <span style={fit(total, { width: 200, max: 64, min: 32, className: 'font-bold text-primary tracking-tighter leading-none' })}>{total}</span>
          <span style={fit(totalLabel, { width: 230, max: 28, min: 16, className: 'font-medium text-foreground' })}>{totalLabel}</span>
        </div>
        <span style={fit(added, { width: 440, max: 22, min: 14, className: 'text-muted-foreground mt-3' })}>{added}</span>
        <div style={tw('flex items-center gap-2 mt-8')}>
          <span style={fit(link, { width: 380, max: 20, min: 13, className: 'font-medium text-foreground' })}>{link}</span>
          <svg width="18" height="18" viewBox="0 0 18 18">
            <path d="M3 9 H14 M10 5 L14 9 L10 13" stroke={c.foreground} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}
