// EXP-001 一括実験（本番サイズ 8×8）：交通量・通信・対策ルールを振り、結果を JSON に保存する
// 実行：node scripts/exp001-sweep.ts   （数十分かかる）
// 出力：src/videos/exp001/data/sweep.json

import { mkdirSync, writeFileSync } from "node:fs";
import { runCity, type CityConfig } from "../src/videos/exp001/city.ts";

const SEEDS = [1, 2, 3, 4];
const base: CityConfig = { n: 8, spacing: 150, vehicles: 1000, control: "aim", latency: 0.1, loss: 0, duration: 1500, seed: 1 };

type Row = { label: string; x: number; flow: number; flowSd: number; speed: number; trips: number; tripTime: number; gridlock: number; conflicts: number; saturation: number };

const runMany = (label: string, x: number, o: Partial<CityConfig>): Row => {
  const rs = SEEDS.map((seed) => runCity({ ...base, ...o, seed }).summary);
  const m = (f: (s: (typeof rs)[number]) => number) => rs.reduce((a, s) => a + f(s), 0) / rs.length;
  const flow = m((s) => s.flow);
  const sd = Math.sqrt(m((s) => (s.flow - flow) ** 2));
  const row = {
    label,
    x,
    flow,
    flowSd: sd,
    speed: m((s) => s.meanSpeed) * 3.6,
    trips: m((s) => s.trips),
    tripTime: m((s) => (Number.isFinite(s.tripTime) ? s.tripTime : 0)),
    gridlock: rs.filter((s) => s.flow < 30).length,
    conflicts: rs.reduce((a, s) => a + s.conflicts, 0),
    saturation: m((s) => (Number.isFinite(s.saturationFlow) ? s.saturationFlow : 0)),
  };
  console.log(label.padEnd(22), String(x).padStart(6), "flow", flow.toFixed(0).padStart(5), "±", sd.toFixed(0).padStart(4), "v", row.speed.toFixed(1).padStart(5), "trips", row.trips.toFixed(0).padStart(4), "G", `${row.gridlock}/${SEEDS.length}`, "conf", row.conflicts);
  return row;
};

const out: Record<string, Row[]> = {};

// 1) 交通量（街にいる台数）を振る：信号あり／信号ゼロ／信号ゼロ＋優先権の調停／信号ゼロ＋遅れ1秒
const densities = [400, 800, 1200, 1600, 2000, 2400, 2800, 3200, 3600, 4000];
const sets: [string, Partial<CityConfig>][] = [
  ["signal", { control: "signal" }],
  ["aim", {}],
  ["aim+starvation", { starvationLimit: 20 }],
  ["aim latency1.0", { latency: 1.0 }],
];
for (const [name, o] of sets) out[`density:${name}`] = densities.map((v) => runMany(name, v, { ...o, vehicles: v }));


// 3) 出入りのある街で、入りたい台数を振る：流入制限なし／あり（街の中を GATE 台まで。①で流れが最大になる付近）
const peak = out["density:aim"].reduce((a, r) => (r.flow > a.flow ? r : a));
const GATE = peak.x;
console.log("gate =", GATE);
for (const gate of [undefined, GATE]) {
  out[`demand:gate${gate === undefined ? "none" : "on"}`] = [GATE + 400, GATE + 1200, GATE + 2000, GATE + 2800].map((v) =>
    runMany(`demand gate${gate ?? "-"}`, v, { vehicles: v, demand: { dwell: 60, maxActive: gate } }),
  );
}

// 2) 通信の遅れ・失敗を振る（台数は通常時＝流れが最大になる台数）
for (const loss of [0, 0.1]) {
  out[`latency:loss${loss}`] = [0.1, 0.3, 0.5, 1.0, 1.5, 2.0, 3.0].map((lat) => runMany(`aim loss${loss}`, lat, { vehicles: GATE, latency: lat, loss }));
}
out["latency:signal"] = [runMany("signal", 0, { vehicles: GATE, control: "signal" })];

mkdirSync("src/videos/exp001/data", { recursive: true });
writeFileSync("src/videos/exp001/data/sweep.json", JSON.stringify({ base, seeds: SEEDS, gate: GATE, results: out }, null, 1));
console.log("wrote src/videos/exp001/data/sweep.json");
