# シミュレーション動画

YouTube向けシミュレーション動画を [Remotion](https://www.remotion.dev/)（Reactで動画を作るツール）で制作するリポジトリです。
1本ごとに `src/videos/<動画名>/` にまとめ、`src/Root.tsx` に登録します。

## 使い方

```bash
npm i
npm run dev              # Remotion Studio でプレビュー（http://localhost:3000）
npm run render:checkout  # out/checkout-short.mp4 に書き出し
```

## 動画一覧

| 動画 | 形式 | 場所 | 台本・メモ |
|---|---|---|---|
| レジ1台 vs 4台（待ち行列） | ショート 1080×1920・40秒 | `src/videos/checkout/` | [docs/checkout.md](docs/checkout.md) |
