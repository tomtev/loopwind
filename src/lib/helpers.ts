import QRCode from 'qrcode';
import fs from 'fs/promises';
import path from 'path';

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
 * Converts an image file or URL to a data URI
 */
export async function image(filePathOrUrl: string): Promise<string> {
  try {
    // Check if it's a URL
    const isUrl = filePathOrUrl.startsWith('http://') || filePathOrUrl.startsWith('https://');

    let buffer: Buffer;
    let mimeType: string;

    if (isUrl) {
      // Fetch the image from URL
      const response = await fetch(filePathOrUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch image: ${response.statusText}`);
      }

      const arrayBuffer = await response.arrayBuffer();
      buffer = Buffer.from(arrayBuffer);

      // Get MIME type from Content-Type header, or guess from URL
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.startsWith('image/')) {
        mimeType = contentType.split(';')[0]; // Remove charset etc.
      } else {
        // Fallback: guess from URL extension
        const ext = path.extname(new URL(filePathOrUrl).pathname).toLowerCase();
        mimeType = getMimeType(ext);
      }
    } else {
      // Read local file
      buffer = await fs.readFile(filePathOrUrl);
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

