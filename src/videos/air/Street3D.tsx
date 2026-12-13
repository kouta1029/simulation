import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { H, W } from "../checkout/theme";
import { Cam } from "../coin/camera";
import { rand } from "../coin/City3D";
import { CameraRig, Car, CityBase, flat, Person } from "../street/parts";
import { airGone, BALLOON_BURST, balloonScale, boilAmount, carTravel, flameSize, iceAmount } from "./world";

const CARS: { x: number; z0: number; dir: 1 | -1; color: string }[] = [
  { x: -2.4, z0: -45, dir: 1, color: "#D64545" },
  { x: -2.4, z0: -75, dir: 1, color: "#F2F2F2" },
  { x: 2.4, z0: -30, dir: -1, color: "#3D7DD8" },
  { x: 2.4, z0: -8, dir: -1, color: "#E8C547" },
  { x: 2.4, z0: -58, dir: -1, color: "#4A4A55" },
];

const PEOPLE = [
  { x: 6.2, z: 1, ry: Math.PI, shirt: "#4CC9F0", walk: -1 },
  { x: 7.6, z: -14, ry: 0, shirt: "#F28482", walk: 1 },
  { x: -6.5, z: -2, ry: Math.PI, shirt: "#84A59D", walk: -1 },
  { x: -7.4, z: -16, ry: 0, shirt: "#F6BD60", walk: 1 },
  { x: -6.0, z: -26, ry: Math.PI, shirt: "#9B5DE5", walk: -1 },
  { x: 6.8, z: -30, ry: 0, shirt: "#FFFFFF", walk: 1 },
];

const BALLOON_COLORS = ["#FF4D6D", "#FFD60A", "#4CC9F0", "#80ED99", "#C77DFF"];
export const STALL = { x: -7, z: -14 };
export const BALLOON_POLE = { x: -5.6, z: -11.6 };
export const PUDDLE = { x: -6.6, z: -6, r: 0.9 };

