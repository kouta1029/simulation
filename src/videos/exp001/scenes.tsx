import React, { useMemo } from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { FONT_JP, FONT_MONO } from "../../brand/fonts";
import { HudFrame, StateLegend, SubjectTag, TelemetryPanel } from "../../brand/hud";
import { FocusMarker, projectToScreen, SimCam, SimStage } from "../../brand/stage";
import { BRAND, WEIGHT } from "../../brand/theme";
import { CityRun } from "./city";
import { CarDraw, Cars, CityGround, poseAt, ReservationPaths } from "./CityScene";
import { BarRow, GridlockDiagram, Legend, LineChart, NodePads, Panel, SectionTag, SignalHeads, stalledState, TileOverlay, useAppear } from "./parts";
import { abRun, AB_SECONDS, baseRun, BASE_WARM, gridRun, N, sampleAt, SPACING, SWEEP } from "./runs";

// ================================================================ 共通
const C = (N - 1) * SPACING * 0.5; // 街の中心
const FPS = 30;

const useT = () => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  return { t: frame / FPS, width, height, dur: durationInFrames / FPS };
};

const carsAt = (run: CityRun, t: number, focusId = -1): CarDraw[] => {
  const out: CarDraw[] = [];
  for (let i = 0; i < run.config.vehicles; i++) {
    const p = poseAt(run, i, t);
    if (p) out.push({ ...p, focus: i === focusId });
  }
  return out;
};

const orbit = (cx: number, cz: number, dist: number, el: number, az: number, fov = 34, ty = 0): SimCam => ({
  pos: [cx + Math.cos(az) * Math.cos(el) * dist, Math.sin(el) * dist, cz - Math.sin(az) * Math.cos(el) * dist],
  target: [cx, ty, cz],
  fov,
});

const gradient = (
  <AbsoluteFill
    style={{
      background: `linear-gradient(to bottom, ${BRAND.space}E6 0px, ${BRAND.space}00 250px, ${BRAND.space}00 calc(100% - 260px), ${BRAND.space}D9 100%)`,
    }}
  />
);

const ease = (t: number, a: number, b: number) =>
  interpolate(t, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });

/** 街の3D表示（共通） */
const CityView: React.FC<{
  run: CityRun;
  simT: number;
  cam: SimCam;
  width: number;
  height: number;
  focusId?: number;
  signals?: boolean;
  tiles?: { node: number; opacity: number };
  pads?: number[];
  pathsRadius?: number;
  pathsCenter?: [number, number];
  span?: number;
  center?: [number, number];
}> = ({ run, simT, cam, width, height, focusId = -1, signals, tiles, pads, pathsRadius = 0, pathsCenter, span = 400, center = [C, C] }) => {
  const cars = carsAt(run, simT, focusId);
  const focus = focusId >= 0 ? cars.find((c) => c.focus) : undefined;
  return (
    <SimStage width={width} height={height} cam={cam} center={center} span={span} fogDensity={0.0018}>
      <CityGround n={N} spacing={SPACING} />
      <Cars cars={cars} capacity={run.config.vehicles} />
      {signals ? <SignalHeads n={N} spacing={SPACING} t={simT} /> : null}
      {pads ? <NodePads n={N} spacing={SPACING} state={pads} /> : null}
      {pathsRadius > 0 ? (
        <ReservationPaths cars={cars} spacing={SPACING} n={N} nearX={pathsCenter?.[0] ?? C} nearZ={pathsCenter?.[1] ?? C} radius={pathsRadius} />
      ) : null}
      {tiles ? <TileOverlay cx={(tiles.node % N) * SPACING} cz={Math.floor(tiles.node / N) * SPACING} cars={cars} node={tiles.node} opacity={tiles.opacity} /> : null}
      {focus ? <FocusMarker x={focus.x} z={focus.z} t={simT} scale={1.6} /> : null}
    </SimStage>
  );
};

/** 交差点内を曲がる車を、注目車両に選ぶ（中心に近い交差点） */
const pickTurning = (run: CityRun, t: number) => {
  let best = 0;
  let bestScore = -Infinity;
  for (let i = 0; i < run.config.vehicles; i++) {
    const p = poseAt(run, i, t);
    if (!p || p.res !== 3 || p.turn === 0) continue;
    const score = -Math.hypot(p.x - C, p.z - C);
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  }
  return best;
};

const flowMetric = (run: CityRun, t: number, from: number, color: string = BRAND.normal) => {
  const s = sampleAt(run, t);
  const hist = run.samples.filter((x) => x.t >= from && x.t <= t);
  return {
    s,
    metrics: [
      { label: "交差点の通過", value: s.flow.toFixed(0), unit: "台/分", color, history: hist.map((x) => x.flow / 2000), historyColor: color },
      { label: "平均速度", value: (s.meanSpeed * 3.6).toFixed(1), unit: "km/h", history: hist.map((x) => x.meanSpeed / 10), historyColor: color },
      {
        label: "止まっている車",
        value: (s.stoppedFrac * 100).toFixed(0),
        unit: "%",
        color: BRAND.failure,
        history: hist.map((x) => x.stoppedFrac),
        historyColor: BRAND.failure,
      },
    ],
  };
};

const Hud: React.FC<{ t: number; title: string; condition?: string; sim: number; clock?: string; status?: string; statusColor?: string }> = ({
  t,
  title,
  condition,
  sim,
  clock = "SIM CLOCK ×1",
  status,
  statusColor,
}) => (
  <HudFrame
    t={t}
    expId="EXP-001"
    title={title}
    condition={condition}
    simSeconds={sim}
    clockLabel={clock}
    status={status}
    statusColor={statusColor}
    showClock={clock.startsWith("SIM")}
  />
);

/** 図解の場面の背景：ゆっくり回る街を暗く敷く（静止画にならないように） */
const Backdrop: React.FC<{ opacity?: number }> = ({ opacity = 0.22 }) => {
  const { t, width, height } = useT();
  const run = baseRun("aim");
  const cam = orbit(C, C, 640, 1.05, -0.9 + t * 0.025, 34);
  return (
    <div style={{ position: "absolute", inset: 0, opacity }}>
      <CityView run={run} simT={BASE_WARM + 2 + (t % 36)} cam={cam} width={width} height={height} />
    </div>
  );
};

