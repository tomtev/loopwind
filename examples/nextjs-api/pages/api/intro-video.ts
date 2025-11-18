import type { NextApiRequest, NextApiResponse } from 'next';
import { defineTemplate, renderVideo } from 'loopwind/sdk';

// Define video template programmatically
const introTemplate = defineTemplate({
  name: 'intro-video',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 3 },
  render: ({ tw, progress, title }) => {
    // Fade in animation
    const opacity = progress < 0.5 ? progress / 0.5 : 1;

    return (
      <div
        style={tw(
          'flex items-center justify-center w-full h-full bg-gradient-to-br from-black to-gray-900'
        )}
      >
        <h1
          style={{
            ...tw('text-8xl font-bold text-white'),
            opacity,
          }}
        >
          {title}
        </h1>
      </div>
    );
  },
});

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const { title = 'Welcome!' } = req.query;

  try {
    // Render video as MP4 buffer
    const mp4 = await renderVideo(introTemplate, {
      title: String(title),
    });

    // Return video
    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Cache-Control', 's-maxage=3600');
    res.send(mp4);
  } catch (error) {
    console.error('Error rendering video:', error);
    res.status(500).json({ error: 'Failed to render video' });
  }
}
