/**
 * Uploaded assets: images (and short video clips) a team uses as template props, served at
 * /platform/a/<sha256>.<ext>. Only real images and MP4s are accepted (checked by their bytes, so
 * nothing that could run as a page on our domain), with a size cap per file and a quota per team.
 */
import { type Env, HttpError } from './env';

export const ASSET_LIMITS = {
  imageBytes: 20 * 1024 * 1024,
  videoBytes: 40 * 1024 * 1024, // held in Worker memory (128 MB) while hashing
  teamBytes: 1024 * 1024 * 1024,
  teamFiles: 500,
  /** Inline base64 over MCP: bigger files go through an upload link. */
  inlineBytes: 2 * 1024 * 1024,
  uploadLinkSeconds: 15 * 60,
};

const TYPES: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', mp4: 'video/mp4' };

/** The file type from its first bytes; null for anything that isn't a PNG, JPEG, GIF, WebP or MP4. */
export function sniff(b: Uint8Array): string | null {
  const at = (i: number, ...v: number[]) => v.every((x, j) => b[i + j] === x);
  const ascii = (i: number, s: string) => at(i, ...[...s].map((c) => c.charCodeAt(0)));
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return 'png';
  if (at(0, 0xff, 0xd8, 0xff)) return 'jpg';
  if (ascii(0, 'GIF87a') || ascii(0, 'GIF89a')) return 'gif';
  if (ascii(0, 'RIFF') && ascii(8, 'WEBP')) return 'webp';
  if (ascii(4, 'ftyp')) return 'mp4';
  return null;
}

export interface AssetRow { hash: string; ext: string; name: string; bytes: number; created_at: number }

export const assetUrl = (origin: string, a: { hash: string; ext: string }) => `${origin}/platform/a/${a.hash}.${a.ext}`;
export const assetJson = (origin: string, a: AssetRow) => ({ url: assetUrl(origin, a), name: a.name, type: TYPES[a.ext], bytes: a.bytes, createdAt: new Date(a.created_at).toISOString() });

const cleanName = (name: string | null | undefined) => (name ?? '').replace(/[^\w .()-]+/g, '').trim().slice(0, 120) || 'upload';

/** Read a request body, refusing it as soon as it passes `max` bytes. */
export async function readLimited(body: ReadableStream<Uint8Array> | null, max: number): Promise<Uint8Array> {
  if (!body) throw new HttpError(400, 'Empty upload');
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      throw new HttpError(413, `File too large (max ${Math.round(max / 1024 / 1024)} MB)`);
    }
    chunks.push(value);
  }
  const out = new Uint8Array(size);
  let o = 0;
  for (const c of chunks) { out.set(c, o); o += c.byteLength; }
  return out;
}

export async function storeAsset(env: Env, teamId: string, bytes: Uint8Array, name: string | null | undefined): Promise<AssetRow> {
  if (!bytes.byteLength) throw new HttpError(400, 'Empty upload');
  const ext = sniff(bytes);
  if (!ext) throw new HttpError(415, 'Only PNG, JPEG, GIF, WebP images and MP4 videos can be uploaded');
  const max = ext === 'mp4' ? ASSET_LIMITS.videoBytes : ASSET_LIMITS.imageBytes;
  if (bytes.byteLength > max) throw new HttpError(413, `File too large (max ${max / 1024 / 1024} MB for ${ext})`);

  const digest = await crypto.subtle.digest('SHA-256', bytes as Uint8Array<ArrayBuffer>);
  const hash = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const existing = await env.DB.prepare('SELECT hash, ext, name, bytes, created_at FROM assets WHERE team_id = ? AND hash = ?').bind(teamId, hash).first<AssetRow>();
  if (existing) return existing;

  const use = await env.DB.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(bytes), 0) AS total FROM assets WHERE team_id = ?').bind(teamId).first<{ n: number; total: number }>();
  if ((use?.n ?? 0) >= ASSET_LIMITS.teamFiles) throw new HttpError(413, `This team has ${ASSET_LIMITS.teamFiles} files, the most it can have. Delete some first.`);
  if ((use?.total ?? 0) + bytes.byteLength > ASSET_LIMITS.teamBytes) throw new HttpError(413, 'This team has used its 1 GB of uploads. Delete some files first.');

  const key = `assets/${hash}.${ext}`;
  if (!(await env.RENDERS.head(key))) {
    await env.RENDERS.put(key, bytes, { httpMetadata: { contentType: TYPES[ext] } });
  }
  const row: AssetRow = { hash, ext, name: cleanName(name), bytes: bytes.byteLength, created_at: Date.now() };
  await env.DB.prepare('INSERT INTO assets (team_id, hash, ext, name, bytes, created_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING')
    .bind(teamId, row.hash, row.ext, row.name, row.bytes, row.created_at).run();
  return row;
}

