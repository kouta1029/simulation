// サグ（上り坂）のブロック：3Dの直線道路・道路の断面図・時空図・台数のグラフ・各シーン
import React, { useLayoutEffect, useMemo, useRef } from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import * as THREE from "three";
import {
  CompareCard,
  Dim,
  Headline,
  Legend,
  SimLabel,
  clamp,
} from "./components";
import { results, sagRun } from "./data";
import { asphaltTex, grassTex, HQCar } from "./hq";
import { Cam, speedColor, TrafficCanvas } from "./RingRoad3D";
import { carsAt, gradeAt, heightAt, ROAD, RoadRun } from "./sag";
import { rng } from "./sim";
import { COLORS, fontFamily } from "./theme";

const EXAG = 4; // 3Dの高さの強調（坂を見やすくする）
const LANE = 3.6;
const XC = ROAD.sagAt; // 3Dの原点にする地点

const useT = (t0: number, speed: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return { frame, fps, t: t0 + (frame / fps) * speed };
};

/** 道路の地点 x を3Dの座標に */
const world = (x: number) => ({
  x: x - XC,
  y: (heightAt(x) - heightAt(XC)) * EXAG,
});

/** 道路の地点に沿って曲げた帯（道路・地面・白線） */
const stripGeometry = (
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  dy: number,
  uvScale: number,
) => {
  const seg = Math.ceil((x1 - x0) / 5);
  const g = new THREE.PlaneGeometry(1, 1, seg, 1);
  const p = g.attributes.position as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5;
    const v = p.getY(i) + 0.5;
    const x = x0 + (x1 - x0) * u;
    const w = world(x);
    p.setXYZ(i, w.x, w.y + dy, z0 + (z1 - z0) * v);
    uv.setXY(i, (x - x0) / uvScale, ((z1 - z0) * v) / uvScale);
  }
  g.computeVertexNormals();
  // PlaneGeometry の向き（表）を上に
  if (g.index) g.setIndex(Array.from(g.index.array).reverse());
  g.computeVertexNormals();
  return g;
};

