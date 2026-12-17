import React, { useMemo } from "react";
import * as THREE from "three";

export type StageName = "TownStreet" | "SchoolHallway" | "ParkBench" | "CeremonySquare" | "RegistryRoom";
export type TimeOfDay = "dawn" | "morning" | "day" | "sunset" | "night" | "registry_dark";

export type LightingPreset = {
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  ambientColor: string;
  ambientIntensity: number;
  sunColor: string;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  lampOn: boolean;
  starsOn: boolean;
};

export const TIME_PRESETS: Record<TimeOfDay, LightingPreset> = {
  dawn: {
    skyTop: "#0F1730",
    skyBottom: "#4A5F8F",
    fogColor: "#29385C",
    fogNear: 20,
    fogFar: 64,
    ambientColor: "#758CC4",
    ambientIntensity: 0.78,
    sunColor: "#C5D4FF",
    sunIntensity: 1.05,
    sunPos: [-10, 14, 12],
    hemiSky: "#849CD6",
    hemiGround: "#282F40",
    hemiIntensity: 0.6,
    lampOn: true,
    starsOn: true,
  },
  morning: {
    skyTop: "#4482D4",
    skyBottom: "#D4E8FF",
    fogColor: "#C4DAF5",
    fogNear: 24,
    fogFar: 74,
    ambientColor: "#DCEBFF",
    ambientIntensity: 0.92,
    sunColor: "#FFF6E0",
    sunIntensity: 1.6,
    sunPos: [14, 18, 10],
    hemiSky: "#CBE5FF",
    hemiGround: "#6E7380",
    hemiIntensity: 0.68,
    lampOn: false,
    starsOn: false,
  },
  day: {
    skyTop: "#337BD4",
    skyBottom: "#C2E4FF",
    fogColor: "#B8DBF8",
    fogNear: 26,
    fogFar: 80,
    ambientColor: "#FFFFFF",
    ambientIntensity: 0.95,
    sunColor: "#FFFDF4",
    sunIntensity: 1.75,
    sunPos: [10, 24, 12],
    hemiSky: "#D6EDFF",
    hemiGround: "#7B808A",
    hemiIntensity: 0.72,
    lampOn: false,
    starsOn: false,
  },
  sunset: {
    skyTop: "#2A1B47",
    skyBottom: "#F08354",
    fogColor: "#BA6559",
    fogNear: 20,
    fogFar: 68,
    ambientColor: "#F0AA8C",
    ambientIntensity: 0.92,
    sunColor: "#FFB66E",
    sunIntensity: 1.95,
    sunPos: [-16, 8, -18],
    hemiSky: "#FFA478",
    hemiGround: "#3E293A",
    hemiIntensity: 0.75,
    lampOn: true,
    starsOn: false,
  },
  night: {
    skyTop: "#070C1D",
    skyBottom: "#19264A",
    fogColor: "#111A33",
    fogNear: 16,
    fogFar: 56,
    ambientColor: "#4E669E",
    ambientIntensity: 0.62,
    sunColor: "#9FB9FF",
    sunIntensity: 0.75,
    sunPos: [-12, 18, -10],
    hemiSky: "#445C94",
    hemiGround: "#151A28",
    hemiIntensity: 0.48,
    lampOn: true,
    starsOn: true,
  },
  registry_dark: {
    skyTop: "#080A12",
    skyBottom: "#131726",
    fogColor: "#0C0F1A",
    fogNear: 12,
    fogFar: 42,
    ambientColor: "#4E5D85",
    ambientIntensity: 0.56,
    sunColor: "#93ADEB",
    sunIntensity: 0.65,
    sunPos: [4, 10, 6],
    hemiSky: "#41527A",
    hemiGround: "#10121C",
    hemiIntensity: 0.45,
    lampOn: true,
    starsOn: false,
  },
};

