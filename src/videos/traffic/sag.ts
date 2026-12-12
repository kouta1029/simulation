// まっすぐな1車線道路の交通シミュレーション（サグ＝下り坂から上り坂に変わる所）
// 人間の運転：IDM ＋ 反応の遅れ ＋ 小さなゆらぎ（円形道路と同じ考え方、高速道路向けの値）
// 上り坂では重力で減速する。運転する人が坂に気づかず、アクセルを踏み足さない分だけ遅くなる。
// 入口から一定の割合（1時間あたりの台数）で車が入ってきて、出口で消える。決定論的に計算する。
import { CAR_LEN, rng } from "./sim.ts";

export const ROAD = {
  length: 4000, // 道路の長さ [m]
  sagAt: 2600, // 上り坂が始まる地点 [m]
  sagLen: 300, // 勾配が変わりきるまでの長さ [m]
  grade: 0.03, // 上り坂の勾配（3%）
  downGrade: -0.01, // 手前の下り坂の勾配
};

export const HWY = {
  v0: 100 / 3.6, // 希望速度 100km/h
  T: 1.0, // 希望車間時間 [s]
  s0: 2.0,
  a: 1.0,
  b: 1.5,
  delay: 0.3,
};

const DT = 0.05;
const G = 9.81;

/** 地点 x の勾配（なめらかにつなぐ） */
export const gradeAt = (x: number) => {
  const { sagAt, sagLen, grade, downGrade } = ROAD;
  const w = Math.min(1, Math.max(0, (x - sagAt) / sagLen));
  const s = w * w * (3 - 2 * w);
  return downGrade + (grade - downGrade) * s;
};

/** 地点 x の高さ [m]（勾配を積分） */
export const heightAt = (() => {
  const step = 5;
  const table: number[] = [0];
  for (let x = step; x <= ROAD.length + 200; x += step) table.push(table[table.length - 1] + gradeAt(x - step / 2) * step);
  return (x: number) => {
    const f = Math.max(0, Math.min(table.length - 1.001, x / step));
    const k = Math.floor(f);
    return table[k] + (table[k + 1] - table[k]) * (f - k);
  };
})();

const idm = (v: number, gap: number, dv: number) => {
  const { v0, s0, a, b, T } = HWY;
  const sStar = s0 + Math.max(0, v * T + (v * dv) / (2 * Math.sqrt(a * b)));
  return a * (1 - Math.pow(v / v0, 4) - Math.pow(sStar / Math.max(gap, 0.1), 2));
};

export type RoadConfig = {
  flow: number; // 入ってくる台数 [台/時]
  seed: number;
  duration: number; // [s]
  compensate?: boolean; // true：坂でもアクセルを踏み足して速度を保つ
  noise?: number;
  sampleHz?: number;
};

export type RoadCar = { start: number; x: number[]; v: number[] }; // start: 最初に記録された番号

export type RoadRun = { config: RoadConfig; sampleHz: number; cars: RoadCar[]; samples: number };

type Live = {
  id: number;
  x: number;
  v: number;
  hist: { gap: number; dv: number; v: number }[];
  noise: number;
};

