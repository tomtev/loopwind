/**
 * Example: Importing template files in Next.js API routes
 *
 * This demonstrates how to reuse _loopwind/templates/ files
 * in your SDK code with Next.js (or any other bundler)
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { defineTemplateFromFile, renderVideo } from 'loopwind/sdk';

// Import your template file (Next.js/bundler handles TSX automatically)
import * as videoIntroTemplate from '../../_loopwind/templates/video-intro/template';

// Create SDK template from file with custom config
const template = defineTemplateFromFile(videoIntroTemplate, {
  config: {
    colors: {
      primary: '#ff0000',        // Override gradient colors
      'indigo-900': '#1a0033',
    },
  },
});

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const { version = '1.0.0', changes } = req.query;

  // Parse changes from query param (comma-separated)
  const changeList = typeof changes === 'string'
    ? changes.split(',').map(c => c.trim())
    : undefined;

  // Render video using imported template
  const mp4 = await renderVideo(template, {
    version: String(version),
    changes: changeList,
  });

  res.setHeader('Content-Type', 'video/mp4');
  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate');
  res.send(mp4);
}

/**
 * Usage:
 *
 * GET /api/release-video?version=2.0.0&changes=New%20feature,Bug%20fix,Performance
 *
 * Returns: MP4 video with version 2.0.0 and custom changes list
 *
 * Benefits:
 * - Reuse CLI templates in API
 * - Override config for custom branding
 * - Type-safe with TypeScript
 * - No duplicate template code
 */
