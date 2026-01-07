/**
 * Storage service - R2 operations
 */

import type { Env } from '../types/env.js';

/**
 * Upload template bundle to R2
 */
export async function uploadBundle(
  env: Env,
  orgId: string,
  templateName: string,
  version: number,
  data: Uint8Array
): Promise<string> {
  const path = `${orgId}/${templateName}/v${version}.js`;

  await env.ASSETS.put(path, data, {
    httpMetadata: {
      contentType: 'application/javascript',
    },
    customMetadata: {
      orgId,
      templateName,
      version: String(version),
    },
  });

  return path;
}

/**
 * Get template bundle from R2
 */
export async function getBundle(
  env: Env,
  bundlePath: string
): Promise<Uint8Array | null> {
  const object = await env.ASSETS.get(bundlePath);
  if (!object) return null;

  const arrayBuffer = await object.arrayBuffer();
  return new Uint8Array(arrayBuffer);
}

/**
 * Delete template bundle from R2
 */
export async function deleteBundle(env: Env, bundlePath: string): Promise<void> {
  await env.ASSETS.delete(bundlePath);
}

/**
 * Cache rendered image
 */
export async function cacheRender(
  env: Env,
  cacheKey: string,
  data: Uint8Array,
  contentType: string
): Promise<void> {
  await env.RENDERS.put(cacheKey, data, {
    httpMetadata: {
      contentType,
      cacheControl: 'public, max-age=31536000',
    },
  });
}

/**
 * Get cached render
 */
export async function getCachedRender(
  env: Env,
  cacheKey: string
): Promise<Uint8Array | null> {
  const object = await env.RENDERS.get(cacheKey);
  if (!object) return null;

  const arrayBuffer = await object.arrayBuffer();
  return new Uint8Array(arrayBuffer);
}

/**
 * Delete cached renders for a template
 */
export async function invalidateTemplateCache(
  env: Env,
  token: string
): Promise<void> {
  // List all renders for this token
  const prefix = `renders/${token}/`;
  const listed = await env.RENDERS.list({ prefix });

  // Delete all cached renders
  await Promise.all(
    listed.objects.map((obj) => env.RENDERS.delete(obj.key))
  );
}
