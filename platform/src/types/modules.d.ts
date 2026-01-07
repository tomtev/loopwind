// Type declarations for modules without types

declare module 'gifenc' {
  export function GIFEncoder(): {
    writeFrame(data: Uint8Array, width: number, height: number, options?: {
      palette?: number[][];
      delay?: number;
      first?: boolean;
    }): void;
    finish(): void;
    bytes(): Uint8Array;
  };

  export function quantize(
    data: Uint8Array,
    maxColors: number,
    options?: { format?: string }
  ): number[][];

  export function applyPalette(
    data: Uint8Array,
    palette: number[][],
    format?: string
  ): Uint8Array;
}

// Cloudflare Workers globals
declare const OffscreenCanvas: typeof globalThis.OffscreenCanvas | undefined;
declare const createImageBitmap: typeof globalThis.createImageBitmap | undefined;
