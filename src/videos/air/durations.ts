import manifest from "../../../public/voice/air/manifest.json";

const FPS = 30;
const PAD = 0.4;

export const NARRATION = manifest.lines;
export const VOICE_CREDIT = `VOICEVOX:${manifest.speakerName}`;

const base = [120, 110, 95, 110, 120, 110, 135];
export const DUR = base.map((b, i) => Math.max(b, Math.ceil((NARRATION[i].seconds + PAD) * FPS)));
export const START = DUR.map((_, i) => DUR.slice(0, i).reduce((s, x) => s + x, 0));
export const TOTAL = DUR.reduce((s, x) => s + x, 0);