/** Canvas テクスチャ生成ユーティリティ群 */
function useStudTexture(baseColor: string, dotColor: string, repeat: number): THREE.CanvasTexture {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, 128, 128);
    // 控えめなタイル目地＋Roblox風スタッド陰影
    ctx.strokeStyle = "rgba(0,0,0,0.08)";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 126, 126);
    for (const y of [32, 96]) {
      for (const x of [32, 96]) {
        ctx.fillStyle = "rgba(0,0,0,0.12)";
        ctx.beginPath();
        ctx.arc(x + 2, y + 2, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(x, y, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.12)";
        ctx.beginPath();
        ctx.arc(x - 3, y - 3, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [baseColor, dotColor, repeat]);
}

function useWoodFloorTexture(repeatX: number, repeatY: number): THREE.CanvasTexture {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#D4B996";
    ctx.fillRect(0, 0, 256, 256);
    const colors = ["#CFAF87", "#D9BF9C", "#C7A67E", "#DEC5A4"];
    for (let row = 0; row < 8; row++) {
      const y = row * 32;
      ctx.fillStyle = colors[row % colors.length];
      ctx.fillRect(0, y, 256, 31);
      ctx.fillStyle = "rgba(95, 65, 35, 0.22)";
      ctx.fillRect(0, y + 31, 256, 1);
      const seam = ((row * 83) % 180) + 32;
      ctx.fillRect(seam, y, 2, 32);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [repeatX, repeatY]);
}

function useStoneTileTexture(repeat: number): THREE.CanvasTexture {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#7D8496";
    ctx.fillRect(0, 0, 256, 256);
    const shades = ["#949BAD", "#8A91A3", "#9DA4B5", "#838A9C"];
    for (let r = 0; r < 4; r++) {
      for (let col = 0; col < 4; col++) {
        ctx.fillStyle = shades[(r * 3 + col) % shades.length];
        ctx.fillRect(col * 64 + 3, r * 64 + 3, 58, 58);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [repeat]);
}

function useSignTexture(
  bg: string,
  border: string,
  topText: string,
  mainText: string,
  bottomText?: string,
): THREE.CanvasTexture {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = border;
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 492, 236);
    ctx.fillStyle = border;
    ctx.font = '700 28px "Noto Sans JP", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(topText, 256, 60);
    ctx.fillStyle = "#FFFFFF";
    const mainFontSize = mainText.length >= 6 ? 52 : 72;
    ctx.font = `900 ${mainFontSize}px "Noto Sans JP", sans-serif`;
    ctx.fillText(mainText, 256, 152);
    if (bottomText) {
      ctx.fillStyle = "#FF7082";
      ctx.font = '700 24px "Noto Sans JP", sans-serif';
      ctx.fillText(bottomText, 256, 214);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [bg, border, topText, mainText, bottomText]);
}

function useClockTexture(timeStr: string): THREE.CanvasTexture {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#090C14";
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = "#3A4460";
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 248, 120);
    ctx.fillStyle = "#FF4D5E";
    ctx.font = '900 70px monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(timeStr, 128, 68);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [timeStr]);
}

/** 共通：空の装飾（ブロック雲・夕日・月・星空・遠景シルエット） */
const SkyDecor: React.FC<{ timeOfDay: TimeOfDay; frame: number }> = ({ timeOfDay, frame }) => {
  const preset = TIME_PRESETS[timeOfDay];
  const drift = ((frame / 30) * 0.15) % 40;
  const cloudColor =
    timeOfDay === "sunset"
      ? "#F5A888"
      : timeOfDay === "night" || timeOfDay === "dawn"
        ? "#2D3B63"
        : "#FFFFFF";

  return (
    <group>
      {/* ブロック雲 */}
      {timeOfDay !== "registry_dark" ? (
        <group>
          {[
            { x: -16 + drift * 0.3, y: 15, z: -34, s: 1.2 },
            { x: -3 + drift * 0.25, y: 18, z: -38, s: 1.5 },
            { x: 12 + drift * 0.2, y: 14.5, z: -32, s: 1.0 },
          ].map((cl, i) => (
            <group key={i} position={[cl.x, cl.y, cl.z]} scale={cl.s}>
              <mesh>
                <boxGeometry args={[5.4, 1.3, 2.2]} />
                <meshBasicMaterial color={cloudColor} transparent opacity={0.85} />
              </mesh>
              <mesh position={[-1.2, 0.8, 0]}>
                <boxGeometry args={[2.6, 1.1, 1.8]} />
                <meshBasicMaterial color={cloudColor} transparent opacity={0.85} />
              </mesh>
              <mesh position={[1.3, 0.65, 0.1]}>
                <boxGeometry args={[2.2, 0.9, 1.8]} />
                <meshBasicMaterial color={cloudColor} transparent opacity={0.85} />
              </mesh>
            </group>
          ))}
        </group>
      ) : null}

      {/* 夕焼けの大きな太陽 */}
      {timeOfDay === "sunset" ? (
        <mesh position={[-11, 8.5, -42]}>
          <circleGeometry args={[5.4, 32]} />
          <meshBasicMaterial color="#FFD08A" />
        </mesh>
      ) : null}

      {/* 星空と月（夜明け・夜） */}
      {preset.starsOn ? (
        <group>
          <mesh position={[10, 17, -40]}>
            <circleGeometry args={[2.1, 24]} />
            <meshBasicMaterial color="#FFF3C4" />
          </mesh>
          {[
            [-14, 18, -38],
            [-9, 21, -39],
            [-4, 16, -37],
            [2, 20, -38],
            [7, 15, -36],
            [14, 19, -39],
            [-16, 13, -36],
            [16, 14, -37],
            [-1, 22, -40],
            [5, 18, -38],
          ].map(([x, y, z], i) => (
            <mesh key={i} position={[x, y, z]}>
              <boxGeometry args={[0.16, 0.16, 0.16]} />
              <meshBasicMaterial color="#FFF7D6" />
            </mesh>
          ))}
        </group>
      ) : null}

      {/* 遠景の丘・街シルエット */}
      {timeOfDay !== "registry_dark" ? (
        <group position={[0, 0, -34]}>
          {[-24, -14, -4, 6, 16, 26].map((x, i) => (
            <mesh key={i} position={[x, 2.2 + (i % 3) * 1.1, -(i % 2) * 3]}>
              <boxGeometry args={[12, 4.4 + (i % 3) * 2.2, 4]} />
              <meshStandardMaterial
                color={timeOfDay === "sunset" ? "#5A3346" : timeOfDay === "night" || timeOfDay === "dawn" ? "#1A2542" : "#7EA3C7"}
                roughness={0.95}
              />
            </mesh>
          ))}
        </group>
      ) : null}
    </group>
  );
};

/** ディテール強化版：レトロ街灯 */
const StreetLamp: React.FC<{ pos: [number, number, number]; on: boolean; flipArm?: boolean }> = ({
  pos,
  on,
  flipArm = false,
}) => {
  const dir = flipArm ? -1 : 1;
  return (
    <group position={pos}>
      {/* 台座 */}
      <mesh position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.18, 0.24, 0.44, 12]} />
        <meshStandardMaterial color="#1F2433" roughness={0.55} />
      </mesh>
      {/* 支柱 */}
      <mesh position={[0, 2.35, 0]}>
        <cylinderGeometry args={[0.075, 0.11, 4.2, 10]} />
        <meshStandardMaterial color="#2A3042" roughness={0.55} />
      </mesh>
      {/* 横アーム */}
      <mesh position={[0.38 * dir, 4.35, 0]}>
        <boxGeometry args={[0.82, 0.09, 0.09]} />
        <meshStandardMaterial color="#2A3042" roughness={0.55} />
      </mesh>
      {/* 傘 */}
      <mesh position={[0.72 * dir, 4.28, 0]}>
        <cylinderGeometry args={[0.12, 0.34, 0.16, 12]} />
        <meshStandardMaterial color="#1D2230" roughness={0.5} />
      </mesh>
      {/* 発光ガラス部 */}
      <mesh position={[0.72 * dir, 4.02, 0]}>
        <boxGeometry args={[0.28, 0.36, 0.28]} />
        <meshStandardMaterial
          color={on ? "#FFE8A8" : "#A8B2C4"}
          emissive={on ? "#FFB347" : "#000000"}
          emissiveIntensity={on ? 2.1 : 0}
        />
      </mesh>
      {/* 光輪（夜・夕焼け） */}
      {on ? (
        <group position={[0.72 * dir, 3.98, 0]}>
          <mesh>
            <sphereGeometry args={[0.45, 14, 12]} />
            <meshBasicMaterial color="#FFC86B" transparent opacity={0.22} />
          </mesh>
          <pointLight color="#FFC266" intensity={7.5} distance={14} decay={1.7} />
        </group>
      ) : null}
    </group>
  );
};

