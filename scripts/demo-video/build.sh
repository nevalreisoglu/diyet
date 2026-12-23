#!/usr/bin/env bash
# Demo videosunu baştan üretir: örnek veri sunucusu + uygulama + kayıt + MP4.
# Gerekenler: node, ffmpeg, genel kurulu playwright (chromium). Depo kökünde `npm ci` yapılmış olmalı.
set -euo pipefail
cd "$(dirname "$0")"
ROOT="$(cd ../.. && pwd)"
OUT="${1:-$ROOT/demo-video}"
export DEMO_TODAY="${DEMO_TODAY:-$(date +%F)}"
mkdir -p "$OUT"
node mock-backend.mjs > "$OUT/mock.log" 2>&1 & MOCK=$!
(cd "$ROOT" && VITE_SUPABASE_URL=http://localhost:54321 npx vite --host 127.0.0.1 --port 5173 --strictPort > "$OUT/vite.log" 2>&1) & VITE=$!
trap 'kill $MOCK $VITE 2>/dev/null || true' EXIT
sleep 8
node record.mjs "$OUT"
(cd "$OUT" && ffmpeg -y -loglevel error -f concat -safe 0 -i frames.txt -f lavfi -i anullsrc=r=48000:cl=stereo \
  -vf "fps=30,format=yuv420p" -c:v libx264 -preset slow -crf 18 -c:a aac -b:a 96k -shortest -movflags +faststart beslenme-gunlugu-demo.mp4)
rm -rf "$OUT/frames" "$OUT/frames.txt"
echo "Hazır: $OUT/beslenme-gunlugu-demo.mp4"
