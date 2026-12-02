/**
 * Shared resvg WASM initialization for Node.js
 *
 * This module ensures WASM is only initialized once across all consumers.
 */

import { initWasm } from '@resvg/resvg-wasm';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let wasmInitialized = false;
let wasmInitPromise: Promise<void> | null = null;

/**
 * Initialize resvg WASM (lazy, only when needed)
 * Safe to call multiple times - only initializes once.
 */
export async function ensureResvgWasm(): Promise<void> {
  if (wasmInitialized) return;
  if (wasmInitPromise) return wasmInitPromise;

  wasmInitPromise = (async () => {
    try {
      // Find the WASM the way Node finds the package itself, so it works when npm hoists
      // @resvg/resvg-wasm above loopwind (e.g. `npm install loopwind` in a project, or the cloud
      // container). Then the tarball layout (dist/lib → ../../node_modules), then the cwd.
      const candidates: string[] = [];
      try {
        candidates.push(createRequire(import.meta.url).resolve('@resvg/resvg-wasm/index_bg.wasm'));
      } catch {
        // not resolvable (e.g. the package's exports hide the file); try the paths below
      }
      candidates.push(
        path.join(__dirname, '..', '..', 'node_modules', '@resvg', 'resvg-wasm', 'index_bg.wasm'),
        path.join(process.cwd(), 'node_modules', '@resvg', 'resvg-wasm', 'index_bg.wasm'),
      );

      let wasmBuffer: Buffer | null = null;
      let lastError: unknown;
      for (const candidate of candidates) {
        try {
          wasmBuffer = await fs.readFile(candidate);
          break;
        } catch (e) {
          lastError = e;
        }
      }
      if (!wasmBuffer) throw lastError;

      await initWasm(await WebAssembly.compile(new Uint8Array(wasmBuffer)));
      wasmInitialized = true;
    } catch (error) {
      wasmInitPromise = null;
      throw new Error(`Failed to initialize resvg WASM: ${(error as Error).message}`);
    }
  })();

  return wasmInitPromise;
}

/**
 * Check if WASM is initialized
 */
export function isResvgWasmInitialized(): boolean {
  return wasmInitialized;
}
