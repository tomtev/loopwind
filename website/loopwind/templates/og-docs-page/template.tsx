export const meta = {
  name: 'og-docs-page',
  description: 'An animated link preview for a docs page: a docs site with its sidebar, breadcrumb, page title and summary, and a code sample whose language tabs switch on their own. Each sample types in line by line under a sliding tab underline, and the tabs come back round to the first, so it loops.',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 9 },
  props: {
    product: 'string?',
    section: 'string?',
    title: 'string?',
    description: 'string?',
    nav: '{group: string, items: string[]}[]?',
    active: 'string?',
    snippets: '{lang: string, lines: string[]}[]?',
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

const defaultNav = [
  { group: 'Getting started', items: ['Quickstart', 'API keys'] },
  { group: 'Guides', items: ['Sending events', 'Webhooks', 'Retries', 'Rate limits'] },
];
const defaultSnippets = [
  { lang: 'Node', lines: ["import { verify } from '@lumen/sdk';", '', 'const ok = verify(body, {', "  signature: req.headers['lumen-signature'],", '  secret: process.env.LUMEN_SECRET,', '});'] },
  { lang: 'Python', lines: ['from lumen import verify', '', 'ok = verify(', '    body,', "    signature=request.headers['Lumen-Signature'],", "    secret=os.environ['LUMEN_SECRET'],", ')'] },
  { lang: 'Go', lines: ['import "github.com/lumen/lumen-go"', '', 'ok, err := lumen.Verify(body,', '    r.Header.Get("Lumen-Signature"),', '    os.Getenv("LUMEN_SECRET"))', 'if err != nil { return err }'] },
];

const KEYWORDS = /^(import|from|const|let|return|if|func|def|package|err|nil|await|async|export|true|false)$/;

export default function OgDocsPage({
  tw,
  fit,
  frame,
  config,
  product = 'Lumen',
  section = 'Guides',
  title = 'Verify webhook signatures',
  description = 'Check that every event really came from Lumen before you act on it.',
  nav = defaultNav,
  active = 'Webhooks',
  snippets = defaultSnippets,
}) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.25 ? c.primary : c.foreground;
  const ms = (frame / 30) * 1000;
  const list = snippets.slice(0, 4);
  const n = list.length;
  const STEP = 9000 / n;
  const idx = Math.floor((ms % 9000) / STEP);
  const t = (ms % 9000) - idx * STEP;
  const code = c.card;
  const plain = mix(c['muted-foreground'], c.foreground, 0.55);
  const muted = c['muted-foreground'];

  // Tab underline glides to the active tab
  const TAB_W = 110;
  const move = inOut(t / 420);
  const from = (idx - 1 + n) % n;
  const under = from === n - 1 && idx === 0 ? (n - 1) * (1 - move) : from + (idx - from) * move;
  const sweep = from === n - 1 && idx === 0 ? under : under;

  const LINE_MS = 150;
  const fadeOut = 1 - clamp((t - (STEP - 260)) / 260);

  const tokens = (line) => {
    const parts = [];
    const re = /('[^']*'|"[^"]*"|\/\/.*$|#.*$|[A-Za-z_][\w]*|\s+|[^\sA-Za-z_'"]+)/g;
    let m;
    while ((m = re.exec(line))) {
      const s = m[0];
      let color = plain;
      if (/^['"]/.test(s)) color = c.foreground;
      else if (/^(\/\/|#)/.test(s)) color = muted;
      else if (KEYWORDS.test(s)) color = hl;
      parts.push({ s, color });
    }
    return parts;
  };

  const snip = list[idx] || { lines: [] };

  return (
    <div style={tw('flex w-full h-full bg-background relative')}>
      {/* Sidebar */}
      <div style={{ ...tw('flex flex-col h-full bg-card px-7 pt-9'), width: 290, borderRight: `1px solid ${c.border}` }}>
        <div style={tw('flex items-center gap-3')}>
          <div style={{ ...tw('flex w-8 h-8 rounded-lg items-center justify-center'), backgroundColor: hl }}>
            <div style={{ display: 'flex', width: 12, height: 12, borderRadius: 3, backgroundColor: c.card, transform: 'rotate(45deg)' }} />
          </div>
          <span style={fit(product, { width: 140, max: 24, min: 16, className: 'font-bold text-card-foreground' })}>{product}</span>
          <span style={tw('text-lg text-muted-foreground')}>Docs</span>
        </div>
        <div style={{ ...tw('flex items-center gap-3 mt-7 px-4 rounded-xl bg-muted'), height: 44 }}>
          <svg width="18" height="18" viewBox="0 0 24 24">
            <circle cx="10.5" cy="10.5" r="6.5" stroke={muted} strokeWidth="2.4" fill="none" />
            <path d="M15.5 15.5 L20 20" stroke={muted} strokeWidth="2.4" strokeLinecap="round" />
          </svg>
          <span style={tw('text-base text-muted-foreground')}>Search docs</span>
        </div>
        {nav.slice(0, 3).map((g, gi) => (
          <div key={gi} style={tw('flex flex-col mt-7')}>
            <span style={fit(g.group, { width: 230, max: 16, min: 12, className: 'font-bold text-card-foreground' })}>{g.group}</span>
            {g.items.slice(0, 5).map((it, ii) => {
              const on = it === active;
              return (
                <div key={ii} style={{ ...tw('flex items-center mt-2 rounded-lg px-3'), height: 36, marginLeft: -12, backgroundColor: on ? c.muted : 'transparent' }}>
                  {on && <div style={{ display: 'flex', width: 3, height: 18, borderRadius: 2, backgroundColor: hl, marginRight: 10 }} />}
                  <span style={{ ...fit(it, { width: 210, max: 17, min: 12, className: on ? 'font-bold' : '' }), color: on ? c['card-foreground'] : muted }}>{it}</span>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Page */}
      <div style={{ ...tw('flex flex-col flex-1 pt-10 pb-10'), paddingLeft: 60, paddingRight: 60 }}>
        <div style={tw('flex items-center gap-3 text-lg text-muted-foreground')}>
          <span>Docs</span>
          <span>/</span>
          <span>{section}</span>
          <span>/</span>
          <span style={tw('text-foreground')}>{active}</span>
        </div>
        <div style={{ ...tw('flex mt-4'), width: 790 }}>
          <span style={fit(title, { width: 790, lines: 2, max: 54, min: 30, className: 'font-bold tracking-tight text-foreground text-balance', lineHeight: 1.08 })}>{title}</span>
        </div>
        <div style={{ ...tw('flex mt-3'), width: 760 }}>
          <span style={fit(description, { width: 760, lines: 2, max: 22, min: 15, className: 'text-muted-foreground', lineHeight: 1.4 })}>{description}</span>
        </div>

        {/* Code sample */}
        <div style={{ ...tw('flex flex-col flex-1 mt-7 rounded-2xl overflow-hidden'), backgroundColor: code, border: `1px solid ${c.border}`, boxShadow: '0 20px 50px rgba(0,0,0,0.18)' }}>
          <div style={{ ...tw('flex items-center justify-between relative px-2'), height: 50, borderBottom: `1px solid ${c.border}` }}>
            <div style={tw('flex')}>
              {list.map((s, i) => {
                const on = clamp(1 - Math.abs(sweep - i));
                return (
                  <div key={i} style={{ ...tw('flex items-center justify-center'), width: TAB_W, height: 50 }}>
                    <span style={{ fontSize: 16, fontWeight: 700, color: mix(muted, c['card-foreground'], on) }}>{s.lang}</span>
                  </div>
                );
              })}
            </div>
            <div style={{ ...tw('flex items-center gap-2 px-4'), height: 32, borderRadius: 8, backgroundColor: c.muted }}>
              <svg width="14" height="14" viewBox="0 0 24 24">
                <rect x="8" y="8" width="12" height="12" rx="2.5" stroke={muted} strokeWidth="2.4" fill="none" />
                <path d="M16 4 H6 A2 2 0 0 0 4 6 V16" stroke={muted} strokeWidth="2.4" fill="none" strokeLinecap="round" />
              </svg>
              <span style={{ fontSize: 14, color: muted }}>Copy</span>
            </div>
            <div style={{ display: 'flex', position: 'absolute', left: 8 + under * TAB_W + 22, bottom: -1, width: TAB_W - 44, height: 3, borderRadius: 2, backgroundColor: hl }} />
          </div>
          <div style={{ ...tw('flex flex-col px-7 pt-5'), opacity: fadeOut }}>
            {snip.lines.slice(0, 7).map((line, li) => {
              const a = out((t - 200 - li * LINE_MS) / 260);
              return (
                <div key={li} style={{ ...tw('flex items-center'), height: 32, opacity: a, transform: `translateX(${(1 - a) * -10}px)` }}>
                  <span style={{ width: 34, fontSize: 15, color: mix(c.card, muted, 0.6) }}>{li + 1}</span>
                  <div style={{ ...tw('flex font-mono'), fontSize: 19, whiteSpace: 'pre' }}>
                    {tokens(line).map((p, pi) => (
                      <span key={pi} style={{ color: p.color, whiteSpace: 'pre' }}>{p.s}</span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
