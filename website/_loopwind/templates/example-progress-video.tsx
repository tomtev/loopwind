export const meta = {
  name: "progress-video",
  description: "Progress bar with title and subtitle",
  type: "video" as const,
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 3 },
  props: { title: "string", subtitle: "string" }
};

export default function ProgressVideo({ tw, title, subtitle }: { tw: any; title: string; subtitle: string }) {
  return (
    <div style={tw('flex flex-col items-center justify-center w-full h-full bg-gray-900 p-12')}>
      {/* Title bounces in */}
      <h2 style={tw('text-5xl font-bold text-white mb-12 ease-out enter-bounce-in/0/500')}>
        {title}
      </h2>

      {/* Progress bar container fades in */}
      <div style={tw('w-full max-w-2xl h-4 bg-gray-700 rounded-full overflow-hidden ease-out enter-fade-in/300/400')}>
        <div style={tw('h-full bg-gradient-to-r from-blue-500 to-green-500 w-full')} />
      </div>

      {/* Subtitle fades in last */}
      <p style={tw('text-2xl text-gray-400 mt-8 ease-out enter-fade-in/600/400')}>
        {subtitle}
      </p>
    </div>
  );
}
