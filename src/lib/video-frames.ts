/**
 * Video embedding: decode a video file once with ffmpeg into JPEG frames,
 * then hand templates the frame that matches the current time.
 */
import { spawn, execSync } from 'child_process';
import { createHash } from 'crypto';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { LIMITS, downloadLimited } from './fetch-limited.js';

export interface VideoOptions {
  /** Start offset into the source video, in ms (default 0) */
  start?: number;
  /** Playback speed (default 1) */
  speed?: number;
  /** Loop the source when it is shorter than the template (default true). false holds the last frame */
  loop?: boolean;
  /** Width to decode at, in px (default: the template width) */
  width?: number;
  /** Time to show, in ms, instead of the current frame time */
  at?: number;
  /** Frame to evaluate at (used inside scenes: the scene's frame) */
  frame?: number;
}

export interface DecodedVideo {
  frames: string[]; // data URIs
  fps: number;
}

const decoded = new Map<string, Promise<DecodedVideo>>();
const ready = new Map<string, DecodedVideo>();

/** A video that has finished decoding, or undefined */
export function getDecodedVideo(key: string): DecodedVideo | undefined {
  return ready.get(key);
}
let ffmpegChecked = false;

function ensureFfmpeg() {
  if (ffmpegChecked) return;
  try {
    execSync('ffmpeg -version', { stdio: 'ignore' });
    ffmpegChecked = true;
  } catch {
    throw new Error(
      'video() needs ffmpeg to decode video files. Install it (macOS: brew install ffmpeg, Ubuntu: apt install ffmpeg) and try again.'
    );
  }
}

export function videoCacheKey(source: string, fps: number, width: number) {
  return `${source}|${fps}|${width}`;
}

/** Decode a video (local path or URL) into JPEG frames at the given fps and width. Cached per process. */
export function decodeVideo(source: string, fps: number, width: number): Promise<DecodedVideo> {
  const key = videoCacheKey(source, fps, width);
  const existing = decoded.get(key);
  if (existing) return existing;

  const job = (async () => {
    ensureFfmpeg();
    // One folder per decode: processes decoding the same video at once (render workers, the canvas)
    // must not share it, or one removes it while another is still writing frames into it
    const hash = createHash('sha1').update(key).digest('hex').slice(0, 16);
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), `loopwind-video-${hash}-`));
    // URLs are downloaded first (at most 200 MB, 60 s) rather than streamed by ffmpeg, which has no limits.
    let input = source;
    if (/^https?:\/\//i.test(source)) {
      input = path.join(dir, 'source');
      await downloadLimited(source, input, LIMITS.video);
    }

    await new Promise<void>((resolve, reject) => {
      const ff = spawn('ffmpeg', [
        '-loglevel', 'error',
        '-i', input,
        '-an',
        '-vf', `fps=${fps},scale=${Math.round(width / 2) * 2}:-2:flags=lanczos`,
        '-q:v', '3',
        path.join(dir, '%05d.jpg'),
      ]);
      let stderr = '';
      ff.stderr.on('data', (d) => (stderr += d.toString()));
      ff.on('error', reject);
      ff.on('close', (code) =>
        code === 0 ? resolve() : reject(new Error(`ffmpeg could not decode ${source}: ${stderr.trim().split('\n').pop()}`))
      );
    });

    const files = (await fs.readdir(dir)).filter((f) => f.endsWith('.jpg')).sort();
    if (files.length === 0) throw new Error(`No frames decoded from ${source}`);
    const frames = await Promise.all(
      files.map(async (f) => `data:image/jpeg;base64,${(await fs.readFile(path.join(dir, f))).toString('base64')}`)
    );
    await fs.rm(dir, { recursive: true, force: true });
    const result = { frames, fps };
    ready.set(key, result);
    return result;
  })();

  decoded.set(key, job);
  job.catch(() => decoded.delete(key));
  return job;
}

/** Pick the frame for a time in ms */
export function frameAt(video: DecodedVideo, ms: number, options: VideoOptions = {}): string {
  const { start = 0, speed = 1, loop = true } = options;
  const t = Math.max(0, start + ms * speed);
  let index = Math.floor((t / 1000) * video.fps + 1e-6);
  const n = video.frames.length;
  index = loop ? index % n : Math.min(index, n - 1);
  return video.frames[index];
}