export const runRoad = (config: RoadConfig): RoadRun => {
  const { flow, seed, duration } = config;
  const noise = config.noise ?? 0.05;
  const sampleHz = config.sampleHz ?? 5;
  const r = rng(seed);
  const gauss = () => Math.sqrt(-2 * Math.log(Math.max(r(), 1e-12))) * Math.cos(2 * Math.PI * r());
  const lag = Math.round(HWY.delay / DT);
  const every = Math.round(1 / sampleHz / DT);

  const cars: RoadCar[] = [];
  let live: Live[] = []; // 先頭（出口側）から順
  let nextIn = 0;
  const meanHead = 3600 / flow;

  const steps = Math.round(duration / DT);
  for (let k = 0; k <= steps; k++) {
    const t = k * DT;
    // 入口：前の車と十分離れていれば入れる（間隔は少しばらつかせる）
    if (t >= nextIn) {
      const last = live[live.length - 1];
      const vIn = last ? Math.min(HWY.v0 * 0.9, last.v + 2) : HWY.v0 * 0.9;
      const need = last ? last.x - CAR_LEN - (HWY.s0 + vIn * HWY.T * 0.9) : Infinity;
      if (need >= 0) {
        const id = cars.length;
        cars.push({ start: Math.ceil(k / every), x: [], v: [] });
        live.push({ id, x: 0, v: vIn, hist: [], noise: 0 });
        nextIn = t + meanHead * (0.7 + 0.6 * r());
      }
    }
    if (k % every === 0) {
      for (const c of live) {
        cars[c.id].x.push(Math.round(c.x * 10) / 10);
        cars[c.id].v.push(Math.round(c.v * 100) / 100);
      }
    }
    const acc = live.map((c, i) => {
      const lead = live[i - 1];
      const gap = lead ? lead.x - c.x - CAR_LEN : 1e4;
      const dv = lead ? c.v - lead.v : 0;
      c.hist.push({ gap, dv, v: c.v });
      if (c.hist.length > lag + 1) c.hist.shift();
      const seen = c.hist[0];
      if (k % 10 === 0) c.noise = gauss() * noise;
      // 坂の重力。速度を保つ運転なら、その分アクセルを踏み足す
      const slope = config.compensate ? 0 : -G * gradeAt(c.x) + G * ROAD.downGrade;
      return idm(seen.v, seen.gap, seen.dv) + c.noise + slope;
    });
    live.forEach((c, i) => {
      const nv = Math.max(0, c.v + acc[i] * DT);
      c.x += (c.v + nv) * 0.5 * DT;
      c.v = nv;
      const lead = live[i - 1];
      if (lead && lead.x - c.x < CAR_LEN + 0.3) {
        c.x = lead.x - CAR_LEN - 0.3;
        c.v = Math.min(c.v, lead.v);
      }
    });
    live = live.filter((c) => c.x < ROAD.length);
  }
  return { config, sampleHz, cars, samples: Math.floor(steps / every) + 1 };
};

/** 記録番号 s のときに道路にいる車（位置・速度・何台目か） */
export const carsAt = (run: RoadRun, t: number) => {
  const f = t * run.sampleHz;
  const s = Math.floor(f);
  const w = f - s;
  const out: { id: number; x: number; v: number; a: number }[] = [];
  run.cars.forEach((c, id) => {
    const k = s - c.start;
    if (k < 0 || k + 1 >= c.x.length) return;
    const k0 = Math.max(0, k - 1);
    out.push({
      id,
      x: c.x[k] + (c.x[k + 1] - c.x[k]) * w,
      v: c.v[k] + (c.v[k + 1] - c.v[k]) * w,
      a: (c.v[k + 1] - c.v[k0]) * run.sampleHz / (k + 1 - k0),
    });
  });
  return out;
};

/** 指標：区間 [x0,x1] にいる車の平均速度、出口付近を通った台数/時、遅い車の割合 */
export const roadStats = (run: RoadRun, from: number, to: number) => {
  let sum = 0;
  let n = 0;
  let slow = 0;
  let passed = 0;
  const xm = ROAD.length - 300;
  run.cars.forEach((c) => {
    for (let k = 0; k < c.x.length; k++) {
      const t = (c.start + k) / run.sampleHz;
      if (t < from || t >= to) continue;
      sum += c.v[k];
      n++;
      if (c.v[k] * 3.6 < 30) slow++;
      if (k > 0 && c.x[k - 1] < xm && c.x[k] >= xm) passed++;
    }
  });
  // 入口から出口までの所要時間（この時間帯に出た車）
  let tt = 0;
  let m = 0;
  run.cars.forEach((c) => {
    const tEnd = (c.start + c.x.length - 1) / run.sampleHz;
    if (c.x[c.x.length - 1] > ROAD.length - 50 && tEnd >= from && tEnd < to) {
      tt += (c.x.length - 1) / run.sampleHz;
      m++;
    }
  });
  return {
    mean: n ? sum / n : 0,
    slowShare: n ? slow / n : 0,
    throughput: (passed / (to - from)) * 3600,
    travelTime: m ? tt / m : 0,
  };
};