/** ディテール強化版：3段グラデーション葉＆植え込み枠付きブロック木 */
const BlockyTree: React.FC<{
  pos: [number, number, number];
  leafColors?: [string, string, string];
  scale?: number;
  planter?: boolean;
}> = ({ pos, leafColors = ["#3F7D4E", "#4E945E", "#62AB6E"], scale = 1, planter = false }) => (
  <group position={pos} scale={scale}>
    {planter ? (
      <group>
        <mesh position={[0, 0.18, 0]}>
          <boxGeometry args={[1.6, 0.36, 1.6]} />
          <meshStandardMaterial color="#9C6B53" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.37, 0]}>
          <boxGeometry args={[1.36, 0.04, 1.36]} />
          <meshStandardMaterial color="#4B382A" roughness={0.95} />
        </mesh>
      </group>
    ) : null}
    <mesh position={[0, 1.2, 0]}>
      <boxGeometry args={[0.48, 2.4, 0.48]} />
      <meshStandardMaterial color="#6A493A" roughness={0.88} />
    </mesh>
    <mesh position={[0.35, 1.85, 0]} rotation={[0, 0, -0.5]}>
      <boxGeometry args={[0.2, 0.85, 0.2]} />
      <meshStandardMaterial color="#6A493A" roughness={0.88} />
    </mesh>
    <mesh position={[0, 2.75, 0]}>
      <boxGeometry args={[2.4, 1.45, 2.4]} />
      <meshStandardMaterial color={leafColors[0]} roughness={0.82} />
    </mesh>
    <mesh position={[0.25, 3.65, 0.15]}>
      <boxGeometry args={[1.75, 1.15, 1.75]} />
      <meshStandardMaterial color={leafColors[1]} roughness={0.8} />
    </mesh>
    <mesh position={[-0.2, 4.35, -0.1]}>
      <boxGeometry args={[1.1, 0.78, 1.1]} />
      <meshStandardMaterial color={leafColors[2]} roughness={0.78} />
    </mesh>
  </group>
);

/** ディテール強化版：Roblox風 住宅（段差屋根・玄関ドア・格子窓・プランター・煙突） */
const DetailedHouse: React.FC<{
  pos: [number, number, number];
  wall: string;
  roof: string;
  trim?: string;
  height?: number;
  lampOn: boolean;
}> = ({ pos, wall, roof, trim = "#F5F2EB", height = 5.2, lampOn }) => (
  <group position={pos}>
    {/* 基礎 */}
    <mesh position={[0, 0.2, 0]}>
      <boxGeometry args={[5.8, 0.4, 5.2]} />
      <meshStandardMaterial color="#7C828E" roughness={0.85} />
    </mesh>
    {/* 壁本体 */}
    <mesh position={[0, height / 2 + 0.2, 0]}>
      <boxGeometry args={[5.5, height, 4.9]} />
      <meshStandardMaterial color={wall} roughness={0.78} />
    </mesh>
    {/* 四隅の白いトリム柱 */}
    {[-2.74, 2.74].map((x) =>
      [-2.44, 2.44].map((z) => (
        <mesh key={`${x}-${z}`} position={[x, height / 2 + 0.2, z]}>
          <boxGeometry args={[0.18, height, 0.18]} />
          <meshStandardMaterial color={trim} roughness={0.7} />
        </mesh>
      )),
    )}
    {/* 3段の切妻風ブロック屋根 */}
    <mesh position={[0, height + 0.45, 0]}>
      <boxGeometry args={[6.2, 0.55, 5.6]} />
      <meshStandardMaterial color={roof} roughness={0.75} />
    </mesh>
    <mesh position={[0, height + 0.95, 0]}>
      <boxGeometry args={[4.8, 0.5, 4.6]} />
      <meshStandardMaterial color={roof} roughness={0.75} />
    </mesh>
    <mesh position={[0, height + 1.38, 0]}>
      <boxGeometry args={[3.2, 0.42, 3.6]} />
      <meshStandardMaterial color={roof} roughness={0.75} />
    </mesh>
    {/* 煙突 */}
    <mesh position={[1.5, height + 1.55, -0.8]}>
      <boxGeometry args={[0.7, 1.3, 0.7]} />
      <meshStandardMaterial color="#8A5248" roughness={0.85} />
    </mesh>
    {/* 玄関ドア＋庇＋ステップ */}
    <group position={[0, 0.2, 2.48]}>
      <mesh position={[0, 1.05, 0]}>
        <boxGeometry args={[1.15, 2.1, 0.1]} />
        <meshStandardMaterial color="#5E3C2C" roughness={0.72} />
      </mesh>
      <mesh position={[0.36, 1.0, 0.08]}>
        <sphereGeometry args={[0.07, 10, 10]} />
        <meshStandardMaterial color="#F2C94C" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[0, 2.25, 0.35]}>
        <boxGeometry args={[1.7, 0.14, 0.8]} />
        <meshStandardMaterial color={roof} roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.06, 0.36]}>
        <boxGeometry args={[1.6, 0.16, 0.7]} />
        <meshStandardMaterial color="#B5BBC7" roughness={0.8} />
      </mesh>
    </group>
    {/* 2階の格子窓×2（枠＋十字サッシ＋窓台＋プランター） */}
    {[-1.55, 1.55].map((wx, wi) => (
      <group key={wi} position={[wx, height * 0.66, 2.48]}>
        <mesh>
          <boxGeometry args={[1.26, 1.32, 0.08]} />
          <meshStandardMaterial color={trim} roughness={0.65} />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <boxGeometry args={[1.04, 1.1, 0.05]} />
          <meshStandardMaterial
            color={lampOn ? "#FFE49E" : "#8BB2D9"}
            emissive={lampOn ? "#FFAF45" : "#000000"}
            emissiveIntensity={lampOn ? 1.15 : 0}
          />
        </mesh>
        {/* 十字サッシ */}
        <mesh position={[0, 0, 0.07]}>
          <boxGeometry args={[0.08, 1.12, 0.04]} />
          <meshStandardMaterial color={trim} />
        </mesh>
        <mesh position={[0, 0, 0.07]}>
          <boxGeometry args={[1.06, 0.08, 0.04]} />
          <meshStandardMaterial color={trim} />
        </mesh>
        {/* 窓台＆花プランター */}
        <mesh position={[0, -0.72, 0.14]}>
          <boxGeometry args={[1.38, 0.14, 0.28]} />
          <meshStandardMaterial color="#7C523E" roughness={0.8} />
        </mesh>
        <mesh position={[-0.28, -0.58, 0.16]}>
          <boxGeometry args={[0.24, 0.18, 0.18]} />
          <meshStandardMaterial color="#FF7B9C" />
        </mesh>
        <mesh position={[0.22, -0.58, 0.16]}>
          <boxGeometry args={[0.24, 0.18, 0.18]} />
          <meshStandardMaterial color="#FFD166" />
        </mesh>
      </group>
    ))}
    {/* 1階サイド窓 */}
    {[-1.65, 1.65].map((wx, wi) => (
      <group key={`g-${wi}`} position={[wx, 1.45, 2.48]}>
        <mesh>
          <boxGeometry args={[1.05, 1.05, 0.08]} />
          <meshStandardMaterial color={trim} />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <boxGeometry args={[0.85, 0.85, 0.05]} />
          <meshStandardMaterial
            color={lampOn ? "#FFE094" : "#86ABD1"}
            emissive={lampOn ? "#FFA53B" : "#000000"}
            emissiveIntensity={lampOn ? 0.9 : 0}
          />
        </mesh>
      </group>
    ))}
  </group>
);

