export const meta = {
  name: 'launch-enterprise-sso',
  description: 'Enterprise launch: a work email types into the sign-in card, Continue with SSO hands off to the identity provider and the padlock locks with a check, then the audit log fills with new events row by row',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 10 },
  props: {
    kicker: 'string?',
    headline: 'string?',
    email: 'string?',
    button: 'string?',
    events: '{who: string, what: string}[]?',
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
const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => 1 - Math.pow(1 - clamp(t), 3);
const inOut = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

const DEFAULT_EVENTS = [
  { who: 'Maya Chen', what: 'signed in with SAML SSO' },
  { who: 'SCIM', what: 'provisioned 12 new users' },
  { who: 'Theo Marsh', what: 'changed Lea Novak to Admin' },
  { who: 'Maya Chen', what: 'rotated the production API key' },
  { who: 'SCIM', what: 'removed 2 users who left' },
];
const OLD = [
  { who: 'Ines Duarte', what: 'exported the Q3 report', time: '09:12' },
  { who: 'Sam Okafor', what: 'enforced SSO for all members', time: '08:47' },
  { who: 'SCIM', what: 'synced 418 users', time: '08:30' },
  { who: 'Theo Marsh', what: 'added the Halden & Co. domain', time: '08:14' },
  { who: 'Lea Novak', what: 'turned on two-factor for admins', time: '07:58' },
  { who: 'SCIM', what: 'synced 416 users', time: '07:30' },
];

const PAD = 64, ROW_H = 74;

export default function LaunchEnterpriseSso({
  tw, fit, frame, config,
  kicker = 'Now on the Enterprise plan',
  headline = 'Single sign-on, SCIM and audit logs',
  email = 'maya@northwind.co',
  button = 'Continue with SSO',
  events = DEFAULT_EVENTS,
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c.foreground;
  const hlBg = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.2 ? c.primary : c.foreground;
  const fade = Math.min(ease(ms / 400), 1 - inOut((ms - 9300) / 600));

  const E0 = 500, EP = 65;
  const typed = email.slice(0, Math.max(0, Math.min(email.length, Math.floor((ms - E0) / EP))));
  const PRESS = E0 + email.length * EP + 300;
  const redirect = clamp((ms - PRESS - 150) / 1100);
  const DONE = PRESS + 1350;
  const done = ms >= DONE;
  const lockT = ease((ms - DONE) / 300);
  const checkT = ease((ms - DONE - 200) / 350);
  const ev0 = DONE + 500, EVS = 800;

  const now = (i) => `10:${String(2 + i).padStart(2, '0')}`;
  const shownEvents = events.slice(0, 5).map((e, i) => ({ ...e, time: now(i), at: ev0 + i * EVS })).filter((e) => ms >= e.at).reverse();
  const allRows = [...shownEvents, ...OLD];
  const latestAt = shownEvents.length ? shownEvents[0].at : -1e9;
  const slide = latestAt > 0 ? ease((ms - latestAt) / 450) : 1;

  return (
    <div style={tw('flex w-full h-full bg-background')}>
      <div style={{ display: 'flex', position: 'relative', width: 1080, height: 1350, opacity: fade }}>
        {/* Header */}
        <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: PAD, top: 72, width: 1080 - PAD * 2 }}>
          <span style={{ ...tw('text-3xl font-medium'), color: hlBg }}>{kicker}</span>
          <span style={{ ...fit(headline, { width: 1080 - PAD * 2, lines: 2, max: 88, min: 40, className: 'font-bold text-foreground tracking-tighter leading-none text-balance' }), marginTop: 12 }}>{headline}</span>
        </div>

        {/* SSO card */}
        <div style={{ ...tw('flex items-center gap-12 bg-card border border-border rounded-3xl px-12'), position: 'absolute', left: PAD, top: 330, width: 1080 - PAD * 2, height: 330 }}>
          {/* Padlock */}
          <div style={{ display: 'flex', position: 'relative', width: 200, height: 220, alignItems: 'center', justifyContent: 'center', borderRadius: 32, backgroundColor: c.muted }}>
            <svg width="110" height="130" viewBox="0 0 40 48">
              <path d={`M12 22 V${14 - (1 - lockT) * 6} A8 8 0 0 1 28 ${14 - (1 - lockT) * 6} V${22 - (1 - lockT) * 6 - (1 - lockT) * 4}`} stroke={done ? hl : c['muted-foreground']} strokeWidth="4" fill="none" strokeLinecap="round" />
              <rect x="6" y="22" width="28" height="22" rx="6" fill={done ? hl : c['muted-foreground']} />
              <circle cx="20" cy="31" r="2.6" fill={c.card} />
              <rect x="18.8" y="31" width="2.4" height="6" rx="1.2" fill={c.card} />
            </svg>
            <div style={{ display: 'flex', position: 'absolute', right: 18, bottom: 18, width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: c.foreground, border: `4px solid ${c.muted}`, opacity: checkT, transform: `scale(${0.5 + 0.5 * checkT})` }}>
              <svg width="24" height="24" viewBox="0 0 20 20"><path d="M4 10.5 L8.5 15 L16 6" stroke={c.background} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </div>
          </div>
          {/* Form */}
          <div style={tw('flex flex-col flex-1')}>
            <span style={tw('text-2xl font-semibold text-foreground')}>{done ? 'Signed in' : 'Sign in to Northwind'}</span>
            <span style={tw('text-lg text-muted-foreground mt-1')}>{done ? 'Verified by your identity provider' : 'Use your work email'}</span>
            <div style={{ ...tw('flex items-center px-5 rounded-xl border border-border bg-background mt-6'), height: 60 }}>
              {typed ? <span style={tw('text-xl text-foreground')}>{typed}</span> : <span style={tw('text-xl text-muted-foreground')}>name@company.com</span>}
              {ms < PRESS && Math.floor(ms / 450) % 2 === 0 && <div style={{ display: 'flex', width: 2, height: 26, marginLeft: 2, backgroundColor: c.foreground }} />}
            </div>
            <div style={{ display: 'flex', position: 'relative', alignItems: 'center', justifyContent: 'center', height: 60, marginTop: 14, borderRadius: 12, backgroundColor: done ? c.muted : hl, overflow: 'hidden', transform: `scale(${ms > PRESS && ms < PRESS + 150 ? 0.97 : 1})` }}>
              {ms > PRESS && !done && <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, height: 60, width: `${redirect * 100}%`, backgroundColor: 'rgba(255,255,255,0.18)' }} />}
              <span style={{ ...fit(button, { width: 480, max: 22, min: 14, className: 'font-semibold' }), color: done ? c.foreground : c['primary-foreground'] }}>
                {done ? 'Signed in with SAML SSO' : ms > PRESS ? 'Redirecting to your identity provider…' : button}
              </span>
            </div>
          </div>
        </div>

        {/* Audit log */}
        <div style={{ ...tw('flex flex-col bg-card border border-border rounded-3xl'), position: 'absolute', left: PAD, top: 700, width: 1080 - PAD * 2, height: 586, overflow: 'hidden' }}>
          <div style={tw('flex items-center justify-between px-10 py-6 border-b border-border')}>
            <span style={tw('text-2xl font-semibold text-foreground')}>Audit log</span>
            <span style={tw('text-lg text-muted-foreground')}>Today</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
          <div style={{ display: 'flex', flexDirection: 'column', transform: `translateY(${-(1 - slide) * ROW_H}px)` }}>
            {allRows.slice(0, 8).map((r, i) => {
              const isNew = i === 0 && shownEvents.length > 0;
              const newT = isNew ? 1 - ease((ms - latestAt - 500) / 900) : 0;
              return (
                <div key={`${r.who}${r.time}`} style={{ display: 'flex', alignItems: 'center', height: ROW_H, padding: '0 40px', borderBottom: `1px solid ${c.border}`, backgroundColor: alpha(hl, 0.12 * newT), opacity: isNew ? slide : 1 }}>
                  <span style={{ fontSize: 19, width: 90, color: c['muted-foreground'] }}>{r.time}</span>
                  <div style={{ display: 'flex', width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: r.who === 'SCIM' ? c.foreground : c.border, marginRight: 16 }}>
                    <span style={{ fontSize: 14, fontWeight: 700, color: r.who === 'SCIM' ? c.background : c.foreground }}>{r.who[0]}</span>
                  </div>
                  <span style={fit(`${r.who} ${r.what}`, { width: 700, max: 21, min: 13, className: 'text-foreground' })}>
                    {`${r.who} ${r.what}`}
                  </span>
                </div>
              );
            })}
          </div>
          </div>
        </div>
      </div>
    </div>
  );
}
