import React, { useMemo } from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import "../../brand/fonts";
import { HudFrame, StateLegend, SubjectTag, TelemetryPanel } from "../../brand/hud";
import { FocusMarker, projectToScreen, SimCam, SimStage } from "../../brand/stage";
import { BRAND } from "../../brand/theme";
import { CityRun, runCity } from "./city";
import { CarDraw, Cars, CityGround, poseAt, ReservationPaths } from "./CityScene";

/**
 * EXP-001 描画の試作（10秒）
 * 信号ゼロ（予約方式）の街。1台の注目車両（アンバー）が交差点を曲がる瞬間に寄り、
 * そこから引いて街区全体を見せる。数値はこの試作モデルの計算値。
 */

export const EXP001_TEST_SECONDS = 10;
const FPS = 30;
const N = 8;
const SPACING = 150;
const WARM = 240; // [s] 流れが落ち着くまで先に回す
const VEHICLES = 1000;

let cached: CityRun | null = null;
const getRun = () =>
  (cached ??= runCity({
    n: N,
    spacing: SPACING,
    vehicles: VEHICLES,
    control: "aim",
    latency: 0.1,
    loss: 0,
    duration: WARM + EXP001_TEST_SECONDS + 2,
    seed: 5,
    record: { from: WARM, to: WARM + EXP001_TEST_SECONDS + 1, hz: 10 },
  }));

/** 1.5〜4秒の間に交差点内で曲がる車を、注目車両に選ぶ（街の中央寄り） */
const pickFocus = (run: CityRun) => {
  let best = 0;
  let bestScore = -Infinity;
  for (let i = 0; i < run.config.vehicles; i++) {
    const p = poseAt(run, i, WARM + 2.6);
    if (!p || p.res !== 3 || p.turn === 0) continue;
    const c = (N - 1) * SPACING * 0.5;
    const score = -Math.hypot(p.x - c, p.z - c);
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  }
  return best;
};

export const Exp001Test: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const tv = frame / FPS;
  const run = useMemo(getRun, []);
  const focusId = useMemo(() => pickFocus(run), [run]);
  const t = WARM + tv;

  const cars: CarDraw[] = [];
  for (let i = 0; i < run.config.vehicles; i++) {
    const p = poseAt(run, i, t);
    if (p) cars.push({ ...p, focus: i === focusId });
  }
  const focus = cars.find((c) => c.focus) ?? cars[0];

  // カメラ：注目車両の斜め後ろの低い位置 → 上空へ引いて街区全体
  const k = interpolate(tv, [4.2, 9.5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  const back = 14 + k * 200;
  const up = 6 + k * 230;
  const side = 9 + k * 60;
  const hx = Math.cos(focus.heading);
  const hz = Math.sin(focus.heading);
  const cam: SimCam = {
    pos: [focus.x - hx * back - hz * side, up, focus.z - hz * back + hx * side],
    target: [focus.x + hx * (6 - k * 6), 0.8 - k * 0.8, focus.z + hz * (6 - k * 6)],
    fov: interpolate(k, [0, 1], [42, 34]),
  };

  // 指標（直近60秒）
  const s = run.samples.reduce((a, x) => (x.t <= t ? x : a), run.samples[0]);
  const hist = run.samples.filter((x) => x.t > WARM - 60 && x.t <= t);
  const flowMax = 1600;
  const tag = projectToScreen(cam, [focus.x, 2.4, focus.z], width, height);
  const appear = (a: number) => interpolate(tv, [a, a + 0.6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.space }}>
      <SimStage width={width} height={height} cam={cam} center={[focus.x, focus.z]} span={60 + k * 260} fogDensity={0.0032}>
        <CityGround n={N} spacing={SPACING} />
        <Cars cars={cars} capacity={run.config.vehicles} />
        <ReservationPaths cars={cars} spacing={SPACING} n={N} nearX={focus.x} nearZ={focus.z} radius={180 + k * 500} />
        <FocusMarker x={focus.x} z={focus.z} t={tv} scale={1.6} />
      </SimStage>
      <AbsoluteFill
        style={{
          background: `linear-gradient(to bottom, ${BRAND.space}D9 0px, ${BRAND.space}00 230px, ${BRAND.space}00 calc(100% - 200px), ${BRAND.space}CC 100%)`,
        }}
      />
      <HudFrame
        t={tv}
        expId="EXP-001"
        title="信号ゼロ都市（描画の試作）"
        condition={`条件：自動運転100%・信号機なし（交差点の予約方式）／${N}×${N}街区・${VEHICLES}台`}
        simSeconds={t}
        clockLabel="SIM CLOCK ×1"
        intro={appear(0)}
      />
      <TelemetryPanel
        appear={appear(0.4)}
        y={210}
        metrics={[
          { label: "交差点の通過", value: s.flow.toFixed(0), unit: "台/分", history: hist.map((x) => x.flow / flowMax), historyColor: BRAND.normal },
          { label: "平均速度", value: (s.meanSpeed * 3.6).toFixed(1), unit: "km/h", history: hist.map((x) => x.meanSpeed / 14), historyColor: BRAND.normal },
          {
            label: "停止している車",
            value: (s.stoppedFrac * 100).toFixed(0),
            unit: "%",
            color: BRAND.failure,
            history: hist.map((x) => x.stoppedFrac),
            historyColor: BRAND.failure,
          },
        ]}
      />
      <StateLegend appear={appear(0.8)} labels={["走行中（予約あり）", "停止・待機", "注目車両"]} />
      {tag.visible ? (
        <SubjectTag
          x={tag.x}
          y={tag.y}
          id={`VEHICLE #${String(focusId).padStart(4, "0")}`}
          lines={[`速度 ${(focus.v * 3.6).toFixed(0)} km/h`, focus.res === 3 ? "交差点を通過中" : focus.res === 2 ? "予約済み" : focus.waiting ? "停止線で待機" : "走行中"]}
          appear={appear(1) * (1 - k * 0.6)}
        />
      ) : null}
    </AbsoluteFill>
  );
};
