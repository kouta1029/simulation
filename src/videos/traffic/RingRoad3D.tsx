import React, { useLayoutEffect, useMemo } from "react";
import { getInputProps } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { CAR_LEN, RingRun } from "./sim";
import {
  HQCar,
  HQPost,
  HQStage,
  StreetLights,
  asphaltTex,
  getQuality,
  grassTex,
} from "./hq";

// 円形道路を3Dで描く。状態はすべて「シミュレーションの時刻 t」から決まる（useFrame は使わない）

const ROAD_W = 7;
export const ABSORBER_COLOR = "#3D8BFF";

/** 記録の間を直線補間して、時刻 t の車の位置[m]と速度[m/s]を返す */
export const sampleAt = (run: RingRun, t: number) => {
  const f = Math.max(0, Math.min(t * run.sampleHz, run.pos.length - 1.0001));
  const k = Math.floor(f);
  const w = f - k;
  return run.pos[k].map((p, i) => ({
    x: p + (run.pos[k + 1][i] - p) * w,
    v: run.vel[k][i] + (run.vel[k + 1][i] - run.vel[k][i]) * w,
  }));
};

/** 時刻 t の平均速度[km/h]と止まっている台数 */
export const ringStats = (run: RingRun, t: number) => {
  const cars = sampleAt(run, t);
  return {
    mean: (cars.reduce((s, c) => s + c.v, 0) / cars.length) * 3.6,
    stopped: cars.filter((c) => c.v < 1).length,
  };
};

const RED = new THREE.Color("#FF3B3B");
const YELLOW = new THREE.Color("#FFC93C");
const GREEN = new THREE.Color("#3DDC84");

/** 速度で色を変える：止まる＝赤、遅い＝黄、ふつう＝緑 */
export const speedColor = (v: number) => {
  const kmh = v * 3.6;
  const c = new THREE.Color();
  if (kmh < 10) c.lerpColors(RED, YELLOW, kmh / 10);
  else c.lerpColors(YELLOW, GREEN, Math.min(1, (kmh - 10) / 10));
  return c;
};

