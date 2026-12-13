// 各シーンの長さ：基本の長さと、ナレーション音声の長さ（＋余白）の長いほう
import manifest from "../../../public/voice/coin/manifest.json";
import { T_VAC } from "./physics";

const FPS = 30;
const PAD = 0.35;

export const NARRATION = manifest.lines;
export const VOICE_CREDIT = `VOICEVOX:${manifest.speakerName}`;

// 落下は1.5倍速。空気なしの硬貨が着地したら一時停止する
export const DROP_RATE = 1.5;
export const DROP_FRAMES = Math.round((T_VAC / DROP_RATE) * FPS);

const base = [90, 90, DROP_FRAMES + 45, 110, 120];

export const DUR = base.map((b, i) => Math.max(b, Math.ceil((NARRATION[i].seconds + PAD) * FPS)));
export const TOTAL = DUR.reduce((s, x) => s + x, 0);
