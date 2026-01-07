/**
 * Video Container Class
 *
 * Cloudflare Container for video rendering using the full loopwind SDK.
 */

import { Container } from '@cloudflare/containers';

export class VideoContainer extends Container {
  // Port the container listens on
  defaultPort = 8080;

  // Keep container alive for 10 minutes after last request
  sleepAfter = '10m';

  // Environment variables for the container
  envVars = {
    NODE_ENV: 'production',
  };

  onStart() {
    console.log('Video container started');
  }

  onStop() {
    console.log('Video container stopped');
  }

  onError(error: unknown) {
    console.error('Video container error:', error);
  }
}