const signTexture = () => {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 320;
  const g = c.getContext("2d")!;
  g.fillStyle = "#0b7a3e";
  g.fillRect(0, 0, 512, 320);
  g.strokeStyle = "#ffffff";
  g.lineWidth = 10;
  g.strokeRect(12, 12, 488, 296);
  g.fillStyle = "#ffffff";
  g.font = `900 96px "${fontFamily}"`;
  g.textAlign = "center";
  g.fillText("上り坂", 256, 130);
  g.fillText("速度回復", 256, 250);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

/** 3D：サグのまわりの直線道路と車 */
const RoadWorld: React.FC<{
  run: RoadRun;
  t: number;
  x0: number;
  x1: number;
  sign?: boolean;
}> = ({ run, t, x0, x1, sign }) => {
  const geos = useMemo(
    () => ({
      road: stripGeometry(
        x0 - 300,
        x1 + 300,
        -LANE / 2 - 1.2,
        LANE / 2 + 1.2,
        0.05,
        12,
      ),
      lineL: stripGeometry(
        x0 - 300,
        x1 + 300,
        -LANE / 2 - 0.08,
        -LANE / 2 + 0.08,
        0.08,
        4,
      ),
      lineR: stripGeometry(
        x0 - 300,
        x1 + 300,
        LANE / 2 - 0.08,
        LANE / 2 + 0.08,
        0.08,
        4,
      ),
      railL: stripGeometry(
        x0 - 300,
        x1 + 300,
        -LANE / 2 - 1.5,
        -LANE / 2 - 1.3,
        0.7,
        4,
      ),
      railR: stripGeometry(
        x0 - 300,
        x1 + 300,
        LANE / 2 + 1.3,
        LANE / 2 + 1.5,
        0.7,
        4,
      ),
      groundL: stripGeometry(
        x0 - 600,
        x1 + 600,
        -420,
        -LANE / 2 - 1.2,
        -0.02,
        30,
      ),
      groundR: stripGeometry(
        x0 - 600,
        x1 + 600,
        LANE / 2 + 1.2,
        420,
        -0.02,
        30,
      ),
    }),
    [x0, x1],
  );
  const trees = useMemo(() => {
    const r = rng(5);
    return Array.from({ length: 220 }, () => {
      const x = x0 - 300 + r() * (x1 - x0 + 600);
      const side = r() < 0.5 ? -1 : 1;
      const z = side * (14 + r() * 150);
      return { x, z, s: 0.8 + r() * 0.9 };
    });
  }, [x0, x1]);
  const sTex = useMemo(() => (sign ? signTexture() : null), [sign]);
  const grass = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ map: grassTex(), roughness: 1 });
    return m;
  }, []);
  const cars = carsAt(run, t).filter((c) => c.x > x0 - 150 && c.x < x1 + 150);
  return (
    <>
      <mesh geometry={geos.road} receiveShadow>
        <meshStandardMaterial map={asphaltTex()} roughness={0.85} />
      </mesh>
      <mesh geometry={geos.lineL}>
        <meshStandardMaterial color="#eef0f4" />
      </mesh>
      <mesh geometry={geos.lineR}>
        <meshStandardMaterial color="#eef0f4" />
      </mesh>
      <mesh geometry={geos.railL} castShadow>
        <meshStandardMaterial
          color="#c9ced6"
          metalness={0.7}
          roughness={0.35}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh geometry={geos.railR} castShadow>
        <meshStandardMaterial
          color="#c9ced6"
          metalness={0.7}
          roughness={0.35}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh geometry={geos.groundL} material={grass} receiveShadow />
      <mesh geometry={geos.groundR} material={grass} receiveShadow />
      {trees.map((tr, i) => {
        const w = world(tr.x);
        return (
          <group key={i} position={[w.x, w.y, tr.z]} scale={tr.s}>
            <mesh position={[0, 1.2, 0]} castShadow>
              <cylinderGeometry args={[0.3, 0.4, 2.4, 8]} />
              <meshStandardMaterial color="#5B4330" />
            </mesh>
            <mesh position={[0, 4, 0]} castShadow>
              <coneGeometry args={[2.2, 5, 10]} />
              <meshStandardMaterial color="#2F7D4A" roughness={0.9} />
            </mesh>
          </group>
        );
      })}
      {sTex ? (
        <group
          position={[
            world(ROAD.sagAt - 80).x,
            world(ROAD.sagAt - 80).y,
            -LANE / 2 - 4,
          ]}
        >
          {[-1.6, 1.6].map((dz) => (
            <mesh key={dz} position={[0, 2.5, dz]}>
              <cylinderGeometry args={[0.12, 0.12, 5, 8]} />
              <meshStandardMaterial color="#9aa0a8" metalness={0.6} />
            </mesh>
          ))}
          <mesh position={[0.1, 5.2, 0]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[4.8, 3]} />
            <meshStandardMaterial
              map={sTex}
              emissive="#ffffff"
              emissiveMap={sTex}
              emissiveIntensity={0.35}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ) : null}
      {cars.map((c) => {
        const w = world(c.x);
        return (
          <HQCar
            key={c.id}
            angle={0}
            radius={0}
            place={{
              x: w.x,
              y: w.y,
              z: 0,
              yaw: -Math.PI / 2,
              slope: Math.atan(gradeAt(c.x) * EXAG),
            }}
            color={speedColor(c.v / 2.6)}
            braking={c.a < -0.4 || c.v < 0.5}
            accel={c.a}
            distance={c.x}
          />
        );
      })}
    </>
  );
};

/** 高速道路の速さに合わせた色（100km/h 前後＝緑、50km/h 以下＝黄、止まる＝赤） */
const hwyColor = (v: number) => `#${speedColor(v / 2.6).getHexString()}`;

const Road3D: React.FC<{
  run: RoadRun;
  t: number;
  cam: Cam;
  x0: number;
  x1: number;
  sign?: boolean;
  children?: React.ReactNode;
}> = ({ run, t, cam, x0, x1, sign, children }) => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <TrafficCanvas
        width={width}
        height={height}
        cam={cam}
        ground={false}
        tiltShift={0}
      >
        <RoadWorld run={run} t={t} x0={x0} x1={x1} sign={sign} />
      </TrafficCanvas>
      <SimLabel />
      <Legend />
      {children}
    </AbsoluteFill>
  );
};

