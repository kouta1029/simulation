# シミュレーション動画

YouTube向けシミュレーション動画を [Remotion](https://www.remotion.dev/)（Reactで動画を作るツール）で制作するリポジトリです。
1本ごとに `src/videos/<動画名>/` にまとめ、`src/Root.tsx` に登録します。

## 使い方

```bash
npm i
npm run dev              # Remotion Studio でプレビュー（http://localhost:3000）
npm run render:checkout  # out/checkout-short.mp4 に書き出し
npm run render:traffic   # out/traffic-long.mp4 に書き出し（3D・約30分かかる）
```

### ナレーションの作り直し（VOICEVOX）

VOICEVOX エンジンを起動して（例：`docker run -p 50021:50021 voicevox/voicevox_engine:cpu-latest`）、台本JSONを音声化します。

```bash
node scripts/voicevox.mjs scripts/narration-checkout.json public/voice/checkout
```

## 動画一覧

| 動画 | 形式 | 場所 | 台本・メモ |
|---|---|---|---|
| レジ1台 vs 4台（待ち行列） | ショート 1080×1920・約46秒 | `src/videos/checkout/` | [docs/checkout.md](docs/checkout.md) |
| なぜ何もない道で渋滞が起きるのか（3D） | 長尺 1920×1080・約5分50秒 | `src/videos/traffic/` | [docs/traffic.md](docs/traffic.md) |
