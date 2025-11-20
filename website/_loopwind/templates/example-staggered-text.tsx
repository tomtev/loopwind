export const meta = {
  name: 'staggered-text',
  description: 'Staggered text animation with spring easing',
  type: 'video' as const,
  size: { width: 600, height: 400 },
  video: { fps: 60, duration: 3 },
};

export default function StaggeredText({ tw }: { tw: any }) {
  const text = 'loopwind';
  const letters = text.split('');
  const staggerDelay = 80; // ms between each letter

  return (
    <div style={tw('flex items-center justify-center w-full h-full bg-gradient-to-br from-violet-900 via-purple-900 to-fuchsia-900')}>
      <div style={tw('flex items-center justify-center gap-1')}>
        {letters.map((letter, i) => (
          <span
            key={i}
            style={tw(`text-8xl font-black bg-clip-text text-transparent bg-gradient-to-br from-cyan-400 via-blue-400 to-purple-400 opacity-0 enter-ease-spring enter-fade-in/${i * staggerDelay}/600 enter--translate-y-12/${i * staggerDelay}/600`)}
          >
            {letter}
          </span>
        ))}
      </div>
    </div>
  );
}
