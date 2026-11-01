#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"
OUT=../client/public/videos
REMOTION=./node_modules/.bin/remotion
mkdir -p "$OUT" out

for lang in uk en pl ro; do
  "$REMOTION" render "HowTo-$lang" "out/master-$lang.mp4" --codec=h264 --crf=10 --scale=0.75 --log=error --concurrency=2
  "$REMOTION" ffmpeg -y -i "out/master-$lang.mp4" -c:v libaom-av1 -crf 40 -b:v 0 -cpu-used 5 -row-mt 1 -pix_fmt yuv420p -an "$OUT/howto-$lang.webm" -loglevel error
  "$REMOTION" ffmpeg -y -i "out/master-$lang.mp4" -c:v libx264 -crf 33 -preset slow -pix_fmt yuv420p -movflags +faststart -an "$OUT/howto-$lang.mp4" -loglevel error
  "$REMOTION" still "HowTo-$lang" "out/poster-$lang.png" --frame=0 --scale=0.75 --log=error --concurrency=1
  python -c "from PIL import Image; Image.open('out/poster-$lang.png').save('$OUT/howto-$lang.webp', 'WEBP', quality=80, method=6)"
done

ls -la "$OUT"
