#!/bin/bash
# Patch satori's matrix transform precision from toFixed(2) to toFixed(6)
# This prevents rotation/transform animations from jumping between frames.

SATORI_DIR="node_modules/@cf-wasm/satori/node_modules/satori/dist"

for file in "$SATORI_DIR/index.js" "$SATORI_DIR/standalone.js"; do
  if [ -f "$file" ]; then
    # Only patch the matrix-specific toFixed(2) — the one followed by .join
    sed -i.bak 's/\.toFixed(2))\.join/.toFixed(6)).join/g' "$file"
    rm -f "$file.bak"
    echo "Patched: $file"
  fi
done