// ================================================================ 1. フック
export const Hook1: React.FC = () => {
  const { t, width, height } = useT();
  const run = baseRun("aim");
  const simT = BASE_WARM + 4 + t;
  const nx = 4 * SPACING;
  const nz = 3 * SPACING;
  const cam = orbit(nx, nz, 150 - t * 5, 0.72 - t * 0.01, -0.9 + t * 0.03, 38);
  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.space }}>
      <CityView run={run} simT={simT} cam={cam} width={width} height={height} pathsRadius={300} pathsCenter={[nx, nz]} span={160} center={[nx, nz]} />
      {gradient}
      <Hud t={t} title="信号ゼロ都市" condition="信号機：0基 ／ 自動運転車：100%" sim={simT - BASE_WARM} />
    </AbsoluteFill>
  );
};

export const Hook2: React.FC = () => {
  const { t, width, height } = useT();
  const run = baseRun("aim");
  const t0 = BASE_WARM + 12;
  const focusId = useMemo(() => pickTurning(run, t0 + 2.4), [run, t0]);
  const simT = t0 + t;
  const f = poseAt(run, focusId, simT) ?? poseAt(run, 0, simT)!;
  const hx = Math.cos(f.heading);
  const hz = Math.sin(f.heading);
  const cam: SimCam = { pos: [f.x - hx * 16 - hz * 8, 6.5, f.z - hz * 16 + hx * 8], target: [f.x + hx * 6, 0.8, f.z + hz * 6], fov: 44 };
  const tag = projectToScreen(cam, [f.x, 2.6, f.z], width, height);
  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.space }}>
      <CityView run={run} simT={simT} cam={cam} width={width} height={height} focusId={focusId} pathsRadius={160} pathsCenter={[f.x, f.z]} span={70} center={[f.x, f.z]} />
      {gradient}
      <Hud t={t} title="信号ゼロ都市" condition="交差点の予約で、止まらずに通過する" sim={simT - BASE_WARM} />
      {tag.visible ? <SubjectTag x={tag.x} y={tag.y} id={`VEHICLE #${String(focusId).padStart(4, "0")}`} lines={[`速度 ${(f.v * 3.6).toFixed(0)} km/h`, f.res >= 2 ? "通過の予約：許可" : "予約を要求中"]} /> : null}
    </AbsoluteFill>
  );
};

export const Hook3: React.FC = () => {
  const { t, width, height } = useT();
  const run = gridRun();
  const simT = 930 + t;
  const cam = orbit(C + 60, C, 300 - t * 10, 0.9, -0.75 + t * 0.02, 36);
  const pads = stalledState(run, simT, N);
  const s = sampleAt(run, simT);
  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.space }}>
      <CityView run={run} simT={simT} cam={cam} width={width} height={height} pads={pads} />
      {gradient}
      <Hud t={t} title="信号ゼロ都市" condition="ある条件を超えたとき" sim={simT} status="連鎖停止を検出" statusColor={BRAND.failure} />
      <TelemetryPanel
        y={210}
        metrics={[
          { label: "交差点の通過", value: s.flow.toFixed(0), unit: "台/分", color: BRAND.failure },
          { label: "止まった交差点", value: String(s.stalled), unit: "/ 64", color: BRAND.failure },
        ]}
      />
    </AbsoluteFill>
  );
};

