/**
 * Experimental GIF support for edge runtimes
 *
 * WARNING: This is experimental and may hit CPU/memory limits on free tier.
 * Recommended for short animations (< 2 seconds, < 10 frames)
 */

import { ImageResponse } from 'workers-og';
import { GIFEncoder, quantize, applyPalette } from 'gifenc';
import { decode as decodePng } from 'fast-png';

export interface GifOptions {
  /** Frame HTML strings to render */
  frames: string[];
  /** Width in pixels */
  width?: number;
  /** Height in pixels */
  height?: number;
  /** Delay between frames in ms */
  delay?: number;
  /** Number of loops (0 = infinite) */
  repeat?: number;
}

/**
 * Render frames to GIF
 *
 * @example
 * ```typescript
 * const gif = await renderGif({
 *   frames: [
 *     '<div style="background: red;">Frame 1</div>',
 *     '<div style="background: blue;">Frame 2</div>',
 *   ],
 *   width: 400,
 *   height: 300,
 *   delay: 500, // 500ms between frames
 * });
 * ```
 */
export async function renderGif(options: GifOptions): Promise<Uint8Array> {
  const {
    frames,
    width = 400,
    height = 300,
    delay = 100,
    repeat = 0,
  } = options;

  if (frames.length === 0) {
    throw new Error('At least one frame is required');
  }

  if (frames.length > 30) {
    console.warn('Warning: Many frames may exceed Workers CPU/memory limits');
  }

  const gif = GIFEncoder();

  for (let i = 0; i < frames.length; i++) {
    // Render frame to PNG using workers-og
    const response = new ImageResponse(frames[i], { width, height });
    const pngBuffer = await response.arrayBuffer();

    // Convert PNG to RGBA using pure JS decoder
    const rgba = pngToRgba(new Uint8Array(pngBuffer));

    // Quantize to 256 colors
    const palette = quantize(rgba, 256, { format: 'rgb565' });
    const indexed = applyPalette(rgba, palette, 'rgb565');

    // Write frame
    const frameOptions: any = {
      palette,
      delay: delay,
    };
    if (i === 0) {
      (gif as any).writeFrame(indexed, width, height, { ...frameOptions, first: true });
    } else {
      gif.writeFrame(indexed, width, height, frameOptions);
    }
  }

  gif.finish();
  return gif.bytes();
}

/**
 * Decode PNG to RGBA using fast-png (pure JS, no Canvas needed)
 */
function pngToRgba(png: Uint8Array): Uint8Array {
  const decoded = decodePng(png);

  // fast-png returns data in the format matching the PNG
  // We need RGBA, so handle different cases
  if (decoded.channels === 4) {
    // Already RGBA
    return new Uint8Array(decoded.data);
  } else if (decoded.channels === 3) {
    // RGB - add alpha channel
    const rgba = new Uint8Array(decoded.width * decoded.height * 4);
    for (let i = 0, j = 0; i < decoded.data.length; i += 3, j += 4) {
      rgba[j] = decoded.data[i];
      rgba[j + 1] = decoded.data[i + 1];
      rgba[j + 2] = decoded.data[i + 2];
      rgba[j + 3] = 255;
    }
    return rgba;
  } else if (decoded.channels === 2) {
    // Grayscale + alpha
    const rgba = new Uint8Array(decoded.width * decoded.height * 4);
    for (let i = 0, j = 0; i < decoded.data.length; i += 2, j += 4) {
      const gray = decoded.data[i];
      rgba[j] = gray;
      rgba[j + 1] = gray;
      rgba[j + 2] = gray;
      rgba[j + 3] = decoded.data[i + 1];
    }
    return rgba;
  } else {
    // Grayscale
    const rgba = new Uint8Array(decoded.width * decoded.height * 4);
    for (let i = 0, j = 0; i < decoded.data.length; i++, j += 4) {
      const gray = decoded.data[i];
      rgba[j] = gray;
      rgba[j + 1] = gray;
      rgba[j + 2] = gray;
      rgba[j + 3] = 255;
    }
    return rgba;
  }
}

export { GIFEncoder, quantize, applyPalette };
