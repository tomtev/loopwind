#!/usr/bin/env bash
# Small versions of every gallery preview for the gallery grid (website/public/thumbs/):
#   <name>.mp4  video previews, fit within 720×720, 30fps, no audio, faststart
#   <name>.jpg  poster for the video (middle frame), same size
#   <name>.png  image previews, fit within 720×720 (PNG keeps transparency)
# The template pages keep the full-size previews in public/templates/. Previews in the other brand
# (public/templates/light/, public/templates/dark/) get thumbs in public/thumbs/light/ and /dark/.
# Only rebuilds a thumb when its source is newer, so re-running is cheap.
#
#   scripts/build-gallery-thumbs.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/website/public/templates"
OUT="$ROOT/website/public/thumbs"
mkdir -p "$OUT"
FIT="scale='min(720,iw)':'min(720,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2"

one() {
  f="$1"; out="$2"; name="$(basename "${f%.*}")"
  case "$f" in
    *.mp4)
      if [ ! -f "$out/$name.mp4" ] || [ "$f" -nt "$out/$name.mp4" ]; then
        ffmpeg -loglevel error -y -i "$f" -an -vf "fps=30,$FIT" -c:v libx264 -preset slow -crf 30 -pix_fmt yuv420p -movflags +faststart "$out/$name.mp4"
        d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f")
        ffmpeg -loglevel error -y -ss "$(echo "$d / 2" | bc -l)" -i "$f" -frames:v 1 -vf "$FIT" -q:v 4 "$out/$name.jpg"
      fi ;;
    *.png|*.jpg)
      if [ ! -f "$out/$name.png" ] || [ "$f" -nt "$out/$name.png" ]; then
        ffmpeg -loglevel error -y -i "$f" -vf "$FIT" -compression_level 9 "$out/$name.png"
      fi ;;
  esac
}
export -f one
export FIT

for sub in "" light dark; do
  [ -d "$SRC/$sub" ] || continue
  mkdir -p "$OUT/$sub"
  find "$SRC/$sub" -maxdepth 1 -type f \( -name '*.mp4' -o -name '*.png' -o -name '*.jpg' \) -print0 \
    | xargs -0 -P "$(sysctl -n hw.ncpu 2>/dev/null || nproc)" -I{} bash -c 'one "$1" "$2"' _ {} "$OUT/$sub"
done

echo "$(find "$OUT" -type f | wc -l | tr -d ' ') thumbs in website/public/thumbs ($(du -sh "$OUT" | cut -f1)); full-size previews: $(du -sh "$SRC" | cut -f1)"
