// レジ待ち行列の離散イベントシミュレーション。
// 映像に出る数字はすべてここで計算した結果（手で決めた値はない）。

export type Customer = {
  id: number;
  arrive: number; // 到着時刻 [秒]
  service: number; // 会計にかかる時間 [秒]
  start: number; // 会計開始 [秒]
  end: number; // 会計終了 [秒]
  register: number; // 担当したレジ
  lane: number; // 並んだ列（1列並びなら -1）
};

export type Mode = "lanes" | "single-line";

export type Scenario = {
  registers: number;
  mode: Mode; // lanes: レジごとに列（到着時に一番短い列へ）, single-line: 1列に並び空いたレジへ
};

/** 再現性のある乱数（mulberry32） */
export const rng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const exp = (r: () => number, mean: number) => -Math.log(1 - r()) * mean;

export const SERVICE_MIN = 15; // 会計の最短 [秒]
export const SERVICE_MEAN = 60; // 会計の平均 [秒]

/** 客の到着（ポアソン過程）と会計時間を作る。比較する2つの店には同じ客を流す */
export const makeArrivals = (
  seed: number,
  perHour: number,
  durationSec: number,
) => {
  const r = rng(seed);
  const list: { arrive: number; service: number }[] = [];
  let t = 0;
  for (;;) {
    t += exp(r, 3600 / perHour);
    if (t > durationSec) break;
    list.push({
      arrive: t,
      service: SERVICE_MIN + exp(r, SERVICE_MEAN - SERVICE_MIN),
    });
  }
  return { list, pick: r };
};

export const simulate = (
  arrivals: { arrive: number; service: number }[],
  sc: Scenario,
  seed = 1,
): Customer[] => {
  const r = rng(seed);
  const out: Customer[] = [];
  if (sc.mode === "single-line") {
    const free = new Array(sc.registers).fill(0);
    arrivals.forEach((a, id) => {
      // 到着時点で空いているレジがあれば番号の小さい順、なければ最初に空くレジ
      let reg = free.findIndex((f) => f <= a.arrive);
      if (reg === -1) reg = free.indexOf(Math.min(...free));
      const start = Math.max(a.arrive, free[reg]);
      const end = start + a.service;
      free[reg] = end;
      out.push({ id, ...a, start, end, register: reg, lane: -1 });
    });
  } else {
    const lanes: number[][] = Array.from({ length: sc.registers }, () => []);
    const lastEnd = new Array(sc.registers).fill(0);
    arrivals.forEach((a, id) => {
      // 並んでいる人数（会計中を含む）が一番少ない列へ。同数なら無作為
      const counts = lanes.map((ends) => ends.filter((e) => e > a.arrive).length);
      const min = Math.min(...counts);
      const cands = counts.flatMap((c, i) => (c === min ? [i] : []));
      const lane = cands[Math.floor(r() * cands.length)];
      const start = Math.max(a.arrive, lastEnd[lane]);
      const end = start + a.service;
      lastEnd[lane] = end;
      lanes[lane].push(end);
      out.push({ id, ...a, start, end, register: lane, lane });
    });
  }
  return out;
};

export const waitOf = (c: Customer) => c.start - c.arrive;

export const stats = (cs: Customer[]) => {
  const w = cs.map(waitOf);
  const mean = w.reduce((s, x) => s + x, 0) / Math.max(1, w.length);
  const max = Math.max(0, ...w);
  return { mean, max };
};

/** 同じ条件で runs 回まわした平均（1回の映像がたまたまでないことを示す） */
export const monteCarlo = (
  perHour: number,
  durationSec: number,
  a: Scenario,
  b: Scenario,
  runs = 1000,
) => {
  let am = 0,
    bm = 0,
    ax = 0,
    bx = 0;
  for (let i = 0; i < runs; i++) {
    const { list } = makeArrivals(1000 + i, perHour, durationSec);
    const sa = stats(simulate(list, a, 7 + i));
    const sb = stats(simulate(list, b, 7 + i));
    am += sa.mean;
    bm += sb.mean;
    ax += sa.max;
    bx += sb.max;
  }
  return {
    a: { mean: am / runs, max: ax / runs },
    b: { mean: bm / runs, max: bx / runs },
  };
};

export const fmtWait = (sec: number) => {
  if (sec < 9.95) return `${sec.toFixed(1)}秒`;
  const s = Math.round(sec);
  if (s < 60) return `${s}秒`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return r === 0 ? `${m}分` : `${m}分${r}秒`;
};
