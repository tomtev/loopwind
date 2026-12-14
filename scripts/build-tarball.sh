#!/bin/bash
set -euo pipefail

# Build a release tarball for the current platform.
# Usage: bash scripts/build-tarball.sh
# Output: loopwind-<os>-<arch>.tar.gz

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

# Detect OS
OS="$(uname -s)"
case "$OS" in
  Darwin) OS="darwin" ;;
  Linux)  OS="linux" ;;
  *)
    echo "Unsupported OS: $OS" >&2
    exit 1
    ;;
esac

# Detect architecture
ARCH="$(uname -m)"
case "$ARCH" in
  x86_64)  ARCH="x64" ;;
  aarch64) ARCH="arm64" ;;
  arm64)   ARCH="arm64" ;;
  *)
    echo "Unsupported architecture: $ARCH" >&2
    exit 1
    ;;
esac

TARBALL="loopwind-${OS}-${ARCH}.tar.gz"
STAGING="$(mktemp -d)"
trap 'rm -rf "$STAGING"' EXIT

DEST="$STAGING/loopwind"
mkdir -p "$DEST"

echo "Building..."
npm run build

echo "Staging files..."
cp -r dist "$DEST/"
cp package.json "$DEST/"

# loopwind canvas: the Rust terminal app and the worker it renders with (dist/commands/canvas.js
# finds them in canvas/)
echo "Building loopwind canvas..."
(cd canvas && cargo build --release --quiet)
mkdir -p "$DEST/canvas"
cp canvas/target/release/loopwind-canvas canvas/worker.mjs "$DEST/canvas/"

echo "Installing production dependencies..."
cd "$DEST"
npm install --omit=dev --ignore-scripts 2>/dev/null
cd "$ROOT"

echo "Creating ${TARBALL}..."
tar -czf "$ROOT/${TARBALL}" -C "$STAGING" loopwind

echo ""
echo "Done: ${ROOT}/${TARBALL}"
echo "Size: $(du -h "$ROOT/${TARBALL}" | cut -f1)"
