// 渋滞動画の実験結果を計算して JSON に保存する（映像の数字はすべてここから）
// 使い方: node scripts/bake-traffic.ts
import fs from "node:fs";
import { ABSORB_FROM, BRAKE, CAR_LEN, runRing, stats } from "../src/videos/traffic/sim.ts";
import { ROAD, roadStats, runRoad } from "../src/videos/traffic/sag.ts";

const L = 230;
const SEEDS = [1, 2, 3, 4, 5];
const kmh = (v: number) => Math.round(v * 3.6 * 10) / 10;

/** 何回かまわした平均（ブレーキ後300〜500秒の落ち着いた状態） */
const avg = (cfg: { cars: number; T?: number; absorbers?: number[]; absorberFrom?: number }) => {
  let mean = 0;
  let stopped = 0;
  let sd = 0;
  for (const seed of SEEDS) {
    const r = runRing({ length: L, seed, duration: 500, noise: 0.05, brake: BRAKE, ...cfg });
    const s = stats(r, 300, 500);
    mean += s.mean / SEEDS.length;
    stopped += s.stoppedShare / SEEDS.length;
    sd += s.sd / SEEDS.length;
  }
  // そろって走れるときの速度（ブレーキ前）
  const ve = stats(runRing({ length: L, seed: 1, duration: 2, noise: 0, cars: cfg.cars, T: cfg.T }), 0, 2).mean;
  const flow = (mean * cfg.cars) / L * 3600; // 1時間に1地点を通る台数
  const flowIdeal = (ve * cfg.cars) / L * 3600;
  return {
    cars: cfg.cars,
    T: cfg.T,
    speedIdeal: kmh(ve),
    speed: kmh(mean),
    speedSd: kmh(sd),
    stoppedShare: Math.round(stopped * 1000) / 1000,
    flow: Math.round(flow),
    flowIdeal: Math.round(flowIdeal),
    jam: stopped > 0.005 || sd * 3.6 > 2,
  };
};

// 1. 基本：22台・1台が1.5秒ブレーキ
const base = avg({ cars: 22 });

// 2. ブレーキの連鎖：ブレーキした車の後ろ k 台目の最低速度（最初の60秒）
const r0 = runRing({ length: L, seed: 1, duration: 60, noise: 0, brake: BRAKE, cars: 22 });
const chain = Array.from({ length: 22 }, (_, k) => {
  const car = (22 - k) % 22; // 0 がブレーキした車、21 がその後ろ…
  let minV = Infinity;
  // 波が1周して戻ってくる前（ブレーキの直後だけ）を見る
  for (let s = 10 * r0.sampleHz; s < (13 + 0.6 * k) * r0.sampleHz; s++) minV = Math.min(minV, r0.vel[s][car]);
  return { behind: k, minSpeed: kmh(minV) };
});
const r = runRing({ length: L, seed: 1, duration: 300, noise: 0.05, brake: BRAKE, cars: 22 });

// 3. 渋滞の波の速さ：一番遅い車がいる場所の動き（120〜240秒）
// 遅い車ほど重くした「渋滞の中心」の位置（円周上の平均）
const slowest = (k: number) => {
  let sx = 0;
  let sy = 0;
  for (let i = 0; i < 22; i++) {
    const w = Math.max(0, 8 - r.vel[k][i]) ** 2;
    const a = ((r.pos[k][i] % L) / L) * 2 * Math.PI;
    sx += w * Math.cos(a);
    sy += w * Math.sin(a);
  }
  const a = Math.atan2(sy, sx);
  return (((a / (2 * Math.PI)) * L) + L) % L;
};
let unwrapped = 0;
let prev = slowest(120 * r.sampleHz);
for (let k = 120 * r.sampleHz + 1; k <= 240 * r.sampleHz; k++) {
  const p = slowest(k);
  let d = p - prev;
  if (d > L / 2) d -= L;
  if (d < -L / 2) d += L;
  unwrapped += d;
  prev = p;
}
const waveSpeed = kmh(unwrapped / 120); // マイナスなら後ろ向き

// 4. 台数を変える
const density = [10, 12, 14, 16, 17, 18, 19, 20, 21, 22, 24, 26, 28, 30].map((cars) => avg({ cars }));

// 4b. 境目の台数：シード10個のうち何回渋滞したか
const jamCount = [18, 19, 20, 21, 22].map((cars) => {
  let jams = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const s = stats(runRing({ length: L, cars, seed, duration: 300, noise: 0.05, brake: BRAKE }), 150, 300);
    if (s.stoppedShare > 0.005) jams++;
  }
  return { cars, jams, of: 10 };
});

// 5. 車間時間を変える（全員）
const gaps = [0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.2, 1.5].map((T) => avg({ cars: 22, T }));

// 6. 1台だけ車間1.2秒の車（渋滞吸収車）を入れる
const oneAbsorber = avg({ cars: 22, absorbers: [11], absorberFrom: ABSORB_FROM });

// 7. サグ（上り坂）：入ってくる台数ごとに、通れた台数・所要時間・遅い車の割合（600〜1200秒、シード3つ）
const sagSweep = (compensate: boolean) =>
  [1400, 1500, 1600, 1700, 1800, 1900, 2000, 2100, 2200, 2300].map((flow) => {
    let thr = 0;
    let tt = 0;
    let slow = 0;
    let mean = 0;
    for (const seed of [1, 2, 3]) {
      const st = roadStats(runRoad({ flow, seed, duration: 1200, compensate }), 600, 1200);
      thr += st.throughput / 3;
      tt += st.travelTime / 3;
      slow += st.slowShare / 3;
      mean += st.mean / 3;
    }
    return {
      flow,
      throughput: Math.round(thr),
      travelTime: Math.round(tt),
      slowShare: Math.round(slow * 1000) / 1000,
      speed: kmh(mean),
      jam: slow > 0.01,
    };
  });
const sag = { road: ROAD, sag: sagSweep(false), compensate: sagSweep(true) };

const out = {
  note: "scripts/bake-traffic.ts で生成。円形道路1周230m、ブレーキ後300〜500秒の平均（シード5つ）",
  length: L,
  carLength: CAR_LEN,
  base,
  chain,
  waveSpeed,
  density,
  jamCount,
  gaps,
  oneAbsorber,
  sag,
};
fs.writeFileSync("src/videos/traffic/data/results.json", JSON.stringify(out, null, 2) + "\n");
console.log(JSON.stringify({ base, oneAbsorber, jamCount }, null, 0));
for (const d of density) console.log("cars", d.cars, d.speedIdeal, "->", d.speed, "stop", d.stoppedShare, "flow", d.flowIdeal, "->", d.flow);
for (const d of sag.sag) console.log("sag", d.flow, d.throughput, d.travelTime, d.slowShare, d.speed);
for (const d of sag.compensate) console.log("comp", d.flow, d.throughput, d.travelTime, d.slowShare, d.speed);
for (const d of gaps) console.log("T", d.T, d.speedIdeal, "->", d.speed, "stop", d.stoppedShare, "flow", d.flow);
