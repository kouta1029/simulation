import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { H, W } from "../checkout/theme";
import { Cam } from "../coin/camera";
import { rand } from "../coin/City3D";
import { CameraRig, Car, CityBase, flat } from "../street/parts";
import { looseShift, STOP } from "./world";

// 地面に固定されていないもの（信号待ちの車・屋台・ごみ箱）。東は +z
export const CARS = [
  { x: -2.4, z: -10, color: "#D64545" },
  { x: -2.4, z: -24, color: "#F2F2F2" },
  { x: 2.4, z: -15, color: "#3D7DD8" },
  { x: 2.4, z: -30, color: "#E8C547" },
];
export const STALL = { x: -7, z: -14 };
export const BINS = [
  { x: 6.2, z: -6 },
  { x: 6.2, z: -21 },
  { x: -6.0, z: -4 },
];
// 街の東に広がる住宅と木（地面に固定。上空から見たときの距離の目安）
const SCENERY = Array.from({ length: 90 }).map((_, i) => {
  const side = i % 2 === 0 ? -1 : 1;
  return {
    x: side * (14 + rand(i + 900) * 160),
    z: 20 + rand(i + 950) * 430,
    tree: rand(i + 990) > 0.55,
    s: 0.8 + rand(i + 1030) * 0.8,
    color: ["#E9D8C4", "#D8C3A5", "#C9D6DF", "#EFE3D0"][i % 4],
  };
});

const BALLOON_COLORS = ["#FF4D6D", "#FFD60A", "#4CC9F0", "#80ED99", "#C77DFF"];

/** 東へ吹き抜ける空気（ちり・紙くず）。地面が止まっている間だけ見える */
const DUST = Array.from({ length: 260 }).map((_, i) => ({
  x: (rand(i + 500) - 0.5) * 18,
  y: 0.2 + rand(i + 600) ** 2 * 14,
  z: -70 + rand(i + 700) * 72,
  paper: i % 4 === 0,
}));

