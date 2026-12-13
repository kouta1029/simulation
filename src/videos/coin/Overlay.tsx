import React from "react";
import { interpolate } from "remotion";
import { Cam, project, V3 } from "./camera";
import { COLORS, fontFamily } from "../checkout/theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 遠くからでも見える硬貨のマーカーと、速さ・高さの札 */
export const CoinTag: React.FC<{
  cam: Cam;
  pos: V3;
  color: string;
  side: "left" | "right";
  title: string;
  speed?: string;
  height?: string;
  opacity?: number;
  pulse?: number;
  above?: boolean; // 札を点の上に出す（地面に着いたとき、下のUIに隠れないように）
}> = ({ cam, pos, color, side, title, speed, height, opacity = 1, pulse = 0, above = false }) => {
  const p = project(cam, pos);
  if (!p.visible) return null;
  const r = 14 + pulse * 8;
  return (
    <div style={{ position: "absolute", inset: 0, opacity, zIndex: 12 }}>
      <div
        style={{
          position: "absolute",
          left: p.x - r,
          top: p.y - r,
          width: r * 2,
          height: r * 2,
          borderRadius: "50%",
          background: color,
          boxShadow: `0 0 ${24 + pulse * 30}px ${color}, 0 0 0 4px rgba(255,255,255,0.9)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: above ? p.y - 150 : p.y - 46,
          ...(side === "left" ? { right: 1080 - p.x + 34 } : { left: p.x + 34 }),
          textAlign: side === "left" ? "right" : "left",
          fontFamily,
          color: COLORS.text,
          whiteSpace: "nowrap",
          fontVariantNumeric: "tabular-nums",
          textShadow: "0 3px 8px rgba(0,0,0,0.9)",
        }}
      >
        <div
          style={{
            display: "inline-block",
            fontWeight: 900,
            fontSize: 30,
            color: "#0B1026",
            background: color,
            borderRadius: 10,
            padding: "0 12px",
          }}
        >
          {title}
        </div>
        {speed ? <div style={{ fontWeight: 900, fontSize: 46, lineHeight: 1.1 }}>{speed}</div> : null}
        {height ? <div style={{ fontWeight: 700, fontSize: 28, color: COLORS.sub }}>{height}</div> : null}
      </div>
    </div>
  );
};

/** 1秒ごとの位置に残す点（ストロボ写真のように、加速の様子が間隔でわかる） */
export const Ghosts: React.FC<{ cam: Cam; points: V3[]; color: string }> = ({ cam, points, color }) => (
  <div style={{ position: "absolute", inset: 0, zIndex: 11 }}>
    {points.map((pt, i) => {
      const p = project(cam, pt);
      return (
        <div
          key={i}
          style={{
            position: "absolute",
            left: p.x - 7,
            top: p.y - 7,
            width: 14,
            height: 14,
            borderRadius: "50%",
            border: `3px solid ${color}`,
            opacity: 0.75,
          }}
        />
      );
    })}
  </div>
);

/** 着地の衝撃 */
export const Impact: React.FC<{ cam: Cam; pos: V3; frame: number; color: string; big?: boolean }> = ({ cam, pos, frame, color, big }) => {
  if (frame < 0) return null;
  const p = project(cam, pos);
  const s = big ? 1 : 0.45;
  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 11 }}>
      {[0, 6].map((d) => {
        const k = interpolate(frame - d, [0, 22], [0, 1], clamp);
        const size = (40 + k * 260) * s;
        return (
          <div
            key={d}
            style={{
              position: "absolute",
              left: p.x - size / 2,
              top: p.y - size / 4,
              width: size,
              height: size / 2,
              borderRadius: "50%",
              border: `${6 * s + 2}px solid ${color}`,
              opacity: 1 - k,
            }}
          />
        );
      })}
      <div
        style={{
          position: "absolute",
          left: p.x - 60 * s,
          top: p.y - 60 * s,
          width: 120 * s,
          height: 120 * s,
          borderRadius: "50%",
          background: `radial-gradient(circle, #fff 0%, ${color} 40%, transparent 70%)`,
          opacity: interpolate(frame, [0, 3, 14], [0, 1, 0], clamp),
        }}
      />
    </div>
  );
};

/** 画面下の時計（落としてからの時間と再生速度） */
export const DropClock: React.FC<{ t: number; rate: string }> = ({ t, rate }) => (
  <div
    style={{
      position: "absolute",
      top: 860,
      left: "50%",
      translate: "-50% 0",
      padding: "6px 22px",
      borderRadius: 16,
      background: "rgba(8,12,32,0.85)",
      whiteSpace: "nowrap",
      textAlign: "center",
      fontFamily,
      fontWeight: 700,
      fontSize: 34,
      color: COLORS.sub,
      zIndex: 13,
      fontVariantNumeric: "tabular-nums",
      textShadow: "0 3px 8px rgba(0,0,0,0.9)",
    }}
  >
    落としてから <span style={{ color: COLORS.text, fontWeight: 900, fontSize: 44 }}>{t.toFixed(1)}秒</span>（{rate}）
  </div>
);
