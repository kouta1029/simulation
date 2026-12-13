// EXP-001 一括実験の結果をグラフ画像にする（確認用）
// 実行：node scripts/exp001-chart.mjs  → out/exp001/sweep-chart.png
import { readFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const sweep = JSON.parse(readFileSync("src/videos/exp001/data/sweep.json", "utf8"));
const data = sweep.results;
const GATE = sweep.gate;
const yTop = Math.ceil(Math.max(...Object.values(data).flat().map((r) => r.flow + r.flowSd)) / 300) * 300;
const C = { bg: "#0F172A", grid: "#1E293B", text: "#E2E8F0", dim: "#94A3B8", cyan: "#0EA5E9", red: "#F43F5E", amber: "#F59E0B", white: "#CBD5E1", violet: "#A78BFA" };

const panel = ({ title, xLabel, yLabel, series, xMax, yMax, w = 600, h = 380, xTicks, note }) => {
  const L = 70, R = 20, T = 50, B = 60;
  const X = (x) => L + (x / xMax) * (w - L - R);
  const Y = (y) => h - B - (y / yMax) * (h - T - B);
  let g = `<rect width="${w}" height="${h}" fill="${C.bg}"/>`;
  g += `<text x="${L}" y="28" fill="${C.text}" font-size="18" font-weight="700">${title}</text>`;
  for (let i = 0; i <= 4; i++) {
    const y = (yMax * i) / 4;
    g += `<line x1="${L}" x2="${w - R}" y1="${Y(y)}" y2="${Y(y)}" stroke="${C.grid}"/>`;
    g += `<text x="${L - 8}" y="${Y(y) + 4}" fill="${C.dim}" font-size="12" text-anchor="end">${Math.round(y)}</text>`;
  }
  for (const x of xTicks) g += `<text x="${X(x)}" y="${h - B + 18}" fill="${C.dim}" font-size="12" text-anchor="middle">${x}</text>`;
  g += `<text x="${(L + w - R) / 2}" y="${h - 14}" fill="${C.dim}" font-size="13" text-anchor="middle">${xLabel}</text>`;
  g += `<text x="16" y="${(T + h - B) / 2}" fill="${C.dim}" font-size="13" text-anchor="middle" transform="rotate(-90 16 ${(T + h - B) / 2})">${yLabel}</text>`;
  series.forEach((s, k) => {
    const pts = s.rows.map((r) => `${X(r.x)},${Y(r.flow)}`).join(" ");
    g += `<polyline points="${pts}" fill="none" stroke="${s.color}" stroke-width="2.5"/>`;
    for (const r of s.rows) {
      g += `<line x1="${X(r.x)}" x2="${X(r.x)}" y1="${Y(Math.max(0, r.flow - r.flowSd))}" y2="${Y(r.flow + r.flowSd)}" stroke="${s.color}" opacity="0.5"/>`;
      g += `<circle cx="${X(r.x)}" cy="${Y(r.flow)}" r="3.5" fill="${s.color}"/>`;
    }
    g += `<rect x="${w - R - 190}" y="${T + 4 + k * 20}" width="12" height="3" fill="${s.color}"/>`;
    g += `<text x="${w - R - 172}" y="${T + 9 + k * 20}" fill="${C.text}" font-size="12">${s.name}</text>`;
  });
  if (note) g += `<text x="${L}" y="${T - 6}" fill="${C.dim}" font-size="11">${note}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${g}</svg>`;
};

const p1 = panel({
  title: "① 街の台数と流れ（交差点の通過 台/分）",
  xLabel: "街にいる車の台数",
  yLabel: "交差点の通過（台/分）",
  xMax: 4000,
  yMax: yTop,
  xTicks: [400, 1200, 2000, 2800, 3600],
  series: [
    { name: "信号あり", color: C.white, rows: data["density:signal"] },
    { name: "信号ゼロ（遅れ0.1秒）", color: C.cyan, rows: data["density:aim"] },
    { name: "信号ゼロ＋長く待つ車を優先", color: C.amber, rows: data["density:aim+starvation"] },
    { name: "信号ゼロ（遅れ1.0秒）", color: C.violet, rows: data["density:aim latency1.0"] },
  ],
});
const p2 = panel({
  title: `② 通信の遅れと流れ（${GATE}台）`,
  xLabel: "通信の往復遅延（秒）",
  yLabel: "交差点の通過（台/分）",
  xMax: 3,
  yMax: yTop,
  xTicks: [0, 0.5, 1, 1.5, 2, 2.5, 3],
  note: `信号ありの基準：${Math.round(data["latency:signal"][0].flow)} 台/分`,
  series: [
    { name: "通信の失敗 0%", color: C.cyan, rows: data["latency:loss0"] },
    { name: "通信の失敗 10%", color: C.red, rows: data["latency:loss0.1"] },
  ],
});
const p3 = panel({
  title: "③ 入りたい台数と流れ（出入りのある街）",
  xLabel: "街に入りたい車の台数",
  yLabel: "交差点の通過（台/分）",
  xMax: GATE + 3200,
  yMax: yTop,
  xTicks: data["demand:gatenone"].map((r) => r.x),
  series: [
    { name: "流入制限なし", color: C.red, rows: data["demand:gatenone"] },
    { name: `流入制限（街の中${GATE}台まで）`, color: C.cyan, rows: data["demand:gateon"] },
  ],
});

const font = `@font-face{font-family:'Noto Sans JP';src:url(data:font/ttf;base64,${readFileSync("public/fonts/NotoSansJP-VF.ttf").toString("base64")}) format('truetype');font-weight:100 900}`;
const html = `<html><head><style>${font}</style></head><body style="margin:0;background:${C.bg};font-family:'Noto Sans JP',sans-serif">
<div style="display:flex;flex-wrap:wrap;width:1200px">${p1}${p2}${p3}
<div style="width:600px;height:380px;color:${C.dim};font-size:13px;padding:40px;box-sizing:border-box;line-height:1.8">
EXP-001 試作モデルの一括実験（8×8街区・交差点間隔150m・制限速度50km/h・全車自動運転）<br>
各点は乱数を変えた4回の平均、縦線は±標準偏差。<br>数値はこのモデル・この条件での計算結果であり、現実の性能を示すものではない。</div></div></body></html>`;

mkdirSync("out/exp001", { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 760 }, deviceScaleFactor: 2 });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: "out/exp001/sweep-chart.png", fullPage: true });
await browser.close();
console.log("wrote out/exp001/sweep-chart.png");
