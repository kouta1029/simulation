import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Cam } from "./camera";
import { H, W } from "../checkout/theme";

// 発泡スチロールの台（断面を手前に向けた模型）：幅10cm・高さ12cm・奥行10cm
export const BLOCK = { w: 0.1, h: 0.12, d: 0.1 };
export const HOLE = 0.02; // 穴の直径＝硬貨の直径

const CameraRig: React.FC<{ cam: Cam }> = ({ cam }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.position.set(...cam.pos);
  camera.fov = cam.fov;
  camera.updateProjectionMatrix();
  camera.lookAt(new THREE.Vector3(...cam.target));
  return null;
};

/** 発泡スチロールの粒の模様 */
const beads = (seed: number, shade: number) => {
  const n = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = n;
  const g = canvas.getContext("2d")!;
  const base = Math.round(235 * shade);
  g.fillStyle = `rgb(${base},${base},${Math.min(255, base + 6)})`;
  g.fillRect(0, 0, n, n);
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 700; i++) {
    const v = Math.round((200 + r() * 55) * shade);
    g.strokeStyle = `rgba(${v - 30},${v - 30},${v - 20},0.5)`;
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(r() * n, r() * n, 5 + r() * 6, 0, Math.PI * 2);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
};

type Box = { x: [number, number]; y: [number, number]; z: [number, number]; mat: THREE.Material };

/** 硬貨がめり込んだ深さ dent の穴をあけた台を、箱の組み合わせで作る */
const Block: React.FC<{ cx: number; dent: number; mats: { foam: THREE.Material; inner: THREE.Material } }> = ({ cx, dent, mats }) => {
  const { w, h, d } = BLOCK;
  const r = HOLE / 2;
  const top = h - dent;
  const boxes: Box[] = [
    { x: [-w / 2, -r], y: [0, h], z: [-d, 0], mat: mats.foam },
    { x: [r, w / 2], y: [0, h], z: [-d, 0], mat: mats.foam },
    { x: [-r, r], y: [0, top], z: [-d, 0], mat: mats.foam },
    { x: [-r, r], y: [top, h], z: [-d, -HOLE], mat: mats.inner },
  ];
  return (
    <group position={[cx, 0, 0]}>
      {boxes
        .filter((b) => b.y[1] - b.y[0] > 1e-5)
        .map((b, i) => (
          <mesh
            key={i}
            material={b.mat}
            position={[(b.x[0] + b.x[1]) / 2, (b.y[0] + b.y[1]) / 2, (b.z[0] + b.z[1]) / 2]}
          >
            <boxGeometry args={[b.x[1] - b.x[0], b.y[1] - b.y[0], b.z[1] - b.z[0]]} />
          </mesh>
        ))}
    </group>
  );
};

export type LabCoin = { x: number; y: number; tilt: number; ten?: boolean };
export type Chip = { x: number; y: number; z: number; s: number };

export const Lab3D: React.FC<{
  cam: Cam;
  blocks: { cx: number; dent: number }[];
  coins: LabCoin[];
  chips: Chip[];
}> = ({ cam, blocks, coins, chips }) => {
  const mats = useMemo(
    () => ({
      foam: new THREE.MeshStandardMaterial({ map: beads(7, 1), roughness: 0.95 }),
      inner: new THREE.MeshStandardMaterial({ map: beads(9, 0.72), roughness: 1 }),
      coinSide: new THREE.MeshStandardMaterial({ color: "#E6EAF2", metalness: 0.5, roughness: 0.3, emissive: new THREE.Color("#8890A8"), emissiveIntensity: 0.6 }),
      chip: new THREE.MeshStandardMaterial({ color: "#F4F5FA", roughness: 1 }),
      tenSide: new THREE.MeshStandardMaterial({ color: "#C47A45", metalness: 0.6, roughness: 0.35, emissive: new THREE.Color("#5A2E12"), emissiveIntensity: 0.6 }),
    }),
    [],
  );
  return (
    <ThreeCanvas
      width={W}
      height={H}
      camera={{ position: cam.pos, fov: cam.fov, near: 0.01, far: 50 }}
      gl={{ preserveDrawingBuffer: true, antialias: true }}
      style={{ background: "transparent" }}
    >
      <CameraRig cam={cam} />
      <ambientLight intensity={0.8} />
      <directionalLight position={[0.6, 1.2, 1]} intensity={1.6} />
      <directionalLight position={[-1, 0.5, 0.4]} intensity={0.4} color="#9DB4FF" />
      {/* 台を置く机 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.0005, 0]}>
        <planeGeometry args={[4, 4]} />
        <meshStandardMaterial color="#2A3157" />
      </mesh>
      {blocks.map((b, i) => (
        <Block key={i} cx={b.cx} dent={b.dent} mats={mats} />
      ))}
      {coins.map((c, i) => (
        <mesh key={i} position={[c.x, c.y, -HOLE / 2]} rotation={[c.tilt, 0, 0]} material={c.ten ? mats.tenSide : mats.coinSide}>
          <cylinderGeometry args={c.ten ? [0.01175, 0.01175, 0.0015, 40] : [0.01, 0.01, 0.0015, 40]} />
        </mesh>
      ))}
      {chips.map((c, i) => (
        <mesh key={i} position={[c.x, c.y, c.z]} material={mats.chip}>
          <sphereGeometry args={[c.s, 8, 6]} />
        </mesh>
      ))}
    </ThreeCanvas>
  );
};
