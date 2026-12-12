import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

import { COLORS, SAFE, fontFamily } from "./theme";

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

/** 背景：方眼と地面。映像は9:16いっぱいに敷く */
export const Background: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse at 50% 35%, ${COLORS.bg2} 0%, ${COLORS.bg} 70%)`,
      }}
    >
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${COLORS.grid} 2px, transparent 2px), linear-gradient(90deg, ${COLORS.grid} 2px, transparent 2px)`,
          backgroundSize: "68px 68px",
        }}
      />
    </AbsoluteFill>
  );
};

/** 常設ラベル：シミュレーションであることを明示 */
export const SimLabel: React.FC = () => (
  <div
    style={{
      position: "absolute",
      top: SAFE.top + 4,
      left: SAFE.left + 15,
      padding: "8px 20px",
      borderRadius: 999,
      background: "rgba(255,255,255,0.10)",
      border: "2px solid rgba(255,255,255,0.25)",
      color: COLORS.sub,
      fontFamily,
      fontWeight: 700,
      fontSize: 30,
      letterSpacing: 1,
    }}
  >
    待ち行列シミュレーション｜同じ客で比較
  </div>
);

/** 大きな見出し（最大2行）。from フレームでポップイン */
export const Caption: React.FC<{
  lines: React.ReactNode[];
  from?: number;
  top?: number;
  size?: number;
  color?: string;
  instant?: boolean; // 1フレーム目から表示（冒頭用）
}> = ({ lines, from = 0, top = SAFE.top + 70, size = 84, color, instant = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: SAFE.left,
        right: SAFE.left,
        textAlign: "center",
        fontFamily,
        fontWeight: 900,
        fontSize: size,
        lineHeight: 1.18,
        color: color ?? COLORS.text,
        textShadow: "0 6px 0 rgba(0,0,0,0.55), 0 0 24px rgba(0,0,0,0.6)",
        opacity: instant ? 1 : interpolate(frame, [from, from + 4], [0, 1], clamp),
        scale: instant ? 1 : interpolate(frame, [from, from + 0.3 * fps], [0.8, 1], {
          ...clamp,
          easing: Easing.bezier(0.34, 1.56, 0.64, 1),
        }),
      }}
    >
      {lines.map((l, i) => (
        <div key={i}>{l}</div>
      ))}
    </div>
  );
};

