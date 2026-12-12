import React from "react";
import { Panel3D } from "../Panel3D";
import { Customer } from "../sim";
import { COLORS, PANEL_A, PANEL_B, fontFamily } from "../theme";

/** 上下に2つの店を並べる */
export const TwoStores: React.FC<{
  a: Customer[];
  b: Customer[];
  regA: number;
  regB: number;
  singleB?: boolean;
  labelA: string;
  labelB: string;
  t: number;
  smooth: number;
  showStats?: boolean;
  dim?: number;
}> = ({ a, b, regA, regB, singleB = false, labelA, labelB, t, smooth, showStats, dim }) => {
  // 3Dの層をすべて先に、文字の層をそのあとに重ねる（文字が3Dに隠れないように）
  const panels = (layer: "3d" | "html") => (
    <>
    <Panel3D
      customers={a}
      registers={regA}
      singleLine={false}
      t={t}
      smooth={smooth}
      top={PANEL_A.top}
      height={PANEL_A.height}
      label={labelA}
      color={COLORS.a}
      showStats={showStats}
      dim={dim}
      layer={layer}
    />
    <Panel3D
      customers={b}
      registers={regB}
      singleLine={singleB}
      t={t}
      smooth={smooth}
      top={PANEL_B.top}
      height={PANEL_B.height}
      label={labelB}
      color={COLORS.b}
      showStats={showStats}
      dim={dim}
      layer={layer}
    />
    </>
  );
  return (
    <>
      <div style={{ position: "absolute", inset: 0 }}>{panels("3d")}</div>
      <div style={{ position: "absolute", inset: 0, zIndex: 10 }}>{panels("html")}</div>
    </>
  );
};

/** 経過時間の表示と、頭上の輪の色の凡例 */
export const Clock: React.FC<{ t: number; speed: number }> = ({ t, speed }) => (
  <div
    style={{
      position: "absolute",
      top: PANEL_A.top - 58,
      left: 0,
      right: 0,
      textAlign: "center",
      fontFamily,
      fontWeight: 700,
      fontSize: 30,
      color: COLORS.sub,
      fontVariantNumeric: "tabular-nums",
    }}
  >
    開店から <span style={{ color: COLORS.text, fontWeight: 900 }}>{Math.floor(t / 60)}分</span>（{speed}倍速）
    {"　"}輪＝待ち
    <span style={{ color: COLORS.calm }}>●</span>
    <span style={{ color: COLORS.warn }}>●</span>
    <span style={{ color: COLORS.angry }}>●</span>
  </div>
);

/** 結果カード：行ごとに順に出す */
export const ResultCard: React.FC<{
  rows: { label: string; a: string; b: string }[];
  labelA: string;
  labelB: string;
  notes: string[];
  frame: number;
}> = ({ rows, labelA, labelB, notes, frame }) => {
  const fade = (start: number) => ({
    opacity: Math.min(1, Math.max(0, (frame - start) / 6)),
    translate: `0px ${Math.max(0, 20 - (frame - start) * 4)}px`,
  });
  return (
    <div
      style={{
        position: "absolute",
        left: 80,
        right: 200,
        top: 570,
        padding: "30px 24px",
        borderRadius: 32,
        background: "rgba(8,12,32,0.92)",
        border: "3px solid rgba(255,255,255,0.2)",
        fontFamily,
        color: COLORS.text,
        zIndex: 20,
        ...fade(0),
      }}
    >
      <div style={{ display: "flex", fontWeight: 900, fontSize: 40, textAlign: "center" }}>
        <div style={{ flex: 1.1 }} />
        <div style={{ flex: 1.2, color: COLORS.a }}>{labelA}</div>
        <div style={{ flex: 1.2, color: COLORS.b }}>{labelB}</div>
      </div>
      {rows.map((r, i) => (
        <div
          key={r.label}
          style={{
            display: "flex",
            alignItems: "center",
            marginTop: 18,
            textAlign: "center",
            fontVariantNumeric: "tabular-nums",
            ...fade(12 + i * 18),
          }}
        >
          <div style={{ flex: 1.1, fontWeight: 700, fontSize: 34, color: COLORS.sub }}>{r.label}</div>
          <div style={{ flex: 1.2, fontWeight: 900, fontSize: 56 }}>{r.a}</div>
          <div style={{ flex: 1.2, fontWeight: 900, fontSize: 56, color: COLORS.yellow }}>{r.b}</div>
        </div>
      ))}
      {notes.map((n) => (
        <div key={n} style={{ marginTop: 10, textAlign: "center", fontWeight: 700, fontSize: 28, color: COLORS.sub }}>
          {n}
        </div>
      ))}
    </div>
  );
};