const Car: React.FC<{
  angle: number;
  radius: number;
  color: THREE.Color | string;
  braking: boolean;
  highlight?: boolean;
}> = ({ angle, radius, color, braking, highlight }) => {
  // 反時計回りに走る。車の向きは円の接線方向（前が -z）
  const x = Math.cos(angle) * radius;
  const z = -Math.sin(angle) * radius;
  return (
    <group position={[x, 0, z]} rotation={[0, angle, 0]}>
      <mesh position={[0, 0.75, 0]} castShadow>
        <boxGeometry args={[1.9, 0.9, CAR_LEN]} />
        <meshStandardMaterial color={color} roughness={0.45} metalness={0.1} />
      </mesh>
      <mesh position={[0, 1.45, 0.3]} castShadow>
        <boxGeometry args={[1.6, 0.6, 2.2]} />
        <meshStandardMaterial color="#1B2238" roughness={0.2} metalness={0.3} />
      </mesh>
      {/* ブレーキランプ */}
      <mesh position={[0, 0.85, CAR_LEN / 2 + 0.01]}>
        <boxGeometry args={[1.7, 0.22, 0.05]} />
        <meshStandardMaterial
          color={braking ? "#FF2020" : "#5A1010"}
          emissive={braking ? "#FF2020" : "#000000"}
          emissiveIntensity={braking ? 2.5 : 0}
        />
      </mesh>
      {highlight ? (
        <mesh position={[0, 5.5, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[1.3, 2.6, 16]} />
          <meshStandardMaterial
            color="#FFFFFF"
            emissive="#FFFFFF"
            emissiveIntensity={0.8}
          />
        </mesh>
      ) : null}
      {[-1, 1].map((sx) =>
        [-1.4, 1.4].map((sz) => (
          <mesh
            key={`${sx}${sz}`}
            position={[sx * 0.95, 0.35, sz]}
            rotation={[0, 0, Math.PI / 2]}
          >
            <cylinderGeometry args={[0.35, 0.35, 0.3, 12]} />
            <meshStandardMaterial color="#111" />
          </mesh>
        )),
      )}
    </group>
  );
};

/** 1つの円形道路と車たち（TrafficCanvas の中に置く） */
export const RingWorld: React.FC<{
  run: RingRun;
  t: number;
  offset?: [number, number];
  highlightCar?: number;
  absorberCar?: number; // 青く塗る車
  gapCar?: number; // この車と前の車の間を青く光らせる
  gapOpacity?: number;
}> = ({
  run,
  t,
  offset = [0, 0],
  highlightCar,
  absorberCar,
  gapCar,
  gapOpacity = 0.5,
}) => {
  const L = run.config.length;
  const R = L / (2 * Math.PI);
  const cars = sampleAt(run, t);
  const prev = sampleAt(run, t - 0.3);
  const N = cars.length;
  const hq = getQuality() === "high";

  const dashes = useMemo(() => {
    const n = 48;
    return Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2);
  }, []);

  let gapArc: { start: number; len: number } | null = null;
  if (gapCar !== undefined) {
    const me = cars[gapCar];
    const lead = cars[(gapCar + 1) % N];
    let gap = (lead.x % L) - (me.x % L);
    if (gap < 0) gap += L;
    const start = (((me.x % L) + CAR_LEN / 2) / L) * Math.PI * 2;
    const len = (Math.max(0, gap - CAR_LEN) / L) * Math.PI * 2;
    gapArc = { start, len };
  }

  return (
    <group position={[offset[0], 0, offset[1]]}>
      {/* 道路 */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.02, 0]}
        receiveShadow
      >
        <ringGeometry args={[R - ROAD_W / 2, R + ROAD_W / 2, 160]} />
        {hq ? (
          <meshStandardMaterial map={asphaltTex()} roughness={0.82} />
        ) : (
          <meshStandardMaterial color="#3A3F4B" roughness={0.9} />
        )}
      </mesh>
      {hq ? <Curbs R={R} /> : null}
      {hq ? <StreetLights radius={R + ROAD_W / 2} /> : null}
      {[R - ROAD_W / 2 + 0.3, R + ROAD_W / 2 - 0.3].map((r) => (
        <mesh key={r} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
          <ringGeometry args={[r - 0.12, r + 0.12, 160]} />
          <meshStandardMaterial color="#E8ECF5" />
        </mesh>
      ))}
      {dashes.map((a) => (
        <mesh
          key={a}
          position={[
            Math.cos(a) * (R - ROAD_W / 2 - 1.5),
            0.05,
            -Math.sin(a) * (R - ROAD_W / 2 - 1.5),
          ]}
          rotation={[-Math.PI / 2, 0, a]}
        >
          <planeGeometry args={[0.5, 1.5]} />
          <meshStandardMaterial color="#C9CFDB" />
        </mesh>
      ))}
      {gapArc && gapArc.len > 0.001 ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
          <ringGeometry
            args={[R - 2.2, R + 2.2, 64, 1, gapArc.start, gapArc.len]}
          />
          <meshBasicMaterial
            color={ABSORBER_COLOR}
            transparent
            opacity={gapOpacity}
          />
        </mesh>
      ) : null}
      {/* 中央の芝と木 */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.03, 0]}
        receiveShadow
      >
        <circleGeometry args={[R - ROAD_W / 2 - 0.6, 64]} />
        {hq ? (
          <meshStandardMaterial map={grassTex()} roughness={1} />
        ) : (
          <meshStandardMaterial color="#244A33" roughness={1} />
        )}
      </mesh>
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2 + 0.3;
        const r = i % 2 ? 12 : 22;
        return (
          <group key={i} position={[Math.cos(a) * r, 0, Math.sin(a) * r]}>
            <mesh position={[0, 1.2, 0]} castShadow>
              <cylinderGeometry args={[0.3, 0.4, 2.4, 8]} />
              <meshStandardMaterial color="#5B4330" />
            </mesh>
            <mesh position={[0, 3.6, 0]} castShadow>
              <coneGeometry args={[2, 4.2, 10]} />
              <meshStandardMaterial color="#2F7D4A" roughness={0.9} />
            </mesh>
          </group>
        );
      })}
      {cars.map((c, i) => {
        const angle = ((c.x % L) / L) * Math.PI * 2;
        const braking = c.v < prev[i].v - 0.15 || c.v < 0.5;
        if (hq) {
          return (
            <HQCar
              key={i}
              angle={angle}
              radius={R}
              color={absorberCar === i ? ABSORBER_COLOR : speedColor(c.v)}
              braking={braking}
              accel={(c.v - prev[i].v) / 0.3}
              distance={c.x}
              highlight={highlightCar === i}
            />
          );
        }
        return (
          <Car
            key={i}
            angle={angle}
            radius={R}
            color={absorberCar === i ? ABSORBER_COLOR : speedColor(c.v)}
            braking={braking}
            highlight={highlightCar === i}
          />
        );
      })}
    </group>
  );
};

