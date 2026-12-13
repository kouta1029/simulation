import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { H, W } from "../checkout/theme";
import { Cam } from "../coin/camera";
import { rand, windowTexture } from "../coin/City3D";
import { airGone, BALLOON_BURST, balloonScale, boilAmount, carTravel, flameSize, iceAmount } from "./world";

const CameraRig: React.FC<{ cam: Cam }> = ({ cam }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.position.set(...cam.pos);
  camera.fov = cam.fov;
  camera.updateProjectionMatrix();
  camera.lookAt(new THREE.Vector3(...cam.target));
  return null;
};

// ローポリの見た目（面ごとに陰影をつける）
const flat = (color: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85, ...extra });

const textTexture = (text: string, bg: string, fg: string) => {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128 * text.length;
  const g = canvas.getContext("2d")!;
  g.fillStyle = bg;
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = fg;
  g.font = "900 96px sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  [...text].forEach((ch, i) => g.fillText(ch, 64, 64 + i * 128));
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

/** ローポリの車 */
const Car: React.FC<{ x: number; z: number; dir: 1 | -1; color: string }> = ({ x, z, dir, color }) => {
  const mats = useMemo(() => ({ body: flat(color), glass: flat("#22304A", { roughness: 0.3 }), tire: flat("#1B1B1F") }), [color]);
  return (
    <group position={[x, 0, z]} rotation={[0, dir === 1 ? 0 : Math.PI, 0]}>
      <mesh position={[0, 0.65, 0]} material={mats.body} castShadow receiveShadow>
        <boxGeometry args={[1.8, 0.7, 4.2]} />
      </mesh>
      <mesh position={[0, 1.25, 0.2]} material={mats.glass} castShadow>
        <boxGeometry args={[1.6, 0.55, 2.2]} />
      </mesh>
      {[-0.9, 0.9].flatMap((sx) =>
        [-1.35, 1.35].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx, 0.35, sz]} rotation={[0, 0, Math.PI / 2]} material={mats.tire} castShadow>
            <cylinderGeometry args={[0.35, 0.35, 0.3, 8]} />
          </mesh>
        )),
      )}
    </group>
  );
};

/** ローポリの人（立っている） */
const Person: React.FC<{ x: number; z: number; ry: number; shirt: string; step: number }> = ({ x, z, ry, shirt, step }) => {
  const mats = useMemo(() => ({ shirt: flat(shirt), pants: flat("#2B2D42"), skin: flat("#E8B98A") }), [shirt]);
  const sw = Math.sin(step) * 0.35;
  return (
    <group position={[x, 0, z]} rotation={[0, ry, 0]}>
      {[-0.12, 0.12].map((lx, i) => (
        <mesh key={lx} position={[lx, 0.45, 0]} rotation={[(i ? sw : -sw), 0, 0]} material={mats.pants} castShadow>
          <boxGeometry args={[0.18, 0.9, 0.2]} />
        </mesh>
      ))}
      <mesh position={[0, 1.2, 0]} material={mats.shirt} castShadow>
        <boxGeometry args={[0.5, 0.65, 0.3]} />
      </mesh>
      <mesh position={[0, 1.7, 0]} material={mats.skin} castShadow>
        <icosahedronGeometry args={[0.19, 0]} />
      </mesh>
    </group>
  );
};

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
    const roof = flat("#5A6073");
    const buildings: { x: number; z: number; w: number; d: number; h: number; mats: THREE.Material[]; sign?: THREE.Material; signH: number }[] = [];
    const signs = [["ラーメン", "#C1121F"], ["カフェ", "#2A9D8F"], ["くすり", "#1D4ED8"], ["本", "#6D597A"], ["歯科", "#E76F51"], ["カラオケ", "#7B2CBF"], ["そば", "#264653"]];
    let i = 0;
    for (const side of [-1, 1]) {
      let z = 6;
      while (z > -170) {
        const d = 10 + rand(i + 3) * 12;
        const h = 14 + rand(i + 7) ** 1.5 * 50;
        const w = 12 + rand(i + 11) * 8;
        const tex = windowTexture(Math.round(d / 3.5), Math.round(h / 3.5), 400 + i);
        tex.colorSpace = THREE.SRGBColorSpace;
        const wall = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, color: ["#D9D4CC", "#C9D3E0", "#E8DCC8", "#B9C2CC"][i % 4] });
        const sg = signs[i % signs.length];
        buildings.push({
          x: side * (9 + w / 2),
          z: z - d / 2,
          w,
          d,
          h,
          mats: [wall, wall, roof, roof, wall, wall],
          sign: rand(i + 21) > 0.35 ? new THREE.MeshStandardMaterial({ map: textTexture(sg[0], sg[1], "#FFFFFF"), emissive: new THREE.Color("#FFFFFF"), emissiveIntensity: 0.15 }) : undefined,
          signH: 4 + rand(i + 31) * 4,
        });
        z -= d + 0.5;
        i++;
      }
    }
    return {
      buildings,
      road: flat("#3B3F4A"),
      walk: flat("#A7A39B"),
      white: flat("#EDEDED"),
      curb: flat("#8A867E"),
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
      lightRed: new THREE.MeshStandardMaterial({ color: "#FF3B3B", emissive: new THREE.Color("#FF2020"), emissiveIntensity: 1.5 }),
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
      {/* 道路・歩道・横断歩道 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -80]} material={mats.road} receiveShadow>
        <planeGeometry args={[10, 200]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 7, 0.08, -80]} material={mats.walk} receiveShadow>
          <boxGeometry args={[4, 0.16, 200]} />
        </mesh>
      ))}
      {Array.from({ length: 30 }).map((_, k) => (
        <mesh key={k} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 4 - k * 6]} material={mats.white}>
          <planeGeometry args={[0.15, 3]} />
        </mesh>
      ))}
      {Array.from({ length: 8 }).map((_, k) => (
        <mesh key={`c${k}`} rotation={[-Math.PI / 2, 0, 0]} position={[-4.2 + k * 1.2, 0.012, -20]} material={mats.white} receiveShadow>
          <planeGeometry args={[0.6, 3.5]} />
        </mesh>
      ))}
      {/* 建物と看板 */}
      {mats.buildings.map((b, k) => (
        <React.Fragment key={k}>
          <mesh position={[b.x, b.h / 2, b.z]} material={b.mats} castShadow receiveShadow>
            <boxGeometry args={[b.w, b.h, b.d]} />
          </mesh>
          {b.sign ? (
            <mesh position={[b.x - Math.sign(b.x) * (b.w / 2 + 0.6), b.signH + 2, b.z + b.d / 2 - 1.5]} material={b.sign} castShadow>
              <boxGeometry args={[0.3, 4, 1.1]} />
            </mesh>
          ) : null}
        </React.Fragment>
      ))}
      {/* 信号 */}
      <mesh position={[5.3, 2.2, -18]} material={mats.pole} castShadow>
        <cylinderGeometry args={[0.1, 0.1, 4.4, 6]} />
      </mesh>
      <mesh position={[4.4, 4.3, -18]} material={mats.pole} castShadow>
        <boxGeometry args={[1.8, 0.5, 0.4]} />
      </mesh>
      <mesh position={[3.8, 4.3, -17.78]} material={mats.lightRed}>
        <sphereGeometry args={[0.16, 8, 6]} />
      </mesh>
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
