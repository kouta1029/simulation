// 動画で使う計算結果。走行の様子はシード付きで毎回同じ結果になる（決定論的）
import results from "./data/results.json";
import manifest from "../../../public/voice/traffic/manifest.json";
import script from "../../../scripts/narration-traffic.json";
import { ABSORB_FROM, BRAKE, RingRun, runRing } from "./sim";
import { RoadRun, runRoad } from "./sag";

export { results };

const L = 230;
const cache = new Map<string, RingRun>();
const memo = (key: string, f: () => RingRun) => {
  if (!cache.has(key)) cache.set(key, f());
  return cache.get(key)!;
};

/** 基本の実験：22台、1台が10秒後に1.5秒ブレーキ */
export const mainRun = () =>
  memo("main", () => runRing({ length: L, cars: 22, seed: 1, duration: 320, noise: 0.05, brake: BRAKE }));

/** 渋滞吸収車：150秒後から、11番の車だけ車間を2.5秒あける */
export const ABSORBER_CAR = 11;
export const absorberRun = () =>
  memo("abs", () =>
    runRing({
      length: L,
      cars: 22,
      seed: 1,
      duration: 330,
      noise: 0.05,
      brake: BRAKE,
      absorbers: [ABSORBER_CAR],
      absorberFrom: ABSORB_FROM,
    }),
  );

/** 台数をくらべる */
export const carsRun = (cars: number) =>
  memo(`cars${cars}`, () => runRing({ length: L, cars, seed: 1, duration: 200, noise: 0.05, brake: BRAKE }));

/** 全員の車間時間をくらべる */
export const gapRun = (T: number) =>
  memo(`gap${T}`, () => runRing({ length: L, cars: 22, seed: 1, duration: 320, noise: 0.05, brake: BRAKE, T }));

// ナレーション
export const NARRATION = manifest.lines;
export const VOICE_CREDIT = `VOICEVOX:${manifest.speakerName}`;
/** 字幕用の台本（manifest と同じ順番） */
export const NARRATION_TEXT = script.lines.map((l) => l.text);

/** ゆらぎなし（ブレーキの連鎖を見るため） */
export const cleanRun = () =>
  memo("clean", () => runRing({ length: L, cars: 22, seed: 1, duration: 60, noise: 0, brake: BRAKE }));

/** サグ（上り坂）のある直線道路。flow：1時間に入ってくる台数、compensate：坂でも速度を保つ */
export const sagRun = (flow: number, compensate = false) =>
  memoRoad(`sag${flow}${compensate}`, () => runRoad({ flow, seed: 1, duration: 900, compensate }));

const roadCache = new Map<string, RoadRun>();
const memoRoad = (key: string, f: () => RoadRun) => {
  if (!roadCache.has(key)) roadCache.set(key, f());
  return roadCache.get(key)!;
};
