// SIMULOG ブランド規定（全動画で固定する要素）。詳細は docs/channel-concept.md

export const BRAND = {
  name: "SIMULOG",
  // 色
  space: "#0F172A", // ダークHUD空間（背景・フォグ）
  model: "#CBD5E1", // 建築白模型（建物・地形：マットな石膏調）
  normal: "#0EA5E9", // シアン：正常稼働・スムーズな流動・基準状態
  failure: "#F43F5E", // クリムゾンレッド：破綻・渋滞・貧困・パニック・警告
  focus: "#F59E0B", // アンバー：特異点・注目サンプル・リソース・ルール変更のトリガー
  // HUD の文字・線
  hudText: "#E2E8F0",
  hudDim: "#64748B",
  hudLine: "rgba(148, 163, 184, 0.35)",
  hudPanel: "rgba(15, 23, 42, 0.72)",
} as const;

// 文字の太さ（日本語テロップは Bold / Medium）
export const WEIGHT = { bold: 700, medium: 500 } as const;

// 動画の基本仕様
export const VIDEO = {
  long: { width: 1920, height: 1080, fps: 30 }, // メイン長尺（8〜12分）
  short: { width: 1080, height: 1920, fps: 30 }, // 独立完結ショート（30〜40秒）
} as const;

/** 状態値 0（正常）→ 1（破綻）を、シアン→赤の色に変える */
export const stateColor = (k: number) => {
  const t = Math.max(0, Math.min(1, k));
  const a = [0x0e, 0xa5, 0xe9];
  const b = [0xf4, 0x3f, 0x5e];
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
};
