export const meta = {
  name: 'spring-variants',
  description: 'Different spring configurations with varying bounce',
  type: 'video' as const,
  size: { width: 600, height: 400 },
  video: { fps: 60, duration: 3 },
};

export default function SpringVariants({ tw }: { tw: any }) {
  return (
    <div style={tw('flex items-center justify-center gap-6 w-full h-full bg-gradient-to-br from-indigo-900 to-purple-900 px-6')}>
      <div style={tw('flex flex-col items-center gap-3')}>
        <div style={tw('w-24 h-24 rounded-full bg-gradient-to-br from-blue-400 to-cyan-500 shadow-2xl opacity-0 enter-ease-spring/1/100/10 enter-fade-in/0/1500 enter--translate-y-32/0/1500')} />
        <div style={tw('text-white text-xs font-bold opacity-0 enter-fade-in/0/800')}>Gentle</div>
        <div style={tw('text-white/50 text-[10px] opacity-0 enter-fade-in/0/800')}>1/100/10</div>
      </div>
      <div style={tw('flex flex-col items-center gap-3')}>
        <div style={tw('w-24 h-24 rounded-full bg-gradient-to-br from-pink-400 to-rose-500 shadow-2xl opacity-0 enter-ease-spring/1/170/8 enter-fade-in/0/1500 enter--translate-y-32/0/1500')} />
        <div style={tw('text-white text-xs font-bold opacity-0 enter-fade-in/200/800')}>Bouncy</div>
        <div style={tw('text-white/50 text-[10px] opacity-0 enter-fade-in/200/800')}>1/170/8</div>
      </div>
      <div style={tw('flex flex-col items-center gap-3')}>
        <div style={tw('w-24 h-24 rounded-full bg-gradient-to-br from-emerald-400 to-green-500 shadow-2xl opacity-0 enter-ease-spring/1/200/15 enter-fade-in/0/1500 enter--translate-y-32/0/1500')} />
        <div style={tw('text-white text-xs font-bold opacity-0 enter-fade-in/400/800')}>Snappy</div>
        <div style={tw('text-white/50 text-[10px] opacity-0 enter-fade-in/400/800')}>1/200/15</div>
      </div>
    </div>
  );
}
