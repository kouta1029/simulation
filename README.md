# シミュレーション動画

YouTube向けシミュレーション動画を [Remotion](https://www.remotion.dev/)（Reactで動画を作るツール）で制作するリポジトリです。
1本ごとに `src/videos/<動画名>/` にまとめ、`src/Root.tsx` に登録します。

## 使い方

```bash
npm i
npm run dev              # Remotion Studio でプレビュー（http://localhost:3000）
npm run render:checkout  # out/checkout-short-3d.mp4 に書き出し
npm run render:coin      # out/coin-short.mp4 に書き出し（壊れたコマの修正つきは docs/coin.md）
```

### ナレーションの作り直し（VOICEVOX）

VOICEVOX エンジンを起動して（例：`docker run -p 50021:50021 voicevox/voicevox_engine:cpu-latest`）、台本JSONを音声化します。

```bash
node scripts/voicevox.mjs scripts/narration-checkout.json public/voice/checkout
node scripts/voicevox.mjs scripts/narration-coin.json public/voice/coin
```

## 動画一覧

| 動画 | 形式 | 場所 | 台本・メモ |
|---|---|---|---|
| レジ1台 vs 4台（待ち行列） | ショート 1080×1920・約37秒（3D・BGMつき） | `src/videos/checkout/` | [docs/checkout.md](docs/checkout.md) |
| 300mのビルから1円玉（空気抵抗） | ショート 1080×1920・約24秒（3D・BGMつき） | `src/videos/coin/` | [docs/coin.md](docs/coin.md) |
| もし空気が1分だけ消えたら？（もしも系） | ショート 1080×1920・約42秒（ローポリ3D・文字だけ・BGMつき） | `src/videos/air/` | [docs/air.md](docs/air.md) |
| もし地球の自転が1秒だけ止まったら？（もしも系） | ショート 1080×1920・約40秒（ローポリ3D・文字だけ・BGMつき） | `src/videos/earth/` | [docs/earth.md](docs/earth.md) |