// ================================================================ 2. タイトル
export const Title: React.FC = () => {
  const { t, width, height } = useT();
  const { ap } = useAppear();
  const run = baseRun("aim");
  const simT = BASE_WARM + 20 + t;
  const cam = orbit(C, C, 760, 1.12, -0.8 + t * 0.02, 34);
  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.space }}>
      <div style={{ position: "absolute", inset: 0, opacity: 0.55 }}>
        <CityView run={run} simT={simT} cam={cam} width={width} height={height} />
      </div>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at center, ${BRAND.space}99 0%, ${BRAND.space}EE 75%)` }} />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "column", color: BRAND.hudText }}>
        <div style={{ fontFamily: FONT_MONO, fontSize: 34, color: BRAND.normal, letterSpacing: "0.3em", opacity: ap(0.2) }}>SIMULOG ／ EXP-001</div>
        <div style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.bold, fontSize: 112, letterSpacing: "0.08em", marginTop: 14, opacity: ap(0.6), transform: `translateY(${(1 - ap(0.6)) * 20}px)` }}>
          信号ゼロ都市
        </div>
        <div style={{ width: 640 * ap(1.2), height: 2, background: BRAND.normal, marginTop: 22, boxShadow: `0 0 12px ${BRAND.normal}` }} />
        <div style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.medium, fontSize: 36, marginTop: 26, opacity: ap(2.2), textAlign: "center", lineHeight: 1.6 }}>
          自動運転の街は、信号のある街より速いのか。
          <br />
          そして、どこで壊れるのか。
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ================================================================ 3. 実験条件
const Conditions: React.FC<{ rows: [string, string][]; appearAt: number }> = ({ rows, appearAt }) => {
  const { ap } = useAppear();
  return (
    <Panel x={1240} y={300} w={610} h={60 + rows.length * 64} appear={ap(appearAt)}>
      <div style={{ padding: "26px 32px" }}>
        <div style={{ fontFamily: FONT_MONO, fontSize: 16, color: BRAND.hudDim, letterSpacing: "0.2em", marginBottom: 8 }}>CONDITIONS</div>
        {rows.map(([k, v], i) => (
          <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderTop: i ? `1px solid ${BRAND.hudLine}` : "none", opacity: ap(appearAt + 0.3 + i * 0.35) }}>
            <div style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.medium, fontSize: 22, color: BRAND.hudDim }}>{k}</div>
            <div style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.bold, fontSize: 24, color: BRAND.hudText }}>{v}</div>
          </div>
        ))}
      </div>
    </Panel>
  );
};

export const Setup1: React.FC = () => {
  const { t, width, height } = useT();
  const run = baseRun("aim");
  const simT = BASE_WARM + t;
  const cam = orbit(C - 120, C, 980 - t * 10, 1.25, -1.2 + t * 0.006, 32);
  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.space }}>
      <CityView run={run} simT={simT} cam={cam} width={width} height={height} />
      {gradient}
      <Hud t={t} title="実験条件" condition="格子状の仮想都市" sim={simT - BASE_WARM} />
      <Conditions
        appearAt={0.8}
        rows={[
          ["街の形", "8×8 の格子（64交差点）"],
          ["交差点の間隔", "150 m"],
          ["制限速度", "50 km/h"],
          ["車線", "片側1車線＋右折専用レーン"],
          ["通行", "左側通行"],
        ]}
      />
    </AbsoluteFill>
  );
};

export const Setup2: React.FC = () => {
  const { t, width, height } = useT();
  const run = baseRun("aim");
  const simT = BASE_WARM + 22 + t * 0.9;
  const node = 3 * N + 3;
  const nx = 3 * SPACING;
  const nz = 3 * SPACING;
  const cam: SimCam = { pos: [nx - 70 + t * 2, 26 - t * 0.6, nz + 34], target: [nx - 25 + t * 2, 0, nz], fov: 36 };
  void node;
  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.space }}>
      <CityView run={run} simT={simT} cam={cam} width={width} height={height} span={90} center={[nx - 30, nz]} />
      {gradient}
      <Hud t={t} title="実験条件" condition="走るのは自動運転車だけ" sim={simT - BASE_WARM} />
      <Conditions
        appearAt={0.6}
        rows={[
          ["車", "すべて自動運転（1200台）"],
          ["車間", "時間で一定に保つ（0.9秒）"],
          ["反応の遅れ", "なし"],
          ["行き先", "ランダム"],
          ["曲がり方", "直進60%・左折20%・右折20%"],
        ]}
      />
    </AbsoluteFill>
  );
};

// ================================================================ 4. 現実との比較
const CalibFrame: React.FC<{ children: React.ReactNode; title: string; sub: string }> = ({ children, title, sub }) => {
  const { t } = useT();
  const { ap } = useAppear();
  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.space }}>
      <Backdrop />
      <Hud t={t} title="この街は現実に近いか" condition="新しいモデルは作らず、計算結果を現実の値と並べる" sim={0} clock="CALIBRATION" />
      <Panel x={160} y={250} w={1600} h={640} appear={ap(0.2)}>
        <div style={{ padding: "36px 50px" }}>
          <div style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.bold, fontSize: 34, color: BRAND.hudText }}>{title}</div>
          <div style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.medium, fontSize: 20, color: BRAND.hudDim, marginTop: 6, marginBottom: 40 }}>{sub}</div>
          {children}
        </div>
      </Panel>
    </AbsoluteFill>
  );
};

export const Calib1: React.FC = () => {
  const { ap } = useAppear();
  return (
    <CalibFrame title="停止線から流れ出す量（飽和交通流率）" sub="信号のある交差点で、並んだ車が続けて発進する間隔を計測">
      <BarRow label="道路設計の基本値" sub="直進車線（国土技術政策総合研究所の資料）" value={2000} max={2200} text="2000 台/青1時間" color={BRAND.model} progress={ap(1.2, 1)} />
      <div style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.bold, fontSize: 26, color: BRAND.normal, opacity: ap(3.5) }}>この街は？ → 計測中</div>
    </CalibFrame>
  );
};

export const Calib2: React.FC = () => {
  const { ap } = useAppear();
  return (
    <CalibFrame title="停止線から流れ出す量（飽和交通流率）" sub="信号のある交差点で、並んだ車が続けて発進する間隔を計測">
      <BarRow label="道路設計の基本値" sub="直進車線（国土技術政策総合研究所の資料）" value={2000} max={2200} text="2000 台/青1時間" color={BRAND.model} progress={1} />
      <BarRow label="この街（全車が直進）" sub="計測値" value={1759} max={2200} text="約1760 台/青1時間" color={BRAND.normal} progress={ap(0.3, 1.2)} />
      <BarRow label="この街（曲がる車が混ざる）" sub="直進60%・左折20%・右折20%" value={1462} max={2200} text="約1460 台/青1時間" color={BRAND.normal} progress={ap(2.0, 1.2)} />
      <div style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.medium, fontSize: 22, color: BRAND.hudDim, marginTop: 10, opacity: ap(6) }}>
        近年の観測では、多くの地点で基本値（2000台）を下回ることが報告されている → 現実の範囲内
      </div>
    </CalibFrame>
  );
};

export const Calib3: React.FC = () => {
  const { ap } = useAppear();
  const sig = SWEEP.results["density:signal"].find((r) => r.x === 400)!;
  return (
    <CalibFrame title="参考：平均速度" sub="条件は同じではない（この街は400台の平均、東京は混雑する時間帯の旅行速度の観測例）">
      <BarRow label="東京の一般道（混雑時）" sub="中原街道・品川区旗の台（平成27年度 道路交通センサス）" value={22.1} max={30} text="18.2〜22.1 km/h" color={BRAND.model} progress={ap(0.4, 1)} />
      <BarRow label="この街（信号あり）" sub="400台・平均" value={sig.speed} max={30} text={`${sig.speed.toFixed(1)} km/h`} color={BRAND.normal} progress={ap(1.6, 1)} />
    </CalibFrame>
  );
};

// ================================================================ 5. 信号ありの街
const SignalCity: React.FC<{ t0: number; title: string }> = ({ t0, title }) => {
  const { t, width, height } = useT();
  const run = baseRun("signal");
  const simT = BASE_WARM + t0 + t;
  const nx = 4 * SPACING;
  const nz = 3 * SPACING;
  const cam = orbit(nx, nz, 95 - (t0 > 0 ? 0 : t * 1.2), 0.62, -0.7 + (t0 + t) * 0.015, 40, 0);
  const { metrics } = flowMetric(run, simT, BASE_WARM - 60, BRAND.model);
  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.space }}>
      <CityView run={run} simT={simT} cam={cam} width={width} height={height} signals span={110} center={[nx, nz]} />
      {gradient}
      <Hud t={t} title={title} condition="信号：周期60秒（南北と東西が交互に青）" sim={simT - BASE_WARM} />
      <SectionTag label="基準" sub="信号のある街・1200台" />
      <TelemetryPanel y={210} metrics={metrics} />
    </AbsoluteFill>
  );
};
export const Signal1: React.FC = () => <SignalCity t0={0} title="信号のある街" />;
export const Signal2: React.FC = () => <SignalCity t0={14} title="信号のある街" />;

// ================================================================ 6. 信号ゼロ：交差点の予約
const AimClose: React.FC<{ t0: number; tiles: boolean; label: string }> = ({ t0, tiles, label }) => {
  const { t, width, height } = useT();
  const { ap } = useAppear();
  const run = baseRun("aim");
  const simT = BASE_WARM + t0 + t;
  const node = 3 * N + 4;
  const nx = 4 * SPACING;
  const nz = 3 * SPACING;
  const cam: SimCam = tiles
    ? { pos: [nx + 22, 62 - Math.min(t, 6) * 2, nz + 30], target: [nx, 0, nz], fov: 40 }
    : orbit(nx, nz, 95, 0.62, -0.7 + (t0 + t) * 0.015, 40);
  const { metrics } = flowMetric(run, simT, BASE_WARM - 60);
  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.space }}>
      <CityView
        run={run}
        simT={simT}
        cam={cam}
        width={width}
        height={height}
        tiles={tiles ? { node, opacity: ap(0.5, 1) } : undefined}
        pathsRadius={tiles ? 30 : 160}
        pathsCenter={[nx, nz]}
        span={100}
        center={[nx, nz]}
      />
      {gradient}
      <Hud t={t} title="信号ゼロの街" condition="交差点の予約（自律型交差点管理を簡略化）" sim={simT - BASE_WARM} />
      <SectionTag label={label} sub="信号機：0基・1200台" />
      {!tiles ? <TelemetryPanel y={210} metrics={metrics} /> : null}
      {tiles ? (
        <Panel x={1300} y={250} w={550} h={300} appear={ap(1.2)}>
          <div style={{ padding: "24px 30px", fontFamily: FONT_JP, color: BRAND.hudText }}>
            <div style={{ fontFamily: FONT_MONO, fontSize: 16, color: BRAND.hudDim, letterSpacing: "0.2em" }}>RESERVATION</div>
            <div style={{ fontSize: 24, fontWeight: WEIGHT.bold, marginTop: 12 }}>交差点を 4×4＝16 のマス目に分割</div>
            <div style={{ fontSize: 21, marginTop: 14, lineHeight: 1.6, color: BRAND.hudDim }}>
              車が「通過する時刻と経路」を予約
              <br />
              他の予約と重ならない → <span style={{ color: BRAND.normal }}>許可</span>
              <br />
              重なる → 減速して<span style={{ color: BRAND.failure }}>取り直し</span>
            </div>
          </div>
        </Panel>
      ) : null}
      <StateLegend appear={ap(0.5)} labels={["予約済みの通り道", "停止・待機", "注目車両"]} />
    </AbsoluteFill>
  );
};
export const Aim1: React.FC = () => <AimClose t0={0} tiles={false} label="信号機を撤去" />;
export const Aim2: React.FC = () => <AimClose t0={6} tiles label="交差点の予約" />;
export const Aim3: React.FC = () => <AimClose t0={22} tiles label="交差点の予約" />;

// ================================================================ 7. 比較（左右分割）
const Split: React.FC<{ t0: number; showBars: boolean }> = ({ t0, showBars }) => {
  const { t, height } = useT();
  const { ap } = useAppear();
  const half = 960;
  const sim = BASE_WARM + t0 + t;
  const cam = orbit(4 * SPACING, 3 * SPACING, 170, 0.85, -0.8 + (t0 + t) * 0.01, 44);
  const sig = SWEEP.results["density:signal"].find((r) => r.x === 1200)!;
  const aim = SWEEP.results["density:aim"].find((r) => r.x === 1200)!;
  const bar = ap(1.0, 1.4);
  const side = (run: CityRun, signals: boolean, label: string, color: string, value: number) => {
    const s = sampleAt(run, sim);
    return (
      <div style={{ position: "absolute", left: signals ? 0 : half, top: 0, width: half, height, overflow: "hidden" }}>
        <CityView run={run} simT={sim} cam={cam} width={half} height={height} signals={signals} span={170} center={[4 * SPACING, 3 * SPACING]} />
        <div style={{ position: "absolute", left: 40, top: 200, fontFamily: FONT_JP, fontWeight: WEIGHT.bold, fontSize: 34, color, textShadow: "0 2px 10px #000" }}>{label}</div>
        <div style={{ position: "absolute", left: 40, top: 250, fontFamily: FONT_MONO, fontSize: 26, color: BRAND.hudText, textShadow: "0 2px 10px #000" }}>
          いまの通過：{s.flow.toFixed(0)} 台/分
        </div>
        {showBars ? (
          <div style={{ position: "absolute", left: 40, bottom: 210, right: 40 }}>
            <div style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.medium, fontSize: 20, color: BRAND.hudDim }}>4回の平均（1200台）</div>
            <div style={{ display: "flex", alignItems: "center", marginTop: 8 }}>
              <div style={{ width: (value / 1600) * 620 * bar, height: 40, background: color, borderRadius: 4 }} />
              <div style={{ fontFamily: FONT_MONO, fontSize: 40, color: BRAND.hudText, marginLeft: 16, opacity: bar }}>{Math.round(value)}</div>
              <div style={{ fontFamily: FONT_JP, fontSize: 20, color: BRAND.hudDim, marginLeft: 8, opacity: bar }}>台/分</div>
            </div>
          </div>
        ) : null}
      </div>
    );
  };
  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.space }}>
      {side(baseRun("signal"), true, "信号あり", BRAND.model, sig.flow)}
      {side(baseRun("aim"), false, "信号ゼロ", BRAND.normal, aim.flow)}
      <div style={{ position: "absolute", left: half - 1, top: 0, width: 2, height, background: BRAND.hudLine }} />
      {gradient}
      <Hud t={t} title="同じ1200台で比較" condition="左：信号あり ／ 右：信号ゼロ（交差点の予約）" sim={sim - BASE_WARM} />
      {showBars ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: 330, textAlign: "center", opacity: ap(4.5) }}>
          <span style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.bold, fontSize: 64, color: BRAND.normal, background: `${BRAND.space}CC`, padding: "6px 26px", borderRadius: 8 }}>
            約 {(aim.flow / sig.flow).toFixed(2)} 倍
          </span>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
export const Compare1: React.FC = () => <Split t0={0} showBars={false} />;
export const Compare2: React.FC = () => <Split t0={6} showBars />;

export const Compare3: React.FC = () => {
  const { t } = useT();
  const { ap } = useAppear();
  const s4 = SWEEP.results["density:signal"].find((r) => r.x === 400)!;
  const a4 = SWEEP.results["density:aim"].find((r) => r.x === 400)!;
  const s12 = SWEEP.results["density:signal"].find((r) => r.x === 1200)!;
  const a12 = SWEEP.results["density:aim"].find((r) => r.x === 1200)!;
  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.space }}>
      <Backdrop />
      <Hud t={t} title="基本検証の結果" condition="乱数を変えた4回の平均" sim={0} clock="RESULT" />
      <Panel x={160} y={250} w={1600} h={600} appear={ap(0.2)}>
        <div style={{ padding: "36px 50px" }}>
          <div style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.bold, fontSize: 32, color: BRAND.hudText, marginBottom: 30 }}>交差点の通過（1200台）</div>
          <BarRow label="信号あり" value={s12.flow} max={1700} text={`${Math.round(s12.flow)} 台/分`} color={BRAND.model} progress={ap(0.6, 1)} />
          <BarRow label="信号ゼロ" value={a12.flow} max={1700} text={`${Math.round(a12.flow)} 台/分`} color={BRAND.normal} progress={ap(0.9, 1)} />
          <div style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.bold, fontSize: 32, color: BRAND.hudText, margin: "34px 0 30px", opacity: ap(2.5) }}>平均速度（空いた街・400台）</div>
          <BarRow label="信号あり" value={s4.speed} max={30} text={`${s4.speed.toFixed(1)} km/h`} color={BRAND.model} progress={ap(2.8, 1)} />
          <BarRow label="信号ゼロ" value={a4.speed} max={30} text={`${a4.speed.toFixed(1)} km/h`} color={BRAND.normal} progress={ap(3.1, 1)} />
        </div>
      </Panel>
    </AbsoluteFill>
  );
};

// ================================================================ 8. 交通量を増やす（グラフ）
const densitySeries = (keys: [string, string, string, boolean?][]) =>
  keys.map(([key, name, color, dashed]) => ({ name, color, dashed, pts: SWEEP.results[key].map((r) => ({ x: r.x, y: r.flow, sd: r.flowSd })) }));

const DensityChart: React.FC<{ progress: number; withSignal: boolean; marks?: boolean; title: string }> = ({ progress, withSignal, marks, title }) => {
  const { t } = useT();
  const { ap } = useAppear();
  const series = densitySeries(
    withSignal
      ? [
          ["density:signal", "信号あり", BRAND.model],
          ["density:aim", "信号ゼロ", BRAND.normal],
        ]
      : [["density:aim", "信号ゼロ", BRAND.normal]],
  );
  const aim = SWEEP.results["density:aim"];
  const g2800 = aim.find((r) => r.x === 2800)!;
  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.space }}>
      <Backdrop />
      <Hud t={t} title={title} condition="台数を変えて、それぞれ4回計算（縦線はばらつき）" sim={0} clock="SWEEP" />
      <Panel x={140} y={230} w={1640} h={700} appear={ap(0.1)}>
        <div style={{ padding: "26px 36px 0" }}>
          <Legend items={series.map((s) => ({ name: s.name, color: s.color }))} />
        </div>
        <LineChart
          w={1640}
          h={620}
          series={series}
          xMax={4000}
          xMin={0}
          yMax={1800}
          xTicks={[400, 1200, 2000, 2800, 3600]}
          yTicks={[0, 600, 1200, 1800]}
          xLabel="街にいる車の台数"
          yLabel="交差点の通過（台/分）"
          progress={progress}
          marks={
            marks
              ? [
                  { x: 1200, y: aim.find((r) => r.x === 1200)!.flow, label: "最大", color: BRAND.normal },
                  { x: 2800, y: g2800.flow, label: `完全停止（4回中${g2800.gridlock}回）`, color: BRAND.failure },
                ]
              : []
          }
        />
      </Panel>
    </AbsoluteFill>
  );
};
export const Tip1: React.FC = () => {
  const { ap } = useAppear();
  return <DensityChart progress={ap(2, 6) * 0.25} withSignal={false} title="車を増やしていく" />;
};
export const Tip2: React.FC = () => {
  const { ap } = useAppear();
  return <DensityChart progress={0.25 + ap(0.2, 5) * 0.45} withSignal={false} title="車を増やしていく" />;
};
export const Tip3: React.FC = () => {
  const { ap } = useAppear();
  return <DensityChart progress={0.7 + ap(0.2, 3) * 0.3} withSignal={false} marks title="車を増やしていく" />;
};

// ================================================================ 9. 2800台の街が止まるまで（タイムラプス）
const GRID_WINDOWS: Record<string, [number, number]> = {
  grid1: [0, 300],
  grid2: [300, 640],
  grid3: [640, 840],
  grid4: [840, 935],
};
const GridScene: React.FC<{ part: keyof typeof GRID_WINDOWS; focus?: boolean }> = ({ part, focus }) => {
  const { t, width, height, dur } = useT();
  const run = gridRun();
  const [a, b] = GRID_WINDOWS[part];
  const simT = interpolate(t, [0, dur], [a, b]);
  const speed = (b - a) / dur;
  const pads = stalledState(run, simT, N);
  const s = sampleAt(run, simT);
  const focusId = useMemo(() => {
    // 中央付近で、最後には止まっている車
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i < run.config.vehicles; i++) {
      const p = poseAt(run, i, 900);
      if (!p || p.v > 0.2) continue;
      const d = Math.hypot(p.x - C, p.z - C);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  }, [run]);
  const f = focus ? poseAt(run, focusId, simT) : null;
  const k = part === "grid1" ? 0 : part === "grid2" ? ease(t, 0, dur) * 0.4 : part === "grid4" ? 1 : 0.4;
  const cam = focus && f ? orbit(f.x, f.z, 120, 0.85, -0.7 + t * 0.02, 36) : orbit(C, C, 760 - k * 180, 1.05, -0.75 + simT * 0.0004, 34);
  const hist = run.samples.filter((x) => x.t <= simT);
  const tag = f ? projectToScreen(cam, [f.x, 2.6, f.z], width, height) : null;
  const stopped = s.stalled >= 8;
  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.space }}>
      <CityView run={run} simT={simT} cam={cam} width={width} height={height} pads={pads} focusId={focus ? focusId : -1} span={focus ? 160 : 500} center={focus && f ? [f.x, f.z] : [C, C]} />
      {gradient}
      <Hud
        t={t}
        title="2800台の街"
        condition="信号ゼロ・通信の遅れ0.1秒"
        sim={simT}
        clock={`SIM CLOCK ×${Math.round(speed)}`}
        status={stopped ? "連鎖停止を検出" : "観測中"}
        statusColor={stopped ? BRAND.failure : BRAND.normal}
      />
      <TelemetryPanel
        y={210}
        metrics={[
          { label: "交差点の通過", value: s.flow.toFixed(0), unit: "台/分", color: stopped ? BRAND.failure : BRAND.normal, history: hist.map((x) => x.flow / 2000), historyColor: stopped ? BRAND.failure : BRAND.normal },
          { label: "止まった交差点", value: String(s.stalled), unit: "/ 64", color: s.stalled > 0 ? BRAND.failure : BRAND.hudText, history: hist.map((x) => x.stalled / 64), historyColor: BRAND.failure },
        ]}
      />
      <StateLegend labels={["流れている交差点", "60秒以上止まった交差点", "注目車両"]} />
      {tag && tag.visible && f ? (
        <SubjectTag x={tag.x} y={tag.y} id={`VEHICLE #${String(focusId).padStart(4, "0")}`} lines={[f.v < 0.3 ? "停止中" : `速度 ${(f.v * 3.6).toFixed(0)} km/h`, "出口の道路が満杯"]} />
      ) : null}
    </AbsoluteFill>
  );
};
export const Grid1: React.FC = () => <GridScene part="grid1" />;
export const Grid2: React.FC = () => <GridScene part="grid2" />;
export const Grid3: React.FC = () => <GridScene part="grid3" focus />;
export const Grid4: React.FC = () => <GridScene part="grid4" />;