/** 白いピケットフェンス */
const PicketFence: React.FC<{ pos: [number, number, number]; count: number }> = ({ pos, count }) => (
  <group position={pos}>
    <mesh position={[((count - 1) * 0.45) / 2, 0.35, 0]}>
      <boxGeometry args={[count * 0.45, 0.08, 0.06]} />
      <meshStandardMaterial color="#EDF1F7" roughness={0.75} />
    </mesh>
    <mesh position={[((count - 1) * 0.45) / 2, 0.72, 0]}>
      <boxGeometry args={[count * 0.45, 0.08, 0.06]} />
      <meshStandardMaterial color="#EDF1F7" roughness={0.75} />
    </mesh>
    {Array.from({ length: count }, (_, i) => (
      <mesh key={i} position={[i * 0.45, 0.52, 0]}>
        <boxGeometry args={[0.14, 1.04, 0.08]} />
        <meshStandardMaterial color="#F7F9FC" roughness={0.72} />
      </mesh>
    ))}
  </group>
);

/** 自動販売機（町の生活感アップ） */
const VendingMachine: React.FC<{ pos: [number, number, number]; lampOn: boolean }> = ({ pos, lampOn }) => (
  <group position={pos}>
    <mesh position={[0, 1.05, 0]}>
      <boxGeometry args={[1.15, 2.1, 0.78]} />
      <meshStandardMaterial color="#E64855" roughness={0.45} />
    </mesh>
    <mesh position={[0, 1.38, 0.4]}>
      <boxGeometry args={[0.92, 0.92, 0.04]} />
      <meshStandardMaterial
        color="#E8F6FF"
        emissive="#A6DCFF"
        emissiveIntensity={lampOn ? 1.0 : 0.3}
      />
    </mesh>
    {/* 商品ボタン列 */}
    {[-0.25, 0, 0.25].map((x, i) => (
      <mesh key={i} position={[x, 1.48, 0.43]}>
        <boxGeometry args={[0.16, 0.22, 0.04]} />
        <meshStandardMaterial color={["#4CC9F0", "#FFD166", "#52D273"][i]} />
      </mesh>
    ))}
    {/* 取り出し口 */}
    <mesh position={[0, 0.48, 0.4]}>
      <boxGeometry args={[0.82, 0.34, 0.05]} />
      <meshStandardMaterial color="#1F2430" />
    </mesh>
  </group>
);

/** 2メートル接近禁止の赤いレーザー／警告ライン */
const DangerLine2m: React.FC<{ z?: number; frame: number; length?: number }> = ({
  z = 0,
  frame,
  length = 8,
}) => {
  const pulse = 0.68 + 0.32 * Math.sin((frame / 30) * 10);
  return (
    <group position={[0, 0.04, z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.18, length]} />
        <meshBasicMaterial color="#FF3B4E" transparent opacity={pulse} />
      </mesh>
      <mesh position={[0, 0.85, 0]}>
        <boxGeometry args={[0.04, 1.7, length]} />
        <meshBasicMaterial color="#FF4D5E" transparent opacity={0.18 * pulse} />
      </mesh>
      {/* 床の警告マーカー */}
      {[-length * 0.35, 0, length * 0.35].map((mz, i) => (
        <mesh key={i} position={[0, 0.06, mz]}>
          <boxGeometry args={[0.38, 0.05, 0.14]} />
          <meshStandardMaterial color="#FF4D5E" emissive="#FF2A40" emissiveIntensity={1.2} />
        </mesh>
      ))}
    </group>
  );
};

