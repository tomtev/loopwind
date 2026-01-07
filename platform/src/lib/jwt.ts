/**
 * JWT utilities for authentication
 */

import * as jose from 'jose';
import type { JWTPayload } from '../types/env.js';

const ALG = 'HS256';
const TOKEN_EXPIRY = '7d';

export async function createToken(
  payload: Omit<JWTPayload, 'exp' | 'iat'>,
  secret: string
): Promise<string> {
  const secretKey = new TextEncoder().encode(secret);

  return await new jose.SignJWT(payload as jose.JWTPayload)
    .setProtectedHeader({ alg: ALG })
    .setIssuedAt()
    .setExpirationTime(TOKEN_EXPIRY)
    .sign(secretKey);
}

export async function verifyToken(
  token: string,
  secret: string
): Promise<JWTPayload | null> {
  try {
    const secretKey = new TextEncoder().encode(secret);
    const { payload } = await jose.jwtVerify(token, secretKey);

    return {
      sub: payload.sub as string,
      org: payload.org as string,
      exp: payload.exp as number,
      iat: payload.iat as number,
    };
  } catch {
    return null;
  }
}

// Hash API key for storage (we use SHA-256 for speed)
export async function hashApiKey(key: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(key);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}