// ================================================================ 10. 仕組み
export const Mech1: React.FC = () => {
  const { t } = useT();
  const { ap } = useAppear();
  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.space }}>
      <Backdrop />
      <Hud t={t} title="なぜ止まるのか" condition="街区を囲む4本の道路" sim={0} clock="MECHANISM" />
      <div style={{ position: "absolute", left: 650, top: 260, opacity: ap(0.2) }}>
        <GridlockDiagram fill={ap(0.6, 5)} arrows={0} />
      </div>
    </AbsoluteFill>
  );
};
export const Mech2: React.FC = () => {
  const { t } = useT();
  const { ap } = useAppear();
  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.space }}>
      <Backdrop />
      <Hud t={t} title="なぜ止まるのか" condition="グリッドロック：誰も動けないので、誰も空けられない" sim={0} clock="MECHANISM" status="デッドロック" statusColor={BRAND.failure} />
      <div style={{ position: "absolute", left: 650, top: 260 }}>
        <GridlockDiagram fill={1} arrows={ap(0.5, 1.5)} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 920, textAlign: "center", fontFamily: FONT_JP, fontWeight: WEIGHT.bold, fontSize: 48, color: BRAND.failure, opacity: ap(5) }}>
        グリッドロック
      </div>
    </AbsoluteFill>
  );
};
export const Mech3: React.FC = () => {
  const { t } = useT();
  const { ap } = useAppear();
  const series = densitySeries([
    ["density:signal", "信号あり", BRAND.model],
    ["density:aim", "信号ゼロ", BRAND.normal],
  ]);
  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.space }}>
      <Backdrop />
      <Hud t={t} title="信号のある街も" condition="同じ台数の範囲で止まる" sim={0} clock="SWEEP" />
      <Panel x={140} y={230} w={1640} h={700} appear={ap(0.1)}>
        <div style={{ padding: "26px 36px 0" }}>
          <Legend items={series.map((s) => ({ name: s.name, color: s.color }))} />
        </div>
        <LineChart w={1640} h={620} series={series} xMax={4000} yMax={1800} xTicks={[400, 1200, 2000, 2800, 3600]} yTicks={[0, 600, 1200, 1800]} xLabel="街にいる車の台数" yLabel="交差点の通過（台/分）" progress={ap(0.3, 3)} />
      </Panel>
      <div style={{ position: "absolute", left: 1050, top: 330, width: 640, fontFamily: FONT_JP, fontWeight: WEIGHT.bold, fontSize: 30, color: BRAND.hudText, background: `${BRAND.space}D9`, padding: "16px 22px", borderLeft: `4px solid ${BRAND.focus}`, opacity: ap(4.5) }}>
        交差点を賢くしても、
        <br />
        街が詰まる限界はほとんど伸びない
      </div>
    </AbsoluteFill>
  );
};

