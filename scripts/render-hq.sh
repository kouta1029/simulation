#!/usr/bin/env bash
# 高品質書き出し（GPU向け）。区切って書き出すので、途中で止まっても続きから再開できる。
#
# 使い方（例）:
#   scripts/render-hq.sh                         # TrafficLong を 1080p・高品質で out/hq/ に書き出す
#   COMP=TrafficTest3D SCALE=1 scripts/render-hq.sh
#
# 主な設定（環境変数）:
#   COMP      書き出すコンポジション（既定 TrafficLong）
#   OUT       出力フォルダ（既定 out/hq）。Colab では Google ドライブのフォルダを指定すると再開が楽
#   SCALE     解像度の倍率（既定 1 → 1920×1080。2 にすると 3840×2160）
#   GL        WebGL の描き方（既定 angle-egl。GPU が使えないときは swangle）
#   CHUNK     1区切りのフレーム数（既定 900 = 30秒）
#   CRF       画質（小さいほど高画質・大きいファイル。既定 14）
#   QUALITY   high（既定）か draft
#   CONCURRENCY  同時に描くタブ数（空なら Remotion の既定）
#   MAX_FRAMES   テスト用：先頭からこのフレーム数だけ書き出す
#   REMOTION_ARGS  その他 remotion に渡す引数（例: --browser-executable=...）
set -euo pipefail

COMP="${COMP:-TrafficLong}"
OUT="${OUT:-out/hq}"
SCALE="${SCALE:-1}"
GL="${GL:-angle-egl}"
CHUNK="${CHUNK:-900}"
CRF="${CRF:-14}"
QUALITY="${QUALITY:-high}"
CONCURRENCY="${CONCURRENCY:-}"
MAX_FRAMES="${MAX_FRAMES:-}"
read -r -a EXTRA <<< "${REMOTION_ARGS:-}"

mkdir -p "$OUT/chunks"

TOTAL=$(npx remotion compositions "${EXTRA[@]}" 2>/dev/null | awk -v c="$COMP" '$1 == c { print $4 }')
if [ -z "$TOTAL" ]; then
  echo "コンポジション $COMP が見つかりません" >&2
  exit 1
fi
if [ -n "$MAX_FRAMES" ] && [ "$MAX_FRAMES" -lt "$TOTAL" ]; then TOTAL="$MAX_FRAMES"; fi
echo "$COMP: $TOTAL フレームを ${CHUNK} フレームずつ書き出します（倍率 ${SCALE}・$GL・$QUALITY）"

COMMON=(--scale="$SCALE" --gl="$GL" --props="{\"quality\":\"$QUALITY\"}" "${EXTRA[@]}")
if [ -n "$CONCURRENCY" ]; then COMMON+=(--concurrency="$CONCURRENCY"); fi

# 1. 映像（音なし）を区切って書き出す。できている区切りは飛ばす
: > "$OUT/list.txt"
for ((s = 0; s < TOTAL; s += CHUNK)); do
  e=$((s + CHUNK - 1))
  if [ "$e" -ge "$TOTAL" ]; then e=$((TOTAL - 1)); fi
  f="$OUT/chunks/$(printf '%06d' "$s").mp4"
  echo "file '$(realpath "$f")'" >> "$OUT/list.txt"
  if [ -s "$f" ]; then
    echo "済み: $f"
    continue
  fi
  echo "書き出し: フレーム $s〜$e"
  npx remotion render "$COMP" "$f.part.mp4" --frames="$s-$e" --muted \
    --image-format=png --crf="$CRF" --x264-preset=slow --color-space=bt709 \
    "${COMMON[@]}"
  mv "$f.part.mp4" "$f"
done

# 2. 音声をまとめて書き出す（区切りごとに音を作ると、つなぎ目で音が途切れることがあるため）
if [ ! -s "$OUT/audio.wav" ]; then
  npx remotion render "$COMP" "$OUT/audio.wav" --codec=wav --frames="0-$((TOTAL - 1))" "${EXTRA[@]}"
fi

# 3. つなげて音を合わせる（映像は再圧縮しない）
FINAL="$OUT/$COMP.mp4"
npx remotion ffmpeg -y -hide_banner -loglevel error \
  -f concat -safe 0 -i "$OUT/list.txt" -i "$OUT/audio.wav" \
  -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -movflags +faststart -shortest "$FINAL"
echo "完成: $FINAL"
