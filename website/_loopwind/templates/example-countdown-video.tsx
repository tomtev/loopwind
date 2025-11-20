export const meta = {
  name: "countdown-video",
  description: "Countdown timer with message",
  type: "video" as const,
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 3 },
  props: { message: "string" }
};

export default function CountdownVideo({ tw, frame, message }: { tw: any; frame: number; message: string }) {
  const fps = 30;
  const secondsRemaining = Math.ceil((90 - frame) / fps); // 3s countdown

  return (
    <div style={tw('flex flex-col items-center justify-center w-full h-full bg-black')}>
      {/* Number scales in and pulses continuously */}
      <div style={tw('text-[200px] font-black text-white ease-out enter-scale-in/0/400 loop-pulse/1000')}>
        {secondsRemaining}
      </div>

      {/* Message fades in */}
      <p style={tw('text-3xl text-gray-400 mt-8 ease-out enter-fade-in/400/500')}>
        {message}
      </p>
    </div>
  );
}
