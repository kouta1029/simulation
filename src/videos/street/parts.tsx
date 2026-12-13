import React, { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Cam } from "../coin/camera";
import { rand, windowTexture } from "../coin/City3D";

// ローポリの街の共通部品（「もしも」シリーズで使い回す）

export const CameraRig: React.FC<{ cam: Cam }> = ({ cam }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.position.set(...cam.pos);
  camera.fov = cam.fov;
  camera.updateProjectionMatrix();
  camera.lookAt(new THREE.Vector3(...cam.target));
  return null;
};

// ローポリの見た目（面ごとに陰影をつける）
export const flat = (color: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85, ...extra });

export const textTexture = (text: string, bg: string, fg: string) => {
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
export const Car: React.FC<{ x: number; z: number; dir: 1 | -1; color: string }> = ({ x, z, dir, color }) => {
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
export const Person: React.FC<{ x: number; z: number; ry: number; shirt: string; step: number }> = ({ x, z, ry, shirt, step }) => {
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

/** 道路の両側の建物と看板（毎回同じ街並み） */
export const makeBuildings = () => {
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
  return buildings;
};
export type Building = ReturnType<typeof makeBuildings>[number];

/** 道路・歩道・白線・横断歩道・建物・信号 */
export const CityBase: React.FC = () => {
  const mats = useMemo(
    () => ({
      buildings: makeBuildings(),
      road: flat("#3B3F4A"),
      walk: flat("#A7A39B"),
      white: flat("#EDEDED"),
      pole: flat("#6B6B6B"),
      lightRed: new THREE.MeshStandardMaterial({ color: "#FF3B3B", emissive: new THREE.Color("#FF2020"), emissiveIntensity: 1.5 }),
    }),
    [],
  );
  return (
    <>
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
    </>
  );
};
