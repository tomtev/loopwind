export const meta = {
  name: 'text-scale-pop',
  description: 'Words pop in from small with a springy overshoot',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 3.6 },
  props: { text: 'string?' },
};

// Centered text animated in and out with the built-in split() helper
export default function Template({ tw, split, text = 'Big news is coming' }) {
  return (
    <div style={{ ...tw('flex w-full h-full items-center justify-center px-20'), backgroundColor: '#0a0a0a' }}>
      <div style={{ ...tw('flex font-bold tracking-tight leading-none'), fontSize: 88, color: '#fafafa' }}>
        {split(text, { by: 'words', preset: 'scale', stagger: 110, duration: 650, ease: 'out-expo', exit: { at: 2600, stagger: 25, duration: 450 }, align: 'center' })}
      </div>
    </div>
  );
}
