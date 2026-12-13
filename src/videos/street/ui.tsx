import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/google-fonts/NotoSerifJP";
import { COLORS, fontFamily as sans, SAFE } from "../checkout/theme";

// 「もしも」シリーズの文字の部品（明朝体の見出し・左上の時計・画面下の一言）
export const { fontFamily: serif } = loadFont("normal", { weights: ["700", "900"] });
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 左上の時計 */
export const Clock: React.FC<{ label: string; value: string; color: string; note?: string }> = ({ label, value, color, note }) => (
  <div style={{ position: "absolute", top: SAFE.top + 70, left: SAFE.left + 10, fontFamily: serif, color, zIndex: 20, textShadow: "0 2px 10px rgba(0,0,0,0.9)" }}>
    <div style={{ fontSize: 30, fontWeight: 700 }}>{label}</div>
    <div style={{ fontSize: 76, fontWeight: 900, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{value}</div>
    {note ? <div style={{ fontFamily: sans, fontSize: 26, fontWeight: 700, color: COLORS.sub, marginTop: 4 }}>{note}</div> : null}
  </div>
);

/** 画面上部の小さなタイトル */
export const SmallTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ position: "absolute", top: SAFE.top + 10, left: 0, right: 0, textAlign: "center", fontFamily: serif, fontWeight: 700, fontSize: 32, color: COLORS.text, zIndex: 20, textShadow: "0 2px 8px #000" }}>
    {children}
  </div>
);

/** 画面下の一言＋補足 */
export const Bottom: React.FC<{ main: React.ReactNode; sub?: React.ReactNode; from?: number }> = ({ main, sub, from = 0 }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [from, from + 6], [0, 1], clamp);
  return (
    <div style={{ position: "absolute", top: 1020, left: SAFE.left, right: 1080 - SAFE.right, textAlign: "center", zIndex: 20, opacity: o, translate: `0 ${(1 - o) * 20}px` }}>
      <div style={{ fontFamily: serif, fontWeight: 900, fontSize: 64, color: COLORS.text, lineHeight: 1.2, textShadow: "0 3px 12px #000, 0 0 3px #000" }}>{main}</div>
      {sub ? <div style={{ fontFamily: sans, fontWeight: 700, fontSize: 32, color: "#E8ECF8", marginTop: 10, lineHeight: 1.4, textShadow: "0 2px 8px #000, 0 0 3px #000" }}>{sub}</div> : null}
    </div>
  );
};

/** 文字を読みやすくするため、上下を少し暗く */
export const Shade: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0) 25%, rgba(0,0,0,0) 48%, rgba(0,0,0,0.55) 70%, rgba(0,0,0,0.2) 100%)", zIndex: 5 }} />
);
