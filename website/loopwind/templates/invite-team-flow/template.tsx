export const meta = {
  name: 'invite-team-flow',
  description: 'Invite-your-team flow: emails are typed in and become rows, a cursor sets one teammate to Admin, sends the invites, and each person flips from Invited to Joined',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 10 },
  props: {
    product: 'string?',
    headline: 'string?',
    subline: 'string?',
    workspace: 'string?',
    people: { type: 'list', label: 'People', min: 3, max: 3, optional: true, item: { email: 'string', initials: 'string' } },
    sendLabel: 'string?',
    sentLabel: 'string?',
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
const outBack = (t: number) => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const ramp = (t: number, from: number, ms: number) => clamp((t - from) / ms);

const defaultPeople = [
  { email: 'nora@fernway.io', initials: 'NB' },
  { email: 'kofi@fernway.io', initials: 'KA' },
  { email: 'lina@fernway.io', initials: 'LH' },
];

const Check = ({ color, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20"><path d="M4.5 10.5 L8.5 14.5 L15.5 6" stroke={color} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

export default function InviteTeamFlow({
  tw, fit, pointer, frame, config,
  product = 'Fernway',
  headline = 'Work is better with your team',
  subline = 'Invite people by email. They’re in before your coffee cools.',
  workspace = 'Fernway Studio',
  people = defaultPeople,
  sendLabel = 'Send invites',
  sentLabel = 'Invites sent',
}) {
  const c = config.colors;
  const t = (frame / meta.video.fps) * 1000;
  const A = hl(c, c.card);
  const onA = onHl(c, c.card);
  const raised = mix(c.card, c.foreground, 0.05);
  const line = mix(c.card, c.foreground, 0.1);

  // Modal geometry (frame coordinates)
  const MX = 72, MY = 470, MW = 936, MH = 806, PAD = 48;
  const INPUT_Y = 168, LIST_Y = 316, ROW = 104;
  const SEL_W = 200, SEL_X = MW - PAD - SEL_W;

  const RESET = 9150;
  const live = 1 - inOut(ramp(t, RESET, 650));

  // Typing: each email is typed, then Enter turns it into a row
  const typeAt = (i: number) => 350 + i * 1250;
  const TYPE = 750;
  const enterAt = (i: number) => typeAt(i) + TYPE + 220;
  const typing = people.findIndex((_, i) => t >= typeAt(i) - 200 && t < enterAt(i));
  const typed = typing >= 0 ? people[typing].email.slice(0, Math.round(people[typing].email.length * clamp((t - typeAt(typing)) / TYPE))) : '';
  const caretOn = Math.floor(t / 400) % 2 === 0 || typing >= 0;

  // Role dropdown on the second row
  const OPEN = 4300, PICK = 5000, SEND = 5900;
  const menu = outCubic(ramp(t, OPEN, 220)) * (1 - ramp(t, PICK + 120, 180));
  const role = (i: number) => (i === 1 && t >= PICK && live > 0.5 ? 'Admin' : 'Member');
  const sent = ramp(t, SEND + 350, 300) * live;
  const joinAt = (i: number) => SEND + 900 + i * 450;

  const stops = [
    { x: 960, y: 1300 },
    { x: 960, y: 1300, at: OPEN - 900 },
    { x: MX + SEL_X + SEL_W / 2, y: MY + LIST_Y + ROW + 44, at: OPEN, click: true },
    { x: MX + SEL_X + SEL_W / 2, y: MY + LIST_Y + ROW + 88 + 10 + 34, at: PICK, click: true },
    { x: MX + MW / 2 + 40, y: MY + MH - PAD - 38, at: SEND, click: true },
    { x: 960, y: 1300, at: SEND + 1600 },
  ];

  return (
    <div style={tw('flex w-full h-full relative bg-background')}>
      {/* Header */}
      <div style={tw('flex items-center gap-3 absolute left-[72px] top-[72px]')}>
        <div style={{ display: 'flex', width: 34, height: 34, borderRadius: 10, backgroundColor: A, alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ display: 'flex', width: 16, height: 16, borderRadius: 8, border: `3px solid ${onA}` }} />
        </div>
        <span style={tw('text-[26px] font-bold text-foreground tracking-tight')}>{product}</span>
      </div>
      <div style={tw('flex flex-col absolute left-[72px] top-[150px] w-[936px] h-[280px]')}>
        <div style={tw('flex h-[190px] items-end')}>
          <span style={fit(headline, { lines: 2, max: 84, min: 40, className: 'font-bold tracking-tight text-foreground leading-none text-balance' })}>{headline}</span>
        </div>
        <div style={tw('flex mt-6')}>
          <span style={fit(subline, { lines: 2, max: 28, min: 18, className: 'text-muted-foreground leading-snug' })}>{subline}</span>
        </div>
      </div>

      {/* Modal */}
      <div style={{ ...tw('flex flex-col absolute bg-card border border-border rounded-[32px]'), left: MX, top: MY, width: MW, height: MH, boxShadow: '0 40px 80px rgba(0,0,0,0.3)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: PAD, top: 44, width: MW - PAD * 2 }}>
          <span style={fit(`Invite to ${workspace}`, { max: 32, min: 20, className: 'font-bold text-foreground tracking-tight' })}>{`Invite to ${workspace}`}</span>
          <span style={{ fontSize: 21, color: c['muted-foreground'], marginTop: 8 }}>Press Enter after each email address.</span>
        </div>

        {/* Input */}
        <div style={{ display: 'flex', alignItems: 'center', position: 'absolute', left: PAD, top: INPUT_Y, width: MW - PAD * 2, height: 80, padding: '0 26px', borderRadius: 18, backgroundColor: raised, border: `2px solid ${typing >= 0 ? A : c.border}`, gap: 16 }}>
          <svg width="26" height="26" viewBox="0 0 24 24"><path d="M3 6.5h18v11H3z M3 7l9 6.5L21 7" stroke={c['muted-foreground']} strokeWidth="1.8" fill="none" strokeLinejoin="round" /></svg>
          <span style={{ fontSize: 26, color: typed ? c.foreground : c['muted-foreground'] }}>{typed || 'name@company.com'}</span>
          {typing >= 0 && <div style={{ display: 'flex', width: 2, height: 32, marginLeft: -12, backgroundColor: A, opacity: caretOn ? 1 : 0 }} />}
        </div>

        <span style={{ position: 'absolute', left: PAD, top: LIST_Y - 40, fontSize: 19, color: c['muted-foreground'], opacity: ramp(t, enterAt(0), 300) * live }}>
          {`${people.filter((_, i) => t >= enterAt(i)).length} ${people.filter((_, i) => t >= enterAt(i)).length === 1 ? 'person' : 'people'}`}
        </span>

        {/* Rows */}
        {people.slice(0, 3).map((p, i) => {
          const k = outCubic(ramp(t, enterAt(i), 450)) * live;
          const joined = ramp(t, joinAt(i), 260) * live;
          const pop = outBack(ramp(t, joinAt(i), 360));
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', position: 'absolute', left: PAD, top: LIST_Y + i * ROW, width: MW - PAD * 2, height: 88, gap: 22, opacity: k, transform: `translateY(${(1 - k) * -26}px) scale(${0.96 + 0.04 * k})` }}>
              <div style={{ display: 'flex', position: 'relative', width: 58, height: 58 }}>
                <div style={{ display: 'flex', width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', backgroundColor: mix(c.card, c.foreground, 0.12 + i * 0.05) }}>
                  <span style={{ fontSize: 21, fontWeight: 700, color: c.foreground }}>{p.initials}</span>
                </div>
                <div style={{ display: 'flex', position: 'absolute', right: -4, bottom: -4, width: 26, height: 26, borderRadius: 13, backgroundColor: A, border: `3px solid ${c.card}`, alignItems: 'center', justifyContent: 'center', opacity: joined, transform: `scale(${joined > 0 ? pop : 0})` }}>
                  <Check color={onA} size={12} />
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 4 }}>
                <span style={{ ...fit(p.email, { width: 460, max: 25, min: 14, className: 'font-medium' }), color: c.foreground }}>{p.email}</span>
                <div style={{ display: 'flex', position: 'relative', height: 24 }}>
                  <span style={{ position: 'absolute', left: 0, top: 0, fontSize: 18, color: c['muted-foreground'], opacity: 1 - joined }}>{sent > 0.5 ? 'Invited' : 'Pending'}</span>
                  <span style={{ position: 'absolute', left: 0, top: 0, fontSize: 18, fontWeight: 600, color: A, opacity: joined, transform: `translateY(${(1 - joined) * 8}px)` }}>Joined</span>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', width: SEL_W, height: 54, padding: '0 18px', borderRadius: 14, border: `2px solid ${i === 1 && menu > 0.05 ? A : c.border}`, backgroundColor: c.card }}>
                <span style={{ flex: 1, fontSize: 20, color: c.foreground }}>{role(i)}</span>
                <svg width="18" height="18" viewBox="0 0 20 20"><path d="M5 8 L10 13 L15 8" stroke={c['muted-foreground']} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </div>
            </div>
          );
        })}

        {/* Send button */}
        <div style={{ display: 'flex', position: 'absolute', left: PAD, bottom: PAD, width: MW - PAD * 2, height: 78, borderRadius: 18, alignItems: 'center', justifyContent: 'center', gap: 14, backgroundColor: mix(raised, A, clamp(ramp(t, enterAt(0), 300) * live + sent)), transform: `scale(${t > SEND && t < SEND + 150 ? 0.97 : 1})` }}>
          <div style={{ display: 'flex', position: 'relative', alignItems: 'center', justifyContent: 'center', width: 420, height: 40 }}>
            <span style={{ ...fit(sendLabel, { width: 400, max: 25, min: 16, className: 'font-semibold' }), position: 'absolute', color: mix(c['muted-foreground'], onA, clamp(ramp(t, enterAt(0), 300) * live + sent)), opacity: 1 - sent }}>{sendLabel}</span>
            <div style={{ display: 'flex', position: 'absolute', alignItems: 'center', gap: 12, opacity: sent, transform: `translateY(${(1 - sent) * 10}px)` }}>
              <Check color={onA} size={22} />
              <span style={{ ...fit(sentLabel, { width: 340, max: 25, min: 16, className: 'font-semibold' }), color: onA }}>{sentLabel}</span>
            </div>
          </div>
        </div>

        {/* Role menu */}
        <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: SEL_X, top: LIST_Y + ROW + 88 + 10, width: SEL_W, padding: 8, borderRadius: 16, backgroundColor: c.card, border: `1px solid ${c.border}`, boxShadow: '0 20px 40px rgba(0,0,0,0.3)', opacity: menu, transform: `translateY(${(1 - menu) * -10}px)` }}>
          {['Admin', 'Member', 'Viewer'].map((r, j) => {
            const on = j === 0 && t > PICK - 350;
            return (
              <div key={r} style={{ display: 'flex', alignItems: 'center', height: 52, padding: '0 14px', borderRadius: 10, backgroundColor: on ? raised : c.card }}>
                <span style={{ flex: 1, fontSize: 20, color: c.foreground }}>{r}</span>
                {r === role(1) && <Check color={A} />}
              </div>
            );
          })}
        </div>
      </div>

      {pointer(stops, { size: 36 })}
    </div>
  );
}
