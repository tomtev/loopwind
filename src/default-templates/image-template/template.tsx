

export const meta = {
  "name": "image",
  "description": "Simple image starter template",
  "type": "image",
  "size": {
    "width": 1200,
    "height": 630
  },
  "props": {
    "title": "string",
    "description": "string?"
  }
};

// Template metadata is defined in meta.json

export default function Template({ title, description, tw }) {
  return (
    <div style={tw('w-full h-full flex flex-col justify-center items-center bg-background p-16')}>
      <div style={tw('bg-card border rounded-xl p-12 flex flex-col max-w-4xl')}>
        <h1 style={tw('text-7xl font-bold text-foreground mb-4')}>
          {title}
        </h1>
        {description && (
          <p style={tw('text-3xl text-muted-foreground')}>
            {description}
          </p>
        )}
      </div>
    </div>
  );
}
