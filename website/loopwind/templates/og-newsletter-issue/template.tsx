export const meta = {
  name: 'og-newsletter-issue',
  description: 'An animated link preview for a newsletter issue: the issue number, date and headline on the left, and on the right a letter rises out of an envelope with the issue\'s three stories ticking in, then slips back inside so it loops.',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 8 },
  props: {
    newsletter: 'string?',
    issue: 'string?',
    date: 'string?',
    headline: 'string?',
    readers: 'string?',
    stories: 'string[]?',
  },
};

const clamp = (v) => Math.max(0, Math.min(1, v));
const out = (t) => 1 - Math.pow(1 - clamp(t), 3);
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

export default function OgNewsletterIssue({
  tw,
  fit,
  frame,
  config,
  newsletter = 'The Margin',
  issue = 'Issue 128',
  date = 'Thursday, Dec 3',
  headline = 'Why small teams are quietly winning enterprise deals',
  readers = 'Read by 24,000 founders every Thursday',
  stories = ['The 3-person team that beat a 300-person RFP', 'Pricing pages that close without sales calls', 'One chart: churn by company size'],
}) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.25 ? c.primary : c.foreground;
  const hlBg = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? c.primary : c.foreground;
  const ms = (frame / 30) * 1000;
  const rise = inOut((ms - 300) / 1100) * (1 - inOut((ms - 6700) / 1000));
  const itemsOut = 1 - inOut((ms - 6450) / 350);

  // Envelope colours: a step off the background either way
  const dark = brightness(c.background) < 0.5;
  const envBack = mix(c.background, c.foreground, dark ? 0.1 : 0.08);
  const envFront = mix(c.background, c.foreground, dark ? 0.16 : 0.13);
  const envFlap = mix(c.background, c.foreground, dark ? 0.2 : 0.17);

  const EW = 460;
  const EH = 270;
  const EX = 660;
  const EY = 300;
  const LW = 400;
  const LH = 350;
  const letterY = EY + 40 - rise * 262;

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      {/* Left column */}
      <div style={{ ...tw('flex flex-col absolute'), left: 72, top: 64, width: 540, height: 502 }}>
        <div style={tw('flex items-center gap-3')}>
          <div style={{ ...tw('flex w-9 h-9 rounded-lg items-center justify-center'), backgroundColor: hlBg }}>
            <svg width="20" height="20" viewBox="0 0 24 24">
              <path d="M4 7 H20 V18 H4 Z M4 7.5 L12 13 L20 7.5" stroke={c.background} strokeWidth="2.2" fill="none" strokeLinejoin="round" />
            </svg>
          </div>
          <span style={fit(newsletter, { width: 440, max: 28, min: 18, className: 'font-bold text-foreground tracking-tight' })}>{newsletter}</span>
        </div>
        <span style={{ ...fit(`${issue} · ${date}`, { width: 520, max: 22, min: 15, className: 'text-muted-foreground' }), marginTop: 44 }}>{`${issue} · ${date}`}</span>
        <div style={{ ...tw('flex flex-1 mt-3'), width: 540 }}>
          <span style={fit(headline, { width: 540, height: 250, lines: 4, max: 58, min: 30, className: 'font-bold tracking-tight text-foreground text-balance', lineHeight: 1.06 })}>{headline}</span>
        </div>
        <span style={fit(readers, { width: 520, max: 22, min: 15, className: 'text-muted-foreground' })}>{readers}</span>
      </div>

      {/* Envelope back + open flap */}
      <svg width={EW} height={EH + 160} viewBox={`0 0 ${EW} ${EH + 160}`} style={{ position: 'absolute', left: EX, top: EY - 160 }}>
        <polygon points={`0,160 ${EW / 2},20 ${EW},160`} fill={envFlap} />
        <rect x="0" y="160" width={EW} height={EH} rx="18" fill={envBack} />
      </svg>

      {/* Letter, clipped to the envelope's bottom edge */}
      <div style={{ ...tw('flex absolute overflow-hidden'), left: EX - 40, top: 0, width: EW + 80, height: EY + EH - 14 }}>
      <div style={{ ...tw('flex flex-col absolute rounded-2xl bg-card px-9 pt-8'), left: 40 + (EW - LW) / 2, top: letterY, width: LW, height: LH, border: `1px solid ${c.border}`, boxShadow: '0 -6px 30px rgba(0,0,0,0.16)' }}>
        <div style={tw('flex items-center justify-between')}>
          <span style={fit(newsletter, { width: 220, max: 18, min: 12, className: 'font-bold text-card-foreground' })}>{newsletter}</span>
          <span style={fit(issue, { width: 120, max: 15, min: 11, className: 'text-muted-foreground text-right' })}>{issue}</span>
        </div>
        <div style={{ ...tw('flex mt-4'), height: 2, backgroundColor: c.border }} />
        {stories.slice(0, 3).map((s, i) => {
          const a = out((ms - 1250 - i * 220) / 450) * itemsOut;
          return (
            <div key={i} style={{ ...tw('flex items-start gap-4 mt-6'), opacity: a, transform: `translateY(${(1 - a) * 12}px)` }}>
              <span style={{ fontSize: 22, fontWeight: 700, color: hl, width: 24 }}>{i + 1}</span>
              <span style={fit(s, { width: 284, lines: 2, max: 20, min: 13, className: 'font-semibold text-card-foreground', lineHeight: 1.3 })}>{s}</span>
            </div>
          );
        })}
      </div>
      </div>

      {/* Envelope front pocket */}
      <svg width={EW} height={EH} viewBox={`0 0 ${EW} ${EH}`} style={{ position: 'absolute', left: EX, top: EY }}>
        <path d={`M0 18 L${EW / 2} 150 L${EW} 18 L${EW} ${EH - 18} Q${EW} ${EH} ${EW - 18} ${EH} L18 ${EH} Q0 ${EH} 0 ${EH - 18} Z`} fill={envFront} />
        <path d={`M0 ${EH - 6} L${EW / 2} 128 L${EW} ${EH - 6}`} stroke={envBack} strokeWidth="3" fill="none" />
      </svg>
    </div>
  );
}
