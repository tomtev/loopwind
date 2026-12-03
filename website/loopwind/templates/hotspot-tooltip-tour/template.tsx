export const meta = {
  name: 'hotspot-tooltip-tour',
  description: 'A guided product tour: hotspots pulse over a sales dashboard, a tooltip opens at each one with its step count, and a cursor clicks Next through all four',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 9 },
  props: {
    product: 'string?',
    page: 'string?',
    steps: { type: 'list', label: 'Tour steps', min: 4, max: 4, optional: true, item: { title: 'string', body: 'string' } },
    nextLabel: 'string?',
    doneLabel: 'string?',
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

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const defaultSteps = [
  { title: 'Find any deal fast', body: 'Search by company, contact or amount from anywhere.' },
  { title: 'Watch your win rate', body: 'Updated live as deals move between stages.' },
  { title: 'Spot slow weeks early', body: 'Revenue by week, with your target drawn in.' },
  { title: 'Let follow-ups run themselves', body: 'Automations nudge cold deals so nothing slips.' },
];

// Where each hotspot sits and where its tooltip opens (canvas pixels)
const SPOTS = [
  { x: 984, y: 79, tx: 760, ty: 124, side: 'below' },
  { x: 836, y: 134, tx: 600, ty: 176, side: 'below' },
  { x: 560, y: 330, tx: 380, ty: 372, side: 'below' },
  { x: 236, y: 318, tx: 278, ty: 236, side: 'right' },
];
const TW = 320, TH = 172;

export default function HotspotTooltipTour({
  tw, fit, pointer, frame, config,
  product = 'Ledgerly',
  page = 'Pipeline',
  steps = defaultSteps,
  nextLabel = 'Next',
  doneLabel = 'Done',
}) {
  const c = config.colors;
  const t = (frame / meta.video.fps) * 1000;
  const A = hl(c, c.card);
  const onA = onHl(c, c.card);
  const tipBg = c.foreground;
  const tipText = c.background;
  const tipMuted = mix(c.foreground, c.background, 0.45);
  const TA = hl(c, tipBg);
  const onTA = onHl(c, tipBg);
  const panel = mix(c.card, c.foreground, 0.03);
  const side = mix(c.card, c.background, 0.5);
  const faint = mix(c.card, c.foreground, 0.1);

  const LEAD = 500, STEP = 1950, CLICK = 1450;
  const startAt = (i: number) => LEAD + i * STEP;
  const clickAt = (i: number) => startAt(i) + CLICK;
  const RESET = 8250;
  const reset = inOut(clamp((t - RESET) / 600));

  const tipBtn = (i: number) => ({ x: SPOTS[i].tx + TW - 18 - 46, y: SPOTS[i].ty + TH - 18 - 18 });

  const bars = [38, 52, 46, 61, 57, 70, 64, 78, 72, 88];
  const deals = [
    ['Northwind', '$12,400', 0.8],
    ['Brightline', '$8,950', 0.55],
    ['Copperfield', '$21,000', 0.35],
    ['Orchard & Co', '$4,200', 0.9],
    ['Halden Labs', '$16,700', 0.2],
  ];
  const nav = ['Overview', 'Pipeline', 'Contacts', 'Reports', 'Automations', 'Settings'];

  return (
    <div style={tw('flex w-full h-full relative bg-background')}>
      {/* App window */}
      <div style={{ ...tw('flex absolute bg-card border border-border overflow-hidden'), left: 40, top: 36, width: 1120, height: 558, borderRadius: 20, boxShadow: '0 30px 60px rgba(0,0,0,0.22)' }}>
        {/* Sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', width: 210, padding: '22px 16px', backgroundColor: side, borderRight: `1px solid ${c.border}` }}>
          <div style={tw('flex items-center gap-3 px-2 mb-7')}>
            <div style={{ display: 'flex', width: 26, height: 26, borderRadius: 8, backgroundColor: A, alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ display: 'flex', width: 10, height: 10, borderRadius: 5, backgroundColor: onA }} />
            </div>
            <span style={fit(product, { width: 130, max: 19, min: 12, className: 'font-bold text-foreground tracking-tight' })}>{product}</span>
          </div>
          {nav.map((n, i) => {
            const on = i === 1;
            return (
              <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 12, height: 40, padding: '0 10px', borderRadius: 10, marginBottom: 4, backgroundColor: on ? faint : 'transparent' }}>
                <div style={{ display: 'flex', width: 14, height: 14, borderRadius: 4, backgroundColor: on ? A : mix(c.card, c.foreground, 0.25) }} />
                <span style={{ fontSize: 15, color: on ? c.foreground : c['muted-foreground'], fontWeight: on ? 600 : 400 }}>{n}</span>
              </div>
            );
          })}
          <div style={tw('flex flex-1')} />
          <div style={tw('flex items-center gap-3 px-2')}>
            <div style={{ display: 'flex', width: 30, height: 30, borderRadius: 15, backgroundColor: mix(c.card, c.foreground, 0.22) }} />
            <div style={tw('flex flex-col gap-1')}>
              <div style={{ display: 'flex', width: 80, height: 8, borderRadius: 4, backgroundColor: mix(c.card, c.foreground, 0.22) }} />
              <div style={{ display: 'flex', width: 54, height: 7, borderRadius: 4, backgroundColor: faint }} />
            </div>
          </div>
        </div>

        {/* Main */}
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '24px 28px', gap: 16 }}>
          <div style={tw('flex items-center justify-between h-[40px]')}>
            <span style={fit(page, { width: 400, max: 26, min: 16, className: 'font-bold text-foreground tracking-tight' })}>{page}</span>
            <div style={tw('flex items-center gap-3')}>
              <div style={{ display: 'flex', width: 180, height: 38, borderRadius: 10, backgroundColor: panel, border: `1px solid ${c.border}`, alignItems: 'center', padding: '0 12px', gap: 8 }}>
                <div style={{ display: 'flex', width: 12, height: 12, borderRadius: 6, border: `2px solid ${c['muted-foreground']}` }} />
                <span style={{ fontSize: 14, color: c['muted-foreground'] }}>Search deals</span>
              </div>
              <div style={{ display: 'flex', height: 38, width: 122, borderRadius: 10, backgroundColor: A, alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: 15, fontWeight: 600, color: onA }}>+ New deal</span>
              </div>
            </div>
          </div>

          {/* KPIs */}
          <div style={tw('flex gap-4')}>
            {[
              ['Open pipeline', '$284k', '+9%'],
              ['Win rate', '31.4%', '+2.1'],
              ['Avg. deal size', '$11.2k', '+4%'],
            ].map(([label, value, delta]) => (
              <div key={label} style={{ display: 'flex', flexDirection: 'column', flex: 1, height: 92, padding: '14px 18px', gap: 6, borderRadius: 14, backgroundColor: panel, border: `1px solid ${c.border}` }}>
                <span style={{ fontSize: 14, color: c['muted-foreground'] }}>{label}</span>
                <div style={tw('flex items-end gap-3')}>
                  <span style={{ fontSize: 30, fontWeight: 700, color: c.foreground, letterSpacing: -1 }}>{value}</span>
                  <span style={{ fontSize: 14, fontWeight: 600, color: A, marginBottom: 5 }}>{delta}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Chart + deals */}
          <div style={tw('flex flex-1 gap-4')}>
            <div style={{ display: 'flex', flexDirection: 'column', width: 502, padding: '16px 20px', gap: 12, borderRadius: 14, backgroundColor: panel, border: `1px solid ${c.border}` }}>
              <div style={tw('flex justify-between')}>
                <span style={{ fontSize: 15, fontWeight: 600, color: c.foreground }}>Revenue by week</span>
                <span style={{ fontSize: 13, color: c['muted-foreground'] }}>Last 10 weeks</span>
              </div>
              <div style={{ display: 'flex', flex: 1, alignItems: 'flex-end', gap: 12, position: 'relative' }}>
                <div style={{ display: 'flex', position: 'absolute', left: 0, right: 0, bottom: '74%', height: 0, borderTop: `2px dashed ${mix(c.card, c.foreground, 0.3)}` }} />
                {bars.map((h, i) => (
                  <div key={i} style={{ display: 'flex', flex: 1, height: `${h}%`, borderRadius: 6, backgroundColor: i === bars.length - 1 ? A : mix(c.card, c.foreground, 0.16) }} />
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '16px 18px', gap: 10, borderRadius: 14, backgroundColor: panel, border: `1px solid ${c.border}` }}>
              <span style={{ fontSize: 15, fontWeight: 600, color: c.foreground }}>Hot deals</span>
              {deals.map(([name, amt, f]: any) => (
                <div key={name} style={tw('flex flex-col gap-2')}>
                  <div style={tw('flex justify-between')}>
                    <span style={{ fontSize: 14, color: c.foreground }}>{name}</span>
                    <span style={{ fontSize: 14, color: c['muted-foreground'] }}>{amt}</span>
                  </div>
                  <div style={{ display: 'flex', height: 4, borderRadius: 2, backgroundColor: faint }}>
                    <div style={{ display: 'flex', width: `${f * 100}%`, height: 4, borderRadius: 2, backgroundColor: mix(c.card, c.foreground, 0.4) }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Hotspots: a solid dot with a soft filled halo that swells and fades */}
      {SPOTS.map((s, i) => {
        const seen = clamp((t - clickAt(i)) / 300) * (1 - reset);
        const active = t >= startAt(i) - 300 && t < clickAt(i) + 200;
        const ph = ((t + i * 300) % 1300) / 1300;
        const size = active ? 18 : 14;
        const haloS = 1 + outCubic(ph) * (active ? 2.4 : 1.8);
        const haloO = (1 - ph) * (active ? 0.45 : 0.3) * (1 - seen);
        return (
          <div key={i} style={{ display: 'flex', position: 'absolute', left: s.x - 30, top: s.y - 30, width: 60, height: 60, alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ display: 'flex', position: 'absolute', left: 30 - size / 2, top: 30 - size / 2, width: size, height: size, borderRadius: size, backgroundColor: A, opacity: haloO, transform: `scale(${haloS})` }} />
            <div style={{ display: 'flex', width: size * (1 - seen * 0.45), height: size * (1 - seen * 0.45), borderRadius: size, backgroundColor: seen > 0.5 ? mix(c.card, c.foreground, 0.45) : A, boxShadow: '0 2px 6px rgba(0,0,0,0.3)' }} />
          </div>
        );
      })}

      {/* Tooltips */}
      {SPOTS.map((s, i) => {
        const st = steps[i] || defaultSteps[i];
        const inn = outCubic(clamp((t - startAt(i)) / 320));
        const out = clamp((t - clickAt(i) - 80) / 240);
        const o = inn * (1 - out);
        if (o <= 0) return null;
        const last = i === SPOTS.length - 1;
        const pressed = t >= clickAt(i) && t < clickAt(i) + 140;
        const dy = (1 - inn) * 10 - out * 6;
        const arrowStyle = s.side === 'below'
          ? { left: Math.max(18, Math.min(TW - 32, s.x - s.tx - 7)), top: -7 }
          : { left: -7, top: Math.max(18, Math.min(TH - 32, s.y - s.ty - 7)) };
        return (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: s.tx, top: s.ty, width: TW, height: TH, padding: 18, borderRadius: 14, backgroundColor: tipBg, opacity: o, transform: `translateY(${dy}px) scale(${0.96 + 0.04 * inn})`, boxShadow: '0 18px 40px rgba(0,0,0,0.35)' }}>
            <div style={{ display: 'flex', position: 'absolute', width: 14, height: 14, backgroundColor: tipBg, transform: 'rotate(45deg)', ...arrowStyle }} />
            <span style={{ fontSize: 13, color: tipMuted }}>{`${i + 1} of ${SPOTS.length}`}</span>
            <div style={tw('flex mt-1')}>
              <span style={{ ...fit(st.title, { width: TW - 36, max: 19, min: 13, className: 'font-bold tracking-tight' }), color: tipText }}>{st.title}</span>
            </div>
            <div style={{ display: 'flex', marginTop: 6, height: 42 }}>
              <span style={{ ...fit(st.body, { width: TW - 36, height: 42, lines: 2, max: 15, min: 11, className: 'leading-snug' }), color: tipMuted }}>{st.body}</span>
            </div>
            <div style={tw('flex flex-1')} />
            <div style={tw('flex items-center justify-between')}>
              <div style={tw('flex gap-2')}>
                {SPOTS.map((_, k) => (
                  <div key={k} style={{ display: 'flex', width: k === i ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: k === i ? TA : mix(tipBg, tipText, 0.25) }} />
                ))}
              </div>
              <div style={{ display: 'flex', width: 92, height: 36, borderRadius: 9, backgroundColor: TA, alignItems: 'center', justifyContent: 'center', transform: `scale(${pressed ? 0.93 : 1})` }}>
                <span style={{ ...fit(last ? doneLabel : nextLabel, { width: 76, max: 15, min: 10, className: 'font-semibold' }), color: onTA }}>{last ? doneLabel : nextLabel}</span>
              </div>
            </div>
          </div>
        );
      })}

      {pointer([
        { x: 1080, y: 560 },
        ...SPOTS.map((_, i) => ({ ...tipBtn(i), at: clickAt(i), click: true })),
        { x: 1080, y: 560, at: 8850 },
      ], { type: 'hand', size: 30 })}
    </div>
  );
}
