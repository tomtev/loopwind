# loopwind Next.js API Example

This example demonstrates how to use the **loopwind SDK** in Next.js API routes to generate images and videos programmatically.

## Features

- ✅ Serverless image generation (OG images, social cards)
- ✅ Serverless video generation (intro videos, animations)
- ✅ No file system dependencies - templates defined in code
- ✅ Works on Vercel, Netlify, and other serverless platforms
- ✅ Edge Runtime compatible

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run the development server:
   ```bash
   npm run dev
   ```

3. Test the API routes:
   - Image: `http://localhost:3000/api/og-image?title=Hello&description=World`
   - Video: `http://localhost:3000/api/intro-video?title=Welcome`

## API Routes

### `/api/og-image` - Generate OG Images

Generate Open Graph images dynamically:

```typescript
import { defineTemplate, renderImage } from 'loopwind/sdk';

const ogTemplate = defineTemplate({
  name: 'og-image',
  size: { width: 1200, height: 630 },
  render: ({ tw, title, description }) => (
    <div style={tw('flex flex-col w-full h-full bg-gradient-to-br from-blue-600 to-purple-700 p-12')}>
      <h1 style={tw('text-6xl font-bold text-white')}>{title}</h1>
      <p style={tw('text-2xl text-white/80')}>{description}</p>
    </div>
  ),
});

export default async function handler(req, res) {
  const png = await renderImage(ogTemplate, {
    title: req.query.title,
    description: req.query.description,
  });

  res.setHeader('Content-Type', 'image/png');
  res.send(png);
}
```

**Usage:**
```bash
curl http://localhost:3000/api/og-image?title=Hello&description=World > image.png
```

### `/api/intro-video` - Generate Videos

Generate MP4 videos dynamically:

```typescript
import { defineTemplate, renderVideo } from 'loopwind/sdk';

const introTemplate = defineTemplate({
  name: 'intro-video',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 3 },
  render: ({ tw, progress, title }) => (
    <div style={tw('flex items-center justify-center w-full h-full bg-black')}>
      <h1 style={{ ...tw('text-8xl font-bold text-white'), opacity: progress }}>
        {title}
      </h1>
    </div>
  ),
});

export default async function handler(req, res) {
  const mp4 = await renderVideo(introTemplate, {
    title: req.query.title,
  });

  res.setHeader('Content-Type', 'video/mp4');
  res.send(mp4);
}
```

**Usage:**
```bash
curl http://localhost:3000/api/intro-video?title=Welcome > video.mp4
```

## Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/tomtev/loopwind/tree/main/examples/nextjs-api)

```bash
npm install -g vercel
vercel
```

## Key Concepts

### 1. **Define Templates Programmatically**

No file system needed - define templates directly in code:

```typescript
const template = defineTemplate({
  name: 'my-template',
  size: { width: 1200, height: 630 },
  render: ({ tw, title }) => (
    <div style={tw('flex items-center justify-center w-full h-full bg-white')}>
      <h1 style={tw('text-4xl font-bold')}>{title}</h1>
    </div>
  ),
});
```

### 2. **Render to Buffer**

Get image/video as Buffer for maximum flexibility:

```typescript
const png = await renderImage(template, { title: 'Hello' });
const mp4 = await renderVideo(videoTemplate, { title: 'Intro' });

// Can save to file, return in API, upload to S3, etc.
```

### 3. **Tailwind Styling**

Use Tailwind utility classes with the `tw` helper:

```typescript
render: ({ tw, title }) => (
  <div style={tw('flex flex-col gap-4 p-8 bg-gradient-to-br from-blue-600 to-purple-700')}>
    <h1 style={tw('text-6xl font-bold text-white')}>{title}</h1>
  </div>
)
```

### 4. **Video Animations**

Use `progress` and `frame` props for animations:

```typescript
render: ({ tw, progress, title }) => {
  const opacity = progress; // 0 to 1
  const scale = 0.5 + progress * 0.5; // 0.5 to 1

  return (
    <div style={tw('flex items-center justify-center w-full h-full')}>
      <h1 style={{ ...tw('text-8xl font-bold'), opacity, transform: `scale(${scale})` }}>
        {title}
      </h1>
    </div>
  );
}
```

## Performance

- **Images**: ~50-100ms per image (PNG/JPEG/WebP)
- **Videos**: ~7s for 3-second Full HD video (1920×1080 @ 30fps)
- **Edge Runtime**: Compatible with Vercel Edge Functions for global distribution

## Learn More

- [loopwind Documentation](https://loopwind.dev)
- [Next.js API Routes](https://nextjs.org/docs/api-routes/introduction)
- [Vercel Deployment](https://vercel.com/docs)
