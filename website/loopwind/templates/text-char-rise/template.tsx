export const meta = {
  name: 'text-char-rise',
  description: 'Letters rise into place with a quick, confident ease',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 3.6 },
  props: { text: 'string?' },
};

// Centered text animated in and out with the built-in split() helper
export default function Template({ tw, split, text = 'Motion matters' }) {
  return (
    <div style={{ ...tw('flex w-full h-full items-center justify-center px-20'), backgroundColor: '#f5f5f4' }}>
      <div style={{ ...tw('flex font-bold tracking-tight leading-none'), fontSize: 120, color: '#0a0a0a' }}>
        {split(text, { by: 'chars', preset: 'rise', stagger: 35, duration: 700, ease: 'out-expo', exit: { at: 2600, stagger: 25, duration: 450 }, align: 'center' })}
      </div>
    </div>
  );
}
