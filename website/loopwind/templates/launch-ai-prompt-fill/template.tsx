export const meta = {
  name: 'launch-ai-prompt-fill',
  description: 'An AI feature launch: a prompt types itself into the composer, then the empty email editor fills in field by field (subject, preview, body, button) and a toast says how long it took',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 10 },
  props: {
    feature: 'string?',
    tagline: 'string?',
    prompt: 'string?',
    subject: 'string?',
    preview: 'string?',
    body: 'string[]?',
    button: 'string?',
    toast: 'string?',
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

const typed = (text, ms, start, perChar) => text.slice(0, Math.max(0, Math.min(text.length, Math.floor((ms - start) / perChar))));

export default function LaunchAiPromptFill({
  tw, fit, frame, config,
  feature = 'Draft AI',
  tagline = 'Describe the email. Watch it write itself.',
  prompt = 'Announce the Pro plan to trial users, friendly tone, one button',
  subject = 'Your trial just got an upgrade path',
  preview = 'Everything in Pro, 20% off for your first year.',
  body = [
    'Hi Sam, thanks for trying Northbeam these last two weeks.',
    'Pro adds unlimited projects, shared dashboards and priority support.',
    'Upgrade before Friday and keep every report you have built so far.',
  ],
  button = 'Upgrade to Pro',
  toast = 'Drafted in 4.2 seconds',
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c.foreground;
  const reset = inOut((ms - 9300) / 500); // fields empty again for the loop
  const show = 1 - reset;

  const P0 = 600, PC = 32;
  const promptShown = typed(prompt, ms, P0, PC);
  const promptDone = P0 + prompt.length * PC;
  const SEND = promptDone + 250;
  const sent = ms >= SEND;
  const press = sent && ms < SEND + 180 ? 0.92 : 1;
  const G0 = SEND + 350; // generation starts
  const subjEnd = G0 + subject.length * 22;
  const prevStart = subjEnd + 100;
  const prevEnd = prevStart + preview.length * 14;
  const bodyStart = prevEnd + 150;
  const btnAt = bodyStart + body.length * 420 + 100;
  const doneAt = btnAt + 400;
  const gen = sent && ms < doneAt;
  const genT = clamp((ms - G0) / (doneAt - G0));
  const toastT = ease((ms - doneAt) / 450) * show;
  const cursorOn = Math.floor(ms / 450) % 2 === 0;

  const Skeleton = ({ w, h = 14 }) => <div style={{ display: 'flex', width: w, height: h, borderRadius: 6, backgroundColor: c.border, opacity: 0.8 }} />;

  return (
    <div style={tw('flex w-full h-full bg-background p-[40px] gap-[40px]')}>
      {/* Left: launch copy */}
      <div style={tw('flex flex-col w-[330px] justify-between py-2')}>
        <div style={tw('flex items-center gap-3')}>
          <svg width="30" height="30" viewBox="0 0 30 30">
            <path d="M15 2 L18 12 L28 15 L18 18 L15 28 L12 18 L2 15 L12 12 Z" fill={hl} />
          </svg>
          <span style={tw('text-xl font-semibold text-foreground')}>Northbeam</span>
        </div>
        <div style={tw('flex flex-col')}>
          <span style={{ ...tw('text-lg font-medium'), color: hl }}>Now in every workspace</span>
          <span style={{ ...fit(feature, { width: 330, max: 76, min: 36, className: 'font-bold text-foreground tracking-tighter leading-none' }), marginTop: 10 }}>{feature}</span>
          <span style={{ ...fit(tagline, { width: 320, lines: 3, max: 26, min: 16, className: 'text-muted-foreground leading-snug' }), marginTop: 16 }}>{tagline}</span>
        </div>
        <span style={tw('text-base text-muted-foreground')}>Included on every plan</span>
      </div>

      {/* Right: the editor */}
      <div style={{ ...tw('flex flex-col flex-1 bg-card border border-border rounded-2xl'), position: 'relative', overflow: 'hidden' }}>
        <div style={tw('flex items-center justify-between px-6 py-4 border-b border-border')}>
          <div style={tw('flex items-center gap-2')}>
            {[0, 1, 2].map((i) => <div key={i} style={{ ...tw('flex w-3 h-3 rounded-full'), backgroundColor: c.border }} />)}
            <span style={tw('text-base text-muted-foreground ml-3')}>New email</span>
          </div>
          <div style={tw('flex items-center gap-2')}>
            <div style={{ display: 'flex', width: 90, height: 6, borderRadius: 3, backgroundColor: c.muted, opacity: gen ? 1 : 0 }}>
              <div style={{ display: 'flex', width: `${genT * 100}%`, height: 6, borderRadius: 3, backgroundColor: hl }} />
            </div>
            <span style={{ ...tw('text-sm text-muted-foreground w-[90px]'), opacity: gen ? 1 : 0 }}>Writing…</span>
          </div>
        </div>

        <div style={tw('flex flex-col px-6 py-4 gap-3 flex-1')}>
          {/* Subject */}
          <div style={tw('flex items-center gap-4 pb-3 border-b border-border')}>
            <span style={tw('text-sm text-muted-foreground w-[70px]')}>Subject</span>
            <div style={{ display: 'flex', position: 'relative', flex: 1, height: 26, alignItems: 'center' }}>
              <div style={{ display: 'flex', position: 'absolute', opacity: ms < G0 || reset > 0.5 ? 1 : 0 }}><Skeleton w={300} /></div>
              <span style={{ ...fit(subject, { width: 560, max: 20, min: 12, className: 'font-semibold text-foreground' }), opacity: show }}>{typed(subject, ms, G0, 22)}</span>
            </div>
          </div>
          {/* Preview */}
          <div style={tw('flex items-center gap-4 pb-3 border-b border-border')}>
            <span style={tw('text-sm text-muted-foreground w-[70px]')}>Preview</span>
            <div style={{ display: 'flex', position: 'relative', flex: 1, height: 24, alignItems: 'center' }}>
              <div style={{ display: 'flex', position: 'absolute', opacity: ms < prevStart || reset > 0.5 ? 1 : 0 }}><Skeleton w={380} /></div>
              <span style={{ ...fit(preview, { width: 560, max: 17, min: 11, className: 'text-muted-foreground' }), opacity: show }}>{typed(preview, ms, prevStart, 14)}</span>
            </div>
          </div>
          {/* Body */}
          <div style={tw('flex flex-col gap-3 mt-2')}>
            {body.map((line, i) => {
              const s = bodyStart + i * 420;
              const t = inOut((ms - s) / 420);
              const sk = ms < s || reset > 0.5;
              return (
                <div key={i} style={{ display: 'flex', position: 'relative', height: 24, alignItems: 'center' }}>
                  <div style={{ display: 'flex', position: 'absolute', opacity: sk ? 1 : 0 }}><Skeleton w={[520, 560, 460][i % 3]} /></div>
                  <div style={{ display: 'flex', overflow: 'hidden', width: `${t * 100}%`, opacity: show }}>
                    <span style={{ ...fit(line, { width: 640, max: 17, min: 11, className: 'text-foreground' }), whiteSpace: 'nowrap' }}>{line}</span>
                  </div>
                </div>
              );
            })}
          </div>
          {/* Button */}
          <div style={{ display: 'flex', position: 'relative', height: 44, marginTop: 6 }}>
            <div style={{ display: 'flex', position: 'absolute', opacity: ms < btnAt || reset > 0.5 ? 1 : 0 }}><Skeleton w={160} h={44} /></div>
            <div style={{ ...tw('flex items-center px-6 rounded-lg'), height: 44, backgroundColor: hl, opacity: ease((ms - btnAt) / 300) * show, transform: `scale(${0.9 + 0.1 * ease((ms - btnAt) / 300)})` }}>
              <span style={{ ...fit(button, { width: 240, max: 17, min: 12, className: 'font-semibold' }), color: c['primary-foreground'] }}>{button}</span>
            </div>
          </div>
        </div>

        {/* Prompt bar */}
        <div style={tw('flex px-5 pb-5')}>
          <div style={{ ...tw('flex flex-1 items-center gap-3 px-5 rounded-xl border border-border bg-background'), height: 58, boxShadow: '0 10px 30px rgba(0,0,0,0.18)' }}>
            <svg width="20" height="20" viewBox="0 0 30 30"><path d="M15 2 L18 12 L28 15 L18 18 L15 28 L12 18 L2 15 L12 12 Z" fill={hl} /></svg>
            <div style={tw('flex flex-1 items-center')}>
              {ms < P0 || (sent && ms > SEND + 200) || reset > 0 ? (
                <span style={tw('text-base text-muted-foreground')}>{sent && reset === 0 ? 'Ask for changes…' : 'Describe your email…'}</span>
              ) : (
                <span style={fit(prompt, { width: 500, max: 16, min: 11, className: 'text-foreground' })}>{promptShown}</span>
              )}
              <div style={{ display: 'flex', width: 2, height: 20, marginLeft: 2, backgroundColor: c.foreground, opacity: cursorOn && !sent ? 1 : 0 }} />
            </div>
            <div style={{ ...tw('flex w-9 h-9 rounded-lg items-center justify-center'), backgroundColor: promptShown.length > 0 && !(sent && ms > SEND + 200) ? hl : c.muted, transform: `scale(${press})` }}>
              <svg width="16" height="16" viewBox="0 0 16 16"><path d="M8 13 L8 3 M3.5 7.5 L8 3 L12.5 7.5" stroke={promptShown.length > 0 && !(sent && ms > SEND + 200) ? c['primary-foreground'] : c['muted-foreground']} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </div>
          </div>
        </div>

        {/* Toast */}
        <div style={{ ...tw('flex items-center gap-3 px-5 py-3 rounded-xl bg-foreground'), position: 'absolute', right: 22, bottom: 92, opacity: toastT, transform: `translateY(${(1 - toastT) * -14}px)` }}>
          <svg width="18" height="18" viewBox="0 0 20 20"><path d="M4 10.5 L8.5 15 L16 6" stroke={c.background} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <span style={{ ...tw('text-base font-medium'), color: c.background }}>{toast}</span>
        </div>
      </div>
    </div>
  );
}
