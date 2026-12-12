// 映像で使うシミュレーション結果。モジュール読み込み時に一度だけ計算する。
import { makeArrivals, monteCarlo, Scenario, simulate, stats } from "./sim";

export const RUN_SECONDS = 30 * 60; // 各比較は開店から30分間

// --- 比較1：レジ1台 vs 4台（客は1時間に50人） ---
export const PART1 = {
  perHour: 50,
  a: { registers: 1, mode: "lanes" } as Scenario,
  b: { registers: 4, mode: "lanes" } as Scenario,
  // 映像に使う1回分。1000回平均に最も近い回を選んだ（演出のための当たり回ではない）
  seed: 232,
};

// --- 比較2：4台で「レジごとに4列」vs「1列に並んで空いたレジへ」（混雑時：1時間に200人） ---
export const PART2 = {
  perHour: 200,
  a: { registers: 4, mode: "lanes" } as Scenario,
  b: { registers: 4, mode: "single-line" } as Scenario,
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
