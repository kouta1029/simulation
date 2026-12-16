# Roblox風ショート物語アニメ「この町では…」制作リポジトリ

日本語市場向け YouTube ショート物語アニメ（2分40秒〜2分55秒）およびテーマ別長尺総集編（16:9）を、**Roblox Studio × Remotion ハイブリッド**で制作するためのリポジトリです。

## ドキュメント

| ドキュメント | 内容 |
|---|---|
| [docs/channel-strategy.md](docs/channel-strategy.md) | チャンネル新方針・固定案内人「ノア」設定・7ビート脚本設計・総集編戦略 |
| [docs/architecture.md](docs/architecture.md) | Roblox Studio（Rojo / Luau自動演出）× Remotion 仕上げ・音声/BGMパイプライン設計 |
| [docs/episodes/ep01-shared-letter.md](docs/episodes/ep01-shared-letter.md) | 第1話「名前に1文字でも同じ文字があると、絶対に付き合えない町」企画・フル台本案 |

## 制作フロー概要

1. **音声先録り（VOICEVOX）**：台本JSONからナレーションWAVと `manifest.json`（各カットの確定秒数）を生成
2. **Roblox Studio 収録**：`manifest.json` から生成したタイムラインを Rojo 同期し、`Director.luau` で自動再生・録画
3. **Remotion 仕上げ＆総集編化**：録画素材・VOICEVOX音声・独自合成オルゴールBGM/SE・字幕・演出カードを統合し、`-14 LUFS` へ正規化して書き出し

## 開発コマンド

```bash
npm i
npm run dev    # Remotion Studio でプレビュー
npm run lint   # ESLint + TypeScript 型チェック
```

> 過去の3Dシミュレーション動画構成は Git タグ `archive/simulation-checkout` に退避済みです。
