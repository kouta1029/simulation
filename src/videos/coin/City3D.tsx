import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Cam, V3 } from "./camera";
import { H, W } from "../checkout/theme";

// ビル：幅100m・奥行40m・高さ300m。中心は原点
export const TOWER = { w: 100, d: 40, h: 300 };

const CameraRig: React.FC<{ cam: Cam }> = ({ cam }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.position.set(...cam.pos);
  camera.fov = cam.fov;
  camera.updateProjectionMatrix();
  camera.lookAt(new THREE.Vector3(...cam.target));
  return null;
};

// 決まった乱数（毎回同じ街並みになるように）
export const rand = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** 窓の模様（4mおきの窓。点いている窓はランダム） */
export const windowTexture = (cols: number, rows: number, seed: number) => {
  const px = 8;
  const canvas = document.createElement("canvas");
  canvas.width = cols * px;
  canvas.height = rows * px;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#151B33";
  g.fillRect(0, 0, canvas.width, canvas.height);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const v = rand(seed + r * 131 + c * 7);
      g.fillStyle = v > 0.62 ? (v > 0.9 ? "#FFE3A3" : "#F7C873") : v > 0.3 ? "#2A3560" : "#1F2748";
      g.fillRect(c * px + 1, r * px + 2, px - 2, px - 3);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
};

