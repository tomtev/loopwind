export const meta = {
  name: 'text-rotate-in',
  description: 'Words swing up into place with a slight rotation',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 3.6 },
  props: { text: 'string?' },
};

// Centered text animated in and out with the built-in split() helper
export default function Template({ tw, split, text = 'Turn ideas into motion' }) {
  return (
    <div style={{ ...tw('flex w-full h-full items-center justify-center px-20'), backgroundColor: '#0a0a0a' }}>
      <div style={{ ...tw('flex font-bold tracking-tight leading-none'), fontSize: 88, color: '#fafafa' }}>
        {split(text, { by: 'words', preset: 'rotate', stagger: 100, duration: 700, exit: { at: 2600, stagger: 25, duration: 450 }, align: 'center' })}
      </div>
    </div>
  );
}
