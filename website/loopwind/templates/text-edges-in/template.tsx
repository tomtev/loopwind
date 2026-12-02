export const meta = {
  name: 'text-edges-in',
  description: 'Letters come in from both ends towards the middle',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 3.6 },
  props: { text: 'string?' },
};

// Centered text animated in and out with the built-in split() helper
export default function Template({ tw, split, text = 'Converge' }) {
  return (
    <div style={{ ...tw('flex w-full h-full items-center justify-center px-20'), backgroundColor: '#0a0a0a' }}>
      <div style={{ ...tw('flex font-bold tracking-tight leading-none'), fontSize: 120, color: '#fafafa' }}>
        {split(text, { by: 'chars', preset: 'fade-up', order: 'edges', stagger: 60, duration: 700, exit: { at: 2600, stagger: 25, duration: 450 }, align: 'center' })}
      </div>
    </div>
  );
}