/** 道路の地点 x を3Dで横から・斜めから見るカメラ */
const camAt = (
  x: number,
  dx: number,
  dy: number,
  dz: number,
  look = 0,
): Cam => {
  const w = world(x);
  const l = world(x + look);
  return { pos: [w.x + dx, w.y + dy, dz], target: [l.x, l.y, 0], fov: 40 };
};

const kmh = (v: number) => (v * 3.6).toFixed(0);

/** 右上：時間・入ってくる台数・道路全体の平均速度 */
const RoadHud: React.FC<{ run: RoadRun; t: number; speed: string }> = ({
  run,
  t,
  speed,
}) => {
  const cars = carsAt(run, t);
  const mean = cars.length
    ? cars.reduce((s, c) => s + c.v, 0) / cars.length
    : 0;
  const slow = cars.filter((c) => c.v * 3.6 < 30).length;
  return (
    <div
      style={{
        position: "absolute",
        top: 34,
        right: 60,
        textAlign: "right",
        color: COLORS.text,
        fontFamily,
        fontWeight: 700,
        fontVariantNumeric: "tabular-nums",
        textShadow: "0 4px 0 rgba(0,0,0,0.55), 0 0 22px rgba(0,0,0,0.65)",
        lineHeight: 1.2,
      }}
    >
      <div style={{ color: COLORS.sub, fontSize: 28 }}>
        経過 {Math.floor(t / 60)}分{String(Math.floor(t % 60)).padStart(2, "0")}
        秒（{speed}）
      </div>
      <div style={{ fontSize: 34 }}>
        入ってくる車 1時間に{run.config.flow}台
      </div>
      <div style={{ fontSize: 56, fontWeight: 900 }}>
        平均 {kmh(mean)}
        <span style={{ fontSize: 30 }}> km/h</span>
      </div>
      <div style={{ fontSize: 30, color: slow > 0 ? COLORS.red : COLORS.sub }}>
        時速30km未満 {slow}台
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- 2D：道路の断面図

const ProfilePanel: React.FC<{
  run?: RoadRun;
  t?: number;
  top: number;
  height: number;
  label?: string;
  labelColor?: string;
}> = ({ run, t = 0, top, height, label, labelColor }) => {
  const W = 1680;
  const H = height;
  const L = ROAD.length;
  const hs = Array.from({ length: 81 }, (_, i) => heightAt((i / 80) * L));
  const hMin = Math.min(...hs);
  const hMax = Math.max(...hs);
  const xOf = (x: number) => (x / L) * W;
  const yOf = (x: number) =>
    H - 30 - ((heightAt(x) - hMin) / (hMax - hMin)) * (H - 90);
  const line = hs
    .map((_, i) => `${xOf((i / 80) * L)},${yOf((i / 80) * L)}`)
    .join(" ");
  const cars = run ? carsAt(run, t) : [];
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 120,
        width: W,
        height: H,
        borderRadius: 24,
        background: "rgba(14,20,48,0.9)",
        border: "2px solid rgba(255,255,255,0.15)",
        overflow: "visible",
      }}
    >
      <svg
        width={W}
        height={H}
        style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}
      >
        <rect
          x={xOf(ROAD.sagAt)}
          y={0}
          width={W - xOf(ROAD.sagAt)}
          height={H}
          fill={COLORS.yellow}
          opacity={0.07}
        />
        <polygon points={`0,${H} ${line} ${W},${H}`} fill="#1f3a2a" />
        <polyline points={line} fill="none" stroke="#9aa3b5" strokeWidth={5} />
        {cars.map((c) => (
          <circle
            key={c.id}
            cx={xOf(c.x)}
            cy={yOf(c.x) - 8}
            r={7}
            fill={hwyColor(c.v)}
          />
        ))}
        <text
          x={xOf(ROAD.sagAt) + 14}
          y={34}
          fill={COLORS.yellow}
          fontSize={28}
          fontWeight={800}
          fontFamily={fontFamily}
        >
          ここから上り坂（3%）
        </text>
        <text
          x={8}
          y={H - 6}
          fill={COLORS.sub}
          fontSize={22}
          fontFamily={fontFamily}
        >
          入口
        </text>
        <text
          x={W - 8}
          y={H - 6}
          fill={COLORS.sub}
          fontSize={22}
          fontFamily={fontFamily}
          textAnchor="end"
        >
          出口（4km）
        </text>
      </svg>
      {label ? (
        <div
          style={{
            position: "absolute",
            top: 14,
            left: 24,
            fontFamily,
            fontWeight: 900,
            fontSize: 34,
            color: labelColor ?? COLORS.text,
          }}
        >
          {label}
        </div>
      ) : null}
    </div>
  );
};

