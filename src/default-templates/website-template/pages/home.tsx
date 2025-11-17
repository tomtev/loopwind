import React from 'react';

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
