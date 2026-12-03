export const meta = {
  name: 'demo-video',
  description: 'Demo of the video() helper: a clip playing inside a template',
  type: 'video',
  size: { width: 1200, height: 500 },
  video: { fps: 30, duration: 4 },
  props: {},
};

// video(): a clip playing inside a template, here at 1.5x speed in a card
export default function DemoVideo({ tw, video }) {
  return (
    <div style={tw('flex w-full h-full items-center px-16 gap-14 bg-background')}>
      <img src={video('./clip.mp4', { speed: 1.5, width: 600 })} style={{ width: 600, height: 315, borderRadius: 18, objectFit: 'cover', boxShadow: '0 16px 40px rgba(0,0,0,0.18)' }} />
      <div style={{ ...tw('flex flex-col'), flex: 1 }}>
        <span style={{ ...tw('text-muted-foreground'), fontSize: 16, fontFamily: 'monospace' }}>{"video('./clip.mp4', { speed: 1.5 })"}</span>
        <span style={{ ...tw('text-foreground'), fontSize: 42, fontWeight: 700, letterSpacing: -1.5, marginTop: 14, lineHeight: 1.05 }}>A clip, playing inside your template</span>
      </div>
    </div>
  );
}