const ProfileNote: React.FC = () => (
  <div
    style={{
      position: "absolute",
      top: 104,
      left: 62,
      color: COLORS.sub,
      fontFamily,
      fontWeight: 700,
      fontSize: 24,
    }}
  >
    ※ 高さは大きく強調しています{"\u3000"}点＝1台の車（色は速さ）
  </div>
);

// ---------------------------------------------------------------- 2D：時空図（直線道路）

const RoadTimeSpace: React.FC<{
  run: RoadRun;
  tMax: number;
  progress: number;
}> = ({ run, tMax, progress }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const W = 1480;
  const H = 600;
  const L = ROAD.length;
  useLayoutEffect(() => {
    const c = ref.current;
    if (!c) return;
    const g = c.getContext("2d")!;
    g.clearRect(0, 0, W, H);
    g.lineWidth = 1.6;
    const tEnd = tMax * progress;
    const step = Math.max(1, Math.round(run.sampleHz)); // 1秒ごと
    for (const car of run.cars) {
      for (let k = step; k < car.x.length; k += step) {
        const t1 = (car.start + k) / run.sampleHz;
        if (t1 > tEnd) break;
        const t0 = (car.start + k - step) / run.sampleHz;
        g.strokeStyle = hwyColor(car.v[k]);
        g.beginPath();
        g.moveTo((t0 / tMax) * W, H - (car.x[k - step] / L) * H);
        g.lineTo((t1 / tMax) * W, H - (car.x[k] / L) * H);
        g.stroke();
      }
    }
    g.setLineDash([12, 10]);
    g.strokeStyle = COLORS.yellow;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, H - (ROAD.sagAt / L) * H);
    g.lineTo(W, H - (ROAD.sagAt / L) * H);
    g.stroke();
  }, [run, tMax, progress, L]);
  return (
    <div
      style={{
        position: "absolute",
        top: 200,
        left: 140,
        width: W + 160,
        height: H + 170,
        borderRadius: 28,
        background: "rgba(14,20,48,0.92)",
        border: "2px solid rgba(255,255,255,0.15)",
        fontFamily,
        color: COLORS.text,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 20,
          left: 40,
          fontSize: 38,
          fontWeight: 900,
        }}
      >
        全部の車の動き（1時間に2100台）
        <span style={{ fontSize: 26, color: COLORS.sub, fontWeight: 700 }}>
          {"　"}線＝1台の車{"　"}赤＝遅い
        </span>
      </div>
      <canvas
        ref={ref}
        width={W}
        height={H}
        style={{ position: "absolute", left: 100, top: 90 }}
      />
      <div
        style={{
          position: "absolute",
          left: 110,
          top: 90 + H - (ROAD.sagAt / ROAD.length) * H - 40,
          fontSize: 24,
          color: COLORS.yellow,
          fontWeight: 800,
        }}
      >
        上り坂の入り口
      </div>
      <div
        style={{
          position: "absolute",
          left: 100,
          top: H + 104,
          fontSize: 24,
          color: COLORS.sub,
        }}
      >
        0分
      </div>
      <div
        style={{
          position: "absolute",
          right: 60,
          top: H + 104,
          fontSize: 24,
          color: COLORS.sub,
        }}
      >
        {tMax / 60}分{"　"}時間 →
      </div>
      <div
        style={{
          position: "absolute",
          left: 16,
          top: 90 + H / 2 - 90,
          width: 60,
          fontSize: 24,
          color: COLORS.sub,
          writingMode: "vertical-rl",
        }}
      >
        道路の位置 →
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- 2D：入ってくる台数と通れる台数

const SagFlowChart: React.FC<{
  sagUpto: number;
  showComp: number;
  note: number;
}> = ({ sagUpto, showComp, note }) => {
  const W = 1300;
  const H = 520;
  const d = results.sag.sag;
  const c = results.sag.compensate;
  const x0 = 1400;
  const x1 = 2300;
  const y0 = 1300;
  const y1 = 2300;
  const xOf = (f: number) => ((f - x0) / (x1 - x0)) * W;
  const yOf = (f: number) => H - ((f - y0) / (y1 - y0)) * H;
  const shown = d.filter((p) => p.flow <= sagUpto);
  return (
    <div
      style={{
        position: "absolute",
        top: 190,
        left: 230,
        width: W + 220,
        height: H + 200,
        borderRadius: 28,
        background: "rgba(14,20,48,0.92)",
        border: "2px solid rgba(255,255,255,0.15)",
        fontFamily,
        color: COLORS.text,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 22,
          left: 40,
          fontSize: 38,
          fontWeight: 900,
        }}
      >
        入ってくる車と、通り抜けられた車（1時間あたり）
      </div>
      <svg
        width={W + 160}
        height={H + 80}
        style={{
          position: "absolute",
          left: 30,
          top: 100,
          overflow: "visible",
        }}
      >
        <g transform="translate(110, 0)">
          {[1400, 1800, 2200].map((f) => (
            <g key={f}>
              <line
                x1={0}
                x2={W}
                y1={yOf(f)}
                y2={yOf(f)}
                stroke="rgba(255,255,255,0.12)"
                strokeWidth={2}
              />
              <text
                x={-12}
                y={yOf(f) + 8}
                fill={COLORS.sub}
                fontSize={22}
                textAnchor="end"
                fontFamily={fontFamily}
              >
                {f}台
              </text>
            </g>
          ))}
          {[1400, 1600, 1800, 2000, 2200].map((f) => (
            <text
              key={f}
              x={xOf(f)}
              y={H + 38}
              fill={COLORS.sub}
              fontSize={24}
              textAnchor="middle"
              fontFamily={fontFamily}
            >
              {f}台
            </text>
          ))}
          <polyline
            points={c
              .map((p) => `${xOf(p.flow)},${yOf(p.throughput)}`)
              .join(" ")}
            fill="none"
            stroke={COLORS.blue}
            strokeWidth={6}
            opacity={showComp}
          />
          {c.map((p) => (
            <circle
              key={p.flow}
              cx={xOf(p.flow)}
              cy={yOf(p.throughput)}
              r={10}
              fill={COLORS.blue}
              opacity={showComp}
            />
          ))}
          <polyline
            points={shown
              .map((p) => `${xOf(p.flow)},${yOf(p.throughput)}`)
              .join(" ")}
            fill="none"
            stroke={COLORS.text}
            strokeWidth={6}
          />
          {shown.map((p) => (
            <circle
              key={p.flow}
              cx={xOf(p.flow)}
              cy={yOf(p.throughput)}
              r={12}
              fill={p.jam ? COLORS.red : COLORS.green}
              stroke="#0B1026"
              strokeWidth={3}
            />
          ))}
          <text
            x={xOf(2150)}
            y={yOf(1700) + 52}
            fill={COLORS.red}
            fontSize={30}
            fontWeight={900}
            textAnchor="middle"
            fontFamily={fontFamily}
            opacity={note}
          >
            渋滞すると、通れる車が減る
          </text>
        </g>
      </svg>
      <div
        style={{
          position: "absolute",
          right: 50,
          top: 76,
          fontSize: 26,
          color: COLORS.sub,
        }}
      >
        <span style={{ color: COLORS.text }}>━</span> 坂でアクセルを踏み足さない
        <span style={{ color: COLORS.blue, marginLeft: 24, opacity: showComp }}>
          ━ 坂でも速度を保つ
        </span>
        <span style={{ marginLeft: 24 }}>（3回の平均）</span>
      </div>
      <div
        style={{
          position: "absolute",
          left: 140,
          bottom: 12,
          fontSize: 24,
          color: COLORS.sub,
        }}
      >
        入ってくる車 →
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- 各シーン

export const SagQ: React.FC = () => {
  const { t } = useT(300, 1);
  return (
    <Road3D
      run={sagRun(1800)}
      t={t}
      cam={camAt(ROAD.sagAt - 100, -40, 45, 120, 150)}
      x0={1800}
      x1={3300}
    >
      <Dim opacity={0.55} />
      <Headline top={400} size={92}>
        <span style={{ color: COLORS.yellow }}>まっすぐな道</span>では？
      </Headline>
    </Road3D>
  );
};

export const Sag1: React.FC = () => {
  const { frame, t } = useT(300, 1);
  const k = interpolate(frame, [0, 400], [0, 1], clamp);
  return (
    <Road3D
      run={sagRun(1800)}
      t={t}
      cam={{ ...camAt(ROAD.sagAt - 520 + 120 * k, 0, 16, -14, 700), fov: 30 }}
      x0={2100}
      x1={3100}
    >
      <Headline top={240} size={62} from={20}>
        サグ：<span style={{ color: COLORS.yellow }}>下り坂から上り坂</span>
        に変わる所
      </Headline>
      <div
        style={{
          position: "absolute",
          top: 104,
          left: 62,
          color: COLORS.sub,
          fontFamily,
          fontWeight: 700,
          fontSize: 24,
          marginTop: 34,
        }}
      >
        ※ 坂は見やすいよう高さを4倍に強調
      </div>
    </Road3D>
  );
};

/** 1台を後ろから追いかける */
export const Sag2: React.FC = () => {
  const { t } = useT(290, 1);
  const run = sagRun(1800);
  const target = useMemo(() => {
    const cs = carsAt(run, 290);
    let best = cs[0];
    for (const c of cs)
      if (
        Math.abs(c.x - (ROAD.sagAt - 260)) <
        Math.abs(best.x - (ROAD.sagAt - 260))
      )
        best = c;
    return best.id;
  }, [run]);
  const me = carsAt(run, t).find((c) => c.id === target);
  const x = me ? me.x : ROAD.sagAt;
  return (
    <Road3D
      run={run}
      t={t}
      cam={camAt(x - 22, -22, 7, 6, 30)}
      x0={x - 400}
      x1={x + 600}
    >
      <div
        style={{
          position: "absolute",
          top: 230,
          right: 70,
          padding: "18px 30px",
          borderRadius: 20,
          background: "rgba(14,20,48,0.85)",
          fontFamily,
          color: COLORS.text,
          textAlign: "right",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        <div style={{ fontSize: 28, color: COLORS.sub, fontWeight: 700 }}>
          前の車の速さ
        </div>
        <div style={{ fontSize: 72, fontWeight: 900 }}>
          {me ? kmh(me.v) : "--"}
          <span style={{ fontSize: 34 }}> km/h</span>
        </div>
        <div
          style={{
            fontSize: 30,
            fontWeight: 800,
            color: gradeAt(x) > 0.005 ? COLORS.yellow : COLORS.sub,
          }}
        >
          {gradeAt(x) > 0.005
            ? `上り坂 ${(gradeAt(x) * 100).toFixed(1)}%`
            : "下り坂"}
        </div>
      </div>
    </Road3D>
  );
};

export const Sag3: React.FC = () => {
  const { frame } = useT(0, 1);
  const rules = [
    "長さ4kmの1車線の道路",
    "2.6km地点から3%の上り坂",
    "運転のルールは円形道路と同じ（高速道路の速さ）",
    "坂でアクセルを踏み足さない",
  ];
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <SimLabel />
      <ProfileNote />
      <ProfilePanel run={sagRun(1800)} t={300} top={170} height={330} />
      <div
        style={{
          position: "absolute",
          top: 560,
          left: 150,
          fontFamily,
          color: COLORS.text,
        }}
      >
        {rules.map((r, i) => (
          <div
            key={r}
            style={{
              fontSize: 42,
              fontWeight: 800,
              marginBottom: 16,
              opacity: interpolate(
                frame,
                [20 + i * 70, 30 + i * 70],
                [0, 1],
                clamp,
              ),
            }}
          >
            {i + 1}. {r}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const ProfileScene: React.FC<{
  flow: number;
  t0: number;
  speed: number;
  label: string;
}> = ({ flow, t0, speed, label }) => {
  const { t } = useT(t0, speed);
  const run = sagRun(flow);
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <SimLabel />
      <ProfileNote />
      <RoadHud run={run} t={t} speed={label} />
      <ProfilePanel
        run={run}
        t={t}
        top={330}
        height={460}
        label={`1時間に${flow}台`}
      />
    </AbsoluteFill>
  );
};

export const Sag4: React.FC = () => (
  <ProfileScene flow={1800} t0={120} speed={15} label="15倍速" />
);
export const Sag5: React.FC = () => (
  <ProfileScene flow={2100} t0={240} speed={20} label="20倍速" />
);

export const Sag6: React.FC = () => {
  const { frame, t } = useT(640, 6);
  const run = sagRun(2100);
  const k = interpolate(frame, [0, 450], [0, 1], clamp);
  return (
    <Road3D
      run={run}
      t={t}
      cam={camAt(ROAD.sagAt + 120 - 80 * k, 10, 22, 26, -300)}
      x0={1600}
      x1={3200}
    >
      <RoadHud run={run} t={t} speed="6倍速" />
    </Road3D>
  );
};

export const Sag7: React.FC = () => {
  const { frame, fps } = useT(0, 1);
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <SimLabel />
      <RoadTimeSpace
        run={sagRun(2100)}
        tMax={900}
        progress={interpolate(frame, [0, 10 * fps], [0.05, 1], clamp)}
      />
    </AbsoluteFill>
  );
};

export const Sag8: React.FC = () => {
  const { frame, fps } = useT(0, 1);
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <SimLabel />
      <SagFlowChart
        sagUpto={interpolate(frame, [0, 8 * fps], [1400, 2300], clamp)}
        showComp={0}
        note={interpolate(frame, [9 * fps, 10 * fps], [0, 1], clamp)}
      />
    </AbsoluteFill>
  );
};

export const Sag9: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
    <SimLabel />
    <SagFlowChart sagUpto={2300} showComp={0} note={1} />
  </AbsoluteFill>
);

export const Sag10: React.FC = () => {
  const { frame, t } = useT(600, 1);
  const k = interpolate(frame, [0, 360], [0, 1], clamp);
  return (
    <Road3D
      run={sagRun(2100, true)}
      t={t}
      cam={camAt(ROAD.sagAt - 150 + 40 * k, -10, 8, -26, 60)}
      x0={2000}
      x1={3100}
      sign
    >
      <Headline top={240} size={52} from={260}>
        坂に気づいてもらう工夫（看板・光るライト）
      </Headline>
    </Road3D>
  );
};

export const Sag11: React.FC = () => {
  const { frame, fps, t } = useT(600, 8);
  const a = results.sag.sag.find((p) => p.flow === 2100)!;
  const b = results.sag.compensate.find((p) => p.flow === 2100)!;
  const mmss = (s: number) =>
    `${Math.floor(s / 60)}分${String(s % 60).padStart(2, "0")}秒`;
  const card = interpolate(frame, [7 * fps, 7.5 * fps], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <SimLabel />
      <ProfileNote />
      <div
        style={{
          position: "absolute",
          top: 40,
          right: 60,
          color: COLORS.sub,
          fontFamily,
          fontWeight: 700,
          fontSize: 28,
        }}
      >
        経過 {Math.floor(t / 60)}分（8倍速）・どちらも1時間に2100台
      </div>
      <ProfilePanel
        run={sagRun(2100)}
        t={t}
        top={170}
        height={330}
        label="坂でアクセルを踏み足さない"
      />
      <ProfilePanel
        run={sagRun(2100, true)}
        t={t}
        top={540}
        height={330}
        label="坂でも速度を保つ"
        labelColor={COLORS.blue}
      />
      {card > 0 ? (
        <>
          <Dim opacity={0.5 * card} />
          <div style={{ opacity: card }}>
            <CompareCard
              title="1時間に2100台が入ってくると（3回の平均）"
              beforeLabel="踏み足さない"
              afterLabel="速度を保つ"
              rows={[
                {
                  label: "4kmを通る時間",
                  before: mmss(a.travelTime),
                  after: mmss(b.travelTime),
                  good: true,
                },
                {
                  label: "通り抜けた車",
                  before: `${a.throughput}台`,
                  after: `${b.throughput}台`,
                  good: true,
                },
              ]}
            />
          </div>
        </>
      ) : null}
    </AbsoluteFill>
  );
};
