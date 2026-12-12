import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { interpolateColors, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { FORK_X, LANE_GAP, laneZ, place, SERVE_X } from "./layout";
import { Customer } from "./sim";
import { COLORS } from "./theme";

const mood = (w: number) =>
  interpolateColors(w, [0, 90, 210], [COLORS.calm, COLORS.warn, COLORS.angry]);

// 客の見た目のばらつき（服の色・背の高さ）は id から決める
const SHIRTS = ["#3D5A80", "#98C1D9", "#E0FBFC", "#EE6C4D", "#6D597A", "#B56576", "#355070", "#EAAC8B"];
const SKIN = ["#F1C27D", "#E0AC69", "#FFDBAC", "#C68642"];
const heightOf = (id: number) => 1.55 + ((id * 37) % 7) * 0.04;

const Person: React.FC<{
  id: number;
  x: number;
  z: number;
  waited: number;
  serving: boolean;
  moving: number;
  frame: number;
}> = ({ id, x, z, waited, serving, moving, frame }) => {
  const h = heightOf(id);
  const bob = Math.abs(Math.sin((frame + id * 7) * 0.5)) * 0.08 * moving;
  const shirt = SHIRTS[id % SHIRTS.length];
  const skin = SKIN[id % SKIN.length];
  // いら立ち度を頭上のリングで示す（会計中は表示しない）
  const ring = serving ? null : mood(waited);
  const angry = !serving && waited > 150;
  const shake = angry ? Math.sin(frame * 1.7 + id) * 0.04 : 0;
  return (
    <group position={[x + shake, bob, z]} rotation={[0, Math.PI, 0]}>
      {/* 足元の影 */}
      <mesh position={[0, 0.011, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.32, 24]} />
        <meshBasicMaterial color="#000" transparent opacity={0.35} />
      </mesh>
      {/* 脚 */}
      <mesh position={[0, h * 0.25, 0]}>
        <cylinderGeometry args={[0.16, 0.14, h * 0.5, 12]} />
        <meshStandardMaterial color="#2B2D42" />
      </mesh>
      {/* 胴体 */}
      <mesh position={[0, h * 0.62, 0]}>
        <capsuleGeometry args={[0.22, h * 0.25, 6, 12]} />
        <meshStandardMaterial color={shirt} />
      </mesh>
      {/* 頭 */}
      <mesh position={[0, h * 0.92, 0]}>
        <sphereGeometry args={[0.16, 20, 16]} />
        <meshStandardMaterial color={skin} />
      </mesh>
      {ring ? (
        <mesh position={[0, h + 0.28, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.2, 0.06, 8, 24]} />
          <meshStandardMaterial color={ring} emissive={ring} emissiveIntensity={0.9} />
        </mesh>
      ) : null}
    </group>
  );
};

const Register: React.FC<{ z: number; busy: boolean }> = ({ z, busy }) => (
  <group position={[0, 0, z]}>
    {/* カウンター */}
    <mesh position={[0, 0.45, 0]}>
      <boxGeometry args={[0.9, 0.9, 0.95]} />
      <meshStandardMaterial color="#E9ECF5" />
    </mesh>
    <mesh position={[0, 0.91, 0]}>
      <boxGeometry args={[0.95, 0.04, 1.0]} />
      <meshStandardMaterial color="#5C6BC0" />
    </mesh>
    {/* レジ本体 */}
    <mesh position={[-0.1, 1.08, -0.2]}>
      <boxGeometry args={[0.35, 0.3, 0.4]} />
      <meshStandardMaterial color="#37474F" />
    </mesh>
    {/* 営業中ランプ（会計中に点灯） */}
    <mesh position={[0, 2.2, 0]}>
      <boxGeometry args={[0.12, 0.6, 0.5]} />
      <meshStandardMaterial
        color={busy ? "#FFD60A" : "#555"}
        emissive={busy ? "#FFB000" : "#000"}
        emissiveIntensity={busy ? 1.2 : 0}
      />
    </mesh>
    <mesh position={[0, 1.55, 0]}>
      <cylinderGeometry args={[0.02, 0.02, 0.7, 6]} />
      <meshStandardMaterial color="#999" />
    </mesh>
    {/* 店員 */}
    <group position={[-0.8, 0, 0]}>
      <mesh position={[0, 0.4, 0]}>
        <cylinderGeometry args={[0.15, 0.14, 0.8, 12]} />
        <meshStandardMaterial color="#2B2D42" />
      </mesh>
      <mesh position={[0, 1.0, 0]}>
        <capsuleGeometry args={[0.21, 0.4, 6, 12]} />
        <meshStandardMaterial color="#2E7D32" />
      </mesh>
      <mesh position={[0, 1.45, 0]}>
        <sphereGeometry args={[0.15, 20, 16]} />
        <meshStandardMaterial color="#FFDBAC" />
      </mesh>
    </group>
  </group>
);

export type Cam = { pos: [number, number, number]; target: [number, number, number]; fov: number };
export const DEFAULT_CAM: Cam = { pos: [5.8, 13.5, 11], target: [5.8, 0, -1.3], fov: 23 };

/** カメラ位置をフレームごとに設定する（useFrame は使わない） */
const CameraRig: React.FC<{ cam: Cam }> = ({ cam }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.position.set(...cam.pos);
  camera.fov = cam.fov;
  camera.updateProjectionMatrix();
  camera.lookAt(new THREE.Vector3(...cam.target));
  return null;
};

/** 1つの店の3Dシーン。客の位置はシミュレーション結果から毎フレーム計算する */
export const Store3D: React.FC<{
  customers: Customer[];
  registers: number;
  singleLine: boolean;
  t: number;
  smooth: number;
  width: number;
  height: number;
  accent: string;
  cam?: Cam;
}> = ({ customers, registers, singleLine, t, smooth, width, height, accent, cam = DEFAULT_CAM }) => {
  const frame = useCurrentFrame();
  const people = place(customers, registers, singleLine, t, smooth);
  const depth = Math.max(registers, 3) * LANE_GAP + 1.6;
  return (
    <ThreeCanvas
      width={width}
      height={height}
      camera={{ position: cam.pos, fov: cam.fov, near: 0.1, far: 200 }}
      gl={{ preserveDrawingBuffer: true, antialias: true }}
      style={{ background: "transparent" }}
    >
      <CameraRig cam={cam} />
      <ambientLight intensity={0.75} />
      <directionalLight position={[6, 12, 8]} intensity={1.6} />
      <directionalLight position={[-6, 6, -6]} intensity={0.4} />
      <group position={[0, 0, 0.1]}>
      {/* 床 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[6.5, 0, 0]}>
        <planeGeometry args={[40, 30]} />
        <meshStandardMaterial color="#C9CCD8" />
      </mesh>
      <gridHelper args={[26, 26, "#AEB3C6", "#B8BCCD"]} position={[6.5, 0.005, 0]} />
      {/* 色の帯（どちらの店かを示す） */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[6.5, 0.008, -depth / 2 - 0.4]}>
        <planeGeometry args={[26, 0.25]} />
        <meshBasicMaterial color={accent} />
      </mesh>
      {/* 奥の壁 */}
      <mesh position={[6.5, 1.2, -depth / 2 - 1]}>
        <boxGeometry args={[26, 2.4, 0.2]} />
        <meshStandardMaterial color="#8E99C4" />
      </mesh>
      {/* 1列並びのロープ */}
      {singleLine ? (
        <>
          {[-0.55, 0.55].map((dz) => (
            <mesh key={dz} position={[(FORK_X + 15) / 2, 0.85, dz]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.025, 0.025, 15 - FORK_X, 6]} />
              <meshStandardMaterial color="#C62828" />
            </mesh>
          ))}
          {Array.from({ length: 7 }).map((_, i) =>
            [-0.55, 0.55].map((dz) => (
              <mesh key={`${i}${dz}`} position={[FORK_X + i * ((15 - FORK_X) / 6), 0.45, dz]}>
                <cylinderGeometry args={[0.04, 0.08, 0.9, 8]} />
                <meshStandardMaterial color="#B0B0B0" />
              </mesh>
            )),
          )}
        </>
      ) : null}
      {Array.from({ length: registers }).map((_, r) => (
        <Register
          key={r}
          z={laneZ(r, registers)}
          busy={customers.some((c) => c.register === r && c.start <= t && c.end > t)}
        />
      ))}
      {people.map((p) => (
        <Person key={p.id} {...p} frame={frame} />
      ))}
      {/* 会計位置の床マーク */}
      {Array.from({ length: registers }).map((_, r) => (
        <mesh key={`m${r}`} rotation={[-Math.PI / 2, 0, 0]} position={[SERVE_X, 0.009, laneZ(r, registers)]}>
          <ringGeometry args={[0.35, 0.42, 24]} />
          <meshBasicMaterial color="#5C6BC0" />
        </mesh>
      ))}
      </group>
    </ThreeCanvas>
  );
};
