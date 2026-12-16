# 制作パイプライン＆技術アーキテクチャ設計書（Roblox Studio × Remotion ハイブリッド）

本家Robloxならではのビジュアル・アセット資産・ライティング品質（**Roblox Studio**）と、このリポジトリの音声同期・字幕・BGM・総集編の自動合成力（**Remotion + VOICEVOX + Python音声合成**）を組み合わせたハイブリッド制作パイプラインを採用する。

---

## 1. 役割分担と全体フロー（Audio-First パイプライン）

```text
[Step 1: このリポジトリ（クラウド / ローカル）]
  台本(narration.json)
    ├──▶ VOICEVOX 音声生成 ──▶ public/voice/<ep>/*.wav + manifest.json（各カット秒数確定）
    ├──▶ Python 独自BGM/SE合成 ──▶ public/audio/town/*.wav（権利クリア）
    └──▶ manifest.json から Roblox用タイムライン生成 ──▶ roblox/episodes/<ep>/Timeline.luau

[Step 2: ローカルPC（Win/Mac）の Roblox Studio]
  ベースプレース(TownStudio.rbxl) ＋ Rojo同期(roblox/)
    ├──▶ Future Lighting / R6アバター / UGC髪型・衣装 / 町マップで本家品質の3D演出
    ├──▶ Director.luau が manifest 秒数通りにカメラ・移動・表情・頭上バッジを自動再生
    └──▶ OBS等で録画（9:16 / 16:9 2パス自動収録、または高解像度1パス収録）
          ──▶ public/footage/<ep>/ へ配置

[Step 3: このリポジトリ（Remotion 仕上げ＆総集編化）]
  Remotion（EpisodeComposer / CompilationComposer）
    ├──▶ 録画素材 ＋ VOICEVOX音声 ＋ 3ムード独自BGM ＋ 専用SE をフレーム同期合成
    ├──▶ NotoSansJP 字幕・メモ拡大カード・カウンター・白フラッシュ・SAFE領域対応
    ├──▶ 複数話を束ねた16:9テーマ別総集編＋チャプター自動出力
    └──▶ ffmpeg loudnorm（-14 LUFS）で最終MP4書き出し
```

### なぜこの構成が品質と量産性を両立できるのか
- **「音声先録り → Luau自動演出」**：先にVOICEVOXで全カットの正確な秒数（`manifest.json`）を確定し、その秒数をそのまま Roblox Studio の `Timeline.luau` へ流し込むため、手動での尺合わせ・やり直しが激減する。
- **本家Roblox品質**：Future Lighting・Atmosphere・Bloom・本物のR6リグ＆アニメ・豊富なUGC髪型/衣装・Toolboxの町マップをそのまま使えるため、視聴者が0.5秒で認識するネイティブ品質になる。
- **仕上げと総集編は完全コード管理**：字幕の誤字修正・BGM音量・メモカード演出・16:9総集編の編成はすべてRemotion側で1コマンド再出力でき、Roblox Studioでの撮り直しを最小限に抑えられる。

---

## 2. ディレクトリ構成（計画）

