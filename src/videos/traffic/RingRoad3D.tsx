import React, { useLayoutEffect, useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { CAR_LEN, RingRun } from "./sim";

// 円形道路を3Dで描く。状態はすべて「シミュレーションの時刻 t」から決まる（useFrame は使わない）

const ROAD_W = 7;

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

/** 速度で色を変える：止まる＝赤、遅い＝黄、ふつう＝緑 */
export const speedColor = (v: number) => {
  const kmh = v * 3.6;
  const c = new THREE.Color();
  const red = new THREE.Color("#FF3B3B");
  const yellow = new THREE.Color("#FFC93C");
  const green = new THREE.Color("#3DDC84");
  if (kmh < 12) c.lerpColors(red, yellow, kmh / 12);
  else c.lerpColors(yellow, green, Math.min(1, (kmh - 12) / 14));
  return c;
};

const Car: React.FC<{
  angle: number;
  radius: number;
  color: THREE.Color;
  braking: boolean;
  highlight?: boolean;
}> = ({ angle, radius, color, braking, highlight }) => {
  // 反時計回りに走る。車の向きは円の接線方向
  const x = Math.cos(angle) * radius;
  const z = -Math.sin(angle) * radius;
  return (
    <group position={[x, 0, z]} rotation={[0, angle, 0]}>
      {/* 車体（長さ方向は -z 方向を前にする） */}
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
          <meshStandardMaterial color="#FFFFFF" emissive="#FFFFFF" emissiveIntensity={0.8} />
        </mesh>
      ) : null}
      {/* タイヤ */}
      {[-1, 1].map((sx) =>
        [-1.4, 1.4].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * 0.95, 0.35, sz]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.35, 0.35, 0.3, 12]} />
            <meshStandardMaterial color="#111" />
          </mesh>
        )),
      )}
    </group>
  );
};

export const RingRoad3D: React.FC<{
  run: RingRun;
  t: number; // シミュレーションの時刻 [s]
  width: number;
  height: number;
  cameraAngle: number; // カメラの回り込み [rad]
  cameraHeight?: number;
  cameraDist?: number;
  highlightCar?: number;
}> = ({ run, t, width, height, cameraAngle, cameraHeight = 66, cameraDist = 84, highlightCar }) => {
  const L = run.config.length;
  const R = L / (2 * Math.PI);
  const cars = sampleAt(run, t);
  const prev = sampleAt(run, t - 0.3);

  // 白い破線（車線の区切り）
  const dashes = useMemo(() => {
    const n = 48;
    return Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2);
  }, []);

  const camX = Math.cos(cameraAngle) * cameraDist;
  const camZ = Math.sin(cameraAngle) * cameraDist;

  return (
    <ThreeCanvas
      width={width}
      height={height}
      shadows
      camera={{ fov: 40, position: [camX, cameraHeight, camZ], near: 1, far: 2000 }}
      onCreated={({ camera }) => camera.lookAt(0, 0, 0)}
      gl={{ antialias: true }}
    >
      <CameraSetter x={camX} y={cameraHeight} z={camZ} />
      <color attach="background" args={["#0B1026"]} />
      <fog attach="fog" args={["#0B1026", 140, 320]} />
      <ambientLight intensity={0.55} />
      <hemisphereLight args={["#BFD4FF", "#20263F", 0.6]} />
      <directionalLight
        position={[40, 80, 30]}
        intensity={2.2}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-60}
        shadow-camera-right={60}
        shadow-camera-top={60}
        shadow-camera-bottom={-60}
      />
      {/* 地面 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[400, 64]} />
        <meshStandardMaterial color="#1A2A22" roughness={1} />
      </mesh>
      {/* 道路 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <ringGeometry args={[R - ROAD_W / 2, R + ROAD_W / 2, 160]} />
        <meshStandardMaterial color="#3A3F4B" roughness={0.9} />
      </mesh>
      {/* 縁石の白線 */}
      {[R - ROAD_W / 2 + 0.3, R + ROAD_W / 2 - 0.3].map((r) => (
        <mesh key={r} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
          <ringGeometry args={[r - 0.12, r + 0.12, 160]} />
          <meshStandardMaterial color="#E8ECF5" />
        </mesh>
      ))}
      {dashes.map((a) => (
        <mesh
          key={a}
          position={[Math.cos(a) * (R - ROAD_W / 2 - 1.5), 0.05, -Math.sin(a) * (R - ROAD_W / 2 - 1.5)]}
          rotation={[-Math.PI / 2, 0, a]}
        >
          <planeGeometry args={[0.5, 1.5]} />
          <meshStandardMaterial color="#C9CFDB" />
        </mesh>
      ))}
      {/* 中央の芝と木 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} receiveShadow>
        <circleGeometry args={[R - ROAD_W / 2 - 0.6, 64]} />
        <meshStandardMaterial color="#244A33" roughness={1} />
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
        return (
          <Car
            key={i}
            angle={angle}
            radius={R}
            color={speedColor(c.v)}
            braking={braking}
            highlight={highlightCar === i}
          />
        );
      })}
    </ThreeCanvas>
  );
};

/** カメラの位置と向きを props から決める（毎フレーム原点を見る） */
const CameraSetter: React.FC<{ x: number; y: number; z: number }> = ({ x, y, z }) => {
  const camera = useThree((s) => s.camera);
  useLayoutEffect(() => {
    camera.position.set(x, y, z);
    camera.lookAt(0, 0, 4);
    camera.updateProjectionMatrix();
  }, [camera, x, y, z]);
  return null;
};
