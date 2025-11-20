export const meta = {
  name: "loading-video",
  description: "Loading spinner with fade out and title fade in",
  type: "video" as const,
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 3 },
  props: { title: "string" }
};

export default function LoadingVideo({ tw, title }: { tw: any; title: string }) {
  return (
    <div style={tw('flex flex-col items-center justify-center w-full h-full bg-gray-900')}>
      {/* Spinner fades out at 60% (1800ms for 3s video) */}
      <div style={tw('exit-fade-out/1800/400')}>
        <div style={tw('w-32 h-32 border-8 border-blue-500 border-t-transparent rounded-full loop-spin/1000')} />
      </div>

      {/* Title fades in after spinner */}
      <h1 style={tw('text-6xl font-bold text-white mt-12 ease-out enter-fade-in-up/1800/400')}>
        {title}
      </h1>
    </div>
  );
}