/** 街の3D。t は空気が消えてからの秒 */
export const Street3D: React.FC<{ cam: Cam; t: number; frame: number }> = ({ cam, t, frame }) => {
  const gone = airGone(t);
  const mats = useMemo(() => {
    return {
      stall: flat("#8B5E3C"),
      awning: flat("#E63946"),
      grill: flat("#2B2B2B"),
      flame: new THREE.MeshStandardMaterial({ color: "#FF8C1A", emissive: new THREE.Color("#FF6A00"), emissiveIntensity: 2, flatShading: true }),
      pole: flat("#6B6B6B"),
      water: new THREE.MeshStandardMaterial({ color: "#5E7FA8", roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.85 }),
      ice: new THREE.MeshStandardMaterial({ color: "#EAF6FF", roughness: 0.6, transparent: true, flatShading: true }),
      bubble: new THREE.MeshStandardMaterial({ color: "#CFE8FF", roughness: 0.1, transparent: true, opacity: 0.8 }),
      balloons: BALLOON_COLORS.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, flatShading: true })),
      string: new THREE.MeshBasicMaterial({ color: "#DDDDDD" }),
    };
  }, []);

  const flame = flameSize(t) * (0.85 + 0.15 * Math.sin(frame * 1.7));
  const boil = boilAmount(t);
  const ice = iceAmount(t);
  const walking = !gone;

  return (
    <ThreeCanvas
      width={W}
      height={H}
      shadows
      camera={{ position: cam.pos, fov: cam.fov, near: 0.05, far: 600 }}
      gl={{ preserveDrawingBuffer: true, antialias: true }}
      style={{ background: "transparent" }}
    >
      <CameraRig cam={cam} />
      {/* 空気があると空の光（散らばった光）が影の中も明るくする。空気がないと影は真っ黒 */}
      <hemisphereLight args={["#BFDFFF", "#8A8068", gone ? 0 : 1.7]} />
      <ambientLight intensity={gone ? 0.04 : 0.55} />
      <directionalLight
        position={[15, 120, 30]}
        intensity={gone ? 3.2 : 2.4}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-40}
        shadow-camera-right={40}
        shadow-camera-top={40}
        shadow-camera-bottom={-40}
        shadow-camera-near={1}
        shadow-camera-far={250}
        shadow-bias={-0.0005}
      />
      <CityBase />
      {/* 屋台と火 */}
      <group position={[STALL.x, 0, STALL.z]}>
        <mesh position={[0, 0.5, 0]} material={mats.stall} castShadow receiveShadow>
          <boxGeometry args={[1.6, 1.0, 2.4]} />
        </mesh>
        <mesh position={[0, 2.3, 0]} material={mats.awning} castShadow>
          <boxGeometry args={[2.0, 0.12, 2.8]} />
        </mesh>
        {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * 0.7, 1.65, sz * 1.1]} material={mats.pole}>
            <cylinderGeometry args={[0.04, 0.04, 1.3, 5]} />
          </mesh>
        )))}
        <mesh position={[0.3, 1.06, 0]} material={mats.grill} castShadow>
          <boxGeometry args={[0.7, 0.12, 1.6]} />
        </mesh>
        {flame > 0.02
          ? [-0.5, -0.1, 0.3, 0.6].map((dz, k) => (
              <mesh key={dz} position={[0.3, 1.12 + 0.18 * flame, dz]} scale={[flame, flame * (0.9 + 0.3 * Math.sin(frame * 2.1 + k)), flame]} material={mats.flame}>
                <coneGeometry args={[0.12, 0.42, 5]} />
              </mesh>
            ))
          : null}
      </group>
      {/* 風船（屋台の横の棒に結んである） */}
      <group position={[BALLOON_POLE.x, 0, BALLOON_POLE.z]}>
        <mesh position={[0, 1.0, 0]} material={mats.pole} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 2.0, 5]} />
        </mesh>
        {BALLOON_COLORS.map((_, k) => {
          const s = balloonScale(t, k);
          const ang = (k / 5) * Math.PI * 2;
          const bob = t < 0 ? Math.sin(frame * 0.08 + k) * 0.05 : 0;
          const top: [number, number, number] = [Math.cos(ang) * 0.45, 3.0 + (k % 2) * 0.35 + bob, Math.sin(ang) * 0.45];
          const len = Math.hypot(top[0], top[1] - 2.0, top[2]);
          return (
            <React.Fragment key={k}>
              {s > 0 ? (
                <mesh position={top} scale={[0.32 * s, 0.38 * s, 0.32 * s]} material={mats.balloons[k]} castShadow>
                  <icosahedronGeometry args={[1, 1]} />
                </mesh>
              ) : (
                // 破裂したあとのかけら（見た目の演出）
                Array.from({ length: 6 }).map((__, q) => {
                  const dt = t - BALLOON_BURST[k];
                  const a = q * 1.05 + k;
                  return (
                    <mesh key={q} position={[top[0] + Math.cos(a) * dt * 3, Math.max(0.05, top[1] + Math.sin(q) * dt * 2 - 4.9 * dt * dt), top[2] + Math.sin(a) * dt * 3]} material={mats.balloons[k]}>
                      <tetrahedronGeometry args={[0.07, 0]} />
                    </mesh>
                  );
                })
              )}
              {s > 0 ? (
                <mesh position={[top[0] / 2, (top[1] + 2.0) / 2, top[2] / 2]} rotation={[Math.atan2(top[2], top[1] - 2.0), 0, -Math.atan2(top[0], top[1] - 2.0)]} material={mats.string}>
                  <cylinderGeometry args={[0.008, 0.008, len, 3]} />
                </mesh>
              ) : null}
            </React.Fragment>
          );
        })}
      </group>
      {/* 水たまり */}
      <group position={[PUDDLE.x, 0.17, PUDDLE.z]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} material={mats.water} receiveShadow>
          <circleGeometry args={[PUDDLE.r, 20]} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} material={mats.ice} scale={[ice, ice, 1]} visible={ice > 0.01}>
          <circleGeometry args={[PUDDLE.r * 0.98, 10]} />
        </mesh>
        {boil > 0
          ? Array.from({ length: 28 }).map((_, k) => {
              const ph = ((frame * 0.07 + rand(k) * 10) % 1 + 1) % 1; // 泡が上がって割れるまで
              const a = rand(k + 40) * Math.PI * 2;
              const r = Math.sqrt(rand(k + 80)) * PUDDLE.r * 0.85;
              if (r < PUDDLE.r * ice * 0.98) return null; // 凍ったところは泡が出ない
              const s = (0.02 + 0.05 * ph) * boil;
              return (
                <mesh key={k} position={[Math.cos(a) * r, 0.01 + ph * 0.05, Math.sin(a) * r]} scale={[s, s, s]} material={mats.bubble}>
                  <sphereGeometry args={[1, 6, 4]} />
                </mesh>
              );
            })
          : null}
      </group>
      {/* 車 */}
      {CARS.map((c, k) => (
        <Car key={k} x={c.x} z={c.z0 + c.dir * carTravel(t)} dir={c.dir} color={c.color} />
      ))}
      {/* 人：空気が消えると立ち止まる */}
      {PEOPLE.map((p, k) => (
        // 消える5秒前から歩いていて、消えたところで止まる
        <Person key={k} x={p.x} z={p.z + p.walk * 1.2 * (Math.min(t, 0) + 5)} ry={p.ry} shirt={p.shirt} step={walking && t < 0 ? frame * 0.35 + k : 0} />
      ))}
    </ThreeCanvas>
  );
};
