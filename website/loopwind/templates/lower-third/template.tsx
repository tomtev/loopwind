export const meta = {
  name: 'lower-third',
  description: 'Speaker intros over placeholder footage, with a name plate that glides across the frame to the next speaker and a running timecode',
  type: 'video',
  size: { width: 1200, height: 630 },
  // 3600 + 3600 - 700 (transition overlap) = 6500ms
  video: { fps: 30, duration: 6.5 },
  props: {
    show: 'string?',
    speakers: { type: 'list', label: 'Speakers', optional: true, min: 1, max: 6, item: { name: 'string', role: 'string', from: { type: 'color', optional: true }, to: { type: 'color', optional: true }, accent: { type: 'color', optional: true } } },
  },
};

// Speakers without colors take them from loopwind.json: footage tinted with primary / accent over a dark canvas
const defaultSpeakers = [
  { name: 'Maya Lindqvist', role: 'Head of Design, Fernway' },
  { name: 'Jonah Okafor', role: 'Founder & CEO, Brightloop' },
];

// Colour helpers for the loopwind.json tokens (hex)
function rgb(c) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
const alpha = (c, a) => `rgba(${rgb(c).join(', ')}, ${a})`;
function mix(a, b, t) {
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
const brightness = (c) => {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

// Footage reads as dark in any brand: the darker of background/foreground is the canvas, the other the text
function brandColors(c) {
  const [dark, light] = brightness(c.background) <= brightness(c.foreground) ? [c.background, c.foreground] : [c.foreground, c.background];
  return { dark, light, live: c.destructive || c.primary, tints: [c.primary, c.accent || c.primary] };
}

const SCENE_MS = 3600;
const TRANSITION_MS = 700;

function withBrand(s, i, brand) {
  const tint = brand.tints[i % brand.tints.length];
  return {
    from: s.from || mix(brand.dark, tint, 0.35),
    to: s.to || brand.dark,
    accent: s.accent || tint,
  };
}

function pad(n) {
  return String(n).padStart(2, '0');
}

/** A stand-in for camera footage: a soft gradient with a head-and-shoulders silhouette */
function Footage({ tw, speaker, flip, progress }) {
  return (
    <div
      style={{
        ...tw('flex absolute inset-0 overflow-hidden'),
        backgroundImage: `linear-gradient(135deg, ${speaker.from}, ${speaker.to})`,
      }}
    >
      <div
        style={{
          ...tw('flex absolute rounded-full opacity-40'),
          width: 520,
          height: 520,
          top: -120,
          left: flip ? -80 : 760,
          backgroundImage: `radial-gradient(circle, ${alpha(speaker.accent, 0.33)}, ${alpha(speaker.accent, 0)} 70%)`,
        }}
      />
      {/* Slow push-in, like a camera drifting */}
      <div
        style={{
          ...tw('flex absolute'),
          left: flip ? 220 : 560,
          bottom: 0,
          transform: `scale(${1 + progress * 0.06})`,
          transformOrigin: '50% 100%',
        }}
      >
        <svg width="420" height="460" viewBox="0 0 420 460">
          <circle cx="210" cy="150" r="96" fill="#ffffff" fillOpacity="0.07" />
          <path d="M20 460 C20 330 100 270 210 270 C320 270 400 330 400 460 Z" fill="#ffffff" fillOpacity="0.07" />
        </svg>
      </div>
    </div>
  );
}

function Timecode({ tw, ms, brand }) {
  const s = Math.floor(ms / 1000);
  const f = Math.floor(((ms % 1000) / 1000) * 30);
  return (
    <div style={tw('flex items-center gap-3 px-4 py-2 rounded-lg bg-black/40')}>
      <div style={{ ...tw('flex w-3 h-3 rounded-full loop-fade/1000'), backgroundColor: brand.live }} />
      <span style={{ ...tw('text-xl font-mono'), color: brand.light }}>
        00:{pad(s)}:{pad(f)}
      </span>
    </div>
  );
}

function Speaker({ tw, speaker, offsetMs, frame, progress, flip, show, brand }) {
  const ms = offsetMs + (frame / 30) * 1000;
  return (
    // The scene fades itself out (exit-*), so its name can leave before the plate moves
    <div style={tw(`flex w-full h-full ease-in-out exit-fade-out/${SCENE_MS - TRANSITION_MS}/${TRANSITION_MS}`)}>
      <Footage tw={tw} speaker={speaker} flip={flip} progress={progress} />
      <div style={tw('flex absolute top-10 left-12 right-12 items-center justify-between')}>
        <span style={{ ...tw('text-xl font-medium'), color: alpha(brand.light, 0.7) }}>{show}</span>
        <Timecode tw={tw} ms={ms} brand={brand} />
      </div>

      {/* Lower third. Only the plate morphs (it has no animated children), so it glides
          across and resizes from one speaker to the next while the text animates in on top. */}
      <div style={{ ...tw('flex absolute bottom-14'), ...(flip ? { right: 48 } : { left: 48 }) }}>
        <div style={tw('flex absolute inset-0 morph-[plate]')}>
          <div style={{ ...tw('flex w-2 h-full'), backgroundColor: speaker.accent }} />
          <div style={{ ...tw('flex flex-1 h-full'), backgroundColor: alpha(brand.dark, 0.75) }} />
        </div>
        <div style={tw(`flex flex-col pl-9 pr-8 py-5 ease-in exit-fade-out/${SCENE_MS - TRANSITION_MS - 350}/300`)}>
          <span style={{ ...tw('text-5xl font-bold tracking-tight ease-out enter-fade-in-left/650/500'), color: brand.light }}>
            {speaker.name}
          </span>
          <span style={{ ...tw('text-2xl mt-2 ease-out enter-fade-in-left/800/500'), color: alpha(brand.light, 0.7) }}>
            {speaker.role}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function LowerThird({ scenes, show = 'The Build Podcast', speakers = defaultSpeakers, config }) {
  const brand = brandColors(config?.colors || {});
  return scenes(
    speakers.map((s, i) => ({ ...s, ...withBrand(s, i, brand) })).map((speaker, i) => ({
      duration: SCENE_MS,
      render: ({ tw, frame, progress }) => (
        <Speaker
          tw={tw}
          speaker={speaker}
          offsetMs={i * (SCENE_MS - TRANSITION_MS)}
          frame={frame}
          progress={progress}
          flip={i % 2 === 1}
          show={show}
          brand={brand}
        />
      ),
    })),
    { background: 'bg-background', loop: true, transition: 'fade', transitionDuration: TRANSITION_MS }
  );
}
