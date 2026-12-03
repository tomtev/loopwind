export const meta = {
  name: 'demo-pointer',
  description: 'Demo of the pointer() helper: a cursor toggling settings switches',
  type: 'video',
  size: { width: 1200, height: 500 },
  video: { fps: 30, duration: 5 },
  props: {},
};

// pointer(): glides between stops and clicks with a ripple. The UI reacts to the click times.
const ROWS = [
  { label: 'Email notifications', y: 199, click: 1100 },
  { label: 'Weekly digest', y: 279, click: 2100 },
  { label: 'Product updates', y: 359, click: 3100 },
];
// Toggle centre: card left 380 + padding 28 + content 404 − half a toggle
const TOGGLE_X = 789;

export default function DemoPointer({ tw, pointer, frame }) {
  const ms = (frame / 30) * 1000;
  const stops = [
    { x: 980, y: 430 },
    ...ROWS.map((r) => ({ x: TOGGLE_X, y: r.y, at: r.click, click: true })),
    { x: 980, y: 430, at: 4500 },
  ];
  return (
    <div style={{ ...tw('flex w-full h-full relative items-center justify-center'), backgroundColor: '#f5f5f4' }}>
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 380, top: 110, width: 460, padding: '20px 28px', borderRadius: 18, backgroundColor: '#ffffff', border: '1px solid #e7e5e4', boxShadow: '0 12px 32px rgba(0,0,0,0.06)' }}>
        <span style={{ fontSize: 15, fontWeight: 700, color: '#0a0a0a', marginBottom: 10 }}>Notifications</span>
        {ROWS.map((r, i) => {
          const on = ms >= r.click + 80;
          const t = Math.min(1, Math.max(0, (ms - r.click - 80) / 180));
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', height: 80, borderTop: i ? '1px solid #f0efed' : 'none' }}>
              <span style={{ flex: 1, fontSize: 18, color: '#1c1917' }}>{r.label}</span>
              <div style={{ display: 'flex', width: 46, height: 26, borderRadius: 13, padding: 3, backgroundColor: on ? '#16a34a' : '#d6d3d1' }}>
                <div style={{ display: 'flex', width: 20, height: 20, borderRadius: 10, backgroundColor: '#ffffff', marginLeft: on ? 20 * t : 0 }} />
              </div>
            </div>
          );
        })}
      </div>
      {pointer(stops, { type: 'hand', rippleColor: '#16a34a' })}
    </div>
  );
}
