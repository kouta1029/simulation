import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Hud, Legend, SimLabel } from "./components";
import { mainRun } from "./data";
import { RingWorld, TrafficCanvas, orbitCam, ringStats } from "./RingRoad3D";

// 3Dのテスト（10秒）：22台が円形道路を走り、1台が一瞬ブレーキを踏むと渋滞が生まれる（6倍速）
export const TrafficTest3D: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const run = mainRun();
  const t = (frame / fps) * 6;
  const s = ringStats(run, t);
  return (
    <AbsoluteFill>
      <TrafficCanvas
        width={width}
        height={height}
        cam={orbitCam(0.9 + frame * 0.0023, 84, 66)}
      >
        <RingWorld
          run={run}
          t={t}
          highlightCar={t > 7 && t < 21 ? 0 : undefined}
        />
      </TrafficCanvas>
      <SimLabel />
      <Legend />
      <Hud t={t} mean={s.mean} stopped={s.stopped} speed="6倍速" />
    </AbsoluteFill>
  );
};
