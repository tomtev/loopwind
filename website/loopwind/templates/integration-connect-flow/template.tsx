export const meta = {
  name: 'integration-connect-flow',
  description: 'Connect an integration in four steps: pick an app from a grid, allow access, switch on what to sync, then the two apps sit connected with records streaming between them',
  type: 'video',
  size: { width: 1200, height: 630 },
  // 2300 + 2500 + 2500 + 2800 − 3 × 500 = 8600ms
  video: { fps: 30, duration: 8.6 },
  props: {
    product: 'string?',
    headline: 'string?',
    app: 'string?',
    apps: { type: 'list', label: 'App grid (the fifth is picked)', min: 6, max: 6, optional: true, item: 'string' },
    steps: { type: 'list', label: 'Step names', min: 4, max: 4, optional: true, item: 'string' },
    permissions: { type: 'list', label: 'Permissions', min: 3, max: 3, optional: true, item: 'string' },
    syncItems: { type: 'list', label: 'What to sync', min: 4, max: 4, optional: true, item: { label: 'string', detail: 'string' } },
    records: 'number?',
  },
};

// ── Colour helpers for the loopwind.json tokens ────────────────────────────
function rgb(c: string) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
function mix(a: string, b: string, t: number) {
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
function brightness(c: string) {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}
const hl = (c: Record<string, string>, surface: string) => (Math.abs(brightness(c.primary) - brightness(surface)) > 0.2 ? c.primary : c.foreground);
const onHl = (c: Record<string, string>, surface: string) => (hl(c, surface) === c.primary ? c['primary-foreground'] : c.background);

// ── Motion helpers ──────────────────────────────────────────────────────────
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const ramp = (t: number, from: number, ms: number) => clamp((t - from) / ms);

// Simple geometric marks for fictional apps (kind 0–5)
function AppMark({ kind, size, ink, bg, style = {} }) {
  const s = size;
  const shapes = [
    <circle cx="20" cy="20" r="10" fill={ink} />,
    <path d="M20 9 L31 29 H9 Z" fill={ink} />,
    <path d="M10 10 H30 V22 H22 V30 H10 Z" fill={ink} />,
    <g><rect x="10" y="10" width="7" height="20" rx="2" fill={ink} /><rect x="23" y="16" width="7" height="14" rx="2" fill={ink} /></g>,
    <g><circle cx="20" cy="20" r="10" fill="none" stroke={ink} strokeWidth="5" /><circle cx="20" cy="20" r="3" fill={ink} /></g>,
    <path d="M20 8 L32 20 L20 32 L8 20 Z" fill={ink} />,
  ];
  return (
    <div style={{ display: 'flex', width: s, height: s, borderRadius: s * 0.28, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', ...style }}>
      <svg width={s * 0.72} height={s * 0.72} viewBox="0 0 40 40">{shapes[kind % 6]}</svg>
    </div>
  );
}

const Check = ({ color, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20"><path d="M4.5 10.5 L8.5 14.5 L15.5 6" stroke={color} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

export default function IntegrationConnectFlow({
  scenes, config, fit,
  product = 'Orbit',
  headline = '',
  app = 'Cadence',
  apps = ['Pipeline', 'Brightdesk', 'Notably', 'Helmsy', 'Cadence', 'Stackr'],
  steps = ['Choose an app', 'Allow access', 'Pick what to sync', 'Connected'],
  permissions = ['Read contacts and companies', 'Read and update deals', 'See calendar events'],
  syncItems = [
    { label: 'Contacts', detail: 'People and companies' },
    { label: 'Deals', detail: 'Stages, owners and values' },
    { label: 'Calendar', detail: 'Meetings with contacts' },
    { label: 'Notes', detail: 'Call notes and summaries' },
  ],
  records = 1204,
}) {
  const c = config.colors;
  const A = hl(c, c.card);
  const onA = onHl(c, c.card);
  const raised = mix(c.card, c.foreground, 0.06);
  const line = mix(c.card, c.foreground, 0.1);
  const inkMark = c.foreground;
  const appKind = 4; // the picked tile's mark
  const title = headline || `Connect ${app} in four steps`;

  // Card area (frame coordinates) on the right; step list on the left
  const CX = 444, CY = 44, CW = 712, CH = 542;
  const DUR = [2300, 2500, 2500, 2800];
  const X = 500;
  const startOf = (i: number) => DUR.slice(0, i).reduce((s, d) => s + d - X, 0);

  const Card = ({ tw, children }) => (
    <div style={tw('flex w-full h-full relative')}>
      <div style={{ ...tw('flex flex-col absolute bg-card border border-border rounded-3xl'), left: CX, top: CY, width: CW, height: CH, padding: 36, boxShadow: '0 30px 60px rgba(0,0,0,0.25)' }}>
        {children}
      </div>
    </div>
  );

  const OurMark = ({ size, style = {} }) => (
    <div style={{ display: 'flex', width: size, height: size, borderRadius: size * 0.28, backgroundColor: A, alignItems: 'center', justifyContent: 'center', ...style }}>
      <div style={{ display: 'flex', width: size * 0.42, height: size * 0.42, borderRadius: size, border: `${Math.max(2, size * 0.09)}px solid ${onA}` }} />
    </div>
  );

  return scenes(
    [
      {
        // 1. Pick an app
        duration: DUR[0],
        render: ({ tw, pointer, progress, durationMs }) => {
          const t = progress * durationMs;
          const CLICK = 1250;
          const picked = ramp(t, CLICK, 200);
          const TW = Math.floor((CW - 2 - 72 - 32) / 3), TH = 168;
          return (
            <div style={tw('flex w-full h-full relative')}>
              <Card tw={tw}>
                <div style={tw('flex items-center justify-between')}>
                  <span style={tw('text-[26px] font-bold text-foreground tracking-tight')}>Add an integration</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, width: 220, height: 42, padding: '0 14px', borderRadius: 12, backgroundColor: raised }}>
                    <svg width="16" height="16" viewBox="0 0 20 20"><circle cx="9" cy="9" r="6" stroke={c['muted-foreground']} strokeWidth="2" fill="none" /><path d="M13.5 13.5 L18 18" stroke={c['muted-foreground']} strokeWidth="2" strokeLinecap="round" /></svg>
                    <span style={{ fontSize: 16, color: c['muted-foreground'] }}>Search apps</span>
                  </div>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginTop: 30 }}>
                  {apps.slice(0, 6).map((name, i) => {
                    const sel = i === 4;
                    const hover = sel ? ramp(t, CLICK - 400, 250) : 0;
                    return (
                      <div key={i} style={{ display: 'flex', flexDirection: 'column', width: TW, height: TH, padding: 20, borderRadius: 18, backgroundColor: sel ? mix(raised, A, picked * 0.1) : raised, border: `2px solid ${sel ? mix(line, A, Math.max(hover * 0.5, picked)) : line}`, transform: `scale(${sel && t > CLICK && t < CLICK + 140 ? 0.97 : 1})` }}>
                        <AppMark kind={i} size={48} ink={inkMark} bg={mix(c.card, c.foreground, 0.12)} style={sel ? tw('morph-[app]') : {}} />
                        <div style={tw('flex flex-1')} />
                        <span style={{ fontSize: 20, fontWeight: 600, color: c.foreground }}>{name}</span>
                        <span style={{ fontSize: 15, color: c['muted-foreground'], marginTop: 2 }}>{sel && picked > 0.5 ? 'Selected' : 'Connect'}</span>
                      </div>
                    );
                  })}
                </div>
              </Card>
              {pointer([
                { x: 1110, y: 600 },
                { x: CX + 36 + TW + 16 + TW / 2, y: CY + 36 + 42 + 30 + TH + 16 + TH / 2, at: CLICK, click: true },
                { x: 1110, y: 600, at: 2400 },
              ], { size: 28 })}
            </div>
          );
        },
      },
      {
        // 2. Allow access
        duration: DUR[1],
        render: ({ tw, pointer, progress, durationMs }) => {
          const t = progress * durationMs;
          const CLICK = 1700;
          const dash = (t / 30) % 16;
          return (
            <div style={tw('flex w-full h-full relative')}>
              <Card tw={tw}>
                <div style={tw('flex items-center justify-center gap-0 mt-2')}>
                  <OurMark size={72} />
                  <svg width="140" height="20" viewBox="0 0 140 20">
                    <path d="M14 10 H126" stroke={line} strokeWidth="3" strokeDasharray="2 14" strokeDashoffset={-dash} strokeLinecap="round" />
                  </svg>
                  <AppMark kind={appKind} size={72} ink={inkMark} bg={mix(c.card, c.foreground, 0.12)} style={tw('morph-[app]')} />
                </div>
                <div style={tw('flex justify-center mt-7 ease-out enter-fade-in-up/250/450')}>
                  <span style={fit(`${app} wants access to ${product}`, { width: CW - 80, max: 28, min: 16, className: 'font-bold tracking-tight text-foreground' })}>{`${app} wants access to ${product}`}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', marginTop: 26, borderRadius: 18, border: `1px solid ${line}`, padding: '6px 24px' }}>
                  {permissions.slice(0, 3).map((p, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 16, height: 56, borderTop: i ? `1px solid ${line}` : 'none', ...tw(`ease-out enter-fade-in/${400 + i * 150}/400`) }}>
                      <div style={{ display: 'flex', width: 26, height: 26, borderRadius: 13, backgroundColor: A, alignItems: 'center', justifyContent: 'center' }}>
                        <Check color={onA} size={14} />
                      </div>
                      <span style={{ fontSize: 19, color: c.foreground }}>{p}</span>
                    </div>
                  ))}
                </div>
                <div style={tw('flex flex-1')} />
                <div style={tw('flex justify-end gap-3')}>
                  <div style={{ display: 'flex', height: 50, padding: '0 24px', borderRadius: 14, backgroundColor: raised, alignItems: 'center' }}>
                    <span style={{ fontSize: 18, fontWeight: 600, color: c.foreground }}>Cancel</span>
                  </div>
                  <div style={{ display: 'flex', height: 50, padding: '0 26px', borderRadius: 14, backgroundColor: A, alignItems: 'center', transform: `scale(${t > CLICK && t < CLICK + 140 ? 0.95 : 1})` }}>
                    <span style={{ fontSize: 18, fontWeight: 600, color: onA }}>Allow access</span>
                  </div>
                </div>
              </Card>
              {pointer([
                { x: 1110, y: 600 },
                { x: CX + CW - 36 - 70, y: CY + CH - 36 - 25, at: CLICK, click: true },
                { x: 1110, y: 600, at: 2700 },
              ], { size: 28 })}
            </div>
          );
        },
      },
      {
        // 3. Pick what to sync
        duration: DUR[2],
        render: ({ tw, pointer, progress, durationMs }) => {
          const t = progress * durationMs;
          const flips = [null, 700, null, 1250];
          const SAVE = 1900;
          const ROWY = (i: number) => CY + 36 + 44 + 26 + i * 76 + 38;
          return (
            <div style={tw('flex w-full h-full relative')}>
              <Card tw={tw}>
                <div style={tw('flex items-center gap-4')}>
                  <AppMark kind={appKind} size={44} ink={inkMark} bg={mix(c.card, c.foreground, 0.12)} style={tw('morph-[app]')} />
                  <span style={tw('text-[26px] font-bold text-foreground tracking-tight')}>Choose what to sync</span>
                </div>
                <div style={tw('flex flex-col mt-6')}>
                  {syncItems.slice(0, 4).map((s, i) => {
                    const on = flips[i] == null ? 1 : inOut(ramp(t, flips[i], 260));
                    return (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', height: 76, borderTop: i ? `1px solid ${line}` : 'none' }}>
                        <div style={tw('flex flex-col flex-1')}>
                          <span style={{ fontSize: 20, fontWeight: 600, color: c.foreground }}>{s.label}</span>
                          <span style={{ fontSize: 16, color: c['muted-foreground'], marginTop: 2 }}>{s.detail}</span>
                        </div>
                        <div style={{ display: 'flex', position: 'relative', width: 60, height: 34, borderRadius: 17, backgroundColor: mix(mix(c.card, c.foreground, 0.16), A, on) }}>
                          <div style={{ display: 'flex', position: 'absolute', top: 4, left: 4 + on * 26, width: 26, height: 26, borderRadius: 13, backgroundColor: on > 0.5 ? onA : c.card }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div style={tw('flex flex-1')} />
                <div style={tw('flex justify-end')}>
                  <div style={{ display: 'flex', height: 50, padding: '0 26px', borderRadius: 14, backgroundColor: A, alignItems: 'center', transform: `scale(${t > SAVE && t < SAVE + 140 ? 0.95 : 1})` }}>
                    <span style={{ fontSize: 18, fontWeight: 600, color: onA }}>Save and sync</span>
                  </div>
                </div>
              </Card>
              {pointer([
                { x: 1110, y: 600 },
                { x: CX + CW - 36 - 30, y: ROWY(1), at: 700, click: true },
                { x: CX + CW - 36 - 30, y: ROWY(3), at: 1250, click: true },
                { x: CX + CW - 36 - 80, y: CY + CH - 36 - 25, at: SAVE, click: true },
                { x: 1110, y: 600, at: 2800 },
              ], { size: 28 })}
            </div>
          );
        },
      },
      {
        // 4. Connected, records streaming across
        duration: DUR[3],
        render: ({ tw, count, progress, durationMs }) => {
          const t = progress * durationMs;
          const lineIn = outCubic(ramp(t, 300, 600));
          const W = 300;
          return (
            <div style={tw('flex w-full h-full relative')}>
              <Card tw={tw}>
                <div style={tw('flex flex-col flex-1 items-center justify-center')}>
                  <div style={tw('flex items-center')}>
                    <OurMark size={104} />
                    <div style={{ display: 'flex', position: 'relative', width: W, height: 104, alignItems: 'center' }}>
                      <div style={{ display: 'flex', position: 'absolute', left: 16, top: 51, height: 3, width: (W - 32) * lineIn, backgroundColor: line }} />
                      {[0, 1, 2, 3].map((k) => {
                        const ph = ((t / 1100 + k / 4) % 1);
                        const show = ramp(t, 700, 300) * Math.sin(ph * Math.PI);
                        return <div key={k} style={{ display: 'flex', position: 'absolute', left: 16 + ph * (W - 44), top: 46, width: 13, height: 13, borderRadius: 7, backgroundColor: A, opacity: show }} />;
                      })}
                    </div>
                    <AppMark kind={appKind} size={104} ink={inkMark} bg={mix(c.card, c.foreground, 0.12)} style={tw('morph-[app]')} />
                  </div>
                  <div style={tw('flex items-center gap-3 mt-10 ease-out enter-fade-in-up/350/500')}>
                    <div style={{ display: 'flex', width: 34, height: 34, borderRadius: 17, backgroundColor: A, alignItems: 'center', justifyContent: 'center' }}>
                      <Check color={onA} size={18} />
                    </div>
                    <span style={fit(`${app} is connected`, { width: CW - 140, max: 34, min: 18, className: 'font-bold tracking-tight text-foreground' })}>{`${app} is connected`}</span>
                  </div>
                  <div style={tw('flex items-baseline gap-2 mt-4 ease-out enter-fade-in/550/500')}>
                    <div style={{ display: 'flex', fontSize: 22, fontWeight: 700, color: A }}>{count(records, { start: 600, duration: 1700 })}</div>
                    <span style={{ fontSize: 20, color: c['muted-foreground'] }}>records synced · just now</span>
                  </div>
                </div>
              </Card>
            </div>
          );
        },
      },
    ],
    {
      loop: true,
      transition: 'fade',
      transitionDuration: X,
      background: ({ tw, progress }) => {
        const t = progress * meta.video.duration * 1000;
        const total = meta.video.duration * 1000;
        // Active step: switches halfway through each transition; the loop transition back to step 1 ends the video
        const active = t > total - X / 2 ? 0 : [1, 2, 3].filter((i) => t > startOf(i) + X / 2).length;
        return (
          <div style={tw('flex w-full h-full relative bg-background')}>
            <div style={tw('flex flex-col absolute left-[56px] top-[56px] w-[340px] h-[518px]')}>
              <div style={tw('flex items-center gap-3')}>
                <OurMark size={30} />
                <span style={tw('text-[22px] font-bold text-foreground tracking-tight')}>{product}</span>
              </div>
              <div style={tw('flex mt-10 h-[150px] w-[340px]')}>
                <span style={fit(title, { lines: 3, max: 42, min: 24, className: 'font-bold tracking-tight leading-tight text-foreground text-balance' })}>{title}</span>
              </div>
              <div style={tw('flex flex-1')} />
              <div style={tw('flex flex-col gap-1')}>
                {steps.slice(0, 4).map((s, i) => {
                  const on = i === active;
                  const done = i < active;
                  return (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, height: 44 }}>
                      <div style={{ display: 'flex', width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: on || done ? hl(c, c.background) : mix(c.background, c.foreground, 0.1) }}>
                        {done ? <Check color={onHl(c, c.background)} size={14} /> : <span style={{ fontSize: 14, fontWeight: 700, color: on ? onHl(c, c.background) : c['muted-foreground'] }}>{i + 1}</span>}
                      </div>
                      <span style={{ fontSize: 19, fontWeight: on ? 600 : 400, color: on ? c.foreground : c['muted-foreground'] }}>{s}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      },
    }
  );
}
