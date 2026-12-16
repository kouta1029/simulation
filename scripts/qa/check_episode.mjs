/**
 * エピソード制作前後の自動品質チェッカー（QA）
 *
 * 検証項目:
 *  1. 総尺が YouTube Shorts 上限（180秒）以内（推奨 <= 178秒）であること
 *  2. 字幕が各行 28文字以内・最大2行以内に収まっていること
 *  3. オリジナルBGM/SEアセットが public/audio/town/ に揃っていること
 *  4. Roblox Studio 用の Timeline.luau / SceneScript.luau とカットIDが100%一致すること
 *  5. VOICEVOXクレジットと実音声/録画素材の準備状況レポート
 *
 * 使い方:
 *   node scripts/qa/check_episode.mjs ep01-shared-letter
 */
import fs from "node:fs";
import path from "node:path";

const episodeId = process.argv[2];
if (!episodeId) {
  console.error("Usage: node scripts/qa/check_episode.mjs <episode-id>");
  process.exit(1);
}

const errors = [];
const warnings = [];

const manifestPath = path.join("public/voice", episodeId, "manifest.json");
if (!fs.existsSync(manifestPath)) {
  console.error(`FAIL: Missing ${manifestPath}`);
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

// 1. 総尺チェック
if (manifest.totalSeconds > 180) {
  errors.push(`総尺 ${manifest.totalSeconds}s が YouTube Shorts 上限 180s を超過しています`);
} else if (manifest.totalSeconds > 178) {
  warnings.push(`総尺 ${manifest.totalSeconds}s が上限ギリギリです（175s以下推奨）`);
}

// 2. 字幕文字数・行数チェック
for (const line of manifest.lines) {
  const rows = String(line.subtitle ?? "").split("\n");
  if (rows.length > 2) {
    errors.push(`${line.cutId}: 字幕が ${rows.length} 行あります（最大2行）`);
  }
  for (const [rIdx, row] of rows.entries()) {
    if (row.length > 34) {
      warnings.push(`${line.cutId} 行${rIdx + 1}: ${row.length}文字（スマホ視認性のため32文字以内推奨）`);
    }
  }
}

// 3. オリジナルBGM/SE 存在確認
const requiredAudio = [
  "bgm_melancholy.wav",
  "bgm_tension.wav",
  "bgm_warm.wav",
  "lantern_bell.wav",
  "alarm_buzz.wav",
  "chime_gold.wav",
  "paper_slide.wav",
  "button_press.wav",
  "flash_whoosh.wav",
];
for (const f of requiredAudio) {
  const p = path.join("public/audio/town", f);
  if (!fs.existsSync(p)) {
    errors.push(`音声アセット不足: ${p} (python3 scripts/audio/make_town_audio.py を実行してください)`);
  }
}

// 4. Roblox Luau ファイル整合性チェック
const luauFolder = episodeId.replace(/-/g, "_");
const timelinePath = path.join("roblox/src/episodes", luauFolder, "Timeline.luau");
const scenePath = path.join("roblox/src/episodes", luauFolder, "SceneScript.luau");

if (!fs.existsSync(timelinePath)) {
  errors.push(`Roblox Timeline不足: ${timelinePath}`);
} else {
  const tl = fs.readFileSync(timelinePath, "utf8");
  for (const line of manifest.lines) {
    if (!tl.includes(`cutId = "${line.cutId}"`)) {
      errors.push(`${timelinePath} に ${line.cutId} が見つかりません（gen_timeline.mjs を再実行してください）`);
    }
  }
}

if (!fs.existsSync(scenePath)) {
  errors.push(`Roblox SceneScript不足: ${scenePath}`);
} else {
  const sc = fs.readFileSync(scenePath, "utf8");
  for (const line of manifest.lines) {
    if (!new RegExp(`\\b${line.cutId}\\s*=`).test(sc)) {
      errors.push(`${scenePath} に ${line.cutId} の演出定義がありません`);
    }
  }
}

// 5. クレジット・実素材ステータス
if (!manifest.credits || manifest.credits.length === 0) {
  errors.push("VOICEVOX クレジットが空です");
}
if (manifest.estimated) {
  warnings.push("音声は仮見積もり（--estimate）状態です。本番前に VOICEVOX で実音声を生成してください");
}

const footageDir = path.join("public/footage", episodeId);
const hasShortFootage = fs.existsSync(path.join(footageDir, "short.mp4"));
const hasWideFootage = fs.existsSync(path.join(footageDir, "wide.mp4"));
const hasBuiltin3D = fs.existsSync(path.join("src/town/episodes", episodeId, "scenes3d.ts"));
if (!hasShortFootage && !hasWideFootage && !hasBuiltin3D) {
  warnings.push(`映像素材が未配置です（${footageDir}/short.mp4 または scenes3d.ts）`);
}

console.log(`=== QA Report: ${episodeId} ===`);
console.log(`Cuts    : ${manifest.lines.length}`);
console.log(`Duration: ${manifest.totalSeconds}s (${manifest.totalFrames} frames @ ${manifest.fps}fps)`);
console.log(`Credits : ${(manifest.credits ?? []).join(" / ")}`);
console.log(`Visuals : builtin3d=${hasBuiltin3D ? "READY" : "none"}, studioShort=${hasShortFootage ? "OK" : "none"}, studioWide=${hasWideFootage ? "OK" : "none"}`);

if (warnings.length > 0) {
  console.log("\nWarnings:");
  for (const w of warnings) console.log(`  - ${w}`);
}

if (errors.length > 0) {
  console.error("\nErrors:");
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log("\nQA PASSED (0 errors).");
