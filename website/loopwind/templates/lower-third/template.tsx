export const meta = {
  name: 'lower-third',
  description: 'Speaker intros over placeholder footage, with a name plate that glides across the frame to the next speaker and a running timecode',
  type: 'video',
  size: { width: 1200, height: 630 },
  // 3600 + 3600 - 700 (transition overlap) = 6500ms
  video: { fps: 30, duration: 6.5 },
  props: {
    show: 'string?',
    speakers: { type: 'list', label: 'Speakers', optional: true, min: 1, max: 6, item: { name: 'string', role: 'string', from: { type: 'color' }, to: { type: 'color' }, accent: { type: 'color' } } },
  },
};

const defaultSpeakers = [
  { name: 'Maya Lindqvist', role: 'Head of Design, Fernway', from: '#1e3a5f', to: '#0f172a', accent: '#38bdf8' },
  { name: 'Jonah Okafor', role: 'Founder & CEO, Brightloop', from: '#3b1d4a', to: '#120d1f', accent: '#f472b6' },
];

const SCENE_MS = 3600;
const TRANSITION_MS = 700;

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
          backgroundImage: `radial-gradient(circle, ${speaker.accent}55, transparent 70%)`,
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

function Timecode({ tw, ms }) {
  const s = Math.floor(ms / 1000);
  const f = Math.floor(((ms % 1000) / 1000) * 30);
  return (
    <div style={tw('flex items-center gap-3 px-4 py-2 rounded-lg bg-black/40')}>
      <div style={tw('flex w-3 h-3 rounded-full bg-red-500 loop-fade/1000')} />
      <span style={tw('text-xl font-mono text-white')}>
        00:{pad(s)}:{pad(f)}
      </span>
    </div>
  );
}

function Speaker({ tw, speaker, offsetMs, frame, progress, flip, show }) {
  const ms = offsetMs + (frame / 30) * 1000;
  return (
    // The scene fades itself out (exit-*), so its name can leave before the plate moves
    <div style={tw(`flex w-full h-full ease-in-out exit-fade-out/${SCENE_MS - TRANSITION_MS}/${TRANSITION_MS}`)}>
      <Footage tw={tw} speaker={speaker} flip={flip} progress={progress} />
      <div style={tw('flex absolute top-10 left-12 right-12 items-center justify-between')}>
        <span style={tw('text-xl font-medium text-white/70')}>{show}</span>
        <Timecode tw={tw} ms={ms} />
      </div>

      {/* Lower third. Only the plate morphs (it has no animated children), so it glides
          across and resizes from one speaker to the next while the text animates in on top. */}
      <div style={{ ...tw('flex absolute bottom-14'), ...(flip ? { right: 48 } : { left: 48 }) }}>
        <div style={tw('flex absolute inset-0 morph-[plate]')}>
          <div style={{ ...tw('flex w-2 h-full'), backgroundColor: speaker.accent }} />
          <div style={tw('flex flex-1 h-full bg-black/70')} />
        </div>
        <div style={tw(`flex flex-col pl-9 pr-8 py-5 ease-in exit-fade-out/${SCENE_MS - TRANSITION_MS - 350}/300`)}>
          <span style={tw('text-5xl font-bold text-white tracking-tight ease-out enter-fade-in-left/650/500')}>
            {speaker.name}
          </span>
          <span style={tw('text-2xl text-white/70 mt-2 ease-out enter-fade-in-left/800/500')}>
            {speaker.role}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function LowerThird({ scenes, show = 'The Build Podcast', speakers = defaultSpeakers }) {
  return scenes(
    speakers.map((speaker, i) => ({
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
        />
      ),
    })),
    { background: 'bg-background', loop: true, transition: 'fade', transitionDuration: TRANSITION_MS }
  );
}
