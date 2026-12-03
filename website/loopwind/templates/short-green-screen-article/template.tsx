export const meta = {
  name: 'short-green-screen-article',
  description: 'A 9:16 green-screen style short: a news article fills the frame as the backdrop, a creator silhouette is cut out over the bottom corner, and speech-bubble captions pop in word by word while the article scrolls down, a highlighter sweeps across the key sentence with a punch-in, and the chart in the article grows, before it all scrolls back to the top for a seamless loop. Text stays clear of the bottom fifth and right edge where the app buttons sit',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 9.6 },
  props: {
    publication: 'string?',
    headline: 'string?',
    byline: 'string?',
    intro: 'text?',
    highlight: 'text?',
    after: 'text?',
    chartLabel: 'string?',
    more: 'text?',
    bubbles: 'string[]?',
  },
};

const X0 = 64;
const SAFE_W = 930 - X0;

function rgb(c) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
const lum = (c) => {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};
const clamp = (v) => Math.max(0, Math.min(1, v));
const out3 = (t) => 1 - Math.pow(1 - clamp(t), 3);
const in2 = (t) => Math.pow(clamp(t), 2.2);
const inOut = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const back = (t) => {
  t = clamp(t);
  return 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
};

// Caption bubbles: [start, end] in ms
const BUB = [
  [250, 3000],
  [3200, 6100],
  [6300, 9100],
];

