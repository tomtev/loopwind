/**
 * Shared resvg WASM initialization for Node.js
 *
 * This module ensures WASM is only initialized once across all consumers.
 */

import { initWasm } from '@resvg/resvg-wasm';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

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
      // Load WASM from the package
      const wasmPath = path.join(__dirname, '..', '..', 'node_modules', '@resvg', 'resvg-wasm', 'index_bg.wasm');
      let wasmModule: WebAssembly.Module;

      try {
        // Try loading from node_modules relative to this file
        const wasmBuffer = await fs.readFile(wasmPath);
        wasmModule = await WebAssembly.compile(wasmBuffer);
      } catch {
        // Fallback: try from package root node_modules
        const altPath = path.join(process.cwd(), 'node_modules', '@resvg', 'resvg-wasm', 'index_bg.wasm');
        const wasmBuffer = await fs.readFile(altPath);
        wasmModule = await WebAssembly.compile(wasmBuffer);
      }

      await initWasm(wasmModule);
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
