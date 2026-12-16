import { loadFont } from "@remotion/google-fonts/NotoSansJP";
import { AspectMode } from "./types";

export const { fontFamily } = loadFont("normal", {
  weights: ["700", "900"],
  ignoreTooManyRequestsWarning: true,
});

export const FPS = 30;

export const DIMENSIONS: Record<AspectMode, { width: number; height: number }> = {
  short: { width: 1080, height: 1920 },
  wide: { width: 1920, height: 1080 },
};

// YouTube Shorts UI（上タイトル・右ボタン・下説明欄）を回避しつつ3D芝居を隠さない領域
export const SAFE_SHORT = {
  top: 210,
  bottom: 1920 - 340,
  left: 48,
  right: 1080 - 132,
};

// 16:9 長尺総集編のシネマ安全領域
export const SAFE_WIDE = {
  top: 64,
  bottom: 1080 - 84,
  left: 96,
  right: 1920 - 96,
};

export const COLORS = {
  nightBg: "#0B1022",
  sunsetTop: "#2E1C36",
  sunsetBottom: "#D97B59",
  ink: "#FFFFFF",
  subInk: "#D8E1F8",
  gold: "#FFD666",
  danger: "#FF4D5E",
  noahAmber: "#F5B841",
  paperBg: "#FDF6E3",
  paperInk: "#2B2620",
  backdrop: "rgba(9, 13, 28, 0.78)",
};