/** 朝の無人の街。t は地面が止まってからの秒 */
export const EarthStreet3D: React.FC<{ cam: Cam; t: number; frame: number }> = ({ cam, t, frame }) => {
  const mats = useMemo(
    () => ({
      grass: flat("#6E8F5E"),
      trunk: flat("#6B4B2E"),
      leaf: flat("#3F7A3A"),
      roofTile: flat("#8C3B2E"),
      road: flat("#3B3F4A"),
      stall: flat("#8B5E3C"),
      awning: flat("#E63946"),
      pole: flat("#6B6B6B"),
      bin: flat("#2F6F4F"),
      dust: new THREE.MeshBasicMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.85 }),
      paper: flat("#F4F1E8"),
      balloons: BALLOON_COLORS.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, flatShading: true })),
      string: new THREE.MeshBasicMaterial({ color: "#DDDDDD" }),
    }),
    [],
  );
  const dz = looseShift(t);
  const windy = t > 0 && t < STOP;
  return (
    <ThreeCanvas
      width={W}
      height={H}
      shadows
      camera={{ position: cam.pos, fov: cam.fov, near: 0.05, far: 3000 }}
      gl={{ preserveDrawingBuffer: true, antialias: true }}
      style={{ background: "transparent" }}
    >
      <CameraRig cam={cam} />
      <hemisphereLight args={["#CFE4FF", "#8A8068", 1.6]} />
      <ambientLight intensity={0.5} />
      <directionalLight
        position={[20, 50, 90]}
        intensity={2.3}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-60}
        shadow-camera-right={60}
        shadow-camera-top={60}
        shadow-camera-bottom={-60}
        shadow-camera-near={1}
        shadow-camera-far={400}
        shadow-bias={-0.0005}
      />
      {/* 街の外の地面と、東へ続く道路（飛んでいったものが着く場所） */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 150]} material={mats.grass} receiveShadow>
        <planeGeometry args={[1400, 1400]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 270]} material={mats.road} receiveShadow>
        <planeGeometry args={[10, 540]} />
      </mesh>
      <CityBase />
      {SCENERY.map((o, k) =>
        o.tree ? (
          <group key={k} position={[o.x, 0, o.z]} scale={o.s}>
            <mesh position={[0, 1.5, 0]} material={mats.trunk} castShadow>
              <cylinderGeometry args={[0.3, 0.4, 3, 5]} />
            </mesh>
            <mesh position={[0, 4.5, 0]} material={mats.leaf} castShadow>
              <icosahedronGeometry args={[2.6, 0]} />
            </mesh>
          </group>
        ) : (
          <group key={k} position={[o.x, 0, o.z]} scale={o.s}>
            <mesh position={[0, 2.5, 0]} castShadow receiveShadow>
              <boxGeometry args={[8, 5, 7]} />
              <meshStandardMaterial color={o.color} flatShading />
            </mesh>
            <mesh position={[0, 6, 0]} rotation={[0, Math.PI / 4, 0]} material={mats.roofTile} castShadow>
              <coneGeometry args={[6.2, 2.5, 4]} />
            </mesh>
          </group>
        ),
      )}
      {/* 地面に固定されていないものは、地面が止まっても東へ進み続ける */}
      <group position={[0, 0, dz]}>
        {CARS.map((c, k) => (
          <Car key={k} x={c.x} z={c.z} dir={1} color={c.color} />
        ))}
        {BINS.map((b, k) => (
          <mesh key={`b${k}`} position={[b.x, 0.55, b.z]} material={mats.bin} castShadow>
            <cylinderGeometry args={[0.3, 0.26, 0.9, 8]} />
          </mesh>
        ))}
        <group position={[STALL.x, 0, STALL.z]}>
          <mesh position={[0, 0.5, 0]} material={mats.stall} castShadow receiveShadow>
            <boxGeometry args={[1.6, 1.0, 2.4]} />
          </mesh>
          <mesh position={[0, 2.3, 0]} material={mats.awning} castShadow>
            <boxGeometry args={[2.0, 0.12, 2.8]} />
          </mesh>
          {[-1, 1].flatMap((sx) =>
            [-1, 1].map((sz) => (
              <mesh key={`${sx}${sz}`} position={[sx * 0.7, 1.65, sz * 1.1]} material={mats.pole}>
                <cylinderGeometry args={[0.04, 0.04, 1.3, 5]} />
              </mesh>
            )),
          )}
          {/* 屋台にくくりつけた風船 */}
          <mesh position={[1.2, 1.4, 2.0]} material={mats.pole} castShadow>
            <cylinderGeometry args={[0.04, 0.04, 2.8, 5]} />
          </mesh>
          {BALLOON_COLORS.map((_, k) => {
            const ang = (k / 5) * Math.PI * 2;
            const bob = Math.sin(frame * 0.08 + k) * 0.05;
            const top: [number, number, number] = [1.2 + Math.cos(ang) * 0.45, 3.4 + (k % 2) * 0.35 + bob, 2.0 + Math.sin(ang) * 0.45];
            return (
              <mesh key={k} position={top} scale={[0.32, 0.38, 0.32]} material={mats.balloons[k]} castShadow>
                <icosahedronGeometry args={[1, 1]} />
              </mesh>
            );
          })}
        </group>
        {/* 空気の中のちりと紙くず（空気も一緒に東へ動く） */}
        {windy
          ? DUST.map((d, k) =>
              d.paper ? (
                <mesh key={k} position={[d.x, Math.max(0.05, d.y * 0.3), d.z]} rotation={[frame * 0.3 + k, k, 0]} material={mats.paper}>
                  <boxGeometry args={[0.25, 0.01, 0.18]} />
                </mesh>
              ) : (
                <mesh key={k} position={[d.x, d.y, d.z]} material={mats.dust}>
                  <boxGeometry args={[0.06, 0.06, 3.2]} />
                </mesh>
              ),
            )
          : null}
      </group>
    </ThreeCanvas>
  );
};
