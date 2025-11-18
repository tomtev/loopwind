import type { NextApiRequest, NextApiResponse } from 'next';
import { defineTemplate, renderImage } from 'loopwind/sdk';

// Define template programmatically
const ogTemplate = defineTemplate({
  name: 'og-image',
  type: 'image',
  size: { width: 1200, height: 630 },
  render: ({ tw, title, description }) => (
    <div
      style={tw(
        'flex flex-col w-full h-full bg-gradient-to-br from-blue-600 to-purple-700 p-12 justify-between'
      )}
    >
      <div style={tw('flex items-center gap-4')}>
        <div style={tw('w-12 h-12 rounded-full bg-white/20')} />
        <span style={tw('text-white/80 text-2xl')}>yoursite.com</span>
      </div>

      <div>
        <h1 style={tw('text-6xl font-bold text-white mb-4')}>{title}</h1>
        <p style={tw('text-2xl text-white/80')}>{description}</p>
      </div>
    </div>
  ),
});

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const { title = 'Welcome', description = 'Generated with loopwind SDK' } =
    req.query;

  try {
    // Render image as PNG buffer
    const png = await renderImage(ogTemplate, {
      title: String(title),
      description: String(description),
    });

    // Return image
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate');
    res.send(png);
  } catch (error) {
    console.error('Error rendering OG image:', error);
    res.status(500).json({ error: 'Failed to render image' });
  }
}