// ================================================================ 11. 通信の遅れ
const LatChart: React.FC<{ progress: number; showLoss: boolean; note: boolean }> = ({ progress, showLoss, note }) => {
  const { t } = useT();
  const { ap } = useAppear();
  const sig = SWEEP.results["latency:signal"][0].flow;
  const series = [
    { name: "通信の失敗 0%", color: BRAND.normal, pts: SWEEP.results["latency:loss0"].map((r) => ({ x: r.x, y: r.flow, sd: r.flowSd })) },
    ...(showLoss ? [{ name: "通信の失敗 10%", color: BRAND.failure, dashed: true, pts: SWEEP.results["latency:loss0.1"].map((r) => ({ x: r.x, y: r.flow, sd: r.flowSd })) }] : []),
  ];
  const at1 = SWEEP.results["latency:loss0"].find((r) => r.x === 1)!;
  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.space }}>
      <Backdrop />
      <Hud t={t} title="通信の遅れ" condition={`予約の返事が届くまでの遅れ（${SWEEP.gate}台・4回の平均）`} sim={0} clock="SWEEP" />
      <Panel x={140} y={230} w={1640} h={700} appear={ap(0.1)}>
        <div style={{ padding: "26px 36px 0" }}>
          <Legend items={series.map((s) => ({ name: s.name, color: s.color, dashed: s.dashed }))} />
        </div>
        <LineChart
          w={1640}
          h={620}
          series={series}
          xMax={3}
          yMax={1800}
          xTicks={[0.1, 0.5, 1, 1.5, 2, 3]}
          yTicks={[0, 600, 1200, 1800]}
          fmtX={(x) => `${x}秒`}
          xLabel="通信の往復の遅れ"
          yLabel="交差点の通過（台/分）"
          progress={progress}
          hline={{ y: sig, label: `信号ありの街：${Math.round(sig)}台/分`, color: BRAND.model }}
          marks={note ? [{ x: 1, y: at1.flow, label: `遅れ1秒：${Math.round(at1.flow)}台/分`, color: BRAND.focus }] : []}
        />
      </Panel>
    </AbsoluteFill>
  );
};
export const Lat1: React.FC = () => {
  const { ap } = useAppear();
  return <LatChart progress={ap(3, 5) * 0.35} showLoss={false} note={false} />;
};
export const Lat2: React.FC = () => {
  const { ap } = useAppear();
  return <LatChart progress={0.35 + ap(0.2, 3) * 0.65} showLoss={ap(6) > 0.5} note={ap(1.5) > 0.5} />;
};