/** 遠景のライトアップ観覧車（夕焼け公園の象徴） */
const FerrisWheel: React.FC<{ pos: [number, number, number]; frame: number }> = ({ pos, frame }) => {
  const angle = (frame / 30) * 0.14;
  const spokes = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2);
  return (
    <group position={pos}>
      <mesh position={[-3.3, 5.5, -0.5]} rotation={[0, 0, -0.24]}>
        <boxGeometry args={[0.45, 12, 0.45]} />
        <meshStandardMaterial color="#2A2F44" />
      </mesh>
      <mesh position={[3.3, 5.5, -0.5]} rotation={[0, 0, 0.24]}>
        <boxGeometry args={[0.45, 12, 0.45]} />
        <meshStandardMaterial color="#2A2F44" />
      </mesh>
      <mesh position={[0, 10.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.7, 0.7, 0.8, 16]} />
        <meshStandardMaterial color="#FFE199" emissive="#FFA844" emissiveIntensity={0.9} />
      </mesh>
      <group position={[0, 10.5, 0]} rotation={[0, 0, angle]}>
        <mesh>
          <torusGeometry args={[7.2, 0.22, 10, 40]} />
          <meshStandardMaterial color="#FFE1A8" emissive="#FF9C54" emissiveIntensity={0.85} />
        </mesh>
        <mesh>
          <torusGeometry args={[5.4, 0.1, 8, 32]} />
          <meshStandardMaterial color="#FFD18C" emissive="#FF8C42" emissiveIntensity={0.5} />
        </mesh>
        {spokes.map((a, idx) => (
          <group key={idx} rotation={[0, 0, a]}>
            <mesh position={[0, 3.6, 0]}>
              <boxGeometry args={[0.1, 7.2, 0.1]} />
              <meshStandardMaterial color="#7C839E" />
            </mesh>
            <mesh position={[0, 7.2, 0.28]} rotation={[0, 0, -angle - a]}>
              <boxGeometry args={[0.88, 0.98, 0.72]} />
              <meshStandardMaterial
                color={idx % 2 === 0 ? "#FFD166" : "#FF8FA3"}
                emissive={idx % 2 === 0 ? "#FFAA33" : "#FF5E7E"}
                emissiveIntensity={0.95}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

/** 広場のモブ住民（簡易R6シルエット） */
const CrowdMember: React.FC<{ pos: [number, number, number]; shirt: string; rotY: number }> = ({
  pos,
  shirt,
  rotY,
}) => (
  <group position={pos} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.32, 0]}>
      <boxGeometry args={[0.48, 0.64, 0.26]} />
      <meshStandardMaterial color="#2A3042" roughness={0.8} />
    </mesh>
    <mesh position={[0, 0.96, 0]}>
      <boxGeometry args={[0.56, 0.64, 0.28]} />
      <meshStandardMaterial color={shirt} roughness={0.75} />
    </mesh>
    <mesh position={[0, 1.48, 0]}>
      <boxGeometry args={[0.4, 0.4, 0.4]} />
      <meshStandardMaterial color="#F2CFA9" roughness={0.7} />
    </mesh>
    <mesh position={[0, 1.66, 0]}>
      <boxGeometry args={[0.43, 0.14, 0.43]} />
      <meshStandardMaterial color="#2D2B38" roughness={0.85} />
    </mesh>
  </group>
);

export type StageProps = {
  stage: StageName;
  timeOfDay: TimeOfDay;
  frame: number;
  showDangerLine?: boolean;
  slidingNoteProgress?: number;
  showNotePile?: boolean;
  monitorText?: string;
};

export const TownStage3D: React.FC<StageProps> = ({
  stage,
  timeOfDay,
  frame,
  showDangerLine,
  slidingNoteProgress,
  showNotePile,
  monitorText = "そら",
}) => {
  const preset = TIME_PRESETS[timeOfDay];
  const grassTex = useStudTexture("#578854", "#4A7547", 28);
  const roadTex = useStudTexture("#343A4B", "#2B3140", 20);
  const woodFloorTex = useWoodFloorTexture(14, 6);
  const stoneTex = useStoneTileTexture(18);
  const monitorTex = useSignTexture(
    "#081426",
    "#4CC9F0",
    "町役場・公式 改名端末",
    monitorText,
    "反映時刻：00:00（旧名の記憶は全消去）",
  );
  const gateSignTex = useSignTexture("#18223C", "#FFD666", "この町の公式儀式", "16歳 相性判定式");
  const clockTex = useClockTexture(monitorText === "00:00" ? "00:00" : "23:30");

  const noteColors = ["#FFD166", "#FF8FA3", "#8ECAE6", "#B7E4C7", "#CDB4DB"];

  return (
    <group>
      <fog attach="fog" args={[preset.fogColor, preset.fogNear, preset.fogFar]} />
      <ambientLight color={preset.ambientColor} intensity={preset.ambientIntensity} />
      <hemisphereLight args={[preset.hemiSky, preset.hemiGround, preset.hemiIntensity]} />
      <directionalLight position={preset.sunPos} color={preset.sunColor} intensity={preset.sunIntensity} />

      {/* 共通の空・雲・星・遠景シルエット */}
      <SkyDecor timeOfDay={timeOfDay} frame={frame} />

      {/* 1. 住宅街（TownStreet） */}
      {stage === "TownStreet" ? (
        <group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
            <planeGeometry args={[90, 90]} />
            <meshStandardMaterial map={grassTex} roughness={0.88} />
          </mesh>
          {/* アスファルト道路 */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, -3.5]}>
            <planeGeometry args={[70, 6.8]} />
            <meshStandardMaterial map={roadTex} roughness={0.82} />
          </mesh>
          {/* センターライン（白い破線） */}
          {Array.from({ length: 12 }, (_, i) => (
            <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-22 + i * 4.0, 0.025, -3.5]}>
              <planeGeometry args={[2.0, 0.18]} />
              <meshBasicMaterial color="#E8EDF7" />
            </mesh>
          ))}
          {/* 横断歩道 */}
          {[-5.6, -4.6, -3.6, -2.6, -1.6].map((z, i) => (
            <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.028, z]}>
              <planeGeometry args={[2.8, 0.45]} />
              <meshBasicMaterial color="#DFE6F2" />
            </mesh>
          ))}
          {/* 手前歩道＋縁石 */}
          <mesh position={[0, 0.07, 1.8]}>
            <boxGeometry args={[70, 0.14, 3.8]} />
            <meshStandardMaterial color="#C5CBD8" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.12, -0.08]}>
            <boxGeometry args={[70, 0.18, 0.24]} />
            <meshStandardMaterial color="#9BA3B5" roughness={0.85} />
          </mesh>
          {/* 奥歩道＋縁石 */}
          <mesh position={[0, 0.07, -8.2]}>
            <boxGeometry args={[70, 0.14, 2.8]} />
            <meshStandardMaterial color="#C5CBD8" roughness={0.82} />
          </mesh>
          {/* ディテール住宅群 */}
          <DetailedHouse pos={[-10.5, 0, -13]} wall="#E8C7A8" roof="#7D4339" height={5.2} lampOn={preset.lampOn} />
          <DetailedHouse pos={[-3.4, 0, -13]} wall="#BBD1E8" roof="#3E5470" height={5.8} lampOn={preset.lampOn} />
          <DetailedHouse pos={[3.6, 0, -13]} wall="#EFE0C2" roof="#8A5A42" height={5.4} lampOn={preset.lampOn} />
          <DetailedHouse pos={[10.8, 0, -13]} wall="#D6C4DE" roof="#5B4970" height={5.6} lampOn={preset.lampOn} />

          {/* 白いフェンス・赤いポスト・自動販売機 */}
          <PicketFence pos={[-13, 0.14, -9.4]} count={11} />
          <PicketFence pos={[1.5, 0.14, -9.4]} count={12} />
          <group position={[-6.8, 0.14, -8.7]}>
            <mesh position={[0, 0.55, 0]}>
              <boxGeometry args={[0.14, 1.1, 0.14]} />
              <meshStandardMaterial color="#3A3E4C" />
            </mesh>
            <mesh position={[0, 1.18, 0]}>
              <boxGeometry args={[0.42, 0.54, 0.36]} />
              <meshStandardMaterial color="#D9414E" roughness={0.45} />
            </mesh>
          </group>
          <VendingMachine pos={[7.2, 0.14, -8.9]} lampOn={preset.lampOn} />

          {/* 街灯＆並木 */}
          <StreetLamp pos={[-4.8, 0.14, 2.6]} on={preset.lampOn} />
          <StreetLamp pos={[4.8, 0.14, 2.6]} on={preset.lampOn} flipArm />
          <StreetLamp pos={[-7.5, 0.14, -7.8]} on={preset.lampOn} />
          <BlockyTree pos={[-8.4, 0, -9.8]} planter scale={0.95} />
          <BlockyTree pos={[8.8, 0, -9.8]} planter scale={0.95} />
          {showDangerLine ? <DangerLine2m z={-3.5} frame={frame} length={6.5} /> : null}
        </group>
      ) : null}

      {/* 2. 学校の廊下（SchoolHallway） */}
      {stage === "SchoolHallway" ? (
        <group>
          {/* 木目フローリング床 */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
            <planeGeometry args={[36, 14]} />
            <meshStandardMaterial map={woodFloorTex} roughness={0.58} />
          </mesh>
          {/* 天井＋光る蛍光灯列 */}
          <mesh position={[0, 5.8, -1.0]}>
            <boxGeometry args={[36, 0.2, 14]} />
            <meshStandardMaterial color="#F2F4F8" roughness={0.8} />
          </mesh>
          {[-6, 0, 6].map((lx, i) => (
            <mesh key={i} position={[lx, 5.66, -1.2]}>
              <boxGeometry args={[2.6, 0.08, 0.36]} />
              <meshStandardMaterial color="#FFFFFF" emissive="#EAF4FF" emissiveIntensity={1.6} />
            </mesh>
          ))}
          {/* 奥の壁（ツートン腰板＋上壁） */}
          <mesh position={[0, 3.0, -5.2]}>
            <boxGeometry args={[36, 6.0, 0.4]} />
            <meshStandardMaterial color="#F2F3EE" roughness={0.78} />
          </mesh>
          <mesh position={[0, 0.75, -4.97]}>
            <boxGeometry args={[36, 1.5, 0.08]} />
            <meshStandardMaterial color="#B5C4D6" roughness={0.75} />
          </mesh>
          {/* ディテール付きスクールロッカー列（取っ手・通気スリット） */}
          {Array.from({ length: 10 }, (_, i) => {
            const x = -9 + i * 2.0;
            return (
              <group key={i} position={[x, 0, -4.6]}>
                <mesh position={[0, 1.35, 0]}>
                  <boxGeometry args={[1.76, 2.7, 0.65]} />
                  <meshStandardMaterial color={i % 2 === 0 ? "#6C89AE" : "#7693B8"} roughness={0.52} />
                </mesh>
                {/* 扉の枠線 */}
                <mesh position={[0, 1.35, 0.335]}>
                  <boxGeometry args={[1.56, 2.48, 0.02]} />
                  <meshStandardMaterial color="#587499" roughness={0.55} />
                </mesh>
                {/* 通気スリット */}
                {[2.25, 2.12, 1.99].map((sy, si) => (
                  <mesh key={si} position={[0, sy, 0.35]}>
                    <boxGeometry args={[0.9, 0.05, 0.02]} />
                    <meshStandardMaterial color="#2D3B4F" />
                  </mesh>
                ))}
                {/* 取っ手 */}
                <mesh position={[0.56, 1.35, 0.37]}>
                  <boxGeometry args={[0.08, 0.28, 0.06]} />
                  <meshStandardMaterial color="#D8DEE8" metalness={0.5} />
                </mesh>
              </group>
            );
          })}
          {/* 掲示板（コルクボード＋カラフルなポスター） */}
          <group position={[0, 3.55, -4.94]}>
            <mesh>
              <boxGeometry args={[3.4, 1.45, 0.08]} />
              <meshStandardMaterial color="#7C5438" roughness={0.75} />
            </mesh>
            <mesh position={[0, 0, 0.045]}>
              <boxGeometry args={[3.16, 1.24, 0.03]} />
              <meshStandardMaterial color="#C89B6E" roughness={0.9} />
            </mesh>
            {[
              { x: -0.95, y: 0.12, w: 0.65, h: 0.8, c: "#FFF7D6" },
              { x: -0.1, y: -0.05, w: 0.72, h: 0.85, c: "#D8F0FF" },
              { x: 0.82, y: 0.06, w: 0.8, h: 0.72, c: "#FFE0E9" },
            ].map((p, i) => (
              <mesh key={i} position={[p.x, p.y, 0.07]}>
                <boxGeometry args={[p.w, p.h, 0.02]} />
                <meshStandardMaterial color={p.c} />
              </mesh>
            ))}
          </group>
          {/* サッシ付きの大窓×2 */}
          {[-6.2, 6.2].map((wx, i) => (
            <group key={i} position={[wx, 3.85, -4.94]}>
              <mesh>
                <boxGeometry args={[4.4, 1.9, 0.1]} />
                <meshStandardMaterial color="#FFFFFF" />
              </mesh>
              <mesh position={[0, 0, 0.04]}>
                <boxGeometry args={[4.1, 1.64, 0.05]} />
                <meshStandardMaterial color="#DDF2FF" emissive="#B8DCFF" emissiveIntensity={0.75} />
              </mesh>
              <mesh position={[0, 0, 0.08]}>
                <boxGeometry args={[0.1, 1.66, 0.04]} />
                <meshStandardMaterial color="#E6ECF5" />
              </mesh>
              <mesh position={[0, 0, 0.08]}>
                <boxGeometry args={[4.12, 0.1, 0.04]} />
                <meshStandardMaterial color="#E6ECF5" />
              </mesh>
            </group>
          ))}
          {/* 床に差し込む窓光 */}
          {[-6.2, 6.2].map((wx, i) => (
            <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[wx, 0.015, -1.0]}>
              <planeGeometry args={[3.8, 4.8]} />
              <meshBasicMaterial color="#FFF7DE" transparent opacity={0.2} />
            </mesh>
          ))}
          {showDangerLine ? <DangerLine2m z={0} frame={frame} length={9} /> : null}
        </group>
      ) : null}

      {/* 3. 夕焼けの公園ベンチ（ParkBench） */}
      {stage === "ParkBench" ? (
        <group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
            <planeGeometry args={[95, 95]} />
            <meshStandardMaterial map={grassTex} roughness={0.88} />
          </mesh>
          {/* 公園の砂利道＋レンガ縁石 */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 1.2]}>
            <planeGeometry args={[55, 5.6]} />
            <meshStandardMaterial color="#C8B498" roughness={0.92} />
          </mesh>
          <mesh position={[0, 0.06, -1.65]}>
            <boxGeometry args={[55, 0.12, 0.24]} />
            <meshStandardMaterial color="#9E6A52" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.06, 4.05]}>
            <boxGeometry args={[55, 0.12, 0.24]} />
            <meshStandardMaterial color="#9E6A52" roughness={0.85} />
          </mesh>

          {/* ディテール強化版：スラット木製ベンチ（座板3本＋背板3本＋鋳鉄風アームレスト） */}
          <group position={[0, 0, 0]}>
            {[-0.24, 0, 0.24].map((sz, i) => (
              <mesh key={`seat-${i}`} position={[0, 0.56, sz]}>
                <boxGeometry args={[4.2, 0.09, 0.2]} />
                <meshStandardMaterial color={i === 1 ? "#946242" : "#855436"} roughness={0.78} />
              </mesh>
            ))}
            {[0.86, 1.12, 1.38].map((by, i) => (
              <mesh key={`back-${i}`} position={[0, by, -0.38]}>
                <boxGeometry args={[4.2, 0.19, 0.09]} />
                <meshStandardMaterial color={i === 1 ? "#8A583A" : "#7A4C31"} roughness={0.78} />
              </mesh>
            ))}
            {[-1.85, 0, 1.85].map((lx, i) => (
              <group key={i} position={[lx, 0, 0]}>
                <mesh position={[0, 0.28, -0.28]}>
                  <boxGeometry args={[0.14, 0.56, 0.14]} />
                  <meshStandardMaterial color="#232836" roughness={0.55} />
                </mesh>
                <mesh position={[0, 0.28, 0.28]}>
                  <boxGeometry args={[0.14, 0.56, 0.14]} />
                  <meshStandardMaterial color="#232836" roughness={0.55} />
                </mesh>
                <mesh position={[0, 0.96, -0.39]}>
                  <boxGeometry args={[0.12, 0.96, 0.1]} />
                  <meshStandardMaterial color="#232836" roughness={0.55} />
                </mesh>
                {i !== 1 ? (
                  <mesh position={[0, 0.82, 0.02]}>
                    <boxGeometry args={[0.12, 0.09, 0.72]} />
                    <meshStandardMaterial color="#232836" roughness={0.55} />
                  </mesh>
                ) : null}
              </group>
            ))}
          </group>

          {/* 折り紙メモを滑らせる演出（四つ折り＋リボン調アクセント） */}
          {slidingNoteProgress !== undefined ? (
            <group
              position={[-1.25 + slidingNoteProgress * 2.5, 0.64, 0.08]}
              rotation={[0, slidingNoteProgress * 0.45, 0]}
            >
              <mesh>
                <boxGeometry args={[0.34, 0.035, 0.25]} />
                <meshStandardMaterial color="#FFF4CC" emissive="#FFE082" emissiveIntensity={0.4} />
              </mesh>
              <mesh position={[0, 0.022, 0]}>
                <boxGeometry args={[0.34, 0.01, 0.04]} />
                <meshStandardMaterial color="#FF7B9C" />
              </mesh>
            </group>
          ) : null}

          {/* 100通の折り紙メモが入った木箱＋こぼれ出るカラフルなメモ束 */}
          {showNotePile ? (
            <group position={[0, 0.61, 0.05]}>
              {/* メモ箱 */}
              <mesh position={[-0.45, 0.13, -0.05]}>
                <boxGeometry args={[0.56, 0.26, 0.42]} />
                <meshStandardMaterial color="#C99A6B" roughness={0.8} />
              </mesh>
              <mesh position={[-0.45, 0.13, -0.05]}>
                <boxGeometry args={[0.58, 0.06, 0.44]} />
                <meshStandardMaterial color="#E05A6D" roughness={0.6} />
              </mesh>
              {Array.from({ length: 16 }, (_, i) => (
                <mesh
                  key={i}
                  position={[
                    -0.1 + Math.sin(i * 1.9) * 0.62,
                    0.02 + (i % 5) * 0.03,
                    Math.cos(i * 2.3) * 0.18,
                  ]}
                  rotation={[0, (i * 0.7) % Math.PI, 0]}
                >
                  <boxGeometry args={[0.28, 0.024, 0.22]} />
                  <meshStandardMaterial color={noteColors[i % noteColors.length]} />
                </mesh>
              ))}
            </group>
          ) : null}

          {/* レンガ花壇＆色とりどりのブロック花 */}
          {[-5.2, 5.2].map((fx, i) => (
            <group key={i} position={[fx, 0, -2.8]}>
              <mesh position={[0, 0.2, 0]}>
                <boxGeometry args={[2.8, 0.4, 1.3]} />
                <meshStandardMaterial color="#A36850" roughness={0.85} />
              </mesh>
              <mesh position={[0, 0.42, 0]}>
                <boxGeometry args={[2.4, 0.06, 0.95]} />
                <meshStandardMaterial color="#4A3528" roughness={0.95} />
              </mesh>
              {[-0.8, -0.25, 0.3, 0.85].map((bx, bi) => (
                <group key={bi} position={[bx, 0.56, (bi % 2 - 0.5) * 0.25]}>
                  <mesh position={[0, -0.08, 0]}>
                    <boxGeometry args={[0.08, 0.2, 0.08]} />
                    <meshStandardMaterial color="#4C8C5A" />
                  </mesh>
                  <mesh position={[0, 0.08, 0]}>
                    <boxGeometry args={[0.24, 0.2, 0.24]} />
                    <meshStandardMaterial color={["#FF8FA3", "#FFD166", "#FFFFFF", "#FFAE6B"][bi]} />
                  </mesh>
                </group>
              ))}
            </group>
          ))}

          {/* 公園の柵・ゴミ箱・街灯・木・遠景観覧車 */}
          <PicketFence pos={[-10.5, 0, -4.6]} count={14} />
          <PicketFence pos={[4.5, 0, -4.6]} count={14} />
          <StreetLamp pos={[-4.2, 0, -1.8]} on={preset.lampOn} />
          <StreetLamp pos={[4.2, 0, -1.8]} on={preset.lampOn} flipArm />
          <BlockyTree
            pos={[-8.2, 0, -6.4]}
            leafColors={["#6E5439", "#876340", "#A67749"]}
            scale={1.15}
          />
          <BlockyTree
            pos={[8.8, 0, -6.8]}
            leafColors={["#6A4B38", "#85593C", "#A16E48"]}
            scale={1.1}
          />
          <FerrisWheel pos={[5.5, 0, -24]} frame={frame} />
        </group>
      ) : null}

      {/* 4. 16歳の相性判定式広場（CeremonySquare） */}
      {stage === "CeremonySquare" ? (
        <group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
            <planeGeometry args={[80, 80]} />
            <meshStandardMaterial map={stoneTex} roughness={0.82} />
          </mesh>
          {/* レッドカーペット＋金ポール＆赤ロープ */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 2.5]}>
            <planeGeometry args={[3.6, 14]} />
            <meshStandardMaterial color="#B52B3C" roughness={0.78} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-1.65, 0.025, 2.5]}>
            <planeGeometry args={[0.14, 14]} />
            <meshBasicMaterial color="#F2C94C" />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.65, 0.025, 2.5]}>
            <planeGeometry args={[0.14, 14]} />
            <meshBasicMaterial color="#F2C94C" />
          </mesh>
          {[-2.1, 2.1].map((px) =>
            [0.5, 3.0, 5.5].map((pz) => (
              <mesh key={`${px}-${pz}`} position={[px, 0.55, pz]}>
                <cylinderGeometry args={[0.06, 0.08, 1.1, 10]} />
                <meshStandardMaterial color="#F2C94C" metalness={0.5} roughness={0.35} />
              </mesh>
            )),
          )}
          {/* 判定式の階段付きステージ台座＆装飾ゲート */}
          <group position={[0, 0, -2]}>
            <mesh position={[0, 0.14, 0]}>
              <boxGeometry args={[7.2, 0.28, 3.2]} />
              <meshStandardMaterial color="#D5DCE8" roughness={0.75} />
            </mesh>
            <mesh position={[-2.6, 2.9, 0]}>
              <boxGeometry args={[0.85, 5.6, 1.0]} />
              <meshStandardMaterial color="#E9EEF7" roughness={0.65} />
            </mesh>
            <mesh position={[2.6, 2.9, 0]}>
              <boxGeometry args={[0.85, 5.6, 1.0]} />
              <meshStandardMaterial color="#E9EEF7" roughness={0.65} />
            </mesh>
            <mesh position={[0, 5.65, 0]}>
              <boxGeometry args={[6.6, 0.95, 1.1]} />
              <meshStandardMaterial color="#FFE28A" emissive="#FFB732" emissiveIntensity={1.1} />
            </mesh>
            {/* ゲート上部看板 */}
            <mesh position={[0, 5.65, 0.58]}>
              <planeGeometry args={[4.4, 1.25]} />
              <meshBasicMaterial map={gateSignTex} />
            </mesh>
            {/* 光の判定カーテン */}
            <mesh position={[0, 2.75, 0]}>
              <planeGeometry args={[4.4, 5.0]} />
              <meshBasicMaterial color="#7CFFB2" transparent opacity={0.18} side={THREE.DoubleSide} />
            </mesh>
          </group>
          {/* 見守る群衆モブたち */}
          <CrowdMember pos={[-4.2, 0, 1.2]} shirt="#7DA7D9" rotY={0.7} />
          <CrowdMember pos={[-4.8, 0, 3.0]} shirt="#E892A8" rotY={0.8} />
          <CrowdMember pos={[4.0, 0, 1.0]} shirt="#6EC49B" rotY={-0.7} />
          <CrowdMember pos={[4.6, 0, 2.9]} shirt="#D4A5E6" rotY={-0.8} />
          <CrowdMember pos={[3.5, 0, 4.5]} shirt="#F2B86B" rotY={-0.6} />

          <BlockyTree pos={[-8.8, 0, -6]} planter />
          <BlockyTree pos={[8.8, 0, -6]} planter />
        </group>
      ) : null}

      {/* 5. 町役場地下・改名機ルーム（RegistryRoom） */}
      {stage === "RegistryRoom" ? (
        <group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
            <planeGeometry args={[28, 28]} />
            <meshStandardMaterial map={stoneTex} color="#3A4259" roughness={0.78} />
          </mesh>
          {/* 奥のコンクリートパネル壁 */}
          <mesh position={[0, 4, -5.5]}>
            <boxGeometry args={[28, 8, 0.5]} />
            <meshStandardMaterial color="#181D2E" roughness={0.82} />
          </mesh>
          {/* 壁の電源パイプ＆左右サーバーラック */}
          {[-4.2, 4.2].map((sx, i) => (
            <group key={i} position={[sx, 0, -4.4]}>
              <mesh position={[0, 2.0, 0]}>
                <boxGeometry args={[1.6, 4.0, 1.2]} />
                <meshStandardMaterial color="#202638" roughness={0.55} />
              </mesh>
              {[3.2, 2.5, 1.8, 1.1].map((ly, li) => (
                <mesh key={li} position={[0, ly, 0.62]}>
                  <boxGeometry args={[1.1, 0.14, 0.04]} />
                  <meshStandardMaterial
                    color={li % 2 === 0 ? "#4CC9F0" : "#FF5E74"}
                    emissive={li % 2 === 0 ? "#4CC9F0" : "#FF3B4E"}
                    emissiveIntensity={1.4}
                  />
                </mesh>
              ))}
            </group>
          ))}
          {/* 壁掛けデジタル時計（23:30 / 00:00） */}
          <mesh position={[0, 4.45, -5.2]}>
            <planeGeometry args={[2.2, 1.0]} />
            <meshBasicMaterial map={clockTex} />
          </mesh>
          {/* 床の警戒ライン */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0.4]}>
            <planeGeometry args={[4.4, 0.2]} />
            <meshBasicMaterial color="#F2C94C" />
          </mesh>
          {/* 改名機コンソール本体 */}
          <group position={[0, 0, -2.2]}>
            <mesh position={[0, 1.5, 0]}>
              <boxGeometry args={[3.7, 3.0, 1.3]} />
              <meshStandardMaterial color="#252D42" roughness={0.48} metalness={0.35} />
            </mesh>
            {/* モニターフレーム＋画面 */}
            <mesh position={[0, 2.15, 0.68]}>
              <planeGeometry args={[3.0, 1.5]} />
              <meshBasicMaterial map={monitorTex} />
            </mesh>
            {/* スイッチ台座＋光る赤いボタン＋保護枠 */}
            <mesh position={[0, 0.65, 1.2]}>
              <boxGeometry args={[1.25, 1.3, 0.95]} />
              <meshStandardMaterial color="#1E2436" roughness={0.52} />
            </mesh>
            <mesh position={[0, 1.32, 1.2]}>
              <boxGeometry args={[0.78, 0.08, 0.78]} />
              <meshStandardMaterial color="#F2C94C" roughness={0.5} />
            </mesh>
            <mesh position={[0, 1.43, 1.2]}>
              <cylinderGeometry args={[0.25, 0.29, 0.16, 20]} />
              <meshStandardMaterial color="#FF3B4E" emissive="#FF1E38" emissiveIntensity={2.2} />
            </mesh>
            <pointLight position={[0, 2.1, 1.9]} color="#68C8FF" intensity={6.5} distance={11} />
            <pointLight position={[0, 1.7, 1.5]} color="#FF3B4E" intensity={4.0} distance={6.5} />
          </group>
        </group>
      ) : null}
    </group>
  );
};
