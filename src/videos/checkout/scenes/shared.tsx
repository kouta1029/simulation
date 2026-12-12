import React from "react";
import { QueuePanel } from "../QueuePanel";
import { Customer } from "../sim";
import { COLORS, PANEL_A, PANEL_B, fontFamily } from "../theme";
import { fmtWait } from "../sim";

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
}> = ({ a, b, regA, regB, singleB = false, labelA, labelB, t, smooth, showStats, dim }) => (
  <>
    <QueuePanel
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
    />
    <QueuePanel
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
    />
  </>
);

/** 経過時間の表示 */
export const Clock: React.FC<{ t: number; speed: number }> = ({ t, speed }) => (
  <div
    style={{
      position: "absolute",
      top: PANEL_A.top - 62,
      left: 0,
      right: 0,
      textAlign: "center",
      fontFamily,
      fontWeight: 700,
      fontSize: 36,
      color: COLORS.sub,
      fontVariantNumeric: "tabular-nums",
    }}
  >
    開店から <span style={{ color: COLORS.text, fontWeight: 900 }}>{Math.floor(t / 60)}分</span>
    （{speed}倍速）
  </div>
);

/** 結果カード：大きな数字の比較 */
export const ResultCard: React.FC<{
  rows: { label: string; a: number; b: number }[];
  labelA: string;
  labelB: string;
  note: string;
  opacity: number;
}> = ({ rows, labelA, labelB, note, opacity }) => (
  <div
    style={{
      position: "absolute",
      left: 70,
      right: 70,
      top: 600,
      padding: "36px 30px",
      borderRadius: 32,
      background: "rgba(8,12,32,0.92)",
      border: "3px solid rgba(255,255,255,0.2)",
      fontFamily,
      color: COLORS.text,
      opacity,
    }}
  >
    <div style={{ display: "flex", fontWeight: 900, fontSize: 44, textAlign: "center" }}>
      <div style={{ flex: 1 }} />
      <div style={{ flex: 1.3, color: COLORS.a }}>{labelA}</div>
      <div style={{ flex: 1.3, color: COLORS.b }}>{labelB}</div>
    </div>
    {rows.map((r) => (
      <div
        key={r.label}
        style={{
          display: "flex",
          alignItems: "center",
          marginTop: 22,
          textAlign: "center",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        <div style={{ flex: 1, fontWeight: 700, fontSize: 38, color: COLORS.sub }}>{r.label}</div>
        <div style={{ flex: 1.3, fontWeight: 900, fontSize: 64 }}>{fmtWait(r.a)}</div>
        <div style={{ flex: 1.3, fontWeight: 900, fontSize: 64, color: COLORS.yellow }}>{fmtWait(r.b)}</div>
      </div>
    ))}
    <div style={{ marginTop: 26, textAlign: "center", fontWeight: 500, fontSize: 30, color: COLORS.sub }}>
      {note}
    </div>
  </div>
);
