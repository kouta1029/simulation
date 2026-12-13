import React, { useMemo } from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import "../../brand/fonts";
import { Caption, HudFrame, StateLegend, SubjectTag, TelemetryPanel } from "../../brand/hud";
import {
  Box,
  FocusMarker,
  ModelBoxes,
  projectToScreen,
  SimCam,
  SimStage,
  Subjects,
  SubjectState,
} from "../../brand/stage";
import { BRAND, stateColor } from "../../brand/theme";
import { rng } from "../traffic/sim";

/**
 * SIMULOG 土台の見た目テスト（10秒）
 * 白模型の街区の通りを実験体が流れ、中央の交差点から停止が連鎖して広がる。
 * 1体を注目サンプル（アンバー）として追う。数値はすべてこの場の仮のもの（実データではない）。
 */

export const SIMULOG_TEST_SECONDS = 10;
const FPS = 30;

// ---------------------------------------------------------------- 街区（ブロック 7×7、通り幅 10m）
const BLOCK = 26;
const STREET = 10;
const N = 7;
const PITCH = BLOCK + STREET;
const HALF = (N * PITCH) / 2;

const buildCity = (): Box[] => {
  const r = rng(7);
  const boxes: Box[] = [];
  for (let bi = 0; bi < N; bi++) {
    for (let bj = 0; bj < N; bj++) {
      const x0 = -HALF + bi * PITCH + STREET / 2;
      const z0 = -HALF + bj * PITCH + STREET / 2;
      const dc = Math.hypot(x0 + BLOCK / 2, z0 + BLOCK / 2) / HALF; // 中心ほど高層
      // ブロックを 2×2 か 3×2 の区画に分ける
      const nx = r() < 0.5 ? 2 : 3;
      const nz = 2;
      const gap = 1.6;
      const w = (BLOCK - gap * (nx - 1)) / nx;
      const d = (BLOCK - gap * (nz - 1)) / nz;
      for (let i = 0; i < nx; i++) {
        for (let j = 0; j < nz; j++) {
          const h = 3 + r() * 6 + Math.max(0, 1 - dc) * (6 + r() * 14) * (r() < 0.6 ? 1 : 0.35);
          boxes.push({
            x: x0 + i * (w + gap) + w / 2,
            z: z0 + j * (d + gap) + d / 2,
            w: w * (0.82 + r() * 0.16),
            d: d * (0.82 + r() * 0.16),
            h,
          });
          // 低層の上に塔屋を載せる
          if (h > 12 && r() < 0.5) {
            boxes.push({ x: x0 + i * (w + gap) + w / 2, z: z0 + j * (d + gap) + d / 2, w: w * 0.4, d: d * 0.4, h: h + 2 + r() * 3 });
          }
        }
      }
    }
  }
  return boxes;
};

// ---------------------------------------------------------------- 実験体（通りの上を一方向に流れる）
type Walker = { axis: "x" | "z"; lane: number; offset: number; speed: number; dir: 1 | -1 };
const COUNT = 520;
const FOCUS_ID = 137;

const buildWalkers = (): Walker[] => {
  const r = rng(11);
  const ws: Walker[] = [];
  for (let i = 0; i < COUNT; i++) {
    const axis = r() < 0.5 ? "x" : "z";
    const street = Math.floor(r() * (N + 1)); // 通りの番号
    const side = r() < 0.5 ? -1 : 1;
    ws.push({
      axis,
      lane: -HALF + street * PITCH + side * (1.4 + r() * 2.6),
      offset: r() * N * PITCH,
      speed: 1.1 + r() * 0.5, // [m/s]（シミュ時間）
      dir: side > 0 ? 1 : -1,
    });
  }
  // 注目サンプル：中央付近を中心へ向かって歩く個体
  ws[FOCUS_ID] = { axis: "x", lane: -HALF + 4 * PITCH - 2.2, offset: HALF - 70, speed: 1.35, dir: 1 };
  return ws;
};

// シミュ時間：動画1秒 ＝ 60秒
const SIM_SCALE = 60;
const FAIL_START = 3.0; // [動画秒] 中央の交差点で停止が始まる
const failRadius = (t: number) => (t < FAIL_START ? 0 : Math.pow(t - FAIL_START, 1.35) * 17);

