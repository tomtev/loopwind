export const meta = {
  name: 'demo-count',
  description: 'Demo of the count() helper: odometer counters with smooth width',
  type: 'video',
  size: { width: 1200, height: 500 },
  video: { fps: 30, duration: 4.5 },
  props: {},
};

// count(): odometer digits, motion blur, and smooth width when the number grows (90 → 1,000)
export default function DemoCount({ tw, count }) {
  const Stat = ({ label, children }) => (
    <div style={tw('flex flex-col items-center flex-1')}>
      <div style={{ ...tw('flex font-bold tracking-tight'), fontSize: 92, color: '#fafafa' }}>{children}</div>
      <span style={{ fontSize: 22, color: '#8a8a8a', marginTop: 12 }}>{label}</span>
    </div>
  );
  return (
    <div style={{ ...tw('flex w-full h-full items-center px-12'), backgroundColor: '#0a0a0a' }}>
      <Stat label="from 90 to 1,000">{count(1000, { from: 90, start: 300, duration: 3000, ease: 'in-out-cubic' })}</Stat>
      <div style={{ display: 'flex', width: 1, height: 160, backgroundColor: '#262626' }} />
      <Stat label="active users">{count(12400, { start: 300, duration: 2200, suffix: '+' })}</Stat>
      <div style={{ display: 'flex', width: 1, height: 160, backgroundColor: '#262626' }} />
      <Stat label="average rating">{count(4.9, { start: 600, duration: 2000, decimals: 1, suffix: '/5' })}</Stat>
    </div>
  );
}
