export const meta = {
  name: 'text-lines',
  description: 'Each line rises in after the one before',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 3.6 },
  props: { text: 'string?' },
};

// Centered text animated in and out with the built-in split() helper
export default function Template({ tw, split, text = 'Design.\nRender.\nShip.' }) {
  return (
    <div style={{ ...tw('flex w-full h-full items-center justify-center px-20'), backgroundColor: '#f5f5f4' }}>
      <div style={{ ...tw('flex font-bold tracking-tight leading-none'), fontSize: 96, color: '#0a0a0a' }}>
        {split(text, { by: 'lines', preset: 'rise', stagger: 220, duration: 800, ease: 'out-expo', align: 'center', exit: { at: 2600, stagger: 60, duration: 450 } })}
      </div>
    </div>
  );
}
