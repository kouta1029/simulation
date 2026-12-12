import React from "react";
import { Customer, fmtWait } from "./sim";
import { Cam, Store3D } from "./Store3D";
import { COLORS, W, fontFamily } from "./theme";

/** 3Dの店＋見出し（店の名前・平均待ち・最長待ち・並んでいる人数） */
export const Panel3D: React.FC<{
  customers: Customer[];
  registers: number;
  singleLine: boolean;
  t: number;
  smooth: number;
  top: number;
  height: number;
  label: string;
  color: string;
  showStats?: boolean;
  dim?: number;
  layer: "3d" | "html";
  cam?: Cam;
  extra?: React.ReactNode; // 見出しの横に出す追加情報
}> = ({ customers, registers, singleLine, t, smooth, top, height, label, color, showStats = true, dim = 0, layer, cam, extra }) => {
  // 平均・最長とも「時刻 t までに来た客の、その時点までの待ち時間」で数える
  const sofar = customers
    .filter((c) => c.arrive <= t)
    .map((c) => Math.min(t, c.start) - c.arrive);
  const meanWait = sofar.length === 0 ? 0 : sofar.reduce((s, w) => s + w, 0) / sofar.length;
  const maxWait = Math.max(0, ...sofar);
  if (layer === "3d") {
    return (
      <div style={{ position: "absolute", left: 0, top, width: W, height, opacity: 1 - dim }}>
      <Store3D
        customers={customers}
        registers={registers}
        singleLine={singleLine}
        t={t}
        smooth={smooth}
        width={W}
        height={height}
        accent={color}
        cam={cam}
      />
      </div>
    );
  }
  return (
    <div style={{ position: "absolute", left: 0, top, width: W, height, opacity: 1 - dim }}>
      <div
        style={{
          position: "absolute",
          left: 65,
          right: 192,
          top: 8,
          zIndex: 5,
          display: "flex",
          alignItems: "center",
          gap: 14,
          whiteSpace: "nowrap",
          fontFamily,
          textShadow: "0 3px 8px rgba(0,0,0,0.8)",
        }}
      >
        <div style={{ fontWeight: 900, fontSize: 36, color, padding: "0 14px", background: "rgba(8,12,32,0.75)", borderRadius: 12 }}>
          {label}
        </div>
        {extra}
        {showStats ? (
          <div style={{ fontWeight: 700, fontSize: 28, color: COLORS.text, fontVariantNumeric: "tabular-nums", background: "rgba(8,12,32,0.75)", borderRadius: 12, padding: "2px 14px" }}>
            この回 平均 <span style={{ color: COLORS.yellow, fontWeight: 900 }}>{fmtWait(meanWait)}</span>
            {"　"}最長 <span style={{ color: COLORS.yellow, fontWeight: 900 }}>{fmtWait(maxWait)}</span>
          </div>
        ) : null}
      </div>
    </div>
  );
};
