import { spawnSync } from 'child_process';
import { existsSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getLoopwindDir } from '../lib/constants.js';

// Package root: dist/commands → ../..
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/**
 * Open the terminal canvas (canvas/, a Rust + ratatui app): all templates on one canvas, videos
 * with a scrub bar, re-rendered when their files change. It renders through canvas/worker.mjs with
 * this package's dist/.
 */
export async function canvasCommand(options: { workers?: string }) {
  const bin = [
    process.env.LOOPWIND_CANVAS_BIN,
    path.join(root, 'canvas/loopwind-canvas'), // installed (release tarball)
    path.join(root, 'canvas/target/release/loopwind-canvas'), // repo
    path.join(root, 'canvas/target/debug/loopwind-canvas'),
  ].find((p) => p && existsSync(p)) ?? 'loopwind-canvas';

  const args = ['--dir', getLoopwindDir(), '--dist', path.join(root, 'dist'), '--worker', path.join(root, 'canvas/worker.mjs')];
  if (options.workers) args.push('--workers', options.workers);
  const r = spawnSync(bin, args, { stdio: 'inherit' });
  if (r.error) {
    console.error(`Could not start loopwind-canvas (${r.error.message}). Reinstall loopwind (curl -fsSL https://loopwind.dev/install.sh | bash), or in the repo: cd canvas && cargo build --release`);
    process.exit(1);
  }
  process.exit(r.status ?? 0);
}
