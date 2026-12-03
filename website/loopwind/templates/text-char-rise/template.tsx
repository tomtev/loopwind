export const meta = {
  name: 'text-char-rise',
  description: 'Letters rise into place with a quick, confident ease',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 3.6 },
  props: { text: 'string?' },
};

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

// Centered text animated in and out with the built-in split() helper
export default function Template({ tw, split, config, text = 'Motion matters' }) {
  // Light canvas in any brand: the lighter of background/foreground from loopwind.json
  const c = config?.colors || {};
  const [canvas, ink] = brightness(c.background) >= brightness(c.foreground) ? ['background', 'foreground'] : ['foreground', 'background'];
  return (
    <div style={tw(`flex w-full h-full items-center justify-center px-20 bg-${canvas}`)}>
      <div style={{ ...tw('flex font-bold tracking-tight leading-none'), fontSize: 120, color: c[ink] }}>
        {split(text, { by: 'chars', preset: 'rise', stagger: 35, duration: 700, ease: 'out-expo', exit: { at: 2600, stagger: 25, duration: 450 }, align: 'center' })}
      </div>
    </div>
  );
}
