// 各シーンの長さ：基本の長さと、ナレーション音声の長さ（＋余白）の長いほう
import manifest from "../../../public/voice/checkout/manifest.json";

const FPS = 30;
const PAD = 0.35; // 読み終わってから次へ移るまでの余白 [秒]

export const NARRATION = manifest.lines;
export const VOICE_CREDIT = `VOICEVOX:${manifest.speakerName}`;

const base = [90, 90, 300, 120, 90, 300, 120, 90];

export const DUR = base.map((b, i) =>
  Math.max(b, Math.ceil((NARRATION[i].seconds + PAD) * FPS)),
);
