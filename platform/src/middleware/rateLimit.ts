/**
 * Rate limiting middleware using KV
 */

import { createMiddleware } from 'hono/factory';
import type { Env } from '../types/env.js';

interface RateLimitConfig {
  requests: number; // Max requests
  window: number; // Window in seconds
  keyPrefix?: string;
}

/**
 * Create rate limit middleware
 */
export function rateLimit(config: RateLimitConfig) {
  const { requests, window, keyPrefix = 'rl' } = config;

  return createMiddleware<{ Bindings: Env }>(async (c, next) => {
    // Get client identifier (IP or API key)
    const clientId =
      c.req.header('CF-Connecting-IP') ||
      c.req.header('X-Forwarded-For')?.split(',')[0] ||
      'unknown';

    const key = `${keyPrefix}:${clientId}`;

    // Get current count
    const current = await c.env.RATE_LIMIT.get(key);
    const count = current ? parseInt(current, 10) : 0;

    if (count >= requests) {
      return c.json(
        {
          error: 'Rate limit exceeded',
          retry_after: window,
        },
        429,
        {
          'Retry-After': String(window),
          'X-RateLimit-Limit': String(requests),
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': String(Math.floor(Date.now() / 1000) + window),
        }
      );
    }

    // Increment counter
    await c.env.RATE_LIMIT.put(key, String(count + 1), {
      expirationTtl: window,
    });

    // Add rate limit headers
    c.header('X-RateLimit-Limit', String(requests));
    c.header('X-RateLimit-Remaining', String(requests - count - 1));

    await next();
  });
}

// Pre-configured rate limiters
export const authRateLimit = rateLimit({
  requests: 10,
  window: 60, // 10 requests per minute
  keyPrefix: 'rl:auth',
});

export const renderRateLimit = rateLimit({
  requests: 100,
  window: 60, // 100 requests per minute
  keyPrefix: 'rl:render',
});

export const apiRateLimit = rateLimit({
  requests: 60,
  window: 60, // 60 requests per minute
  keyPrefix: 'rl:api',
});
