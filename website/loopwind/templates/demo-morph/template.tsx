export const meta = {
  name: 'demo-morph',
  description: 'Feature showcase: morph-[name] flies an element from one scene to the next',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 120, duration: 4.5 },
  props: {},
};

// ── Showcase frame (same in every demo-* template) ──────────────────────
// Feature name top-left, the one line of code that makes it at the bottom, the feature in between.
// Nothing in the frame moves, so every video loops cleanly.
const tokenColor = (t: string) =>
  /^['"`]/.test(t) ? '#a5d6ff' : /^\d/.test(t) ? '#f9a8d4' : /^[\w$]+\($/.test(t) ? '#fcd34d' : /^[{}()[\],:]$/.test(t) ? '#737373' : '#ededed';
function Code({ code }: { code: string }) {
  const tokens = code.match(/'[^']*'|"[^"]*"|\d[\d.]*|[\w$]+\(|[\w$-]+|\s+|./g) ?? [];
  return (
    <div style={{ display: 'flex', alignSelf: 'center', padding: '22px 36px', borderRadius: 18, backgroundColor: '#111111', border: '1px solid #262626', fontSize: 34, letterSpacing: -0.3 }}>
      {tokens.map((t, i) => (/^\s+$/.test(t) ? <span key={i} style={{ width: t.length * 9 }} /> : <span key={i} style={{ color: tokenColor(t) }}>{t}</span>))}
    </div>
  );
}
function Frame({ name, label, code, full, children }: { name: string; label: string; code: string; full?: boolean; children: any }) {
  // full: children (e.g. scenes()) fill the whole canvas, with the title and code drawn on top
  return (
    <div style={{ display: 'flex', flexDirection: 'column', position: 'relative', width: '100%', height: '100%', padding: '72px 96px 80px', backgroundColor: '#0a0a0a', color: '#ededed' }}>
      {full ? <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }}>{children}</div> : null}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 20 }}>
        <span style={{ fontSize: 44, fontWeight: 700, letterSpacing: -1 }}>{name}</span>
        <span style={{ fontSize: 30, color: 'rgba(255,255,255,0.5)' }}>{label}</span>
      </div>
      <div style={{ display: 'flex', flex: 1, position: 'relative', alignItems: 'center', justifyContent: 'center' }}>{full ? null : children}</div>
      <Code code={code} />
    </div>
  );
}
// ─────────────────────────────────────────────────────────────────────────────

// The avatar and the name carry the same morph-[…] class in both scenes, so they fly between them
const people = [
  { name: 'Ava Martin', role: 'Design', color: '#f472b6' },
  { name: 'Leo Park', role: 'Engineering', color: '#60a5fa' },
  { name: 'Mia Chen', role: 'Marketing', color: '#34d399' },
];
export default function DemoMorph({ scenes }) {
  return (
    <Frame full name="Morph" label="Elements fly between scenes" code="<div style={tw('morph-[avatar] …')} />  // same name in both scenes">
      {scenes([
        {
          duration: 2200,
          render: ({ tw }) => (
            <div style={tw('flex w-full h-full items-center justify-center')}>
              <div style={{ ...tw('flex flex-col gap-4'), width: 1100 }}>
                {people.map((p, i) => (
                  <div key={p.name} style={{ ...tw('flex items-center gap-8 px-10 py-7 rounded-3xl'), backgroundColor: i === 0 ? '#161616' : 'transparent' }}>
                    <div style={{ ...tw(`flex w-20 h-20 rounded-full ${i === 0 ? 'morph-[avatar]' : ''}`), backgroundColor: p.color }} />
                    <span style={{ ...tw(`text-5xl font-bold ${i === 0 ? 'morph-[name]' : ''}`), color: '#ededed' }}>{p.name}</span>
                    <span style={{ ...tw('text-4xl ml-auto'), color: '#737373' }}>{p.role}</span>
                  </div>
                ))}
              </div>
            </div>
          ),
        },
        {
          duration: 2800,
          morphDuration: 800,
          render: ({ tw }) => (
            <div style={tw('flex flex-col w-full h-full items-center justify-center')}>
              <div style={{ ...tw('flex w-60 h-60 rounded-full morph-[avatar]'), backgroundColor: people[0].color }} />
              <span style={{ ...tw('text-8xl font-bold mt-10 morph-[name]'), color: '#ededed' }}>{people[0].name}</span>
              <span style={{ ...tw('text-4xl mt-4 enter-fade-in-up/500/700'), color: '#737373' }}>Design lead · Oslo</span>
            </div>
          ),
        },
      ], { transition: 'fade', transitionDuration: 500, loop: true })}
    </Frame>
  );
}
