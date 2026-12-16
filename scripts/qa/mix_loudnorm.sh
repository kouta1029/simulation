#!/usr/bin/env bash
# Remotion 書き出し済みMP4の音声を YouTube 推奨の -14 LUFS（ピーク -1.5 dBTP）へ正規化する。
# 使い方: bash scripts/qa/mix_loudnorm.sh out/ep01-short.raw.mp4 out/ep01-short.mp4
set -euo pipefail

IN_FILE="${1:-}"
OUT_FILE="${2:-}"

if [[ -z "$IN_FILE" || -z "$OUT_FILE" ]]; then
  echo "Usage: bash scripts/qa/mix_loudnorm.sh <input.mp4> <output.mp4>" >&2
  exit 1
fi

if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "Error: ffmpeg is not installed." >&2
  exit 1
fi

mkdir -p "$(dirname "$OUT_FILE")"

ffmpeg -y -i "$IN_FILE" \
  -c:v copy \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11" \
  -c:a aac -ar 48000 -b:a 192k \
  -movflags +faststart \
  "$OUT_FILE"

echo "Normalized audio to -14 LUFS -> $OUT_FILE"
