// VOICEVOX エンジン（http://localhost:50021）で台本を音声化する。
// 使い方: node scripts/voicevox.mjs scripts/narration-checkout.json public/voice/checkout
import fs from "node:fs";
import path from "node:path";

const [, , scriptPath, outDir] = process.argv;
const ENGINE = process.env.VOICEVOX_URL ?? "http://localhost:50021";
const cfg = JSON.parse(fs.readFileSync(scriptPath, "utf8"));
fs.mkdirSync(outDir, { recursive: true });

const manifest = { speakerName: cfg.speakerName, lines: [] };
for (const [i, line] of cfg.lines.entries()) {
  const q = new URL(`${ENGINE}/audio_query`);
  q.searchParams.set("text", line.text);
  q.searchParams.set("speaker", cfg.speaker);
  const query = await (await fetch(q, { method: "POST" })).json();
  query.speedScale = cfg.speedScale ?? 1;
  query.volumeScale = cfg.volumeScale ?? 1;
  query.prePhonemeLength = 0.05;
  query.postPhonemeLength = 0.1;
  const s = new URL(`${ENGINE}/synthesis`);
  s.searchParams.set("speaker", cfg.speaker);
  const wav = Buffer.from(
    await (
      await fetch(s, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(query),
      })
    ).arrayBuffer(),
  );
  const file = `${String(i + 1).padStart(2, "0")}.wav`;
  fs.writeFileSync(path.join(outDir, file), wav);
  // WAV: 44バイトのヘッダのあと 16bit モノラル
  const rate = wav.readUInt32LE(24);
  const channels = wav.readUInt16LE(22);
  const seconds = (wav.length - 44) / (rate * channels * 2);
  manifest.lines.push({ scene: line.scene, file, seconds: +seconds.toFixed(3), kana: query.kana });
  console.log(file, seconds.toFixed(2) + "s", query.kana);
}
fs.writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
