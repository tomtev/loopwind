export const meta = {
  name: 'cover-x-ambient-dots',
  description: 'An animated X profile header: a field of dots swells and fades in slow diagonal waves, with the crest of each wave catching the brand colour, behind the brand name and tagline on the right. The lower-left corner stays calm for the profile photo, and the waves complete whole cycles, so it loops seamlessly.',
  type: 'video',
  size: { width: 1500, height: 500 },
  video: { fps: 30, duration: 8 },
  props: {
    brand: 'string?',
    tagline: 'string?',
    url: 'string?',
  },
};

function rgb(c) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
function mix(a, b, t) {
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
const brightness = (c) => {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

export default function CoverXAmbientDots({
  tw,
  fit,
  progress,
  config,
  brand = 'Driftwood',
  tagline = 'Calm analytics for teams that ship every day',
  url = 'driftwood.dev',
}) {
  const c = config.colors;
  const W = 1500;
  const H = 500;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? c.primary : c.foreground;
  const TAU = Math.PI * 2;
  const p = progress;
  const STEP = 28;
  const cols = Math.ceil(W / STEP) + 1;
  const rows = Math.ceil(H / STEP) + 1;
  const dots = [];
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols; k++) {
      const x = k * STEP + (r % 2 ? STEP / 2 : 0) - 6;
      const y = r * STEP + 6;
      const a = Math.sin(TAU * (x / 760 + y / 1100 - p * 2));
      const b = Math.sin(TAU * (x / 1300 - y / 620 + p));
      let v = (a * 0.65 + b * 0.35 + 1) / 2; // 0..1
      // Keep the profile-photo corner (bottom left) and the text area quieter
      const corner = Math.max(0, 1 - Math.hypot((x - 150) / 420, (y - 470) / 260));
      const text = Math.max(0, 1 - Math.hypot((x - 1090) / 640, (y - 230) / 270));
      v *= 1 - 0.85 * corner;
      v *= 1 - 0.8 * text;
      const rad = 1.4 + v * v * 6.2;
      const crest = Math.max(0, Math.min(1, (v - 0.74) / 0.16));
      dots.push({ x, y, rad, color: mix(mix(c.background, c.foreground, 0.1 + 0.32 * v), hl, crest) });
    }
  }

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', left: 0, top: 0 }}>
        {dots.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={d.rad} fill={d.color} />
        ))}
      </svg>
      <div style={{ ...tw('flex flex-col absolute items-end'), right: 90, top: 0, height: H, width: 720, justifyContent: 'center' }}>
        <div style={tw('flex items-center gap-4')}>
          <svg width="44" height="44" viewBox="0 0 44 44">
            <rect width="44" height="44" rx="12" fill={c.foreground} />
            <circle cx="15" cy="22" r="4" fill={c.background} />
            <circle cx="29" cy="22" r="4" fill={hl} />
          </svg>
          <span style={fit(brand, { width: 520, max: 44, min: 24, className: 'font-bold tracking-tight text-foreground' })}>{brand}</span>
        </div>
        <div style={{ ...tw('flex justify-end mt-6'), width: 720 }}>
          <span style={fit(tagline, { width: 720, height: 150, lines: 2, max: 64, min: 30, className: 'font-bold tracking-tight text-foreground text-right text-balance', lineHeight: 1.05 })}>{tagline}</span>
        </div>
        <span style={{ ...fit(url, { width: 500, max: 24, min: 16, className: 'text-muted-foreground text-right' }), marginTop: 22 }}>{url}</span>
      </div>
    </div>
  );
}
