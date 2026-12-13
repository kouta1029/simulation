// EXP-001 試作の一括実験：通信の遅れ・交通量・対策ルールを振って指標を表にする
// 実行：node scripts/exp001-sweep.ts
import { runCity, type CityConfig } from "../src/videos/exp001/city.ts";
const fmt = (x: number) => x.toFixed(0).padStart(4);
console.log("vehicles=600, aim, latency sweep (seeds 1-3 avg)");
for (const loss of [0, 0.05, 0.15]) for (const latency of [0.1, 0.5, 1.0, 1.5, 2.0, 3.0]) {
  let f = 0, v = 0, st = 0, g = 0;
  for (const seed of [1, 2, 3]) {
    const r = runCity({ n: 6, spacing: 150, vehicles: 600, control: "aim", latency, loss, duration: 1200, seed });
    f += r.summary.flow; v += r.summary.meanSpeed; st += r.summary.stalled; g += r.summary.gridlock ? 1 : 0;
  }
  console.log(`loss ${loss} lat ${latency.toFixed(1)}`, "flow", fmt(f / 3), "v", (v / 3 * 3.6).toFixed(1), "stalled", (st / 3).toFixed(1), "gridlock", g);
}
let f = 0, v = 0;
for (const seed of [1, 2, 3]) { const r = runCity({ n: 6, spacing: 150, vehicles: 600, control: "signal", latency: 0, loss: 0, duration: 1200, seed }); f += r.summary.flow; v += r.summary.meanSpeed; }
console.log("signal baseline flow", fmt(f / 3), "v", (v / 3 * 3.6).toFixed(1));
const configs: [string, Partial<CityConfig>][] = [
  ["signal", { control: "signal" }],
  ["aim lat0.1", { control: "aim", latency: 0.1 }],
  ["aim lat0.1 reserve2", { control: "aim", latency: 0.1, exitReserve: 2 }],
  ["aim lat0.1 starve20", { control: "aim", latency: 0.1, starvationLimit: 20 }],
];
for (const veh of [400, 800, 1000, 1200, 1300, 1400, 1600]) {
  const row: string[] = [String(veh).padStart(5)];
  for (const [name, o] of configs) {
    let f = 0, g = 0, st = 0;
    for (const seed of [1, 2, 3]) {
      const r = runCity({ n: 6, spacing: 150, vehicles: veh, control: "aim", latency: 0.1, loss: 0, duration: 1500, seed, ...o });
      f += r.summary.flow; st += r.summary.stalled; g += r.summary.flow < 30 ? 1 : 0;
    }
    row.push(`${name}: ${(f / 3).toFixed(0).padStart(4)} st${(st / 3).toFixed(0).padStart(2)} G${g}`);
  }
  console.log(row.join(" | "));
}
