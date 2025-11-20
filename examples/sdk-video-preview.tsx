/**
 * Example: Using the SDK Video Preview Component
 *
 * This demonstrates how to use previewVideo() and <VideoPreview>
 * to display video templates in React applications.
 */

import { defineTemplate, previewVideo, VideoPreview, type PreviewFrames } from 'loopwind/sdk';
import { useState, useEffect } from 'react';

// Define a video template
const introTemplate = defineTemplate({
  name: 'intro-animation',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 3 },
  render: ({ tw, progress, title = 'Hello World' }) => (
    <div style={tw('flex items-center justify-center w-full h-full bg-gradient-to-r from-blue-500 to-purple-600')}>
      <h1
        style={{
          ...tw('text-8xl font-bold text-white enter-fade-in/0/1000'),
          opacity: progress
        }}
      >
        {title}
      </h1>
    </div>
  )
});

/**
 * Example 1: Pre-render at build time or on server
 * (Next.js getStaticProps, getServerSideProps, etc.)
 */
export async function getStaticProps() {
  // Pre-render all frames on the server
  const frames = await previewVideo(introTemplate, {
    title: 'Welcome!'
  });

  return {
    props: {
      frames // Pass serialized frames to client
    }
  };
}

/**
 * Example 2: Client component that displays pre-rendered frames
 */
export function IntroPreview({ frames }: { frames: PreviewFrames }) {
  return (
    <div className="container">
      <h2>Video Preview</h2>
      <VideoPreview
        frames={frames}
        autoPlay={true}
        loop={true}
        controls={true}
        onFrameChange={(frame) => console.log(`Current frame: ${frame}`)}
      />
    </div>
  );
}

/**
 * Example 3: Loading frames on demand (client-side)
 * Note: This only works if you can run Node.js code (e.g., Electron, desktop apps)
 */
export function DynamicPreview() {
  const [frames, setFrames] = useState<PreviewFrames | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load frames (only works in Node.js environment)
    previewVideo(introTemplate, { title: 'Dynamic!' })
      .then(setFrames)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div>Rendering preview...</div>;
  if (!frames) return <div>Failed to load preview</div>;

  return <VideoPreview frames={frames} autoPlay loop />;
}

/**
 * Example 4: Minimal preview without controls
 */
export function MinimalPreview({ frames }: { frames: PreviewFrames }) {
  return (
    <VideoPreview
      frames={frames}
      controls={false}
      autoPlay={true}
      loop={true}
      style={{ border: '2px solid #7c3aed', borderRadius: '8px' }}
    />
  );
}

/**
 * Example 5: Next.js API Route for on-demand preview generation
 */
// pages/api/preview/[template].ts
export async function handler(req, res) {
  const { template } = req.query;
  const props = req.body;

  try {
    // Generate preview frames on-demand
    const frames = await previewVideo(introTemplate, props, {
      format: 'data-url' // Use data URLs for easy JSON serialization
    });

    res.json(frames);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}
