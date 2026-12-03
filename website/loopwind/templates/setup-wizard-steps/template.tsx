export const meta = {
  name: 'setup-wizard-steps',
  description: 'A four-step setup wizard: a cursor types the workspace name, picks a team size, chooses use cases and invites a teammate, the stepper fills as each page slides over, and it ends on a success screen',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 12 },
  props: {
    product: 'string?',
    workspace: 'string?',
    invite: 'string?',
    steps: { type: 'list', label: 'Step names', min: 4, max: 4, optional: true, item: 'string' },
    successTitle: 'string?',
    successText: 'string?',
    cta: 'string?',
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

// ── Motion helpers ──────────────────────────────────────────────────────────
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outBack = (t: number) => { const c1 = 1.6, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

// Card geometry (frame pixels)
const CX = 440, CY = 150, CW = 1040, CH = 780;
const PX = 64, PY = 190, PW = 912, PH = 440; // step panel inside the card
const NEXT = { x: CX + CW - 64 - 110, y: CY + CH - 64 - 32 };

// Timeline (ms)
const T = { name: [400, 1500], next1: 2100, size: 3200, next2: 3900, tileA: 5000, tileB: 5600, next3: 6300, field: 6900, email: [7000, 7900], finish: 8600, reset: 10900 };

export default function SetupWizardSteps({
  tw, fit, pointer, frame, config,
  product = 'Harbor',
  workspace = 'Northwind Studio',
  invite = 'maya@northwind.co',
  steps = ['Workspace', 'Team', 'Use cases', 'Invite'],
  successTitle = 'Your workspace is ready',
  successText = 'We set up three starter projects based on your answers.',
  cta = 'Open workspace',
}) {
  const c = config.colors;
  const t = (frame / meta.video.fps) * 1000;
  const A = hl(c, c.card);
  const onA = A === c.primary ? c['primary-foreground'] : c.background;
  const raised = mix(c.card, c.foreground, 0.05);
  const line = mix(c.card, c.foreground, 0.12);
  const R = 1 - inOut(clamp((t - T.reset) / 600)); // 1 until the loop reset
  const on = (at: number, ms = 200) => clamp((t - at) / ms) * R;

  // Which page, eased between pages
  const page = (inOut(clamp((t - T.next1 - 100) / 550)) + inOut(clamp((t - T.next2 - 100) / 550)) + inOut(clamp((t - T.next3 - 100) / 550))) * (R > 0.999 ? 1 : 0);
  const success = on(T.finish + 150, 450);
  const reached = page + success; // 0..4 for the stepper
  const pressed = (at: number) => t >= at && t < at + 140;

  const typed = (s: string, [a, b]: number[]) => (R < 1 ? '' : s.slice(0, Math.round(s.length * clamp((t - a) / (b - a)))));
  const nameNow = typed(workspace, T.name);
  const slug = nameNow.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const mailNow = typed(invite, T.email);
  const caret = Math.floor(t / 450) % 2 === 0;
  const sizes = ['Just me', '2 – 10', '11 – 50', '50+'];
  const useCases = ['Client projects', 'Product roadmap', 'Content calendar', 'Hiring', 'Sprints', 'Events'];
  const tileOn = [on(T.tileA), 0, 0, 0, on(T.tileB), 0];

  const Label = ({ children }: any) => <span style={{ fontSize: 18, fontWeight: 500, color: c['muted-foreground'], marginBottom: 10 }}>{children}</span>;
  const Field = ({ value, placeholder, focus, prefix }: any) => (
    <div style={{ display: 'flex', alignItems: 'center', height: 64, padding: '0 22px', borderRadius: 14, backgroundColor: c.background, border: `2px solid ${focus ? A : c.border}` }}>
      {prefix ? <span style={{ fontSize: 22, color: c['muted-foreground'] }}>{prefix}</span> : null}
      <span style={{ fontSize: 22, color: value ? c.foreground : c['muted-foreground'] }}>{value || placeholder}</span>
      {focus && caret ? <div style={{ display: 'flex', width: 2, height: 28, marginLeft: 2, backgroundColor: A }} /> : null}
    </div>
  );
  const Head = ({ title, sub }: any) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 34 }}>
      <span style={{ fontSize: 36, fontWeight: 700, letterSpacing: -1, color: c.foreground }}>{title}</span>
      <span style={{ fontSize: 20, color: c['muted-foreground'] }}>{sub}</span>
    </div>
  );
  const Check = ({ size = 20, color }: any) => (
    <svg width={size} height={size} viewBox="0 0 20 20"><path d="M4.5 10.5 L8.5 14.5 L15.5 6" stroke={color} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
  );

  const pages = [
    <div key="p1" style={{ display: 'flex', flexDirection: 'column', width: PW, flexShrink: 0 }}>
      <Head title="Name your workspace" sub="You can change this later in settings." />
      <Label>Workspace name</Label>
      <Field value={nameNow} placeholder="Acme Inc." focus={t >= T.name[0] - 300 && t < T.next1 && R === 1} />
      <div style={{ display: 'flex', height: 26 }} />
      <Label>Workspace URL</Label>
      <Field value={slug} placeholder="your-team" prefix={`${product.toLowerCase()}.app/`} />
    </div>,
    <div key="p2" style={{ display: 'flex', flexDirection: 'column', width: PW, flexShrink: 0 }}>
      <Head title="How big is your team?" sub="We use this to suggest the right plan." />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24 }}>
        {sizes.map((s, i) => {
          const k = i === 2 ? on(T.size) : 0;
          return (
            <div key={s} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: 444, height: 104, padding: '0 28px', borderRadius: 16, backgroundColor: mix(c.background, raised, k), border: `2px solid ${mix(c.border, A, k)}` }}>
              <span style={{ fontSize: 24, fontWeight: 600, color: c.foreground }}>{s}</span>
              <div style={{ display: 'flex', width: 30, height: 30, borderRadius: 15, border: `2px solid ${mix(c.border, A, k)}`, alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ display: 'flex', width: 14, height: 14, borderRadius: 7, backgroundColor: A, transform: `scale(${k ? outBack(k) : 0})` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>,
    <div key="p3" style={{ display: 'flex', flexDirection: 'column', width: PW, flexShrink: 0 }}>
      <Head title="What will you use it for?" sub="Pick as many as you like." />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24 }}>
        {useCases.map((u, i) => {
          const k = tileOn[i];
          return (
            <div key={u} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: 288, height: 110, padding: '18px 22px', borderRadius: 16, backgroundColor: mix(c.background, raised, k), border: `2px solid ${mix(c.border, A, k)}` }}>
              <div style={{ display: 'flex', width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: mix(line, A, k) }}>
                {k > 0.5 ? <Check size={18} color={onA} /> : null}
              </div>
              <span style={{ fontSize: 21, fontWeight: 600, color: c.foreground }}>{u}</span>
            </div>
          );
        })}
      </div>
    </div>,
    <div key="p4" style={{ display: 'flex', flexDirection: 'column', width: PW, flexShrink: 0 }}>
      <Head title="Invite your team" sub="They’ll get an email with a link to join." />
      <Label>Email address</Label>
      <Field value={mailNow} placeholder="name@company.com" focus={t >= T.field && t < T.finish && R === 1} />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 30, padding: '20px 24px', borderRadius: 16, backgroundColor: raised }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span style={{ fontSize: 20, fontWeight: 600, color: c.foreground }}>Or share an invite link</span>
          <span style={{ fontSize: 18, color: c['muted-foreground'] }}>{`${product.toLowerCase()}.app/join/8f2k-q7`}</span>
        </div>
        <span style={{ fontSize: 19, fontWeight: 600, color: A }}>Copy link</span>
      </div>
    </div>,
  ];

  const nextLabel = page > 2.5 ? 'Finish' : 'Continue';
  const navOut = 1 - success;

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-background')}>
      {/* Product mark, top-left */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, position: 'absolute', left: 72, top: 60 }}>
        <div style={{ display: 'flex', width: 34, height: 34, borderRadius: 10, backgroundColor: A }} />
        <span style={{ fontSize: 26, fontWeight: 700, letterSpacing: -0.5, color: c.foreground }}>{product}</span>
      </div>
      <span style={{ position: 'absolute', right: 72, top: 66, fontSize: 20, color: c['muted-foreground'] }}>{`Step ${Math.min(4, Math.floor(page + 1e-6) + 1)} of 4`}</span>

      {/* Wizard card */}
      <div style={{ ...tw('flex flex-col absolute bg-card border border-border overflow-hidden'), left: CX, top: CY, width: CW, height: CH, borderRadius: 30, boxShadow: '0 50px 100px rgba(0,0,0,0.35)' }}>
        {/* Stepper */}
        <div style={{ display: 'flex', alignItems: 'center', position: 'absolute', left: 64, top: 56, width: 912, opacity: navOut }}>
          {steps.slice(0, 4).map((s, i) => {
            const done = clamp(reached - i);
            const current = Math.abs(page - i) < 0.5 && success < 0.5;
            const fill = clamp(reached - i - 0.0);
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', flex: i < 3 ? 1 : 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
                  <div style={{ display: 'flex', width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: done >= 1 || current ? A : line }}>
                    {done >= 1 ? <Check size={22} color={onA} /> : <span style={{ fontSize: 18, fontWeight: 700, color: current ? onA : c['muted-foreground'] }}>{i + 1}</span>}
                  </div>
                  <span style={{ fontSize: 19, fontWeight: current ? 600 : 500, color: current || done >= 1 ? c.foreground : c['muted-foreground'] }}>{s}</span>
                </div>
                {i < 3 ? (
                  <div style={{ display: 'flex', flex: 1, height: 3, margin: '0 18px', borderRadius: 2, backgroundColor: line }}>
                    <div style={{ display: 'flex', width: `${fill * 100}%`, height: 3, borderRadius: 2, backgroundColor: A }} />
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: 136, width: CW, height: 1, backgroundColor: c.border, opacity: navOut }} />

        {/* Pages */}
        <div style={{ display: 'flex', position: 'absolute', left: PX, top: PY, width: PW, height: PH, overflow: 'hidden', opacity: navOut }}>
          <div style={{ display: 'flex', gap: 120, transform: `translateX(${-page * (PW + 120)}px)` }}>{pages}</div>
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'absolute', left: 64, right: 64, bottom: 64, height: 64, opacity: navOut }}>
          <span style={{ fontSize: 20, fontWeight: 500, color: c['muted-foreground'], opacity: clamp(page) }}>Back</span>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 220, height: 64, borderRadius: 16, backgroundColor: A, transform: `scale(${[T.next1, T.next2, T.next3, T.finish].some(pressed) ? 0.95 : 1})` }}>
            <span style={{ fontSize: 21, fontWeight: 600, color: onA }}>{nextLabel}</span>
          </div>
        </div>

        {/* Success */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', position: 'absolute', left: 0, top: 0, width: CW, height: CH, opacity: success, transform: `scale(${0.96 + 0.04 * outCubic(success)})` }}>
          <div style={{ display: 'flex', width: 110, height: 110, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: A, transform: `scale(${success > 0 ? outBack(clamp((t - T.finish - 250) / 500)) : 0})` }}>
            <svg width="60" height="60" viewBox="0 0 20 20">
              <path d="M4.5 10.5 L8.5 14.5 L15.5 6" stroke={onA} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="18" strokeDashoffset={18 * (1 - outCubic(clamp((t - T.finish - 500) / 450)))} />
            </svg>
          </div>
          <div style={{ display: 'flex', width: 800, justifyContent: 'center', marginTop: 40 }}>
            <span style={fit(successTitle, { lines: 2, max: 56, min: 30, className: 'font-bold tracking-tight text-foreground text-center leading-tight text-balance' })}>{successTitle}</span>
          </div>
          <div style={{ display: 'flex', width: 640, justifyContent: 'center', marginTop: 16 }}>
            <span style={fit(successText, { lines: 2, max: 24, min: 16, className: 'text-muted-foreground text-center leading-snug text-balance' })}>{successText}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 64, padding: '0 36px', marginTop: 40, borderRadius: 16, backgroundColor: raised, border: `1px solid ${c.border}` }}>
            <span style={fit(cta, { width: 320, max: 21, min: 14, className: 'font-semibold text-foreground' })}>{cta}</span>
          </div>
        </div>
      </div>

      {pointer(
        [
          { x: 1640, y: 960 },
          { x: CX + PX + 420, y: CY + PY + 176, at: 300, click: true },
          { x: NEXT.x, y: NEXT.y, at: T.next1, click: true },
          { x: CX + PX + 200, y: CY + PY + 292, at: T.size, click: true },
          { x: NEXT.x, y: NEXT.y, at: T.next2, click: true },
          { x: CX + PX + 150, y: CY + PY + 168, at: T.tileA, click: true },
          { x: CX + PX + 460, y: CY + PY + 302, at: T.tileB, click: true },
          { x: NEXT.x, y: NEXT.y, at: T.next3, click: true },
          { x: CX + PX + 420, y: CY + PY + 176, at: T.field, click: true },
          { x: NEXT.x, y: NEXT.y, at: T.finish, click: true },
          { x: 1640, y: 960, at: 10400 },
        ],
        { size: 34 }
      )}
    </div>
  );
}
