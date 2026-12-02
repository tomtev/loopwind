#!/usr/bin/env bash
# Build the CLI and pack it into the container build context.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"
npm run build >/dev/null
TGZ=$(npm pack --silent)
mv "$TGZ" cloud/container/loopwind.tgz
echo "Packed $TGZ -> cloud/container/loopwind.tgz"
