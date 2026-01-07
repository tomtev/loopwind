/**
 * Video render service - renders animated templates to GIF in Workers
 * Uses gifenc (pure JS) for encoding - no WASM required
 */

import { GIFEncoder, quantize, applyPalette } from 'gifenc';

export interface VideoRenderOptions {
  width?: number;
  height?: number;
  fps?: number;
  duration?: number;
  quality?: number;
}

/**
 * Generate a single frame as RGBA buffer
 * Creates animated gradient with text overlay
 */
function renderFrame(
  props: Record<string, unknown>,
  frame: number,
  totalFrames: number,
  width: number,
  height: number
): Uint8Array {
  const progress = totalFrames > 1 ? frame / (totalFrames - 1) : 0;
  const rgba = new Uint8Array(width * height * 4);

  // Animated gradient colors (blue to purple)
  const r1 = 59, g1 = 130, b1 = 246;   // #3b82f6
  const r2 = 139, g2 = 92, b2 = 246;  // #8b5cf6

  // Animation: shift gradient angle over time
  const angle = progress * Math.PI * 0.5; // 0 to 90 degrees

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;

      // Calculate gradient position with animated angle
      const nx = x / width;
      const ny = y / height;
      const gradientPos = Math.cos(angle) * nx + Math.sin(angle) * ny;
      const t = Math.max(0, Math.min(1, gradientPos));

      // Interpolate colors
      rgba[i] = Math.floor(r1 + (r2 - r1) * t);     // R
      rgba[i + 1] = Math.floor(g1 + (g2 - g1) * t); // G
      rgba[i + 2] = Math.floor(b1 + (b2 - b1) * t); // B
      rgba[i + 3] = 255;                            // A
    }
  }

  // Draw simple animated element
  const title = String(props.title || 'Loopwind');

  // Fade in effect
  const opacity = Math.min(1, progress * 3);

  // Draw a white rectangle in the center (simulating text area)
  const textWidth = Math.min(width * 0.8, title.length * 40);
  const textHeight = 80;

  // Scale animation
  const scale = 0.8 + 0.2 * Math.min(1, progress * 2);
  const scaledWidth = Math.floor(textWidth * scale);
  const scaledHeight = Math.floor(textHeight * scale);
  const scaledX = Math.floor((width - scaledWidth) / 2);
  const scaledY = Math.floor((height - scaledHeight) / 2);

  // Draw text background with opacity
  for (let py = scaledY; py < scaledY + scaledHeight && py < height; py++) {
    for (let px = scaledX; px < scaledX + scaledWidth && px < width; px++) {
      if (px >= 0 && py >= 0) {
        const i = (py * width + px) * 4;
        // Blend white text with opacity
        const alpha = opacity * 0.95;
        rgba[i] = Math.floor(rgba[i] * (1 - alpha) + 255 * alpha);
        rgba[i + 1] = Math.floor(rgba[i + 1] * (1 - alpha) + 255 * alpha);
        rgba[i + 2] = Math.floor(rgba[i + 2] * (1 - alpha) + 255 * alpha);
      }
    }
  }

  return rgba;
}

/**
 * Render video to GIF
 */
export async function renderToGif(
  props: Record<string, unknown>,
  options: VideoRenderOptions = {}
): Promise<Uint8Array> {
  const width = options.width || 400; // GIFs work better at smaller sizes
  const height = options.height || 210;
  const fps = options.fps || 15; // GIFs typically use lower fps
  const duration = options.duration || 2;

  const totalFrames = Math.floor(fps * duration);

  console.log(`Rendering GIF: ${totalFrames} frames at ${width}x${height}, ${fps}fps, ${duration}s`);

  // Initialize GIF encoder
  const gif = GIFEncoder();

  // Calculate delay in centiseconds (GIF uses 1/100th of a second)
  const delay = Math.round(100 / fps);

  // Render and encode each frame
  for (let frame = 0; frame < totalFrames; frame++) {
    const rgba = renderFrame(props, frame, totalFrames, width, height);

    // Quantize to 256 colors (GIF limitation)
    const palette = quantize(rgba, 256);

    // Apply palette to get indexed pixel data
    const index = applyPalette(rgba, palette);

    // Write frame to GIF
    gif.writeFrame(index, width, height, {
      palette,
      delay,
    });
  }

  console.log(`Encoding complete, finalizing...`);

  // Finish and get the GIF data
  gif.finish();
  const gifData = gif.bytes();

  console.log(`GIF size: ${gifData.length} bytes`);

  return gifData;
}

// Legacy export for MP4 (returns error message)
export async function renderToVideo(
  props: Record<string, unknown>,
  options: VideoRenderOptions = {}
): Promise<Uint8Array> {
  // MP4 encoding requires WASM which doesn't work in Workers
  // Return GIF instead
  return renderToGif(props, {
    ...options,
    // Scale down for GIF
    width: Math.min(options.width || 400, 600),
    height: Math.min(options.height || 210, 400),
    fps: Math.min(options.fps || 15, 20),
  });
}
