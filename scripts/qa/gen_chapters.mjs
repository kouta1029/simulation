/**
 * 総集編用の YouTube 概要欄チャプター一覧（00:00 ...）を manifest.json から自動生成する。
 *
 * 使い方:
 *   node scripts/qa/gen_chapters.mjs ep01-shared-letter
 */
import fs from "node:fs";
import path from "node:path";

const episodeIds = process.argv.slice(2);
if (episodeIds.length === 0) {
  console.error("Usage: node scripts/qa/gen_chapters.mjs <episode-id-1> [episode-id-2 ...]");
  process.exit(1);
}

const FPS = 30;
const INTRO_FRAMES = 7 * FPS;
const INTERLUDE_FRAMES = 5 * FPS;

const fmt = (frames) => {
  const sec = Math.floor(frames / FPS);
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

let cursor = INTRO_FRAMES;
console.log("00:00 オープニング（町の記録係・ノア）");

for (const [idx, epId] of episodeIds.entries()) {
  const manifestPath = path.join("public/voice", epId, "manifest.json");
  if (!fs.existsSync(manifestPath)) {
    console.error(`Missing manifest: ${manifestPath}`);
    process.exit(1);
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const lines = manifest.lines.length > 1 ? manifest.lines.slice(0, -1) : manifest.lines;
  const epFrames = lines.reduce((sum, l) => sum + l.frames, 0);

  const narrationPath = path.join("src/town/episodes", epId, "narration.json");
  let title = epId;
  if (fs.existsSync(narrationPath)) {
    const nar = JSON.parse(fs.readFileSync(narrationPath, "utf8"));
    title = nar.title ?? epId;
  }

  console.log(`${fmt(cursor)} 第${idx + 1}話：${title}`);
  cursor += epFrames + INTERLUDE_FRAMES;
}

console.log(`${fmt(cursor)} 総集編限定エピローグ`);
