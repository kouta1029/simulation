import { loadFont } from "@remotion/google-fonts/NotoSansJP";

export const { fontFamily } = loadFont("normal", {
  weights: ["500", "700", "900"],
});

export const W = 1080;
export const H = 1920;
export const FPS = 30;

// ショートのUIに隠れない領域（上288px・下672px・左65px・右192pxを避ける）
export const SAFE = { top: 288, bottom: H - 672, left: 65, right: W - 192 };

// 上下2つの店を並べる位置
export const PANEL_A = { top: 500, height: 372 };
export const PANEL_B = { top: 876, height: 372 };

export const COLORS = {
  bg: "#0B1026",
  bg2: "#141B3D",
  panel: "rgba(255,255,255,0.05)",
  grid: "rgba(255,255,255,0.06)",
  text: "#FFFFFF",
  sub: "#A9B4E0",
  a: "#FF7A45", // 比較A
  b: "#4CC9F0", // 比較B
  yellow: "#FFD60A",
  calm: "#52D273",
  warn: "#FFD60A",
  angry: "#FF4D4D",
  register: "#6C7BD1",
};
