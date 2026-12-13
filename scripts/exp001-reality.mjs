// EXP-001：シミュレーションの街と、現実の道路の値を並べて比べる図解（新しいモデルは作らない）
// 実行：node scripts/exp001-reality.mjs → out/exp001/reality-compare.png
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");

const SW = JSON.parse(readFileSync("src/videos/exp001/data/sweep.json", "utf8"));
const R = SW.results;
const PEAK = SW.gate;
const at = (key, x) => R[key].find((r) => r.x === x);
const LANES = 8 * 8 * 4; // 交差点の流入車線の数（片側1車線×4方向×64交差点）

// シミュレーション（1200台＝通常時）の値
const sig = at("density:signal", PEAK);
const aim = at("density:aim", PEAK);
const sig4 = at("density:signal", 400);
const aim4 = at("density:aim", 400);
const sim = {
  speedSignal: sig.speed, // km/h（sweep.json の speed は km/h）
  speedAim: aim.speed,
  speedSignal400: sig4.speed,
  speedAim400: aim4.speed,
  laneSignal: (sig.flow * 60) / LANES, // 台/時/流入車線
  laneAim: (aim.flow * 60) / LANES,
};

// 現実の値（出典は図の下に記載。公開前に原典で確認すること）
const real = {
  speedLo: 18.2, // 中原街道（品川区旗の台）混雑時旅行速度 下り（平成27年度 道路交通センサス）
  speedHi: 22.1, // 同 上り
  saturation: 2000, // 基本飽和交通流率（直進車線、台/青1時間）
  greenShare: 0.45, // 青時間の割合の目安（仮定）
};

const C = { bg: "#0F172A", panel: "#111C33", grid: "#1E293B", text: "#E2E8F0", dim: "#94A3B8", cyan: "#0EA5E9", red: "#F43F5E", amber: "#F59E0B", white: "#CBD5E1" };

const bars = (title, unit, items, max, note) => {
  const w = 1100, rowH = 64, top = 70, h = top + items.length * rowH + 50;
  let g = `<rect width="${w}" height="${h}" fill="${C.panel}" rx="10"/>`;
  g += `<text x="30" y="42" fill="${C.text}" font-size="24" font-weight="700">${title}</text>`;
  items.forEach((it, i) => {
    const y = top + i * rowH;
    const bw = (it.v / max) * 640;
    g += `<text x="30" y="${y + 30}" fill="${C.text}" font-size="18">${it.label}</text>`;
    if (it.range) {
      const x0 = 330 + (it.range[0] / max) * 640;
      const x1 = 330 + (it.range[1] / max) * 640;
      g += `<rect x="${x0}" y="${y + 10}" width="${x1 - x0}" height="30" fill="${it.color}" opacity="0.9" rx="4"/>`;
      g += `<text x="${x1 + 12}" y="${y + 32}" fill="${C.text}" font-size="20" font-family="Roboto Mono, monospace">${it.text}</text>`;
    } else {
      g += `<rect x="330" y="${y + 10}" width="${bw}" height="30" fill="${it.color}" rx="4"/>`;
      g += `<text x="${330 + bw + 12}" y="${y + 32}" fill="${C.text}" font-size="20" font-family="Roboto Mono, monospace">${it.text}</text>`;
    }
    if (it.sub) g += `<text x="30" y="${y + 52}" fill="${C.dim}" font-size="13">${it.sub}</text>`;
  });
  if (note) g += `<text x="30" y="${h - 18}" fill="${C.dim}" font-size="14">${note}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" style="display:block;margin:0 0 24px">${g}</svg>`;
};