/** 各実験体の位置と状態（時刻 t の状態を単独で計算する） */
const stateAt = (ws: Walker[], t: number): SubjectState[] => {
  const R = failRadius(t);
  const L = N * PITCH;
  return ws.map((w, i) => {
    // 停止の波に飲まれた個体は、そこで止まる（位置は飲まれた時刻で固定）
    const pos = (tt: number) => {
      const s = (w.offset + w.dir * w.speed * tt * SIM_SCALE * 0.06) % L;
      const u = -HALF + ((s + L) % L);
      return w.axis === "x" ? { x: u, z: w.lane } : { x: w.lane, z: u };
    };
    // 二分探索で「波が届いた時刻」を探す
    const inside = (tt: number) => {
      const p = pos(tt);
      return Math.hypot(p.x, p.z) < failRadius(tt);
    };
    let tStop = Infinity;
    if (inside(t)) {
      let lo = FAIL_START;
      let hi = t;
      for (let k = 0; k < 18; k++) {
        const mid = (lo + hi) / 2;
        if (inside(mid)) hi = mid;
        else lo = mid;
      }
      tStop = hi;
    }
    const p = pos(Math.min(t, tStop));
    const stopped = t - tStop;
    const stress = stopped > 0 ? Math.min(1, stopped / 1.2) : Math.max(0, 1 - (Math.hypot(p.x, p.z) - R) / 30) * 0.35 * (R > 0 ? 1 : 0);
    const heading = w.axis === "x" ? (w.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : w.dir > 0 ? 0 : Math.PI;
    return {
      x: p.x,
      z: p.z,
      heading,
      stress,
      focus: i === FOCUS_ID,
      pulse: 0.5 + 0.5 * Math.sin(t * 5 + i),
    };
  });
};

// ---------------------------------------------------------------- カメラ：斜め上からゆっくり回り込み、注目サンプルへ寄る
const camAt = (t: number, focus: { x: number; z: number }): SimCam => {
  const k = interpolate(t, [0, 10], [0, 1], { easing: Easing.inOut(Easing.sin) });
  const az = interpolate(k, [0, 1], [-0.95, -0.55]);
  const dist = interpolate(k, [0, 1], [250, 130]);
  const el = interpolate(k, [0, 1], [0.95, 0.78]);
  const tx = interpolate(k, [0, 1], [0, focus.x * 0.6]);
  const tz = interpolate(k, [0, 1], [0, focus.z * 0.6]);
  return {
    pos: [tx + Math.cos(az) * Math.cos(el) * dist, Math.sin(el) * dist, tz - Math.sin(az) * Math.cos(el) * dist],
    target: [tx, 0, tz],
    fov: 32,
  };
};

export const SimulogTest: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = frame / FPS;
  const boxes = useMemo(buildCity, []);
  const walkers = useMemo(buildWalkers, []);
  const list = stateAt(walkers, t);
  const focus = list[FOCUS_ID];
  const cam = camAt(t, focus);

  // 指標の推移（0.25秒ごとに計算して線にする）
  const hist = useMemo(() => {
    const out: { flow: number; stopped: number }[] = [];
    for (let tt = 0; tt <= SIMULOG_TEST_SECONDS + 0.01; tt += 0.25) {
      const s = stateAt(walkers, tt);
      const stopped = s.filter((x) => x.stress >= 0.99).length;
      out.push({ flow: 1 - stopped / COUNT, stopped });
    }
    return out;
  }, [walkers]);
  const upto = hist.slice(0, Math.floor(t / 0.25) + 1);
  const now = upto[upto.length - 1];
  const flowPct = now.flow * 100;
  const avgSpeed = 1.32 * now.flow;

  const tag = projectToScreen(cam, [focus.x, 4.2, focus.z], width, height);
  const appear = (a: number) =>
    interpolate(t, [a, a + 0.6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const failing = now.flow < 0.97;

  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.space }}>
      <SimStage width={width} height={height} cam={cam} center={[cam.target[0], cam.target[2]]} span={170}>
        <ModelBoxes boxes={boxes} />
        <Subjects list={list} capacity={COUNT} scale={2} />
        <FocusMarker x={focus.x} z={focus.z} t={t} scale={2} />
      </SimStage>

      {/* 上下を少し暗くして HUD の文字を読みやすく */}
      <AbsoluteFill
        style={{
          background: `linear-gradient(to bottom, ${BRAND.space}D9 0px, ${BRAND.space}00 230px, ${BRAND.space}00 calc(100% - 200px), ${BRAND.space}CC 100%)`,
        }}
      />
      <HudFrame
        t={t}
        expId="EXP-000"
        title="土台テスト：中央交差点の停止連鎖"
        condition="条件：中央の交差点で流れを1か所だけ止める"
        simSeconds={t * SIM_SCALE}
        clockLabel={`SIM CLOCK ×${SIM_SCALE}`}
        status={failing ? "連鎖停止を検出" : "観測中"}
        statusColor={failing ? BRAND.failure : BRAND.normal}
        intro={appear(0.1)}
      />
      <TelemetryPanel
        appear={appear(0.5)}
        y={210}
        metrics={[
          {
            label: "流動率",
            value: flowPct.toFixed(1),
            unit: "%",
            color: stateColor((1 - now.flow) * 3),
            history: upto.map((h) => h.flow),
            historyColor: stateColor((1 - now.flow) * 3),
          },
          {
            label: "停止個体",
            value: String(now.stopped).padStart(3, "0"),
            unit: `/ ${COUNT}`,
            color: now.stopped > 0 ? BRAND.failure : BRAND.hudText,
            history: upto.map((h) => h.stopped / COUNT),
            historyColor: BRAND.failure,
          },
          {
            label: "平均流速",
            value: avgSpeed.toFixed(2),
            unit: "m/s",
            history: upto.map((h) => h.flow),
            historyColor: BRAND.normal,
          },
        ]}
      />
      <StateLegend appear={appear(0.8)} />
      {tag.visible ? (
        <SubjectTag
          x={tag.x}
          y={tag.y}
          id={`SUBJECT #${String(FOCUS_ID).padStart(4, "0")}`}
          lines={[focus.stress > 0.99 ? "状態：停止" : "状態：移動中", `中心から ${Math.hypot(focus.x, focus.z).toFixed(0)} m`]}
          appear={appear(1.2)}
        />
      ) : null}
      <Caption
        t={t}
        start={3.2}
        end={7.6}
        text="実験開始から3分後、中央交差点の停止が周囲の街区へ連鎖しました。"
      />
    </AbsoluteFill>
  );
};
