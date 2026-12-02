export const meta = {
  name: 'demo-split',
  description: 'Demo of the split() helper: staggered text presets',
  type: 'video',
  size: { width: 1200, height: 500 },
  video: { fps: 30, duration: 4 },
  props: {},
};

// split(): the same helper with three presets, each animating in and back out
export default function DemoSplit({ tw, split }) {
  const Row = ({ label, children }) => (
    <div style={tw('flex items-center w-full')}>
      <span style={{ width: 300, fontSize: 18, color: '#8a8a8a', fontFamily: 'monospace' }}>{label}</span>
      <div style={{ display: 'flex', fontSize: 64, fontWeight: 700, color: '#fafafa', letterSpacing: -1.5 }}>{children}</div>
    </div>
  );
  return (
    <div style={{ ...tw('flex flex-col w-full h-full justify-center px-20 gap-8'), backgroundColor: '#0a0a0a' }}>
      <Row label="by chars · rise">{split('Motion matters', { by: 'chars', preset: 'rise', stagger: 35, ease: 'out-expo', start: 200, exit: { at: 3000, stagger: 20 } })}</Row>
      <Row label="by words · blur">{split('Clarity from focus', { preset: 'blur', stagger: 120, duration: 800, start: 500, exit: { at: 3100 } })}</Row>
      <Row label="by chars · drop">{split('Hello, world', { by: 'chars', preset: 'drop', stagger: 45, start: 800, exit: { at: 3200, stagger: 20 } })}</Row>
    </div>
  );
}
