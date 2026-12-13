// EXP-001 本編で映像に使う計算（どのタブでも同じ結果になる。重いので1回だけ計算して使い回す）
import manifest from "../../../public/voice/exp001/manifest.json";
import script from "../../../scripts/narration-exp001.json";
import sweepJson from "./data/sweep.json";
import { CityConfig, CityRun, runCity } from "./city";

export const N = 8;
export const SPACING = 150;

const cache = new Map<string, CityRun>();
const memo = (key: string, cfg: CityConfig) => {
  if (!cache.has(key)) cache.set(key, runCity(cfg));
  return cache.get(key)!;
};

/** 通常時（1200台）：信号あり／信号ゼロ。300秒走らせてから40秒を10Hzで記録 */
export const BASE_WARM = 300;
export const baseRun = (control: "signal" | "aim") =>
  memo(`base-${control}`, {
    n: N,
    spacing: SPACING,
    vehicles: 1200,
    control,
    latency: 0.1,
    loss: 0,
    duration: BASE_WARM + 42,
    seed: 5,
    record: { from: BASE_WARM, to: BASE_WARM + 41, hz: 10 },
  });

/** 2800台の街が止まっていく様子（最初から16分、1Hzで記録） */
export const GRID_SECONDS = 960;
export const gridRun = () =>
  memo("grid", {
    n: N,
    spacing: SPACING,
    vehicles: 2800,
    control: "aim",
    latency: 0.1,
    loss: 0,
    duration: GRID_SECONDS,
    seed: 1,
    record: { from: 0, to: GRID_SECONDS, hz: 1 },
  });

/** 出入りのある街に 3200 台が入ろうとする：A＝制限なし、B＝街の中を1200台まで */
export const AB_SECONDS = 960;
export const abRun = (gate: boolean) =>
  memo(`ab-${gate}`, {
    n: N,
    spacing: SPACING,
    vehicles: 3200,
    control: "aim",
    latency: 0.1,
    loss: 0,
    duration: AB_SECONDS,
    seed: 1,
    demand: { dwell: 60, maxActive: gate ? 1200 : undefined },
    record: { from: 0, to: AB_SECONDS, hz: 1 },
  });

/** 時刻 t 以前で最も新しい記録（指標） */
export const sampleAt = (run: CityRun, t: number) => {
  let s = run.samples[0];
  for (const x of run.samples) {
    if (x.t > t) break;
    s = x;
  }
  return s;
};

// ---------------------------------------------------------------- 一括実験の結果とナレーション
export type SweepRow = { label: string; x: number; flow: number; flowSd: number; speed: number; trips: number; gridlock: number };
export const SWEEP = sweepJson as unknown as { gate: number; results: Record<string, SweepRow[]> };

export const NARRATION = manifest.lines;
export const NARRATION_TEXT = (script.lines as { text: string; sub?: string }[]).map((l) => l.sub ?? l.text);
export const VOICE_CREDIT = `VOICEVOX:${manifest.speakerName}`;
