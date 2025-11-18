

export const meta = {
  "name": "website",
  "description": "Generate websites",
  "type": "website",
  "size": {
    "width": 1200
  },
  "props": {
    "title": "string",
    "description": "string?"
  },
  "url": {
    "fps": 30,
    "duration": 3
  }
};

// Template metadata is defined in meta.json

export default function Template({ title, description}) {
  return (
    <html>
      <head>
        <title>{title}</title>
      </head>
      <body>
        <h1>{title}</h1>
        <p>{description}</p>
      </body>
    </html>
  );
}