// ================================================================ 12. A vs B
export const AbQ: React.FC = () => {
  const { t, width, height } = useT();
  const { ap } = useAppear();
  const run = gridRun();
  const cam = orbit(C, C, 700, 1.1, -0.75, 34);
  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.space }}>
      <div style={{ position: "absolute", inset: 0, opacity: 0.4 }}>
        <CityView run={run} simT={935} cam={cam} width={width} height={height} pads={stalledState(run, 935, N)} />
      </div>
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <div style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.bold, fontSize: 64, color: BRAND.hudText, opacity: ap(0.2), textAlign: "center" }}>
          止まるのを防ぐには、
          <br />
          何が必要か
        </div>
      </AbsoluteFill>
      <Hud t={t} title="対照実験" condition="A vs B" sim={0} clock="A / B TEST" />
    </AbsoluteFill>
  );
};

const AB_WINDOWS: Record<string, [number, number]> = {
  ab1: [0, 150],
  ab2: [150, 930],
  ab3: [930, 945],
  ab4: [945, 955],
};
const AbSplit: React.FC<{ part: keyof typeof AB_WINDOWS; emphasize?: "A" | "B"; showWaiting?: boolean }> = ({ part, emphasize, showWaiting }) => {
  const { t, height, dur } = useT();
  const { ap } = useAppear();
  const half = 960;
  const [a, b] = AB_WINDOWS[part];
  const simT = Math.min(AB_SECONDS, interpolate(t, [0, dur], [a, b]));
  const speed = Math.max(1, (b - a) / dur);
  const cam = orbit(C, C, 620, 1.05, -0.78, 38);
  const side = (gate: boolean) => {
    const run = abRun(gate);
    const s = sampleAt(run, simT);
    const dim = emphasize && ((emphasize === "A") !== !gate) ? 0.35 : 1;
    const col = gate ? BRAND.normal : s.flow < 300 ? BRAND.failure : BRAND.model;
    const hist = run.samples.filter((x) => x.t <= simT);
    return (
      <div style={{ position: "absolute", left: gate ? half : 0, top: 0, width: half, height, overflow: "hidden", opacity: dim }}>
        <CityView run={run} simT={simT} cam={cam} width={half} height={height} pads={stalledState(run, simT, N)} span={500} />
        <div style={{ position: "absolute", left: 40, top: 190, textShadow: "0 2px 10px #000" }}>
          <div style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.bold, fontSize: 38, color: gate ? BRAND.normal : BRAND.model }}>{gate ? "B：流入制限あり" : "A：制限なし"}</div>
          <div style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.medium, fontSize: 20, color: BRAND.hudText }}>{gate ? "管制AIが、街の中を1200台までに保つ" : "入りたい車は、すべて入れる"}</div>
        </div>
        <div style={{ position: "absolute", left: 40, bottom: 200, width: 400, background: BRAND.hudPanel, border: `1px solid ${BRAND.hudLine}`, borderRadius: 6, padding: "14px 18px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <div style={{ fontFamily: FONT_JP, fontSize: 19, color: BRAND.hudDim }}>交差点の通過</div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 32, color: col }}>
              {s.flow.toFixed(0)}
              <span style={{ fontSize: 16, color: BRAND.hudDim }}> 台/分</span>
            </div>
          </div>
          <svg width={364} height={40}>
            <polyline points={hist.map((x, i) => `${(i / AB_SECONDS) * 364},${38 - (x.flow / 2000) * 36}`).join(" ")} fill="none" stroke={col} strokeWidth={2} />
          </svg>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 6 }}>
            <div style={{ fontFamily: FONT_JP, fontSize: 19, color: BRAND.hudDim }}>街の中の車</div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 26, color: BRAND.hudText }}>{s.active}</div>
          </div>
          {gate && showWaiting ? (
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 6, opacity: ap(0.5) }}>
              <div style={{ fontFamily: FONT_JP, fontSize: 19, color: BRAND.focus }}>街の外で待機</div>
              <div style={{ fontFamily: FONT_MONO, fontSize: 30, color: BRAND.focus }}>{s.gateWaiting}</div>
            </div>
          ) : null}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 6 }}>
            <div style={{ fontFamily: FONT_JP, fontSize: 19, color: BRAND.hudDim }}>目的地に着いた（直近1分）</div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 26, color: BRAND.hudText }}>{s.trips}</div>
          </div>
        </div>
      </div>
    );
  };
  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.space }}>
      {side(false)}
      {side(true)}
      <div style={{ position: "absolute", left: half - 1, top: 0, width: 2, height, background: BRAND.hudLine }} />
      {gradient}
      <Hud t={t} title="A vs B：3200台が入ろうとする街" condition="出入りのある街（目的地に着いた車は街の外へ出て、また入ってくる）" sim={simT} clock={`SIM CLOCK ×${Math.round(speed)}`} />
    </AbsoluteFill>
  );
};
export const Ab1: React.FC = () => <AbSplit part="ab1" />;
export const Ab2: React.FC = () => <AbSplit part="ab2" emphasize="A" />;
export const Ab3: React.FC = () => <AbSplit part="ab3" emphasize="B" />;
export const Ab4: React.FC = () => <AbSplit part="ab4" emphasize="B" showWaiting />;