const f0 = (x) => x.toFixed(0);
// 停止線の飽和交通流率（信号ありの街で、並んだ車が続けて発進する間隔から計測）
const { runCity } = await import("../src/videos/exp001/city.ts");
const satRun = (mix) => runCity({ n: 8, spacing: 150, vehicles: 1500, control: "signal", latency: 0, loss: 0, duration: 600, seed: 1, turnMix: mix }).summary.saturationFlow;
const satStraight = satRun([1, 0, 0]);
const satMixed = satRun([0.6, 0.2, 0.2]);
const p0 = bars(
  "⓪ 停止線から流れ出す量（飽和交通流率）：現実の基準 と シミュレーション",
  "台/青1時間",
  [
    { label: "道路の設計の基本値", sub: "直進車線（国総研資料）。近年の観測では多くの地点で基本値を下回る", v: 2000, color: C.white, text: "2000 台/青1時間" },
    { label: "シミュ：全車が直進", sub: "信号ありの街で計測（車間時間0.9秒・加速2.5m/s²）", v: satStraight, color: C.cyan, text: `${f0(satStraight)} 台/青1時間` },
    { label: "シミュ：曲がる車が混ざる", sub: "直進60%・左折20%・右折20%（左折車がいる車線）", v: satMixed, color: C.cyan, text: `${f0(satMixed)} 台/青1時間` },
  ],
  2400,
  "→ 交差点の処理能力を、現実の観測の範囲に合わせてから実験した。",
);
const p1 = bars(
  "① 平均速度：シミュレーションの街 と 東京の一般道（混雑時）",
  "km/h",
  [
    { label: "東京の一般道（混雑時）", sub: "中原街道・品川区旗の台（平成27年度 道路交通センサス）", v: real.speedHi, range: [real.speedLo, real.speedHi], color: C.white, text: `${real.speedLo}〜${real.speedHi} km/h` },
    { label: "シミュ：信号あり（400台）", sub: "空いている街", v: sim.speedSignal400, color: C.white, text: `${sim.speedSignal400.toFixed(1)} km/h` },
    { label: "シミュ：信号ゼロ（400台）", sub: "同条件・通信の遅れ0.1秒", v: sim.speedAim400, color: C.cyan, text: `${sim.speedAim400.toFixed(1)} km/h` },
    { label: `シミュ：信号あり（${PEAK}台）`, sub: "流れが最大になる台数", v: sim.speedSignal, color: C.white, text: `${sim.speedSignal.toFixed(1)} km/h` },
    { label: `シミュ：信号ゼロ（${PEAK}台）`, sub: "同上", v: sim.speedAim, color: C.cyan, text: `${sim.speedAim.toFixed(1)} km/h` },
  ],
  30,
  "→ 空いている街（400台）は東京の混雑時と同じくらい。流れが最大の台数では、現実よりずっと遅い。",
);
const realLane = real.saturation * real.greenShare;
const p2 = bars(
  "② 1車線あたりの流れ（街全体の平均）と、信号交差点の1車線の上限",
  "台/時",
  [
    { label: "信号交差点の設計値", sub: `基本飽和交通流率 ${real.saturation}台/青1時間 × 青の割合${real.greenShare}（仮定）`, v: realLane, color: C.white, text: `約${f0(realLane)} 台/時` },
    { label: "シミュ：信号あり", sub: `流入1車線あたりの平均（${PEAK}台）`, v: sim.laneSignal, color: C.white, text: `${f0(sim.laneSignal)} 台/時` },
    { label: "シミュ：信号ゼロ", sub: "同上", v: sim.laneAim, color: C.cyan, text: `${f0(sim.laneAim)} 台/時` },
  ],
  1000,
  `→ 街全体の平均。全交差点が常に満杯で流れるわけではない（青でも車が来ない・出口が詰まる）ため、1車線の上限（設計値）の約${f0((sim.laneSignal / realLane) * 100)}〜${f0((sim.laneAim / realLane) * 100)}%になる。上限そのものは⓪で現実に合わせた。`,
);

const font = `@font-face{font-family:'Noto Sans JP';src:url(data:font/ttf;base64,${readFileSync("public/fonts/NotoSansJP-VF.ttf").toString("base64")}) format('truetype');font-weight:100 900}`;
const html = `<html><head><style>${font}</style></head><body style="margin:0;padding:30px;background:${C.bg};font-family:'Noto Sans JP',sans-serif;width:1100px">
<div style="color:${C.text};font-size:30px;font-weight:700;margin-bottom:6px">EXP-001 シミュレーションの街 は 現実とどれくらい近いか</div>
<div style="color:${C.dim};font-size:16px;margin-bottom:24px">シミュレーションの値は一括実験（8×8街区、乱数4回の平均）の結果。新しいモデルは作らず、既存の結果を現実の値と並べた。</div>
${p0}${p1}${p2}
<div style="color:${C.dim};font-size:13px;line-height:1.8">出典（公開前に原典で確認）：<br>
・混雑時旅行速度：国土交通省「平成27年度 全国道路・街路交通情勢調査（道路交通センサス）」中原街道（品川区旗の台）の観測値<br>
・基本飽和交通流率：国土技術政策総合研究所の資料（直進車線 2,000台/青1時間、右左折車線 1,800台/青1時間）<br>
・青時間の割合 0.45 は一般的な目安として置いた仮定値</div>
</body></html>`;

mkdirSync("out/exp001", { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1160, height: 900 }, deviceScaleFactor: 2 });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: "out/exp001/reality-compare.png", fullPage: true });
await browser.close();
console.log(JSON.stringify(sim));
