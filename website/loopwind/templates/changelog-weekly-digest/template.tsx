export const meta = {
  name: 'changelog-weekly-digest',
  description: 'A weekly changelog digest that pages through its entries: a table of contents on the left marks the current entry while the page on the right turns to it, with its label, title, summary and a small product sketch. The last page turns back to the first, so it loops.',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 9 },
  props: {
    product: 'string?',
    week: 'string?',
    entries: {
      type: 'list',
      label: 'Entries',
      optional: true,
      min: 2,
      max: 5,
      item: { label: 'string', title: 'string', text: { type: 'text', optional: true } },
    },
  },
};

const clamp = (v) => Math.max(0, Math.min(1, v));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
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

const defaultEntries = [
  { label: 'New', title: 'Shared inbox views', text: 'Save a filter once and share it with the whole team. Views update for everyone.' },
  { label: 'Improved', title: 'Search is 3× faster', text: 'Results now stream in as you type, even across 100k conversations.' },
  { label: 'New', title: 'Snooze until reply', text: 'Hide a thread until the customer answers, then it jumps back to the top.' },
  { label: 'Fixed', title: 'Attachments on Safari', text: 'Large PDFs upload in one go again instead of stalling at 99%.' },
];

// A small product sketch per page, varied by index
function Sketch({ i, c, hl, t }) {
  const line = mix(c.card, c.foreground, 0.12);
  const soft = mix(c.card, c.foreground, 0.06);
  const k = i % 4;
  if (k === 0) {
    // list with a saved view tab
    return (
      <div style={{ display: 'flex', flexDirection: 'column', width: '100%', gap: 10 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          {['All', 'Mine', 'VIP'].map((x, j) => (
            <div key={j} style={{ display: 'flex', padding: '6px 14px', borderRadius: 8, backgroundColor: j === 2 ? hl : soft }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: j === 2 ? c['primary-foreground'] : c['muted-foreground'] }}>{x}</span>
            </div>
          ))}
        </div>
        {[0, 1, 2].map((r) => (
          <div key={r} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 10, backgroundColor: soft, opacity: clamp(t * 3 - r * 0.5) }}>
            <div style={{ display: 'flex', width: 26, height: 26, borderRadius: 13, backgroundColor: line }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', width: 150 - r * 30, height: 8, borderRadius: 4, backgroundColor: line }} />
              <div style={{ display: 'flex', width: 220 - r * 20, height: 6, borderRadius: 3, backgroundColor: soft === line ? line : mix(c.card, c.foreground, 0.09) }} />
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (k === 1) {
    // search field with timing bars
    const w = easeOut(t * 1.6);
    return (
      <div style={{ display: 'flex', flexDirection: 'column', width: '100%', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', borderRadius: 10, backgroundColor: soft }}>
          <svg width="18" height="18" viewBox="0 0 24 24"><circle cx="10" cy="10" r="6" stroke={c['muted-foreground']} strokeWidth="2.4" fill="none" /><path d="M15 15 L20 20" stroke={c['muted-foreground']} strokeWidth="2.4" strokeLinecap="round" /></svg>
          <div style={{ display: 'flex', width: 120, height: 8, borderRadius: 4, backgroundColor: line }} />
        </div>
        {[1, 0.33].map((v, j) => (
          <div key={j} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 13, color: c['muted-foreground'], width: 54 }}>{j === 0 ? 'Before' : 'Now'}</span>
            <div style={{ display: 'flex', flex: 1, height: 12, borderRadius: 6, backgroundColor: soft }}>
              <div style={{ display: 'flex', width: `${v * w * 100}%`, height: 12, borderRadius: 6, backgroundColor: j === 1 ? hl : line }} />
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (k === 2) {
    // thread that drops back to top
    return (
      <div style={{ display: 'flex', flexDirection: 'column', width: '100%', gap: 10 }}>
        {[0, 1, 2].map((r) => {
          const hot = r === 0;
          return (
            <div key={r} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', borderRadius: 10, backgroundColor: soft, transform: hot ? `translateY(${(1 - easeOut(t * 2)) * 90}px)` : 'none' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ display: 'flex', width: 8, height: 8, borderRadius: 4, backgroundColor: hot ? hl : line }} />
                <div style={{ display: 'flex', width: 170 - r * 30, height: 8, borderRadius: 4, backgroundColor: line }} />
              </div>
              <span style={{ fontSize: 13, color: c['muted-foreground'] }}>{hot ? 'Replied' : `${r + 2}h`}</span>
            </div>
          );
        })}
      </div>
    );
  }
  // upload progress
  const p = easeOut(t * 1.5);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, width: '100%', padding: '14px', borderRadius: 12, backgroundColor: soft }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 40, height: 48, borderRadius: 6, backgroundColor: line }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: c['muted-foreground'] }}>PDF</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', width: 130, height: 8, borderRadius: 4, backgroundColor: line }} />
          <span style={{ fontSize: 13, fontWeight: 700, color: c.foreground }}>{`${Math.round(p * 100)}%`}</span>
        </div>
        <div style={{ display: 'flex', height: 8, borderRadius: 4, backgroundColor: line }}>
          <div style={{ display: 'flex', width: `${p * 100}%`, height: 8, borderRadius: 4, backgroundColor: hl }} />
        </div>
      </div>
    </div>
  );
}

export default function ChangelogWeeklyDigest({ tw, fit, frame, config, product = 'Relay', week = 'Week 48', entries = defaultEntries }) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c.foreground;
  const list = entries.slice(0, 5);
  const n = list.length;
  const total = 270;
  const P = total / n;
  const T = 18; // turn length in frames
  const f = frame % total;
  const cur = Math.floor(f / P);
  const into = f - cur * P;
  // turn happens over the last T frames of each window
  const turn = inOut((into - (P - T)) / T);
  const next = (cur + 1) % n;
  const rule = mix(c.background, c.foreground, 0.12);

  // Marker position in the table of contents
  const ROW = 56;
  const markY = (cur + (next === 0 ? -cur : 1) * turn) * ROW;

  const Page = ({ e, i, o, y }) => {
    const local = i === cur ? into / P : 0;
    return (
      <div style={{ ...tw('flex flex-col absolute inset-0 p-10'), opacity: o, transform: `translateY(${y}px)` }}>
        <div style={tw('flex items-center justify-between')}>
          <span style={{ fontSize: 18, fontWeight: 700, color: hl }}>{e.label}</span>
          <span style={{ fontSize: 16, color: c['muted-foreground'] }}>{`${i + 1} / ${n}`}</span>
        </div>
        <div style={{ ...tw('flex mt-4'), width: 520, height: 120 }}>
          <span style={fit(e.title, { width: 520, height: 120, lines: 2, max: 54, min: 24, className: 'font-bold tracking-tight text-card-foreground', lineHeight: 1.1 })}>{e.title}</span>
        </div>
        <div style={{ ...tw('flex mt-2'), width: 520, height: 84 }}>
          <span style={fit(e.text || '', { width: 520, height: 84, lines: 3, max: 20, min: 13, className: 'text-muted-foreground', lineHeight: 1.4 })}>{e.text || ''}</span>
        </div>
        <div style={tw('flex flex-1 items-end')}>
          <Sketch i={i} c={c} hl={hl} t={local} />
        </div>
      </div>
    );
  };

  return (
    <div style={tw('flex w-full h-full bg-background px-14 py-12')}>
      {/* Table of contents */}
      <div style={tw('flex flex-col w-[440px] pr-10')}>
        <div style={tw('flex items-center gap-3')}>
          <div style={{ display: 'flex', width: 26, height: 26, borderRadius: 7, backgroundColor: c.foreground, alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ display: 'flex', width: 10, height: 10, borderRadius: 5, backgroundColor: c.background }} />
          </div>
          <span style={fit(product, { width: 300, max: 22, min: 14, className: 'font-bold text-foreground' })}>{product}</span>
        </div>
        <div style={{ ...tw('flex mt-10'), width: 380 }}>
          <span style={fit(`${week} changelog`, { width: 380, lines: 2, max: 46, min: 26, className: 'font-bold tracking-tight text-foreground', lineHeight: 1.05 })}>{`${week} changelog`}</span>
        </div>
        <div style={{ ...tw('flex flex-col relative mt-8'), height: ROW * n }}>
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: 2, height: ROW * n, backgroundColor: rule }} />
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: markY + 10, width: 2, height: ROW - 20, backgroundColor: hl }} />
          {list.map((e, i) => {
            const on = i === cur ? 1 - turn : i === next ? turn : 0;
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', height: ROW, paddingLeft: 20, gap: 12 }}>
                <span style={{ fontSize: 14, color: c['muted-foreground'], width: 22 }}>{String(i + 1).padStart(2, '0')}</span>
                <span style={{ ...fit(e.title, { width: 300, max: 19, min: 12, className: 'font-bold' }), color: mix(c['muted-foreground'], c.foreground, on) }}>{e.title}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* The page */}
      <div style={{ ...tw('flex flex-1 relative rounded-3xl bg-card border border-border overflow-hidden'), boxShadow: '0 30px 60px rgba(0,0,0,0.25)' }}>
        <Page e={list[cur]} i={cur} o={1 - clamp(turn * 1.8)} y={-turn * 40} />
        {turn > 0 && <Page e={list[next]} i={next} o={clamp(turn * 1.8 - 0.8)} y={(1 - turn) * 60} />}
      </div>
    </div>
  );
}
