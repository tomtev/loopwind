export const meta = {
  name: 'csv-import-flow',
  description: 'Import flow in three steps: a CSV file drops onto the upload zone and uploads, its columns map onto fields, then rows fill the table while the imported count ticks up',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 9 },
  props: {
    product: 'string?',
    title: 'string?',
    fileName: 'string?',
    rowCount: 'number?',
    doneLabel: 'string?',
    mappings: { type: 'list', label: 'Column mappings', min: 2, max: 5, optional: true, item: { column: 'string', sample: 'string', field: 'string' } },
    rows: { type: 'list', label: 'Table rows', min: 3, max: 8, optional: true, item: { name: 'string', email: 'string', company: 'string', date: 'string' } },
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
// primary, unless it is too close to the surface it sits on: then the foreground
const hl = (c: Record<string, string>, surface: string) => (Math.abs(brightness(c.primary) - brightness(surface)) > 0.2 ? c.primary : c.foreground);
const onHl = (c: Record<string, string>, surface: string) => (hl(c, surface) === c.primary ? c['primary-foreground'] : c.background);

// ── Motion helpers ──────────────────────────────────────────────────────────
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outBack = (t: number) => { const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const ramp = (t: number, from: number, ms: number) => clamp((t - from) / ms);

const defaultMappings = [
  { column: 'email_address', sample: 'mara@fernway.io', field: 'Email' },
  { column: 'full_name', sample: 'Mara Lindqvist', field: 'Name' },
  { column: 'org', sample: 'Fernway', field: 'Company' },
  { column: 'signup_date', sample: '2026-03-14', field: 'Created' },
];
const defaultRows = [
  { name: 'Mara Lindqvist', email: 'mara@fernway.io', company: 'Fernway', date: 'Mar 14' },
  { name: 'Theo Okafor', email: 'theo@brightloom.co', company: 'Brightloom', date: 'Mar 16' },
  { name: 'Ines Castell', email: 'ines@quillstack.dev', company: 'Quillstack', date: 'Mar 19' },
  { name: 'Jun Park', email: 'jun@harborlane.com', company: 'Harbor Lane', date: 'Mar 22' },
  { name: 'Sofia Brandt', email: 'sofia@northmoss.app', company: 'Northmoss', date: 'Apr 02' },
  { name: 'Ravi Menon', email: 'ravi@tidewell.io', company: 'Tidewell', date: 'Apr 05' },
  { name: 'Lea Novak', email: 'lea@orchardhq.com', company: 'Orchard', date: 'Apr 09' },
];

export default function CsvImportFlow({
  tw, fit, pointer, counter, frame, config,
  product = 'Ledgerly',
  title = 'Import contacts',
  fileName = 'customers.csv',
  rowCount = 2481,
  doneLabel = 'Import complete',
  mappings = defaultMappings,
  rows = defaultRows,
}) {
  const c = config.colors;
  const t = (frame / meta.video.fps) * 1000;
  const A = hl(c, c.card);
  const onA = onHl(c, c.card);
  const raised = mix(c.card, c.foreground, 0.05);
  const line = mix(c.card, c.foreground, 0.1);

  // Stage timing (ms)
  const S2 = 2700, BACK = 8300, X = 450;
  const CONT = S2 + 450 + Math.min(mappings.length, 5) * 330 + 450;
  const S3 = CONT + 300;
  const s1 = 1 - inOut(ramp(t, S2, X)) + inOut(ramp(t, BACK, 700));
  const s2 = inOut(ramp(t, S2, X)) * (1 - inOut(ramp(t, S3, X)));
  const s3 = inOut(ramp(t, S3, X)) * (1 - inOut(ramp(t, BACK, 500)));
  const step = t < S2 + X / 2 || t > BACK + 350 ? 0 : t < S3 + X / 2 ? 1 : 2;
  const stage = (o: number, dir = 1) => ({ opacity: o, transform: `translateY(${(1 - o) * 24 * dir}px)` });

  // Window geometry
  const WX = 140, WY = 80, WW = 1640, WH = 920;

  // Stage 1: drop + upload (reset at the loop so the zone is empty again)
  const fresh = t < BACK;
  const drop = fresh ? outBack(ramp(t, 450, 800)) : 0;
  const hover = fresh ? clamp(ramp(t, 750, 250)) * (1 - ramp(t, 1500, 300)) : 0;
  const up = fresh ? inOut(ramp(t, 1350, 1000)) : 0;
  const upDone = fresh ? ramp(t, 2350, 250) : 0;

  // Stage 2: mapping rows resolve one by one
  const mapAt = (i: number) => S2 + 450 + i * 330;

  // Stage 3: rows + counter
  const rowAt = (i: number) => S3 + 450 + i * 170;
  const countT = outCubic(ramp(t, S3 + 400, 2200));
  const countPrev = outCubic(ramp(t - 33, S3 + 400, 2200));
  const finished = ramp(t, S3 + 2600, 400) * (1 - ramp(t, BACK, 300));

  const steps = ['Upload file', 'Map columns', 'Review'];

  return (
    <div style={tw('flex w-full h-full relative bg-background')}>
      {/* App window */}
      <div style={{ ...tw('flex flex-col absolute bg-card border border-border rounded-3xl overflow-hidden'), left: WX, top: WY, width: WW, height: WH, boxShadow: '0 40px 90px rgba(0,0,0,0.3)' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', height: 88, padding: '0 48px', borderBottom: `1px solid ${c.border}`, gap: 18 }}>
          <div style={{ display: 'flex', width: 34, height: 34, borderRadius: 10, backgroundColor: A, alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ display: 'flex', width: 14, height: 14, borderRadius: 7, backgroundColor: onA }} />
          </div>
          <span style={tw('text-[26px] font-bold text-foreground tracking-tight')}>{product}</span>
          <span style={{ fontSize: 26, color: c['muted-foreground'] }}>/</span>
          <div style={tw('flex w-[520px]')}>
            <span style={fit(title, { max: 26, min: 16, className: 'text-foreground font-medium' })}>{title}</span>
          </div>
          <div style={tw('flex flex-1')} />
          {/* Stepper */}
          <div style={tw('flex items-center gap-4')}>
            {steps.map((s, i) => {
              const active = i === step;
              const done = i < step;
              return (
                <div key={i} style={tw('flex items-center gap-4')}>
                  <div style={tw('flex items-center gap-3')}>
                    <div style={{ display: 'flex', width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: active || done ? A : raised }}>
                      {done ? (
                        <svg width="18" height="18" viewBox="0 0 20 20"><path d="M4.5 10.5 L8.5 14.5 L15.5 6" stroke={onA} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                      ) : (
                        <span style={{ fontSize: 17, fontWeight: 700, color: active ? onA : c['muted-foreground'] }}>{i + 1}</span>
                      )}
                    </div>
                    <span style={{ fontSize: 20, fontWeight: active ? 600 : 400, color: active ? c.foreground : c['muted-foreground'] }}>{s}</span>
                  </div>
                  {i < steps.length - 1 && <div style={{ display: 'flex', width: 40, height: 2, backgroundColor: done ? A : line }} />}
                </div>
              );
            })}
          </div>
        </div>

        {/* Content */}
        <div style={{ display: 'flex', position: 'relative', flex: 1 }}>
          {/* ── Stage 1: upload ── */}
          <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', inset: 0, alignItems: 'center', padding: '56px 0 0', ...stage(s1, -1) }}>
            <span style={tw('text-[40px] font-bold text-foreground tracking-tight')}>Upload a CSV</span>
            <span style={tw('text-[22px] text-muted-foreground mt-3')}>Drag a file here. The first row should be the column names.</span>
            <div style={{ display: 'flex', position: 'relative', width: 1100, height: 540, marginTop: 48, alignItems: 'center', justifyContent: 'center' }}>
              <svg width="1100" height="540" style={{ position: 'absolute', left: 0, top: 0 }}>
                <rect x="2" y="2" width="1096" height="536" rx="28" fill={mix(raised, A, hover * 0.08)} stroke={mix(line, A, Math.max(hover, upDone))} strokeWidth="3" strokeDasharray="14 12" />
              </svg>
              {/* Idle hint */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, opacity: 1 - clamp(drop * 1.6) }}>
                <svg width="64" height="64" viewBox="0 0 24 24"><path d="M12 16V4M6.5 9.5 12 4l5.5 5.5M4 20h16" stroke={c['muted-foreground']} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                <span style={{ fontSize: 22, color: c['muted-foreground'] }}>Drop your file or browse</span>
              </div>
              {/* File card */}
              <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 300, top: 185, width: 500, padding: '24px 28px', gap: 18, borderRadius: 20, backgroundColor: c.card, border: `1px solid ${c.border}`, boxShadow: `0 ${20 + (1 - drop) * 30}px ${40 + (1 - drop) * 30}px rgba(0,0,0,0.22)`, opacity: clamp(ramp(t, 450, 200)) * (fresh ? 1 : 0), transform: `translateY(${(1 - drop) * -380}px) rotate(${(1 - drop) * -6}deg)` }}>
                <div style={tw('flex items-center gap-5')}>
                  <div style={{ display: 'flex', width: 52, height: 64, borderRadius: 8, backgroundColor: A, alignItems: 'flex-end', justifyContent: 'center', paddingBottom: 9 }}>
                    <span style={{ fontSize: 13, fontWeight: 800, color: onA, letterSpacing: 0.5 }}>CSV</span>
                  </div>
                  <div style={tw('flex flex-col flex-1')}>
                    <span style={fit(fileName, { width: 300, max: 24, min: 14, className: 'font-semibold text-foreground' })}>{fileName}</span>
                    <span style={{ fontSize: 18, color: c['muted-foreground'], marginTop: 4 }}>{`${rowCount.toLocaleString('en-US')} rows · 184 KB`}</span>
                  </div>
                  <div style={{ display: 'flex', width: 34, height: 34, borderRadius: 17, backgroundColor: A, alignItems: 'center', justifyContent: 'center', opacity: upDone, transform: `scale(${outBack(upDone)})` }}>
                    <svg width="18" height="18" viewBox="0 0 20 20"><path d="M4.5 10.5 L8.5 14.5 L15.5 6" stroke={onA} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </div>
                </div>
                <div style={{ display: 'flex', height: 8, borderRadius: 4, backgroundColor: line, overflow: 'hidden' }}>
                  <div style={{ display: 'flex', width: `${up * 100}%`, height: 8, borderRadius: 4, backgroundColor: A }} />
                </div>
              </div>
            </div>
          </div>

          {/* ── Stage 2: map columns ── */}
          <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', inset: 0, padding: '56px 140px 0', ...stage(s2) }}>
            <span style={tw('text-[40px] font-bold text-foreground tracking-tight')}>Match your columns</span>
            <span style={tw('text-[22px] text-muted-foreground mt-3')}>We matched these automatically. Change any that look wrong.</span>
            <div style={tw('flex mt-10 mb-3')}>
              <span style={{ width: 560, fontSize: 18, color: c['muted-foreground'] }}>Column in your file</span>
              <span style={{ width: 240 }} />
              <span style={{ fontSize: 18, color: c['muted-foreground'] }}>Field</span>
            </div>
            {mappings.slice(0, 5).map((m, i) => {
              const k = ramp(t, mapAt(i), 380);
              const ok = ramp(t, mapAt(i) + 240, 260);
              return (
                <div key={i} style={{ display: 'flex', alignItems: 'center', height: 92, borderTop: `1px solid ${line}`, opacity: clamp(k * 2), transform: `translateX(${(1 - outCubic(k)) * -24}px)` }}>
                  <div style={{ display: 'flex', flexDirection: 'column', width: 560, gap: 4 }}>
                    <span style={{ fontSize: 24, fontFamily: 'monospace', fontWeight: 600, color: c.foreground }}>{m.column}</span>
                    <span style={{ fontSize: 18, color: c['muted-foreground'] }}>{m.sample}</span>
                  </div>
                  <svg width="240" height="24" viewBox="0 0 240 24">
                    <path d="M10 12 H222 M212 4 L222 12 L212 20" stroke={mix(line, A, ok)} strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="240" strokeDashoffset={240 * (1 - outCubic(k))} />
                  </svg>
                  <div style={{ display: 'flex', alignItems: 'center', width: 420, height: 60, padding: '0 22px', borderRadius: 14, backgroundColor: raised, border: `2px solid ${mix(c.border, A, ok * (1 - ramp(t, mapAt(i) + 700, 400)))}` }}>
                    <span style={{ ...fit(m.field, { width: 300, max: 22, min: 14, className: 'font-medium' }), color: c.foreground, flex: 1 }}>{m.field}</span>
                    <svg width="18" height="18" viewBox="0 0 20 20"><path d="M5 8 L10 13 L15 8" stroke={c['muted-foreground']} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </div>
                  <div style={{ display: 'flex', marginLeft: 24, width: 30, height: 30, borderRadius: 15, backgroundColor: A, alignItems: 'center', justifyContent: 'center', transform: `scale(${outBack(ok)})`, opacity: ok }}>
                    <svg width="16" height="16" viewBox="0 0 20 20"><path d="M4.5 10.5 L8.5 14.5 L15.5 6" stroke={onA} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </div>
                </div>
              );
            })}
            <div style={{ display: 'flex', position: 'absolute', right: 140, bottom: 56, height: 64, width: 220, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: A, transform: `scale(${t > CONT && t < CONT + 150 ? 0.95 : 1})` }}>
              <span style={{ fontSize: 22, fontWeight: 600, color: onA }}>Continue</span>
            </div>
          </div>

          {/* ── Stage 3: table fills ── */}
          <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', inset: 0, padding: '48px 80px 0', ...stage(s3) }}>
            <div style={tw('flex items-end justify-between')}>
              <div style={tw('flex flex-col')}>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16 }}>
                  <div style={{ display: 'flex', fontSize: 64, fontWeight: 700, letterSpacing: -2.5, lineHeight: 1, color: c.foreground }}>
                    {counter(Math.round(rowCount * countT), { previous: Math.round(rowCount * countPrev) })}
                  </div>
                  <span style={{ fontSize: 24, color: c['muted-foreground'], marginBottom: 6 }}>contacts imported</span>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, opacity: finished, transform: `translateY(${(1 - outCubic(finished)) * 10}px)`, marginBottom: 8 }}>
                <div style={{ display: 'flex', width: 30, height: 30, borderRadius: 15, backgroundColor: A, alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="16" height="16" viewBox="0 0 20 20"><path d="M4.5 10.5 L8.5 14.5 L15.5 6" stroke={onA} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </div>
                <span style={fit(doneLabel, { width: 360, max: 22, min: 14, className: 'font-semibold text-foreground' })}>{doneLabel}</span>
              </div>
            </div>
            <div style={{ display: 'flex', height: 4, borderRadius: 2, backgroundColor: line, marginTop: 22, overflow: 'hidden' }}>
              <div style={{ display: 'flex', width: `${countT * 100}%`, height: 4, backgroundColor: A }} />
            </div>
            {/* Table */}
            <div style={{ display: 'flex', flexDirection: 'column', marginTop: 28, borderRadius: 18, border: `1px solid ${c.border}`, overflow: 'hidden' }}>
              <div style={{ display: 'flex', height: 56, alignItems: 'center', padding: '0 28px', backgroundColor: raised }}>
                {['Name', 'Email', 'Company', 'Created'].map((h, i) => (
                  <span key={h} style={{ width: [380, 520, 360, 200][i], fontSize: 18, fontWeight: 600, color: c['muted-foreground'] }}>{h}</span>
                ))}
              </div>
              {rows.slice(0, 7).map((r, i) => {
                const k = ramp(t, rowAt(i), 450);
                const flash = clamp(1 - Math.abs(t - rowAt(i) - 300) / 500);
                return (
                  <div key={i} style={{ display: 'flex', height: 70, alignItems: 'center', padding: '0 28px', borderTop: `1px solid ${line}`, backgroundColor: mix(c.card, A, flash * 0.08), opacity: k, transform: `translateY(${(1 - outCubic(k)) * 16}px)` }}>
                    <div style={{ display: 'flex', alignItems: 'center', width: 380, gap: 14 }}>
                      <div style={{ display: 'flex', width: 34, height: 34, borderRadius: 17, backgroundColor: mix(c.card, c.foreground, 0.12 + (i % 3) * 0.06), alignItems: 'center', justifyContent: 'center' }}>
                        <span style={{ fontSize: 15, fontWeight: 700, color: c.foreground }}>{r.name.slice(0, 1)}</span>
                      </div>
                      <span style={{ ...fit(r.name, { width: 300, max: 21, min: 13, className: 'font-medium' }), color: c.foreground }}>{r.name}</span>
                    </div>
                    <span style={{ ...fit(r.email, { width: 490, max: 20, min: 12 }), width: 520, color: c['muted-foreground'] }}>{r.email}</span>
                    <span style={{ ...fit(r.company, { width: 330, max: 20, min: 12 }), width: 360, color: c.foreground }}>{r.company}</span>
                    <span style={{ ...fit(r.date, { width: 180, max: 20, min: 12 }), width: 200, color: c['muted-foreground'] }}>{r.date}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {pointer([
        { x: 1660, y: 960 },
        { x: 1660, y: 960, at: CONT - 1100 },
        { x: WX + WW - 140 - 90, y: WY + WH - 56 - 30, at: CONT, click: true },
        { x: 1660, y: 960, at: CONT + 1300 },
      ], { size: 34 })}
    </div>
  );
}
