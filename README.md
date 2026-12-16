# Roblox風ショート物語アニメ「この町では…」制作リポジトリ

日本語市場向け YouTube ショート物語アニメ（約2分45秒〜2分56秒）およびテーマ別長尺総集編（16:9）を、**Roblox Studio × Remotion ハイブリッド**で制作するためのリポジトリです。

## ドキュメント

| ドキュメント | 内容 |
|---|---|
| [docs/channel-strategy.md](docs/channel-strategy.md) | チャンネル新方針・固定案内人「ノア」設定・7ビート脚本設計・総集編戦略 |
| [docs/architecture.md](docs/architecture.md) | Roblox Studio（Rojo / Luau自動演出）× Remotion 仕上げ・音声/BGMパイプライン設計 |
| [roblox/docs/studio-setup.md](roblox/docs/studio-setup.md) | ローカルPCでの `TownStudio.rbxl` 初期構築・Rojo同期・OBS収録ガイド |
| [docs/episodes/ep01-shared-letter.md](docs/episodes/ep01-shared-letter.md) | 第1話「名前に1文字でも同じ文字があると、絶対に付き合えない町」企画・フル台本案 |

## 第1話 制作コマンド（Audio-First パイプライン）

```bash
npm ci

# 1. 権利クリア独自BGM（3ムード）＆効果音（6種）を生成
npm run audio:town

# 2. VOICEVOXで実音声＋Roblox用 Timeline.luau を生成（VOICEVOXエンジン起動時）
npm run ep01:voice
# （VOICEVOX未起動時の仮タイミング確認用: npm run ep01:estimate）

# 3. 品質チェック（総尺 <= 180秒・字幕・Luauカット整合性）
npm run ep01:qa

# 4. ローカルPCの Roblox Studio で収録（詳細は roblox/docs/studio-setup.md）
#    録画した short.mp4 / wide.mp4 を public/footage/ep01-shared-letter/ に配置し、
#    src/town/episodes/ep01-shared-letter/config.ts の footageFiles を有効化

# 5. Remotion プレビュー＆書き出し
npm run dev                  # Remotion Studio でプレビュー（録画前でもストーリーボード表示可能）
npm run render:ep01-short    # 9:16 ショート書き出し
npm run render:ep01-wide     # 16:9 横型書き出し
npm run render:vol01         # 16:9 テーマ別総集編書き出し
bash scripts/qa/mix_loudnorm.sh out/ep01-short.raw.mp4 out/ep01-short.mp4
```

> 過去の3Dシミュレーション動画構成は Git タグ `archive/simulation-checkout` に退避済みです。