```text
.
├── roblox/                            # ローカルPCの Roblox Studio と Rojo 同期するLuauコード
│   ├── default.project.json           # Rojo マッピング定義
│   ├── src/
│   │   ├── engine/
│   │   │   ├── Director.luau          # Timelineに従って全カットを自動再生・録画カウントダウン
│   │   │   ├── CameraRig.luau         # TweenServiceによる滑らかなドリー/パン/カット割り/俯瞰
│   │   │   ├── ActorRig.luau          # R6歩行/着座/メモ渡し/驚き/涙/ランタン掲げ制御
│   │   │   ├── BadgeUI.luau           # 頭上BillboardGui（ひらがな名・赤警報/金色点灯・共通文字ハイライト）
│   │   │   ├── LightingPresets.luau   # 朝・昼・夕焼け・夜・霧の境界・0時白フラッシュ
│   │   │   └── SafeFrameGuide.luau    # 16:9撮影時に9:16中央クロップ枠を確認するガイド（録画時はOFF）
│   │   └── episodes/
│   │       └── ep01_shared_letter/
│   │           ├── Timeline.luau      # scripts/roblox/gen_timeline.mjs で manifest.json から自動生成
│   │           └── SceneScript.luau   # 第1話のカメラ・キャラ配置・小道具・照明キュー定義
│   └── docs/
│       └── studio-setup.md            # TownStudio.rbxl の初期構築手順（Rojo・照明・アバター配置）
├── src/                               # Remotion（仕上げ・UI合成・総集編）
│   ├── Root.tsx                       # 各話ショート・総集編コンポジション登録
│   └── town/
│       ├── types.ts                   # EpisodeManifest / CutOverlay / CompilationSpec 型定義
│       ├── theme.ts                   # 9:16 / 16:9 解像度・SAFE領域・NotoSansJP・カラーパレット
│       ├── SubtitleOverlay.tsx        # 縦/横SAFE領域対応の字幕・フック見出し・クレジット
│       ├── StoryCards.tsx             # 101通目のメモ拡大カード・メモ通数カウンター・白フラッシュ
│       ├── EpisodeComposer.tsx        # 録画素材＋音声＋BGM＋SE＋2D演出の統合プレイヤー
│       ├── episodes/
│       │   └── ep01-shared-letter/
│       │       ├── config.ts          # 第1話のメタ情報・BGMムード・SE・カード演出タイムライン
│       │       └── durations.ts       # public/voice/ep01/manifest.json からフレーム数を自動算出
│       └── compilations/
│           ├── CompilationComposer.tsx # 複数話＋ノア幕間＋限定エピローグ＋チャプター出力
│           └── vol01-name-romance.ts
├── scripts/
│   ├── tts/
│   │   └── voicevox.mjs               # 多話者対応・話速/抑揚/余韻ポーズ制御・manifest.json出力
│   ├── roblox/
│   │   └── gen_timeline.mjs           # manifest.json → roblox/src/episodes/<ep>/Timeline.luau 生成
│   ├── audio/
│   │   └── make_town_audio.py         # 物悲しいオルゴール/ローファイBGM（3ムード）＋専用SE合成
│   └── qa/
│       ├── check_episode.mjs          # 字幕文字数・SAFE領域・総尺(<=178秒)・素材有無の自動検証
│       └── mix_loudnorm.sh            # ffmpeg で -14 LUFS へ仕上げ正規化
├── public/
│   ├── audio/town/                    # 合成済みオリジナルBGM・SE（権利クリア）
│   ├── voice/<ep>/                    # VOICEVOX WAV + manifest.json
│   └── footage/<ep>/                  # Roblox Studioで録画した映像素材（git管理外/.gitignore推奨）
└── docs/
    ├── channel-strategy.md
    ├── architecture.md
    └── episodes/
```

---

## 3. Roblox Studio 側の制作標準（品質と再現性の担保）

### 3.1 ベースプレース（`TownStudio.rbxl`）の共通アセット
1度だけローカルの Roblox Studio で土台プレースを作成し、全話で使い回す（マップの作り直しをなくし、チャンネルの世界観も統一する）。

- **ライティング設定**：
  - `Lighting.Technology = Future`（または ShadowMap + 適切なSunRays / Bloom / Atmosphere / ColorCorrection）
  - 時間帯プリセット（`LightingPresets.luau`）で `morning` / `day` / `sunset` / `night` / `registry_dark` をワンコール切替
- **共通ステージ（`Workspace/Stages/`）**：
  1. `TownStreet`：住宅街・歩道・街灯・横断歩道（ノアの冒頭/締め＆モブのルール実演）
  2. `SchoolHallway`：窓から光が差し込む廊下・ロッカー・教室入口
  3. `ParkBench`：夕焼けの公園・2.1m間隔の木製ベンチ・街路樹・遠景の観覧車
  4. `CeremonySquare`：16歳の相性判定式を行う広場・光る判定ゲート・群衆配置スポット
  5. `RegistryRoom`：町役場地下の静かな部屋・光る「改名機」端末・赤いスイッチ・壁掛け時計
- **共通キャラクター（`ReplicatedStorage/Characters/`）**：
  - **R6リグ標準**：Robloxクラシックの愛嬌と動きのキレが出るR6を採用（UGC髪型・服アクセサリーを装着）。
  - **案内人ノア**：濃紺ロングコート・つば広ハット・PointLight内蔵の琥珀色ランタンを装備した固定モデル。
  - **頭上名前バッジ（`BadgeUI.luau`）**：キャラの頭上 `BillboardGui` に日本語フォント（`SourceSansBold` / `NotoSans` 等）でひらがな名を表示。共通文字だけ赤く点滅させたり、クリア時に金色へ光らせるAPIを用意。

### 3.2 9:16 ショート ＆ 16:9 総集編の収録戦略
以下の2方式のどちらでも Remotion 側がそのまま受け取れる設計にする（推奨は **A. 2パス自動収録**）。

- **方式A：2パス自動収録（最高画質・推奨）**
  - `Director.luau` はタイムライン再生が完全自動なので、OBSで以下を1回ずつ流すだけ（約2分45秒×2）：
    1. 縦長ビューポート（`1080×1920`、カメラFOV広め）で再生録画 → `short.mp4`
    2. 横長ビューポート（`1920×1080`、シネマ画角）で再生録画 → `wide.mp4`
  - 画質劣化ゼロで、ショートも総集編も構図が最適化される。
