// 各シーンの長さ：基本の長さと、ナレーション音声の長さ（＋余白）の長いほう
import manifest from "../../../public/voice/coin/manifest.json";
import { T_VAC } from "./physics";

const FPS = 30;
const PAD = 0.35;

export const NARRATION = manifest.lines;
export const VOICE_CREDIT = `VOICEVOX:${manifest.speakerName}`;

// 落下シーンは1.5倍速で、空気なしの硬貨が着地するところで終える
export const DROP_SPEED = 1.5;
const dropFrames = Math.round((T_VAC / DROP_SPEED) * FPS);

const base = [110, 75, dropFrames, 120, 100, 150, 130, 110, 110];

export const DUR = base.map((b, i) => Math.max(b, Math.ceil((NARRATION[i].seconds + PAD) * FPS)));
// 落下シーンが音声で延びた場合は、その長さで着地するよう速さを合わせる
export const DROP_RATE = T_VAC / (DUR[2] / FPS);
export const START = DUR.map((_, i) => DUR.slice(0, i).reduce((s, x) => s + x, 0));
export const TOTAL = DUR.reduce((s, x) => s + x, 0);
