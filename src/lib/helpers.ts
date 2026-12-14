import QRCode from 'qrcode';
import fs from 'fs/promises';
import path from 'path';
import sharp from 'sharp';
import { LIMITS, fetchLimited } from './fetch-limited.js';

/**
 * Image transform options for resizing, cropping, and format conversion
 */
export interface ImageTransformOptions {
  /** Target width in pixels */
  width?: number;
  /** Target height in pixels */
  height?: number;
  /** How to fit the image: cover (crop to fill), contain (fit within), fill (stretch) */
  fit?: 'cover' | 'contain' | 'fill' | 'inside' | 'outside';
  /** Output format */
  format?: 'png' | 'jpeg' | 'webp' | 'avif';
  /** Quality for lossy formats (1-100) */
  quality?: number;
  /** Background color for contain/fill modes (default: transparent for png, white for jpeg) */
  background?: string;
}

/**
 * QR Code helper for templates
 * Generates a data URI for a QR code from a string
 */
export async function qr(
  text: string,
  options?: {
    width?: number;
    margin?: number;
    errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
    color?: {
      dark?: string;
      light?: string;
    };
  }
): Promise<string> {
  try {
    const dataUrl = await QRCode.toDataURL(text, {
      width: options?.width || 200,
      margin: options?.margin || 1,
      errorCorrectionLevel: options?.errorCorrectionLevel || 'M',
      color: {
        dark: options?.color?.dark || '#000000',
        light: options?.color?.light || '#FFFFFF',
      },
    });
    return dataUrl;
  } catch (error) {
    console.error('QR code generation failed:', error);
    // Return a placeholder data URI on error
    return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  }
}

/**
 * Image helper for templates
 * Converts an image file or URL to a data URI with optional transformations
 *
 * @param filePathOrUrl - Local file path or HTTP(S) URL
 * @param transform - Optional transform options for resize, crop, format conversion
 * @returns Data URI string
 *
 * @example
 * // Basic usage - no transform
 * image("https://example.com/photo.jpg")
 *
 * @example
 * // Resize and crop to cover 400x300
 * image("https://example.com/photo.jpg", { width: 400, height: 300, fit: "cover" })
 *
 * @example
 * // Convert to WebP with quality
 * image("./photo.png", { format: "webp", quality: 80 })
 */
export async function image(
  filePathOrUrl: string,
  transform?: ImageTransformOptions,
  /** Longest side in px: larger raster images are scaled down to it once, at load (video renders) */
  maxSide?: number
): Promise<string> {
  try {
    // Check if it's a URL
    const isUrl = filePathOrUrl.startsWith('http://') || filePathOrUrl.startsWith('https://');

    let buffer: Buffer;

    if (isUrl) {
      // Fetch the image from URL (at most 20 MB, 15 s)
      buffer = await fetchLimited(filePathOrUrl, LIMITS.file);
    } else {
      // Read local file
      buffer = await fs.readFile(filePathOrUrl);
    }

    // Apply transformations if specified
    if (transform && (transform.width || transform.height || transform.format || transform.quality)) {
      buffer = await transformImage(buffer, transform);
    } else if (maxSide) {
      buffer = await shrinkImage(buffer, maxSide);
    }

    // Determine output MIME type
    let mimeType: string;
    if (transform?.format) {
      mimeType = getFormatMimeType(transform.format);
    } else if (isUrl) {
      // Guess from URL extension
      const ext = path.extname(new URL(filePathOrUrl).pathname).toLowerCase();
      mimeType = getMimeType(ext);
    } else {
      const ext = path.extname(filePathOrUrl).toLowerCase();
      mimeType = getMimeType(ext);
    }

    const base64 = buffer.toString('base64');
    return `data:${mimeType};base64,${base64}`;
  } catch (error) {
    console.error('Image loading failed:', error);
    // Return a placeholder data URI on error (1x1 transparent pixel)
    return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  }
}

/**
 * Scale a photo down so its longest side is at most `maxSide`, in its own format. A video draws
 * the same image on every frame, and Takumi resamples the full-size source each time: a 2400px
 * photo in a 1080px video made every frame ~1.6× the work. Anything else is returned as it is.
 */
async function shrinkImage(buffer: Buffer, maxSide: number): Promise<Buffer> {
  try {
    const img = sharp(buffer);
    const m = await img.metadata();
    if (!m.width || !m.height || (m.pages ?? 1) > 1) return buffer;
    const fmt = m.format;
    if (fmt !== 'jpeg' && fmt !== 'png' && fmt !== 'webp') return buffer;
    const longest = Math.max(m.width, m.height);
    if (longest <= maxSide) return buffer;
    // rotate() applies the EXIF orientation, since the re-encoded file has no EXIF
    const out = img.rotate().resize({ width: maxSide, height: maxSide, fit: 'inside', withoutEnlargement: true });
    if (fmt === 'jpeg') return await out.jpeg({ quality: 92, mozjpeg: false }).toBuffer();
    if (fmt === 'webp') return await out.webp({ quality: 92 }).toBuffer();
    return await out.png({ compressionLevel: 1 }).toBuffer();
  } catch {
    return buffer;
  }
}

/**
 * Transform an image buffer using sharp
 */
async function transformImage(
  buffer: Buffer,
  options: ImageTransformOptions
): Promise<Buffer> {
  let pipeline = sharp(buffer);

  // Apply resize if dimensions specified
  if (options.width || options.height) {
    const resizeOptions: sharp.ResizeOptions = {
      width: options.width,
      height: options.height,
      fit: options.fit || 'cover',
      position: 'center',
    };

    // Set background for contain/fill modes
    if (options.background) {
      resizeOptions.background = options.background;
    } else if (options.fit === 'contain' || options.fit === 'fill') {
      // Default to white for jpeg, transparent for others
      resizeOptions.background = options.format === 'jpeg'
        ? { r: 255, g: 255, b: 255 }
        : { r: 0, g: 0, b: 0, alpha: 0 };
    }

    pipeline = pipeline.resize(resizeOptions);
  }

  // Apply format conversion
  const quality = options.quality || 85;

  switch (options.format) {
    case 'jpeg':
      pipeline = pipeline.jpeg({ quality });
      break;
    case 'webp':
      pipeline = pipeline.webp({ quality });
      break;
    case 'avif':
      pipeline = pipeline.avif({ quality });
      break;
    case 'png':
      pipeline = pipeline.png();
      break;
    // If no format specified, keep original
  }

  return pipeline.toBuffer();
}

/**
 * Get MIME type from format option
 */
function getFormatMimeType(format: string): string {
  switch (format) {
    case 'jpeg': return 'image/jpeg';
    case 'webp': return 'image/webp';
    case 'avif': return 'image/avif';
    case 'png': return 'image/png';
    default: return 'image/png';
  }
}

/**
 * Get MIME type from file extension
 */
function getMimeType(ext: string): string {
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.png') return 'image/png';
  if (ext === '.gif') return 'image/gif';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.svg') return 'image/svg+xml';
  return 'image/png';
}