export type Cam = {
  pos: [number, number, number];
  target: [number, number, number];
  fov?: number;
};

/** カメラの位置と向きを props から決める */
const CameraSetter: React.FC<{ cam: Cam }> = ({ cam }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const [x, y, z] = cam.pos;
  const [tx, ty, tz] = cam.target;
  const fov = cam.fov ?? 40;
  useLayoutEffect(() => {
    camera.position.set(x, y, z);
    camera.fov = fov;
    camera.lookAt(tx, ty, tz);
    camera.updateProjectionMatrix();
  }, [camera, x, y, z, tx, ty, tz, fov]);
  return null;
};

/** 3D の舞台（地面・光・カメラ）。中に RingWorld を置く */
export const TrafficCanvas: React.FC<{
  width: number;
  height: number;
  cam: Cam;
  tiltShift?: number; // 高品質モードのミニチュア風ぼかし（0で無し）
  ground?: boolean; // 平らな地面と街を置く（まっすぐな道路では自前の地形を使うので false）
  children: React.ReactNode;
}> = ({ width, height, cam, tiltShift, ground = true, children }) =>
  getQuality() === "high" ? (
    <ThreeCanvas
      width={width}
      height={height}
      shadows={{ type: THREE.PCFShadowMap }}
      camera={{ fov: 40, near: 0.5, far: 2000 }}
      gl={{ antialias: false, toneMapping: THREE.NoToneMapping }}
    >
      <CameraSetter cam={cam} />
      <HQStage ground={ground} />
      {children}
      {(getInputProps() as { post?: boolean }).post === false ? null : (
        <HQPost tiltShift={tiltShift} />
      )}
    </ThreeCanvas>
  ) : (
    <ThreeCanvas
      width={width}
      height={height}
      shadows
      camera={{ fov: 40, near: 1, far: 2000 }}
      gl={{ antialias: true }}
    >
      <CameraSetter cam={cam} />
      <color attach="background" args={["#0B1026"]} />
      <fog attach="fog" args={["#0B1026", 180, 420]} />
      <ambientLight intensity={0.55} />
      <hemisphereLight args={["#BFD4FF", "#20263F", 0.6]} />
      <directionalLight
        position={[40, 90, 30]}
        intensity={2.2}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-110}
        shadow-camera-right={110}
        shadow-camera-top={80}
        shadow-camera-bottom={-80}
      />
      {ground ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[500, 64]} />
          <meshStandardMaterial color="#1A2A22" roughness={1} />
        </mesh>
      ) : null}
      {children}
    </ThreeCanvas>
  );

/** 縁石：赤と白の交互 */
const Curbs: React.FC<{ R: number }> = ({ R }) => {
  const n = 72;
  return (
    <>
      {[R - ROAD_W / 2 - 0.35, R + ROAD_W / 2 + 0.35].map((r) =>
        Array.from({ length: n }, (_, i) => (
          <mesh
            key={`${r}-${i}`}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.09, 0]}
            receiveShadow
          >
            <ringGeometry
              args={[
                r - 0.35,
                r + 0.35,
                4,
                1,
                (i / n) * Math.PI * 2,
                (Math.PI * 2) / n,
              ]}
            />
            <meshStandardMaterial
              color={i % 2 ? "#e8e8ea" : "#c8323a"}
              roughness={0.6}
            />
          </mesh>
        )),
      )}
    </>
  );
};

/** 円を回り込むカメラ（angle: 回り込み、dist: 中心からの距離、height: 高さ） */
export const orbitCam = (
  angle: number,
  dist: number,
  height: number,
  target: [number, number, number] = [0, 0, 4],
): Cam => ({
  pos: [
    target[0] + Math.cos(angle) * dist,
    height,
    target[2] + Math.sin(angle) * dist,
  ],
  target,
});