export async function listAssets(env: Env, teamId: string, limit = 200): Promise<AssetRow[]> {
  const { results } = await env.DB.prepare('SELECT hash, ext, name, bytes, created_at FROM assets WHERE team_id = ? ORDER BY created_at DESC LIMIT ?').bind(teamId, Math.min(limit, 500)).all<AssetRow>();
  return results;
}

export async function assetUsage(env: Env, teamId: string) {
  const r = await env.DB.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(bytes), 0) AS total FROM assets WHERE team_id = ?').bind(teamId).first<{ n: number; total: number }>();
  return { files: r?.n ?? 0, bytes: r?.total ?? 0 };
}

/** Accepts the hash or the asset's URL. The file goes when no team uses it any more (renders that embedded it keep their copy). */
export async function deleteAsset(env: Env, teamId: string, ref: string): Promise<{ deleted: string }> {
  const hash = ref.match(/([a-f0-9]{64})/)?.[1];
  if (!hash) throw new HttpError(400, 'Pass the asset URL or its hash');
  const row = await env.DB.prepare('SELECT ext FROM assets WHERE team_id = ? AND hash = ?').bind(teamId, hash).first<{ ext: string }>();
  if (!row) throw new HttpError(404, 'Asset not found');
  await env.DB.prepare('DELETE FROM assets WHERE team_id = ? AND hash = ?').bind(teamId, hash).run();
  const others = await env.DB.prepare('SELECT 1 FROM assets WHERE hash = ? LIMIT 1').bind(hash).first();
  if (!others) await env.RENDERS.delete(`assets/${hash}.${row.ext}`);
  return { deleted: hash };
}

/** A one-time link to PUT a file to (e.g. `curl -T photo.png <url>`), so big files don't pass through an agent's context. */
export async function createUploadLink(env: Env, teamId: string, origin: string, name?: string) {
  const token = [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join('');
  await env.OAUTH_KV.put(`upload:${token}`, JSON.stringify({ teamId, name: cleanName(name) }), { expirationTtl: ASSET_LIMITS.uploadLinkSeconds });
  return {
    uploadUrl: `${origin}/platform/upload/${token}`,
    method: 'PUT',
    expiresInSeconds: ASSET_LIMITS.uploadLinkSeconds,
    maxBytes: ASSET_LIMITS.videoBytes,
    example: `curl -T ./photo.png ${origin}/platform/upload/${token}`,
  };
}

/** PUT /platform/upload/<token>: the link works once. */
export async function receiveUpload(req: Request, env: Env, token: string, origin: string): Promise<Response> {
  const k = `upload:${token}`;
  const raw = await env.OAUTH_KV.get(k);
  if (!raw) throw new HttpError(404, 'This upload link is invalid, used or expired. Ask for a new one.');
  await env.OAUTH_KV.delete(k);
  const { teamId, name } = JSON.parse(raw) as { teamId: string; name: string };
  const declared = Number(req.headers.get('content-length'));
  if (declared > ASSET_LIMITS.videoBytes) throw new HttpError(413, `File too large (max ${ASSET_LIMITS.videoBytes / 1024 / 1024} MB)`);
  const row = await storeAsset(env, teamId, await readLimited(req.body, ASSET_LIMITS.videoBytes), name);
  return Response.json(assetJson(origin, row), { status: 201 });
}
