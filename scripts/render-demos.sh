#!/usr/bin/env bash
# Render the feature demos (website/loopwind/templates/demo-*, the ones that use the shared
# "Showcase frame") to website/public/examples/<name>.mp4, with a .jpg poster for the docs.
# 1920×1080, 30fps, each loops cleanly: post them on X as they are.
#
#   scripts/render-demos.sh              # all of them
#   scripts/render-demos.sh morph count  # just these (demo-morph, demo-count)
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/website"
OUT=public/examples
mkdir -p "$OUT"

# Props for demos that need them (qr() only works on prop values)
props_for() {
  case "$1" in
    demo-qr) echo '{"url":"https://loopwind.dev"}' ;;
    *) echo '{}' ;;
  esac
}

# Poster frame: where the feature is on screen (default 50%)
poster_at() {
  case "$1" in
    demo-count | demo-qr | demo-split) echo '2.6s' ;;
    demo-morph) echo '3s' ;;
    demo-easing) echo '1s' ;;
    demo-exit) echo '1s' ;;
    *) echo '50%' ;;
  esac
}

if [ $# -gt 0 ]; then
  names=(); for n in "$@"; do names+=("demo-${n#demo-}"); done
else
  names=(); for d in loopwind/templates/demo-*/; do
    n=$(basename "$d"); grep -q 'Showcase frame' "$d/template.tsx" && names+=("$n")
  done
fi

fails=0
for n in "${names[@]}"; do
  p=$(props_for "$n")
  if node ../dist/cli.js render "$n" "$p" --crf 18 --out "$OUT/$n.mp4" >/dev/null 2>&1 \
    && node ../dist/cli.js render "$n" "$p" --at "$(poster_at "$n")" --out "$OUT/$n.png" >/dev/null 2>&1; then
    # Posters as jpg (smaller); sips ships with macOS, ffmpeg elsewhere
    if command -v sips >/dev/null; then sips -s format jpeg -s formatOptions 85 "$OUT/$n.png" --out "$OUT/$n.jpg" >/dev/null
    else ffmpeg -loglevel error -y -i "$OUT/$n.png" -q:v 3 "$OUT/$n.jpg"; fi
    rm -f "$OUT/$n.png"
    echo "ok    $OUT/$n.mp4  ($(du -h "$OUT/$n.mp4" | cut -f1))"
  else
    fails=$((fails + 1)); echo "FAIL  $n (run: node dist/cli.js render $n in website/ to see why)"
  fi
done
[ "$fails" -eq 0 ] || { echo "$fails failed"; exit 1; }