/** 地面：80m四方の街区と道路、街灯（上から見て高さが分かるように） */
const groundTexture = () => {
  const n = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = n;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#1B2140";
  g.fillRect(0, 0, n, n);
  g.fillStyle = "#3B4470";
  g.fillRect(0, 0, n, 40);
  g.fillRect(0, 0, 40, n);
  g.fillStyle = "#C9CDE0";
  for (let i = 48; i < n; i += 24) {
    g.fillRect(i, 19, 10, 2);
    g.fillRect(19, i, 2, 10);
  }
  g.fillStyle = "#FFD27A";
  for (let i = 44; i < n; i += 36) {
    g.fillRect(i, 2, 5, 5);
    g.fillRect(i, 33, 5, 5);
    g.fillRect(2, i, 5, 5);
    g.fillRect(33, i, 5, 5);
  }
  // 街区の中の小さな建物（屋根）
  for (let k = 0; k < 14; k++) {
    const x = 50 + rand(k) * 180;
    const y = 50 + rand(k + 40) * 180;
    g.fillStyle = rand(k + 80) > 0.5 ? "#2A3157" : "#343C66";
    g.fillRect(x, y, 14 + rand(k + 9) * 30, 14 + rand(k + 19) * 30);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(100, 100);
  tex.anisotropy = 8;
  return tex;
};

/** 硬貨の面（無地の円に数字だけ。実際の硬貨の図柄は使わない） */
const coinFace = (label: string, base: string, ink: string) => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const g = canvas.getContext("2d")!;
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = ink;
  g.lineWidth = 10;
  g.beginPath();
  g.arc(128, 128, 112, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = ink;
  g.font = "900 120px sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(label, 128, 136);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

export type CoinState = {
  pos: V3;
  kind: "yen1" | "yen10";
  tilt: number; // 傾き [rad]
  spin: number; // 回転 [rad]
};

const CoinMesh: React.FC<CoinState> = ({ pos, kind, tilt, spin }) => {
  const isTen = kind === "yen10";
  const r = isTen ? 0.01175 : 0.01;
  const mats = useMemo(() => {
    const base = isTen ? "#C47A45" : "#D9DDE4";
    const ink = isTen ? "#8A4B22" : "#9AA1AD";
    const face = coinFace(isTen ? "10" : "1", base, ink);
    const side = new THREE.MeshStandardMaterial({ color: base, metalness: 0.7, roughness: 0.35 });
    const top = new THREE.MeshStandardMaterial({ map: face, metalness: 0.55, roughness: 0.4 });
    return [side, top, top];
  }, [isTen]);
  return (
    <group position={pos} rotation={[tilt, spin, 0]}>
      <mesh material={mats}>
        <cylinderGeometry args={[r, r, 0.0015, 48]} />
      </mesh>
    </group>
  );
};

/** 夜の街と高さ300mのビル。硬貨は実際の大きさで置く */
export const City3D: React.FC<{ cam: Cam; coins: CoinState[] }> = ({ cam, coins }) => {
  const ground = useMemo(groundTexture, []);
  const { tower, others } = useMemo(() => {
    const front = windowTexture(25, 75, 1);
    const side = windowTexture(10, 75, 2);
    const mk = (map: THREE.Texture) =>
      new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: new THREE.Color("#FFFFFF"), emissiveIntensity: 0.55, roughness: 0.6 });
    const roof = new THREE.MeshStandardMaterial({ color: "#3A4266", roughness: 0.9 });
    // BoxGeometry の面の順：+x, -x, +y, -y, +z, -z
    const towerMats = [mk(side), mk(side), roof, roof, mk(front), mk(front)];
    const list: { x: number; z: number; w: number; d: number; h: number; mats: THREE.Material[] }[] = [];
    for (let i = 0; i < 70; i++) {
      const x = (rand(i) - 0.5) * 1400;
      const z = -80 - rand(i + 99) * 900;
      if (Math.abs(x) < 70 && z > -120) continue;
      const w = 30 + rand(i + 3) * 50;
      const d = 30 + rand(i + 5) * 40;
      const h = 30 + rand(i + 7) ** 2 * 170;
      const tex = windowTexture(Math.round(w / 4), Math.round(h / 4), 10 + i);
      const m = mk(tex);
      list.push({ x, z, w, d, h, mats: [m, m, roof, roof, m, m] });
    }
    // 手前の低い建物（落下の通り道は空ける）
    for (let i = 0; i < 16; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (120 + rand(i + 50) * 500);
      const z = 60 + rand(i + 60) * 500;
      const w = 30 + rand(i + 70) * 40;
      const h = 12 + rand(i + 80) * 45;
      const tex = windowTexture(Math.round(w / 4), Math.round(h / 4), 200 + i);
      const m = mk(tex);
      list.push({ x, z, w, d: w, h, mats: [m, m, roof, roof, m, m] });
    }
    return { tower: towerMats, others: list };
  }, []);

  return (
    <ThreeCanvas
      width={W}
      height={H}
      camera={{ position: cam.pos, fov: cam.fov, near: 0.005, far: 20000 }}
      gl={{ preserveDrawingBuffer: true, antialias: true, logarithmicDepthBuffer: true }}
      style={{ background: "transparent" }}
    >
      <CameraRig cam={cam} />
      <fog attach="fog" args={["#1A2250", 1500, 6000]} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[300, 800, 600]} intensity={1.4} color="#C9D6FF" />
      <directionalLight position={[-500, 200, -300]} intensity={0.5} color="#FFB38A" />
      {/* 地面 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[8000, 8000]} />
        <meshStandardMaterial map={ground} emissiveMap={ground} emissive={new THREE.Color("#FFFFFF")} emissiveIntensity={0.35} />
      </mesh>
      {/* 高さ300mのビル */}
      <mesh position={[0, TOWER.h / 2, 0]} material={tower}>
        <boxGeometry args={[TOWER.w, TOWER.h, TOWER.d]} />
      </mesh>
      {/* 航空障害灯 */}
      {[-1, 1].map((s) => (
        <mesh key={`l${s}`} position={[s * 40, TOWER.h + 3, -10]}>
          <sphereGeometry args={[1.2, 12, 8]} />
          <meshBasicMaterial color="#FF3B3B" />
        </mesh>
      ))}
      {others.map((b, i) => (
        <mesh key={i} position={[b.x, b.h / 2, b.z]} material={b.mats}>
          <boxGeometry args={[b.w, b.h, b.d]} />
        </mesh>
      ))}
      {coins.map((c, i) => (
        <CoinMesh key={i} {...c} />
      ))}
    </ThreeCanvas>
  );
};