export const Ab5: React.FC = () => {
  const { t } = useT();
  const { ap } = useAppear();
  const none = SWEEP.results["demand:gatenone"];
  const on = SWEEP.results["demand:gateon"];
  const series = [
    { name: "A：制限なし", color: BRAND.failure, pts: none.map((r) => ({ x: r.x, y: r.trips, sd: 0 })) },
    { name: "B：流入制限（街の中1200台まで）", color: BRAND.normal, pts: on.map((r) => ({ x: r.x, y: r.trips, sd: 0 })) },
  ];
  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.space }}>
      <Backdrop />
      <Hud t={t} title="目的地に着いた台数" condition="入りたい台数を変えて、それぞれ4回計算" sim={0} clock="SWEEP" />
      <Panel x={140} y={230} w={1640} h={700} appear={ap(0.1)}>
        <div style={{ padding: "26px 36px 0" }}>
          <Legend items={series.map((s) => ({ name: s.name, color: s.color }))} />
        </div>
        <LineChart
          w={1640}
          h={620}
          series={series}
          xMin={1200}
          xMax={4400}
          yMax={250}
          xTicks={none.map((r) => r.x)}
          yTicks={[0, 50, 100, 150, 200, 250]}
          xLabel="街に入りたい車の台数"
          yLabel="目的地に着いた台数（台/分）"
          progress={ap(0.3, 4)}
        />
      </Panel>
    </AbsoluteFill>
  );
};

