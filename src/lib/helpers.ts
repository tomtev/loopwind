import QRCode from 'qrcode';
import fs from 'fs/promises';
import path from 'path';
import { spawn } from 'child_process';
import os from 'os';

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
 * Converts an image file to a data URI
 */
export async function image(filePath: string): Promise<string> {
  try {
    const buffer = await fs.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();

    // Determine MIME type
    let mimeType = 'image/png';
    if (ext === '.jpg' || ext === '.jpeg') mimeType = 'image/jpeg';
    else if (ext === '.png') mimeType = 'image/png';
    else if (ext === '.gif') mimeType = 'image/gif';
    else if (ext === '.webp') mimeType = 'image/webp';
    else if (ext === '.svg') mimeType = 'image/svg+xml';

    const base64 = buffer.toString('base64');
    return `data:${mimeType};base64,${base64}`;
  } catch (error) {
    console.error('Image loading failed:', error);
    // Return a placeholder data URI on error (1x1 transparent pixel)
    return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  }
}

/**
 * Video frame cache
 * Maps video path -> array of frame data URIs
 */
const videoFrameCache = new Map<string, string[]>();

/**
 * Extract frames from a video file using ffmpeg
 */
async function extractVideoFrames(
  videoPath: string,
  fps: number
): Promise<string[]> {
  // Check cache first
  const cacheKey = `${videoPath}:${fps}`;
  if (videoFrameCache.has(cacheKey)) {
    return videoFrameCache.get(cacheKey)!;
  }

  // Create temp directory for frames
  const tmpDir = path.join(os.tmpdir(), `loopwind-video-${Date.now()}`);
  await fs.mkdir(tmpDir, { recursive: true });

  try {
    // Extract frames using ffmpeg
    await new Promise<void>((resolve, reject) => {
      const args = [
        '-i', videoPath,
        '-vf', `fps=${fps}`,
        path.join(tmpDir, 'frame-%04d.png')
      ];

      const ffmpeg = spawn('ffmpeg', args);
      let stderr = '';

      ffmpeg.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      ffmpeg.on('error', (err) => {
        // Check if it's a "command not found" error (ffmpeg not installed)
        if (err.message.includes('ENOENT') || err.message.includes('not found')) {
          reject(new Error(
            'FFmpeg is not installed. Video embedding requires FFmpeg.\n' +
            'Install it:\n' +
            '  macOS:   brew install ffmpeg\n' +
            '  Ubuntu:  apt-get install ffmpeg\n' +
            '  Windows: choco install ffmpeg'
          ));
        } else {
          reject(new Error(`Failed to extract video frames: ${err.message}`));
        }
      });

      ffmpeg.on('close', (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`ffmpeg exited with code ${code}\n${stderr}`));
        }
      });
    });

    // Read all extracted frames and convert to data URIs
    const files = await fs.readdir(tmpDir);
    const frameFiles = files
      .filter(f => f.startsWith('frame-') && f.endsWith('.png'))
      .sort();

    const frames: string[] = [];
    for (const file of frameFiles) {
      const framePath = path.join(tmpDir, file);
      const buffer = await fs.readFile(framePath);
      const base64 = buffer.toString('base64');
      frames.push(`data:image/png;base64,${base64}`);
    }

    // Cache the frames
    videoFrameCache.set(cacheKey, frames);

    // Clean up temp directory
    await fs.rm(tmpDir, { recursive: true, force: true });

    return frames;
  } catch (error) {
    // Clean up on error
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    throw error;
  }
}

/**
 * Pre-extract all frames from a video file
 * This should be called during the discovery/pre-generation phase
 */
export async function extractVideoFramesForCache(
  filePath: string,
  fps: number
): Promise<string[]> {
  return extractVideoFrames(filePath, fps);
}

/**
 * Video helper for templates
 * Returns the appropriate video frame as a data URI based on current frame number
 */
export async function video(
  filePath: string,
  currentFrame: number,
  fps: number
): Promise<string> {
  try {
    const frames = await extractVideoFrames(filePath, fps);

    // Return the frame that matches the current frame
    // If we run out of frames, loop back to start
    const frameIndex = currentFrame % frames.length;
    return frames[frameIndex];
  } catch (error) {
    console.error('Video frame extraction failed:', error);
    // Return a placeholder data URI on error
    return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  }
}
