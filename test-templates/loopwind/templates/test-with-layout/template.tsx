export const meta = {
  name: 'test-with-layout',
  type: 'image',
  layout: '../test-layout',
  props: {
    title: 'string',
    message: 'string',
  },
};

export default function TestWithLayout({ tw, title, message }) {
  return (
    <div style={tw('flex flex-col justify-center')}>
      <h1 style={tw('text-5xl font-bold text-foreground mb-4')}>{title}</h1>
      <p style={tw('text-xl text-muted-foreground')}>{message}</p>
    </div>
  );
}
