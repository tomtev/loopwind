/**
 * Downloads for templates (images, fonts, video clips by URL), with a size cap and a timeout, so a
 * huge file or a server that never answers can't tie up a render.
 */
import fs from 'fs/promises';

export const LIMITS = {
  /** Images and fonts. */
  file: { maxBytes: 20 * 1024 * 1024, timeoutMs: 15_000 },
  /** Video clips. */
  video: { maxBytes: 200 * 1024 * 1024, timeoutMs: 60_000 },
};

export async function fetchLimited(url: string, { maxBytes, timeoutMs } = LIMITS.file): Promise<Buffer> {
  const mb = Math.round(maxBytes / 1024 / 1024);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal, redirect: 'follow' });
    if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
    const declared = Number(res.headers.get('content-length'));
    if (declared > maxBytes) throw new Error(`${url} is larger than ${mb} MB`);
    if (!res.body) return Buffer.alloc(0);
    const chunks: Uint8Array[] = [];
    let size = 0;
    for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
      size += chunk.byteLength;
      if (size > maxBytes) {
        controller.abort();
        throw new Error(`${url} is larger than ${mb} MB`);
      }
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  } catch (e) {
    if (controller.signal.aborted && !(e instanceof Error && e.message.includes('larger than'))) {
      throw new Error(`${url} took longer than ${timeoutMs / 1000}s to download`);
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

/** Download to a file (for ffmpeg). */
export async function downloadLimited(url: string, dest: string, limits = LIMITS.video): Promise<void> {
  await fs.writeFile(dest, await fetchLimited(url, limits));
}
