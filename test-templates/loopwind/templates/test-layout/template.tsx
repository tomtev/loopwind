export const meta = {
  name: 'test-layout',
  type: 'image',
  size: { width: 1200, height: 630 },
  props: {},
};

export default function TestLayout({ tw, children }) {
  return (
    <div style={tw('flex flex-col w-full h-full bg-background')}>
      {/* Header */}
      <div style={tw('flex items-center px-8 py-4 bg-primary')}>
        <span style={tw('text-xl font-bold text-primary-foreground')}>Test Layout Header</span>
      </div>

      {/* Content slot */}
      <div style={tw('flex flex-1 p-8')}>
        {children}
      </div>

      {/* Footer */}
      <div style={tw('flex items-center px-8 py-4 bg-card border-t border-border')}>
        <span style={tw('text-muted-foreground')}>Test Layout Footer</span>
      </div>
    </div>
  );
}