- **方式B：高解像度 1パス収録（最速運用）**
  - `2560×1440`（16:9）で `SafeFrameGuide` の中央9:16枠内に主要2キャラが収まる構図で1回だけ録画 → `master.mp4`
  - Remotion側でショート時は中央クロップ（`1080×1920`相当）、総集編時はそのまま16:9で使用。

### 3.3 「AIスロップ見え」回避ルール
- 同一カット内での単調なズームイン／アウト連発を禁止し、**ワイド固定・横ドリー・肩越し・真上俯瞰・小道具クローズアップ**を `SceneScript.luau` で明確に指定する。
- StudioのUI（トップバー・チャット・プレイヤーリスト・マウスカーソル）は `StarterGui:SetCoreGuiEnabled(..., false)` で録画前に全非表示にする。
- 録画フレームレートは **30fps または 60fps 固定（CFR）**・高ビットレート（NVENC/Hardware H.264、15〜25Mbps）とし、カクつきを防ぐ。

---

## 4. 音声・BGM・ラウドネス パイプライン

### 4.1 VOICEVOX 多話者対応（`scripts/tts/voicevox.mjs`）
- 既存の `scripts/voicevox.mjs` を拡張し、行ごとに `speaker`・`speedScale`・`pitchScale`・`intonationScale`・`pauseAfter`（余韻の無音秒数）を指定可能にする。
- `manifest.json` には各カットの `startSec`・`durationSec`・`frames` を記録し、**Remotion と Roblox `Timeline.luau` の単一の信頼できる情報源（Single Source of Truth）**とする。

### 4.2 オリジナル感情ギャップBGM（`scripts/audio/make_town_audio.py`）
100%コード合成（権利クリア・Content IDリスクゼロ）でチャンネル固有の音響ブランドを確立する。

- `bgm_melancholy.wav`（メインテーマ）：78 BPM、物悲しいオルゴール旋律＋温かいローファイパッド
- `bgm_tension.wav`（儀式・タイムリミット）：低音ドローン＋時計の秒針パルス
- `bgm_warm.wav`（第2転の救い・再会）：メインテーマの長調寄り温かいエレピ展開
- 専用SE：`lantern_bell.wav`（ノア登場のサウンドロゴ）、`alarm_buzz.wav`（共通文字赤警報）、`chime_gold.wav`（金色クリア音）、`paper_slide.wav`（メモの滑る音）、`button_press.wav`（改名機スイッチ）、`flash_whoosh.wav`（0時の白フラッシュ）

### 4.3 ラウドネス正規化
- 書き出し後に `scripts/qa/mix_loudnorm.sh`（`ffmpeg loudnorm=I=-14:TP=-1.5:LRA=11`）を通し、YouTube推奨音量へ統一する。

---

## 5. 総集編（長尺 16:9）自動構成パイプライン

`src/town/compilations/CompilationComposer.tsx` により、蓄積した5〜8話の素材と設定を束ねて長尺特番を自動生成する。

```text
[オープニング（ノア挨拶・特番タイトル：10秒）]
  → [Episode 1（16:9・アウトロ短縮版）]
  → [ノアの幕間トーク①（7秒）]
  → [Episode 2（16:9・アウトロ短縮版）]
  → ...
  → [総集編限定エピローグ（人気キャラの「その後」2分間完全新作）]
  → [エンディング]
```

- ビルド時に各話の開始時間から **YouTube概要欄用チャプター（`00:00 ...`）を自動生成**する。

---

## 6. 1話あたりの制作ワークフロー

1. **台本作成**：`docs/episodes/<ep>.md` で7ビート構成とReframe整合性を確定
2. **音声＆タイムライン生成**：
   - `node scripts/tts/voicevox.mjs ...` → WAV + `manifest.json`
   - `node scripts/roblox/gen_timeline.mjs <ep>` → `roblox/src/episodes/<ep>/Timeline.luau`
3. **Roblox Studio で録画（ローカルPC）**：
   - `rojo serve` で最新スクリプトを `TownStudio.rbxl` へ同期 → プレイ再生で `Director.luau` を走らせOBS録画 → `public/footage/<ep>/` へ配置
4. **Remotion で仕上げ＆書き出し**：
   - `node scripts/qa/check_episode.mjs <ep>`（総尺・字幕・SAFE領域チェック）
   - `npx remotion render <EpisodeId> out/<ep>.raw.mp4`
   - `bash scripts/qa/mix_loudnorm.sh out/<ep>.raw.mp4 out/<ep>.mp4`