export default function ShortGreenScreenArticle({
  tw,
  fit,
  config,
  frame,
  publication = 'The Ledger',
  headline = 'Three-person startup passes $1M in revenue without a single salesperson',
  byline = 'By Dana Whitfield · 6 min read',
  intro = 'Fernhill, a scheduling tool for clinics, crossed a million dollars in annual revenue last month. It has three employees, no sales team and has never run a paid ad.',
  highlight = 'Every new customer comes from a link inside a booking confirmation that another clinic sent.',
  after = 'The founders say the product is the marketing: each appointment reminder carries a small Booked with Fernhill line at the bottom.',
  chartLabel = 'Monthly revenue, 2024–2025',
  more = 'Revenue has grown every month since the line was added. The team now plans to let clinics remove it, for a fee, which the founders admit might be the riskiest decision they have made.',
  bubbles = ['ok wait. read this headline again', 'their only growth channel is THIS one line', 'your product can market itself too. here’s how'],
}) {
  const c = config.colors;
  const hl = Math.abs(lum(c.primary) - lum(c.card)) > 0.25 ? c.primary : c['card-foreground'];
  const ms = (frame / 30) * 1000;

  // Camera over the article: scroll, punch in on the highlight, scroll to the chart, back to the top
  const scrollA = inOut((ms - 2600) / 1300) * 420;
  const scrollB = inOut((ms - 6400) / 1100) * 420;
  const home = inOut((ms - 8900) / 700);
  const scroll = (scrollA + scrollB) * (1 - home);
  const zoom = 1 + 0.16 * out3((ms - 4400) / 400) * (1 - inOut((ms - 6200) / 500));
  const mark = out3((ms - 4100) / 700);
  const bars = [0.22, 0.27, 0.3, 0.36, 0.41, 0.47, 0.55, 0.63, 0.7, 0.8, 0.9, 1];
  const grow = (k) => out3((ms - 6900 - k * 60) / 500) * (1 - home);

  const PW = 1000;
  const px = (1080 - PW) / 2;
  const bodyStyle = { fontSize: 36, lineHeight: 1.5, color: c['card-foreground'] };
  const hlWords = highlight.split(' ');

  const article = (
    <div style={{ ...tw('flex flex-col absolute bg-card rounded-[28px]'), left: px, top: 120, width: PW, minHeight: 2900, padding: '56px 56px 80px', boxShadow: '0 30px 60px rgba(0,0,0,0.25)' }}>
      <div style={tw('flex items-center justify-between pb-6 border-b border-border')}>
        <span style={tw('text-4xl font-bold tracking-tight text-card-foreground')}>{publication}</span>
        <span style={tw('text-2xl text-muted-foreground')}>Business · Startups</span>
      </div>
      <div style={tw('flex mt-10')}>
        <span style={fit(headline, { width: PW - 112, lines: 4, max: 76, min: 40, className: 'font-bold tracking-tight leading-[1.08] text-card-foreground' })}>{headline}</span>
      </div>
      <div style={tw('flex items-center gap-4 mt-8')}>
        <div style={tw('flex w-12 h-12 rounded-full bg-muted')} />
        <span style={tw('text-2xl text-muted-foreground')}>{byline}</span>
      </div>
      <span style={{ ...bodyStyle, marginTop: 40 }}>{intro}</span>
      {/* The key sentence: a highlighter sweeps across it word by word, so it follows the line breaks */}
      <div style={{ display: 'flex', flexWrap: 'wrap', marginTop: 28, columnGap: 10 }}>
        {hlWords.map((w, i) => {
          const f = clamp(mark * hlWords.length - i);
          return (
            <span key={i} style={{ ...bodyStyle, fontWeight: 700, display: 'flex', position: 'relative' }}>
              <div style={{ position: 'absolute', display: 'flex', left: -4, top: 6, bottom: 4, width: f <= 0 ? 0 : `calc(${f * 100}% + ${i < hlWords.length - 1 ? 18 : 8}px)`, backgroundColor: hl, opacity: 0.32, borderRadius: 6 }} />
              {w}
            </span>
          );
        })}
      </div>
      <span style={{ ...bodyStyle, marginTop: 28 }}>{after}</span>
      <div style={tw('flex flex-col mt-12 p-10 rounded-3xl bg-muted')}>
        <span style={tw('text-2xl font-bold text-card-foreground')}>{chartLabel}</span>
        <div style={tw('flex items-end gap-4 mt-8 h-[300px]')}>
          {bars.map((b, k) => (
            <div key={k} style={{ ...tw('flex flex-1 rounded-t-lg'), height: 300 * b * (0.25 + 0.75 * grow(k)), backgroundColor: k === bars.length - 1 ? hl : c['muted-foreground'], opacity: k === bars.length - 1 ? 1 : 0.45 }} />
          ))}
        </div>
      </div>
      <span style={{ ...bodyStyle, marginTop: 40 }}>{more}</span>
    </div>
  );

  // Creator cut-out silhouette in the bottom-left corner
  const sil = 1;
  const talk = Math.sin(ms / 70) * (BUB.some(([a, b]) => ms > a && ms < b - 300) ? 4 : 0);

  const bi = BUB.findIndex(([a, b]) => ms >= a && ms < b);
  let bubble = null;
  if (bi >= 0 && bubbles[bi]) {
    const [a, b] = BUB[bi];
    const text = bubbles[bi];
    const words = text.split(' ');
    const st = fit(text, { width: 600, lines: 3, max: 64, min: 34, className: 'font-bold tracking-tight leading-[1.12]' });
    const inn = back((ms - a) / 300);
    const leave = in2((ms - (b - 200)) / 200);
    bubble = (
      <div style={{ ...tw('flex flex-col absolute'), left: X0 + 140, top: 1060, opacity: 1 - leave, transform: `scale(${(0.6 + 0.4 * inn) * (1 - 0.15 * leave)})`, transformOrigin: '0% 100%' }}>
        <div style={{ ...tw('flex flex-wrap px-9 py-7 rounded-[40px] bg-foreground'), width: 680, columnGap: st.fontSize * 0.26, boxShadow: '0 20px 40px rgba(0,0,0,0.35)' }}>
          {words.map((w, i) => {
            const t = (ms - a - 40 - i * 110) / 160;
            return (
              <span key={i} style={{ ...st, display: 'flex', color: c.background, opacity: t < 0 ? 0 : 1, transform: `translateY(${t < 0 ? 12 : (1 - out3(t)) * 12}px)` }}>
                {w}
              </span>
            );
          })}
        </div>
        <svg width="80" height="50" viewBox="0 0 80 50" style={{ marginLeft: 40, marginTop: -2 }}>
          <path d="M0 0 H70 L10 50 Z" fill={c.foreground} />
        </svg>
      </div>
    );
  }

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute inset-0'), transform: `translateY(${-scroll}px) scale(${zoom})`, transformOrigin: `540px ${900 + scroll}px` }}>{article}</div>
      {/* Head and shoulders, cut out like a green-screen key */}
      <div style={{ ...tw('flex absolute'), left: -40, top: 1380, transform: `translateY(${(1 - sil) * 400 + talk}px)` }}>
        <svg width="420" height="560" viewBox="0 0 420 560" style={{ filter: 'drop-shadow(0 20px 40px rgba(0,0,0,0.45))' }}>
          <path d="M20 560 C20 420 90 350 210 350 C330 350 400 420 400 560 Z" fill={c['muted-foreground']} />
          <circle cx="210" cy="215" r="125" fill={c['muted-foreground']} />
        </svg>
      </div>
      {bubble}
    </div>
  );
}
