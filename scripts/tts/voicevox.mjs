/**
 * 多話者対応 VOICEVOX 音声生成 & manifest.json 出力スクリプト。
 *
 * 使い方:
 *   # 実音声生成（VOICEVOXエンジンが http://localhost:50021 で起動中）
 *   node scripts/tts/voicevox.mjs src/town/episodes/ep01-shared-letter/narration.json public/voice/ep01-shared-letter
 *
 *   # 仮タイミング生成（VOICEVOX未起動時でも Remotion プレビュー / Roblox Timeline 検証が可能）
 *   node scripts/tts/voicevox.mjs --estimate src/town/episodes/ep01-shared-letter/narration.json public/voice/ep01-shared-letter
 */
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const estimateOnly = args.includes("--estimate");
const positional = args.filter((a) => !a.startsWith("--"));
const [scriptPath, outDir] = positional;

if (!scriptPath || !outDir) {
  console.error(
    "Usage: node scripts/tts/voicevox.mjs [--estimate] <narration.json> <outDir>",
  );
  process.exit(1);
}

const ENGINE = process.env.VOICEVOX_URL ?? "http://localhost:50021";
const FPS = 30;
const cfg = JSON.parse(fs.readFileSync(scriptPath, "utf8"));
fs.mkdirSync(outDir, { recursive: true });

/** 日本語文字数と句読点から自然な発話秒数を見積もる（--estimate 用） */
function estimateSeconds(text, speedScale = 1.05) {
  const clean = text.replace(/[「」『』（）()\s]/g, "");
  const pauses = (text.match(/[、。…—！？!?]/g) ?? []).length;
  const baseCharsPerSec = 5.9 * speedScale;
  const sec = clean.length / baseCharsPerSec + pauses * 0.16 + 0.35;
  return Math.max(1.4, +sec.toFixed(3));
}

const speakersMap = cfg.speakers ?? {};
const usedSpeakerNames = new Set();

const manifest = {
  episodeId: cfg.episodeId,
  fps: FPS,
  estimated: estimateOnly,
  credits: [],
  totalSeconds: 0,
  totalFrames: 0,
  lines: [],
};

let cursorSec = 0;

for (const [i, line] of cfg.lines.entries()) {
  const roleKey = line.role ?? cfg.defaultRole ?? "narrator";
  const speakerCfg = speakersMap[roleKey] ?? {
    id: cfg.speaker ?? 13,
    name: cfg.speakerName ?? "青山龍星",
    speedScale: cfg.speedScale ?? 1.06,
    pitchScale: 0,
    intonationScale: 1,
    volumeScale: cfg.volumeScale ?? 1.4,
  };

  usedSpeakerNames.add(speakerCfg.name);

  const speedScale = line.speedScale ?? speakerCfg.speedScale ?? 1.06;
  const pitchScale = line.pitchScale ?? speakerCfg.pitchScale ?? 0;
  const intonationScale = line.intonationScale ?? speakerCfg.intonationScale ?? 1;
  const volumeScale = line.volumeScale ?? speakerCfg.volumeScale ?? 1.4;
  const pauseAfter = line.pauseAfter ?? 0.35;
  const file = `${String(i + 1).padStart(2, "0")}.wav`;

  let speechSec = 0;
  let kana = "";

  if (estimateOnly) {
    speechSec = estimateSeconds(line.text, speedScale);
  } else {
    const qUrl = new URL(`${ENGINE}/audio_query`);
    qUrl.searchParams.set("text", line.text);
    qUrl.searchParams.set("speaker", String(speakerCfg.id));
    const qRes = await fetch(qUrl, { method: "POST" });
    if (!qRes.ok) {
      throw new Error(`audio_query failed (${qRes.status}) on line ${i + 1}`);
    }
    const query = await qRes.json();
    query.speedScale = speedScale;
    query.pitchScale = pitchScale;
    query.intonationScale = intonationScale;
    query.volumeScale = volumeScale;
    query.prePhonemeLength = 0.06;
    query.postPhonemeLength = 0.12;

    const sUrl = new URL(`${ENGINE}/synthesis`);
    sUrl.searchParams.set("speaker", String(speakerCfg.id));
    const sRes = await fetch(sUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(query),
    });
    if (!sRes.ok) {
      throw new Error(`synthesis failed (${sRes.status}) on line ${i + 1}`);
    }
    const wav = Buffer.from(await sRes.arrayBuffer());
    fs.writeFileSync(path.join(outDir, file), wav);

    const rate = wav.readUInt32LE(24);
    const channels = wav.readUInt16LE(22);
    speechSec = +((wav.length - 44) / (rate * channels * 2)).toFixed(3);
    kana = query.kana ?? "";
  }

  const durationSec = +(speechSec + pauseAfter).toFixed(3);
  const frames = Math.max(1, Math.round(durationSec * FPS));
  const startSec = +cursorSec.toFixed(3);
  cursorSec += durationSec;

  manifest.lines.push({
    index: i + 1,
    cutId: line.cutId,
    beat: line.beat,
    role: roleKey,
    speakerName: speakerCfg.name,
    text: line.text,
    subtitle: line.subtitle ?? line.text,
    file: estimateOnly ? null : file,
    speechSeconds: speechSec,
    pauseAfter,
    startSec,
    durationSec,
    frames,
    kana,
  });

  console.log(
    `${line.cutId} [${speakerCfg.name}] speech=${speechSec.toFixed(2)}s + pause=${pauseAfter.toFixed(2)}s -> ${frames}f`,
  );
}

manifest.credits = [...usedSpeakerNames].map((n) => `VOICEVOX:${n}`);
manifest.totalSeconds = +cursorSec.toFixed(3);
manifest.totalFrames = manifest.lines.reduce((acc, l) => acc + l.frames, 0);

fs.writeFileSync(
  path.join(outDir, "manifest.json"),
  JSON.stringify(manifest, null, 2) + "\n",
);
console.log(
  `\nDone (${estimateOnly ? "ESTIMATED" : "SYNTHESIZED"}): ${manifest.lines.length} cuts, total=${manifest.totalSeconds}s (${manifest.totalFrames}f)`,
);
