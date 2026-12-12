// 円形道路の交通シミュレーション（自然渋滞）
// 人間の運転：IDM（Intelligent Driver Model, Treiber ほか 2000）＋反応の遅れ＋小さなゆらぎ
// 渋滞吸収車：人間と同じ反応の遅れ・加減速で、車間だけ広くとる
// すべてシード付き乱数で決定論的に計算する。

export type Driver = "human" | "absorber";

export type RingConfig = {
  length: number; // 1周の長さ [m]
  cars: number; // 台数
  seed: number;
  duration: number; // 計算する時間 [s]
  absorbers?: number[]; // 渋滞吸収車にする車の番号
  absorberFrom?: number; // 渋滞吸収車がこの時刻から車間をあける運転に切り替える [s]
  T?: number; // 人間の希望車間時間 [s]
  // 指定した車が、指定した時刻に短くブレーキを踏む
  brake?: { car: number; at: number; seconds: number; decel: number };
  noise?: number; // 加速度のゆらぎ [m/s^2]
  sampleHz?: number; // 記録の間隔
};

export const CAR_LEN = 4.5;

export const HUMAN = {
  v0: 30 / 3.6 * 2, // 希望速度 60km/h（円形道路なので実際は出せない）
  T: 0.8, // 希望車間時間 [s]（前の車との時間差。0.8秒はやや詰めた運転）
  s0: 1.0, // 停止時の最小車間 [m]
  a: 1.5, // 最大加速度 [m/s^2]
  b: 1.5, // 快適な減速度 [m/s^2]
  delay: 0.3, // 反応の遅れ [s]
};

// 渋滞吸収車：ふつうの人と同じ運転（反応の遅れも同じ）で、車間だけ2.5秒あける
export const ABSORBER = { ...HUMAN, T: 2.5 };

// 動画の実験条件：1台が10秒後に1.5秒だけ 3m/s^2 で減速
export const BRAKE = { car: 0, at: 10, seconds: 1.5, decel: 3 };
// 渋滞吸収車がこの時刻に運転を切り替える
export const ABSORB_FROM = 150;

const DT = 0.05;

/** 再現できる乱数（mulberry32） */
export const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const gauss = (r: () => number) => {
  const u = Math.max(r(), 1e-12);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
};

const idm = (
  v: number,
  gap: number,
  dv: number,
  T: number,
  p: { v0: number; s0: number; a: number; b: number } = HUMAN,
) => {
  const { v0, s0, a, b } = p;
  const sStar = s0 + Math.max(0, v * T + (v * dv) / (2 * Math.sqrt(a * b)));
  return a * (1 - Math.pow(v / v0, 4) - Math.pow(sStar / Math.max(gap, 0.1), 2));
};

export type RingRun = {
  config: RingConfig;
  sampleHz: number;
  /** pos[k][i]: k番目の記録時刻の i 番目の車の位置 [m]（周回ぶんも足した累積距離） */
  pos: number[][];
  vel: number[][];
};

export const runRing = (config: RingConfig): RingRun => {
  const { length: L, cars: N, seed, duration } = config;
  const T = config.T ?? HUMAN.T;
  const noise = config.noise ?? 0.15;
  const sampleHz = config.sampleHz ?? 10;
  const r = rng(seed);
  const absorber = new Set(config.absorbers ?? []);

  // 等間隔・同じ速度でスタート（完全にそろった状態）
  const x = Array.from({ length: N }, (_, i) => (i * L) / N);
  const v = Array.from({ length: N }, () => 0);
  // まず全員の釣り合いの速度を求めて、その速度で走らせる
  const gap0 = L / N - CAR_LEN;
  let ve = 0;
  for (let k = 0; k < 200; k++) {
    const acc = idm(ve, gap0, 0, T);
    ve = Math.max(0, ve + acc * 0.1);
  }
  for (let i = 0; i < N; i++) v[i] = ve;

  const lagSteps = Math.round(HUMAN.delay / DT);
  // 反応の遅れのための過去の観測（車間・速度差）
  const hist: { gap: number; dv: number; v: number }[][] = Array.from({ length: N }, () => []);
  const noiseVal = Array.from({ length: N }, () => 0);

  const pos: number[][] = [];
  const vel: number[][] = [];
  const steps = Math.round(duration / DT);
  const every = Math.round(1 / sampleHz / DT);

  for (let k = 0; k <= steps; k++) {
    const t = k * DT;
    if (k % every === 0) {
      pos.push(x.map((p) => Math.round(p * 100) / 100));
      vel.push(v.map((p) => Math.round(p * 100) / 100));
    }
    const acc = new Array<number>(N);
    for (let i = 0; i < N; i++) {
      const lead = (i + 1) % N;
      let gap = x[lead] - x[i] - CAR_LEN;
      if (lead === 0) gap += L;
      const dv = v[i] - v[lead];
      const h = hist[i];
      h.push({ gap, dv, v: v[i] });
      if (h.length > lagSteps + 1) h.shift();
      const seen = h[0]; // 少し前の状況を見て反応する

      if (k % Math.round(0.5 / DT) === 0) noiseVal[i] = gauss(r) * noise;
      if (absorber.has(i) && t >= (config.absorberFrom ?? 0)) {
        acc[i] = idm(seen.v, seen.gap, seen.dv, ABSORBER.T, ABSORBER) + noiseVal[i];
      } else {
        acc[i] = idm(seen.v, seen.gap, seen.dv, T) + noiseVal[i];
      }
      if (config.brake && config.brake.car === i) {
        const { at, seconds, decel } = config.brake;
        if (t >= at && t < at + seconds) acc[i] = -decel;
      }
    }
    for (let i = 0; i < N; i++) {
      const nv = Math.max(0, v[i] + acc[i] * DT);
      x[i] += (v[i] + nv) * 0.5 * DT;
      v[i] = nv;
    }
    // ぶつからないように（数値上の安全装置）
    for (let i = 0; i < N; i++) {
      const lead = (i + 1) % N;
      const leadX = lead === 0 ? x[lead] + L : x[lead];
      if (leadX - x[i] < CAR_LEN + 0.3) {
        x[i] = leadX - CAR_LEN - 0.3;
        v[i] = Math.min(v[i], v[lead]);
      }
    }
  }
  return { config, sampleHz, pos, vel };
};

/** 指標：ある区間の平均速度・停止の割合・速度のばらつき */
export const stats = (run: RingRun, from: number, to: number) => {
  const a = Math.round(from * run.sampleHz);
  const b = Math.round(to * run.sampleHz);
  let sum = 0;
  let sq = 0;
  let stopped = 0;
  let n = 0;
  let minV = Infinity;
  for (let k = a; k < b && k < run.vel.length; k++) {
    for (const vv of run.vel[k]) {
      sum += vv;
      sq += vv * vv;
      if (vv < 1.0) stopped++;
      if (vv < minV) minV = vv;
      n++;
    }
  }
  const mean = sum / n;
  const sd = Math.sqrt(Math.max(0, sq / n - mean * mean));
  return { mean, sd, stoppedShare: stopped / n, minV };
};
