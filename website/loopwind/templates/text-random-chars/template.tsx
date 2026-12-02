export const meta = {
  name: 'text-random-chars',
  description: 'Letters blur in in a random order',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 3.6 },
  props: { text: 'string?' },
};

// Centered text animated in and out with the built-in split() helper
export default function Template({ tw, split, text = 'Signal from noise' }) {
  return (
    <div style={{ ...tw('flex w-full h-full items-center justify-center px-20'), backgroundColor: '#0a0a0a' }}>
      <div style={{ ...tw('flex font-bold tracking-tight leading-none'), fontSize: 88, color: '#fafafa' }}>
        {split(text, { by: 'chars', preset: 'blur', order: 'random', stagger: 25, duration: 600, exit: { at: 2600, stagger: 25, duration: 450 }, align: 'center' })}
      </div>
    </div>
  );
}
