import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { RingRoad3D, sampleAt } from "./RingRoad3D";
import { runRing } from "./sim";
import { COLORS, fontFamily } from "./theme";

// 3Dのテスト（10秒）：22台が円形道路を走り、1台が一瞬ブレーキを踏むと渋滞が生まれる
const SPEED = 6; // 実時間の6倍速
const BRAKE_AT = 10;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const TrafficTest3D: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const run = useMemo(
    () =>
      runRing({
        length: 230,
        cars: 22,
        seed: 1,
        duration: 80,
        noise: 0.05,
        brake: { car: 0, at: BRAKE_AT, seconds: 1.5, decel: 3 },
      }),
    [],
  );
  const t = (frame / fps) * SPEED;
  const cars = sampleAt(run, t);
  const mean = (cars.reduce((s, c) => s + c.v, 0) / cars.length) * 3.6;
  const stopped = cars.filter((c) => c.v < 1).length;
  const cameraAngle = interpolate(frame, [0, durationInFrames], [0.9, 1.6]);
  const brakeNote = interpolate(t, [BRAKE_AT - 3, BRAKE_AT, BRAKE_AT + 8, BRAKE_AT + 11], [0, 1, 1, 0], clamp);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <RingRoad3D
        run={run}
        t={t}
        width={width}
        height={height}
        cameraAngle={cameraAngle}
        highlightCar={brakeNote > 0 ? 0 : undefined}
      />
      {/* 左上：シミュレーションであることの明示 */}
      <div style={pill}>交通シミュレーション｜22台・1周230m</div>
      {/* 右上：経過時間と平均速度 */}
      <div style={hud}>
        <div style={{ color: COLORS.sub, fontSize: 30 }}>経過 {Math.floor(t)}秒（{SPEED}倍速）</div>
        <div style={{ fontSize: 64, fontWeight: 900 }}>
          平均 {mean.toFixed(0)}
          <span style={{ fontSize: 34 }}> km/h</span>
        </div>
        <div style={{ fontSize: 34, color: stopped > 0 ? COLORS.red : COLORS.sub }}>停止中 {stopped}台</div>
      </div>
      {/* 左下：色の凡例 */}
      <div style={legend}>
        <span style={{ color: COLORS.green }}>●</span> 流れている
        <span style={{ color: COLORS.yellow, marginLeft: 24 }}>●</span> ノロノロ
        <span style={{ color: COLORS.red, marginLeft: 24 }}>●</span> 止まっている
      </div>
      <div style={{ ...caption, opacity: brakeNote }}>
        この車が <span style={{ color: COLORS.yellow }}>1.5秒だけ</span> ブレーキ
      </div>
      <div style={{ ...caption, opacity: interpolate(t, [BRAKE_AT + 14, BRAKE_AT + 17], [0, 1], clamp) }}>
        事故も工事もないのに、<span style={{ color: COLORS.red }}>渋滞</span>が生まれる
      </div>
    </AbsoluteFill>
  );
};

const pill: React.CSSProperties = {
  position: "absolute",
  top: 48,
  left: 64,
  padding: "8px 22px",
  borderRadius: 999,
  background: "rgba(0,0,0,0.35)",
  border: "2px solid rgba(255,255,255,0.25)",
  color: COLORS.sub,
  fontFamily,
  fontWeight: 700,
  fontSize: 28,
};

const hud: React.CSSProperties = {
  position: "absolute",
  top: 40,
  right: 64,
  textAlign: "right",
  color: COLORS.text,
  fontFamily,
  fontWeight: 700,
  fontVariantNumeric: "tabular-nums",
  textShadow: "0 3px 12px rgba(0,0,0,0.7)",
  lineHeight: 1.2,
};

const legend: React.CSSProperties = {
  position: "absolute",
  top: 120,
  left: 70,
  color: COLORS.sub,
  fontFamily,
  fontWeight: 700,
  fontSize: 26,
};

const caption: React.CSSProperties = {
  position: "absolute",
  bottom: 0,
  left: 0,
  right: 0,
  padding: "40px 0 44px",
  background: "linear-gradient(transparent, rgba(5,8,20,0.85) 45%)",
  textAlign: "center",
  color: COLORS.text,
  fontFamily,
  fontWeight: 900,
  fontSize: 64,
  textShadow: "0 5px 0 rgba(0,0,0,0.6), 0 0 24px rgba(0,0,0,0.7)",
};
