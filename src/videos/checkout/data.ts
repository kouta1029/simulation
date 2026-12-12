// 映像で使うシミュレーション結果。モジュール読み込み時に一度だけ計算する。
import { makeArrivals, monteCarlo, Scenario, SERVICE_MEAN, simulate, stats } from "./sim";

export const RUN_SECONDS = 30 * 60; // 各比較は開店から30分間

// --- 比較1：レジ1台 vs 4台（客は1時間に50人） ---
export const PART1 = {
  perHour: 50,
  a: { registers: 1, mode: "lanes" } as Scenario,
  b: { registers: 4, mode: "lanes" } as Scenario,
  // 映像に使う1回分：1台の店の平均待ち・最長待ちが1000回平均に最も近い回（seed 1〜999 から）。
  // この回の4台の店は待ち0秒。これは1000回中845回と同じ、ふつうの結果。
  seed: 347,
};

// --- 比較2：4台で「レジごとに4列」vs「1列に並んで空いたレジへ」（混雑時：1時間に200人） ---
export const PART2 = {
  perHour: 200,
  a: { registers: 4, mode: "lanes" } as Scenario,
  b: { registers: 4, mode: "single-line" } as Scenario,
  // 映像に使う1回分：4つの数字（両店の平均・最長）の1000回平均からのずれの合計が最小の回
  seed: 157,
};

const run = (p: typeof PART1) => {
  const { list } = makeArrivals(p.seed, p.perHour, RUN_SECONDS);
  const a = simulate(list, p.a, p.seed);
  const b = simulate(list, p.b, p.seed);
  return { a, b, statsA: stats(a), statsB: stats(b) };
};

export const run1 = run(PART1);
export const run2 = run(PART2);

/** 店員の忙しさ（稼働率）= 客の数 × 平均会計時間 ÷ レジ台数 */
export const utilization = (perHour: number, registers: number) =>
  (perHour * SERVICE_MEAN) / 3600 / registers;

/** 4台の店で、30分間だれも待たなかった回の割合（1000回中） */
export const zeroWaitShare1 = (() => {
  let zero = 0;
  for (let i = 0; i < 1000; i++) {
    const { list } = makeArrivals(1000 + i, PART1.perHour, RUN_SECONDS);
    if (stats(simulate(list, PART1.b, 7 + i)).max === 0) zero++;
  }
  return zero / 1000;
})();

export const mc1 = monteCarlo(PART1.perHour, RUN_SECONDS, PART1.a, PART1.b, 1000);
export const mc2 = monteCarlo(PART2.perHour, RUN_SECONDS, PART2.a, PART2.b, 1000);

/** 1台の行列が一番長くなった時刻（冒頭フックで見せる） */
export const peakTime1 = (() => {
  let best = 0,
    bestT = 0;
  for (let t = 0; t < RUN_SECONDS; t += 5) {
    const n = run1.a.filter((c) => c.arrive <= t && c.start > t).length;
    if (n > best) {
      best = n;
      bestT = t;
    }
  }
  return bestT;
})();

/** 比較2で「短い列を選ぶ」店の待ちが一番長い人がいた時刻（結果2の背景で見せる） */
export const peakTime2 = (() => {
  let best = 0,
    bestT = 0;
  for (let t = 0; t < RUN_SECONDS; t += 5) {
    const n = run2.a.filter((c) => c.arrive <= t && c.start > t).length;
    if (n > best) {
      best = n;
      bestT = t;
    }
  }
  return bestT;
})();
