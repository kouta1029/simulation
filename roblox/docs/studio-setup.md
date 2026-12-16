# Roblox Studio ベースプレース（`TownStudio.rbxl`）セットアップ＆収録ガイド

ローカルPC（Windows / macOS）の Roblox Studio で本家品質の3D映像を収録し、このリポジトリの Remotion で仕上げ合成するための手順書です。

---

## 1. 初回セットアップ（1回のみ・約15分）

### 1.1 ツール導入
1. **Roblox Studio** をインストール
2. **Rojo**（コード同期ツール）をインストール：
   - CLI（ローカルPC）：`cargo install rojo` または [Rojo Releases](https://github.com/rojo-rbx/rojo/releases) からバイナリ配置
   - Roblox Studio プラグイン：Creator Store から公式 **Rojo** プラグインをインストール
3. **OBS Studio**（画面録画用）をインストール

### 1.2 ベースプレース `TownStudio.rbxl` の構築
新規 Baseplate プレースを開き、以下を作成して `TownStudio.rbxl` としてローカル保存します。

1. **Lighting 設定**：
   - `Lighting.Technology` = `Future`（または `ShadowMap`）
2. **ステージ配置（`Workspace/Stages` フォルダ配下）**：
   Toolbox の無料町マップ・学校・公園モデルを以下の座標中心に配置（各ステージ200スタッド離すことで映り込みを防止）：
   - `TownStreet`：`(0, 0, 0)`（街灯・歩道・住宅）
   - `SchoolHallway`：`(200, 0, 0)`（窓のある廊下）
   - `ParkBench`：`(400, 0, 0)`（ベンチ中心 `(400, 2, 0)`・街路樹・遠景の観覧車）
   - `CeremonySquare`：`(600, 0, 0)`（広場＋光る判定ゲート）
   - `RegistryRoom`：`(800, 0, 0)`（暗い部屋＋光る改名機端末＋赤いボタン）
3. **共通キャラクター配置（`Workspace/Actors` フォルダ配下）**：
   Avatar Rig Builder（**R6**）で以下のモデルを作成し、UGC髪型・衣装を装着（`HumanoidRootPart.Anchored = true`）：
   - `Noah`（濃紺ロングコート・つば広ハット・右手に PointLight 付きランタン）
   - `Haru`（淡いブルーのパーカー・短め黒髪）
   - `Haruka`（クリーム色カーディガン・茶髪ボブ）
   - `Ren`（グレーのブレザー）
   - `MobSakura` / `MobRiku`（モブ生徒2体）

---

## 2. 収録手順（1話あたり約10分）

1. **音声＆Robloxタイムライン生成（Audio-First）**：
   ```bash
   # VOICEVOX起動中に実音声を生成
   node scripts/tts/voicevox.mjs src/town/episodes/ep01-shared-letter/narration.json public/voice/ep01-shared-letter
   # manifest.json から Timeline.luau を自動生成
   node scripts/roblox/gen_timeline.mjs ep01-shared-letter
   ```
2. **Rojo 同期**：
   ```bash
   cd roblox && rojo serve
   ```
   Roblox Studio で `TownStudio.rbxl` を開き、Rojo プラグインで **Connect**。
3. **OBS で録画**：
   - 録画設定：30fps（または60fps）固定、H.264、ビットレート 18〜25 Mbps
   - **方式A（2パス自動収録・最高画質）**：
     - `roblox/src/client/DirectorRunner.client.luau` の `ASPECT_MODE = "short"` にし、Studio のビューポートを縦長（`1080×1920` 比率）に調整 → **Play（F5）** → 3秒カウントダウンと同時に OBS 録画開始 → `public/footage/ep01-shared-letter/short.mp4` に保存
     - 総集編用に `ASPECT_MODE = "wide"` に変更し、横長（`1920×1080`）で同様に録画 → `public/footage/ep01-shared-letter/wide.mp4` に保存
   - **方式B（1パス収録）**：
     - `2560×1440`（16:9）で1回だけ録画し、`public/footage/ep01-shared-letter/wide.mp4` に配置（`short.mp4` が未配置の場合、Remotion 側で自動的に `wide.mp4` を中央9:16クロップして使用します）
4. **Remotion で仕上げ＆書き出し**：
   ```bash
   node scripts/qa/check_episode.mjs ep01-shared-letter
   npx remotion render Ep01-Short out/ep01-short.raw.mp4
   bash scripts/qa/mix_loudnorm.sh out/ep01-short.raw.mp4 out/ep01-short.mp4
   ```