// ================================================================ 13. 結論・限界・次回
const Card: React.FC<{ title: string; items: { head: string; body: string; color: string }[]; clock: string; condition: string }> = ({ title, items, clock, condition }) => {
  const { t } = useT();
  const { ap } = useAppear();
  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.space }}>
      <Backdrop />
      <Hud t={t} title={title} condition={condition} sim={0} clock={clock} />
      <div style={{ position: "absolute", left: 160, top: 260, width: 1600 }}>
        {items.map((it, i) => (
          <div
            key={it.head}
            style={{
              display: "flex",
              gap: 26,
              alignItems: "flex-start",
              marginBottom: 30,
              padding: "22px 28px",
              background: BRAND.hudPanel,
              borderLeft: `5px solid ${it.color}`,
              borderRadius: 6,
              opacity: ap(0.3 + i * 1.6),
              transform: `translateX(${(1 - ap(0.3 + i * 1.6)) * -20}px)`,
            }}
          >
            <div style={{ fontFamily: FONT_MONO, fontSize: 30, color: it.color, width: 50 }}>{String(i + 1).padStart(2, "0")}</div>
            <div>
              <div style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.bold, fontSize: 34, color: BRAND.hudText }}>{it.head}</div>
              <div style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.medium, fontSize: 22, color: BRAND.hudDim, marginTop: 6 }}>{it.body}</div>
            </div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

export const Concl1: React.FC = () => {
  const sig = SWEEP.results["density:signal"].find((r) => r.x === 1200)!;
  const aim = SWEEP.results["density:aim"].find((r) => r.x === 1200)!;
  return (
    <Card
      title="結論"
      clock="CONCLUSION"
      condition="このモデル・この条件での結果"
      items={[
        { head: `通常の交通量では、信号ゼロが約${(aim.flow / sig.flow).toFixed(2)}倍よく流れる`, body: `1200台：信号あり ${Math.round(sig.flow)} → 信号ゼロ ${Math.round(aim.flow)} 台/分`, color: BRAND.normal },
        { head: "量が限界を超えると、信号があってもなくても止まる", body: "2800〜3600台で街全体が停止（グリッドロック）", color: BRAND.failure },
        { head: "止めないために効いたのは、街への流入の調停", body: "街の中を1200台に保つと、入りたい台数が増えても流れを維持", color: BRAND.focus },
      ]}
    />
  );
};

export const Concl2: React.FC = () => {
  const { t } = useT();
  const { ap } = useAppear();
  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.space }}>
      <Backdrop />
      <Hud t={t} title="結論" condition="このモデル・この条件での結果" sim={0} clock="CONCLUSION" />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <div style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.bold, fontSize: 54, color: BRAND.hudText, textAlign: "center", lineHeight: 1.6, opacity: ap(0.3) }}>
          交差点ごとの分散制御には、
          <br />
          <span style={{ color: BRAND.focus }}>街全体への流入を調停するルール</span>が不可欠
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const Limits: React.FC = () => (
  <Card
    title="この実験の限界"
    clock="LIMITATIONS"
    condition="数値はこのモデル・この条件での計算結果であり、現実の性能を示すものではない"
    items={[
      { head: "歩行者・自転車・路上駐車がいない", body: "交差点を横切る人がいると、予約の空きは大きく減る", color: BRAND.hudDim },
      { head: "端どうしがつながった、格子状の仮想都市", body: "境界の影響を除くための設定。実在の街の形ではない", color: BRAND.hudDim },
      { head: "交差点の予約は、研究の方式を簡略化したもの", body: "Dresner & Stone（2008）の自律型交差点管理を参考に、16マスで実装", color: BRAND.hudDim },
    ]}
  />
);

export const Next: React.FC = () => {
  const { t, width, height } = useT();
  const { ap } = useAppear();
  const run = baseRun("aim");
  const simT = BASE_WARM + 30 + t;
  const cam = orbit(C, C, 520, 0.9, -0.7 + t * 0.02, 34);
  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.space }}>
      <div style={{ position: "absolute", inset: 0, opacity: 0.5 }}>
        <CityView run={run} simT={simT} cam={cam} width={width} height={height} pathsRadius={900} />
      </div>
      <AbsoluteFill style={{ background: `${BRAND.space}99` }} />
      <Hud t={t} title="次回の追加検証" condition="コメント欄の案から、条件を追加する" sim={simT - BASE_WARM} clock="NEXT" />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "column" }}>
        <div style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.bold, fontSize: 56, color: BRAND.hudText, opacity: ap(0.3) }}>もし、この街に</div>
        <div style={{ display: "flex", gap: 30, marginTop: 30 }}>
          {["歩行者", "緊急車両", "人が運転する車"].map((x, i) => (
            <div key={x} style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.bold, fontSize: 40, color: BRAND.space, background: BRAND.focus, padding: "10px 26px", borderRadius: 6, opacity: ap(1 + i * 0.6) }}>
              {x}
            </div>
          ))}
        </div>
        <div style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.medium, fontSize: 36, color: BRAND.hudText, marginTop: 30, opacity: ap(3) }}>を加えたら、どうなる？</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
