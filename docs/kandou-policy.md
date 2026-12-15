# 感動ストーリー シリーズ 方針書

「もしも〜」とは別のシリーズ。ゲーム理論は使わない。登場人物・背景セット・声・台本→動画の仕組みは「もしも〜」と共通で、台本の `"series": "kandou"` で切り替える。

## 方針
| 項目 | 方針 |
|---|---|
| 型 | 日常 → すれ違い（**悪い予想をさせる**）→ **ひっくり返し** → あたたかい結末。結末が読める話は作らない |
| タイトル | 「もしも」は付けない。気になる1文（例：「ゆっくりでいいよ」が言えなかった日） |
| 締め | 皮肉のハンコではなく**手書き風メッセージカード**（`kind: "message"`）。A/Bではなく**自由に答えられる問いかけ**（`kind: "ask"`）でコメントを促す |
| 長さ | 60〜120秒 |
| 声 | ナレーションは冥鳴ひまり（1.05倍・落ち着いた声）。登場人物は体型ごとの割り当て（`src/lib/moshimo/voices.json`） |
| 音楽 | ゆっくりのピアノ風（`scripts/audio/make_kandou_audio.py` でコードから合成。外部素材なし） |
| 表現 | 死別などは直接描かない。フィクションと明記 |

## 台本で使えるもの（もしもシリーズに加えて）
- `series: "kandou"`：choices・stamp は不要。タイトルは冒頭だけ出す（本編中は出さない）
- `tint: "sepia"` / `"none"`：思い出の場面をセピア色＋四隅を暗くする。書かなければ前の場面のまま。最後は冒頭の色味に戻ってループ
- `kind: "message"` ＋ `message`：手書き風フォント（Klee One）の便せんカード。ナレーションが読む
- `props`：食卓（`table`、高さ低め）・いす（`chair`）を置ける
- 小物：`scarf`（マフラーの色）、スプーン（cast の `spoon: true`、acts の `spoon`・`pick`）
- 動作：`eat`（食べる）・`shakyeat`（震えて食べる）・`drop`（スプーンを落とす）・`pickup`（座ったまま拾う）。座る系の動作のあとは座ったままになる

## 作り方
1. `src/videos/kandou/<名前>/script.json` を書く（`yukkuri` をまねる）。
2. 声：`python3 scripts/moshimo_voice.py src/videos/kandou/<名前>/script.json <名前>`
3. `story.ts` を作り、`src/Root.tsx` の「Kandou」フォルダに登録。
4. 書き出し：`npx remotion render Kandou-<名前> out/kandou/<名前>.mp4 --gl=swangle`
