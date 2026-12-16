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
};

export const TIME_PRESETS: Record<TimeOfDay, LightingPreset> = {
  dawn: {
    skyTop: "#131C38",
    skyBottom: "#4D5E8C",
    fogColor: "#293556",
    fogNear: 18,
    fogFar: 58,
    ambientColor: "#6A7FB5",
    ambientIntensity: 0.7,
    sunColor: "#B7C8FF",
    sunIntensity: 1.0,
    sunPos: [-10, 14, 12],
    hemiSky: "#7D95D1",
    hemiGround: "#282D3C",
    hemiIntensity: 0.55,
    lampOn: true,
  },
  morning: {
    skyTop: "#4B86D4",
    skyBottom: "#CFE4FF",
    fogColor: "#BFD6F2",
    fogNear: 24,
    fogFar: 68,
    ambientColor: "#D6E6FF",
    ambientIntensity: 0.9,
    sunColor: "#FFF5DE",
    sunIntensity: 1.55,
    sunPos: [14, 18, 10],
    hemiSky: "#C7E2FF",
    hemiGround: "#6B6F7A",
    hemiIntensity: 0.65,
    lampOn: false,
  },
  day: {
    skyTop: "#3B82D6",
    skyBottom: "#BFE2FF",
    fogColor: "#B6D8F7",
    fogNear: 26,
    fogFar: 74,
    ambientColor: "#FFFFFF",
    ambientIntensity: 0.95,
    sunColor: "#FFFDF4",
    sunIntensity: 1.7,
    sunPos: [10, 24, 12],
    hemiSky: "#D6EDFF",
    hemiGround: "#7B808A",
    hemiIntensity: 0.7,
    lampOn: false,
  },
  sunset: {
    skyTop: "#2E1E4A",
    skyBottom: "#EE865A",
    fogColor: "#B8665C",
    fogNear: 18,
    fogFar: 62,
    ambientColor: "#E8A284",
    ambientIntensity: 0.85,
    sunColor: "#FFB26B",
    sunIntensity: 1.9,
    sunPos: [-16, 8, -18],
    hemiSky: "#FF9F73",
    hemiGround: "#3B2838",
    hemiIntensity: 0.7,
    lampOn: true,
  },
  night: {
    skyTop: "#080D1F",
    skyBottom: "#1A274A",
    fogColor: "#111A33",
    fogNear: 14,
    fogFar: 50,
    ambientColor: "#485E94",
    ambientIntensity: 0.58,
    sunColor: "#9AB6FF",
    sunIntensity: 0.7,
    sunPos: [-12, 18, -10],
    hemiSky: "#3E548A",
    hemiGround: "#151926",
    hemiIntensity: 0.45,
    lampOn: true,
  },
  registry_dark: {
    skyTop: "#090B14",
    skyBottom: "#141828",
    fogColor: "#0D101C",
    fogNear: 10,
    fogFar: 36,
    ambientColor: "#45537A",
    ambientIntensity: 0.5,
    sunColor: "#8FA8E8",
    sunIntensity: 0.6,
    sunPos: [4, 10, 6],
    hemiSky: "#3B4A70",
    hemiGround: "#10121C",
    hemiIntensity: 0.4,
    lampOn: true,
  },
};

/** Roblox風の控えめなスタッド（丸い凹凸）地面テクスチャ */
function useStudTexture(baseColor: string, dotColor: string, repeat: number): THREE.CanvasTexture {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = dotColor;
    for (const y of [32, 96]) {
      for (const x of [32, 96]) {
        ctx.beginPath();
        ctx.arc(x, y, 14, 0, Math.PI * 2);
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

/** 改名機モニター画面のCanvasテクスチャ */
function useMonitorTexture(displayText: string): THREE.CanvasTexture {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#081426";
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = "#4CC9F0";
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 236);
    ctx.fillStyle = "#7AD7FF";
    ctx.font = '700 28px "Noto Sans JP", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("町役場・公式 改名端末", 256, 62);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = '900 76px "Noto Sans JP", sans-serif';
    ctx.fillText(displayText, 256, 158);
    ctx.fillStyle = "#FF6B7A";
    ctx.font = '700 24px "Noto Sans JP", sans-serif';
    ctx.fillText("反映時刻：00:00（旧名の記憶は全消去）", 256, 218);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [displayText]);
}

/** 街灯 */
const StreetLamp: React.FC<{ pos: [number, number, number]; on: boolean }> = ({ pos, on }) => (
  <group position={pos}>
    <mesh position={[0, 2.2, 0]}>
      <cylinderGeometry args={[0.07, 0.1, 4.4, 10]} />
      <meshStandardMaterial color="#272D3D" roughness={0.6} />
    </mesh>
    <mesh position={[0, 4.45, 0]}>
      <boxGeometry args={[0.42, 0.42, 0.42]} />
      <meshStandardMaterial
        color={on ? "#FFE199" : "#9AA3B5"}
        emissive={on ? "#FFA93A" : "#000000"}
        emissiveIntensity={on ? 1.8 : 0}
      />
    </mesh>
    {on ? <pointLight position={[0, 4.1, 0]} color="#FFC266" intensity={7} distance={13} decay={1.8} /> : null}
  </group>
);

/** Roblox風ブロック木 */
const BlockyTree: React.FC<{ pos: [number, number, number]; leafColor?: string; scale?: number }> = ({
  pos,
  leafColor = "#4C8C5A",
  scale = 1,
}) => (
  <group position={pos} scale={scale}>
    <mesh position={[0, 1.1, 0]}>
      <boxGeometry args={[0.5, 2.2, 0.5]} />
      <meshStandardMaterial color="#6D4C3D" roughness={0.85} />
    </mesh>
    <mesh position={[0, 2.7, 0]}>
      <boxGeometry args={[2.2, 1.6, 2.2]} />
      <meshStandardMaterial color={leafColor} roughness={0.78} />
    </mesh>
    <mesh position={[0, 3.8, 0]}>
      <boxGeometry args={[1.5, 1.0, 1.5]} />
      <meshStandardMaterial color={leafColor} roughness={0.78} />
    </mesh>
  </group>
);

/** 2メートル接近禁止の赤いレーザー／警告ライン */
const DangerLine2m: React.FC<{ z?: number; frame: number; length?: number }> = ({
  z = 0,
  frame,
  length = 8,
}) => {
  const pulse = 0.65 + 0.35 * Math.sin((frame / 30) * 10);
  return (
    <group position={[0, 0.04, z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.16, length]} />
        <meshBasicMaterial color="#FF3B4E" transparent opacity={pulse} />
      </mesh>
      <mesh position={[0, 0.8, 0]}>
        <boxGeometry args={[0.04, 1.6, length]} />
        <meshBasicMaterial color="#FF4D5E" transparent opacity={0.18 * pulse} />
      </mesh>
    </group>
  );
};

/** 遠景のライトアップ観覧車（夕焼け公園の象徴） */
const FerrisWheel: React.FC<{ pos: [number, number, number]; frame: number }> = ({ pos, frame }) => {
  const angle = (frame / 30) * 0.14;
  const spokes = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2);
  return (
    <group position={pos}>
      {/* 支柱 */}
      <mesh position={[-3.2, 5.5, -0.5]} rotation={[0, 0, -0.24]}>
        <boxGeometry args={[0.45, 12, 0.45]} />
        <meshStandardMaterial color="#2D3145" />
      </mesh>
      <mesh position={[3.2, 5.5, -0.5]} rotation={[0, 0, 0.24]}>
        <boxGeometry args={[0.45, 12, 0.45]} />
        <meshStandardMaterial color="#2D3145" />
      </mesh>
      {/* 回転輪 */}
      <group position={[0, 10.5, 0]} rotation={[0, 0, angle]}>
        <mesh>
          <torusGeometry args={[7.2, 0.22, 10, 40]} />
          <meshStandardMaterial color="#FFE1A8" emissive="#FF9C54" emissiveIntensity={0.8} />
        </mesh>
        {spokes.map((a, idx) => (
          <group key={idx} rotation={[0, 0, a]}>
            <mesh position={[0, 3.6, 0]}>
              <boxGeometry args={[0.1, 7.2, 0.1]} />
              <meshStandardMaterial color="#7C839E" />
            </mesh>
            <mesh position={[0, 7.2, 0.25]} rotation={[0, 0, -angle - a]}>
              <boxGeometry args={[0.85, 0.95, 0.7]} />
              <meshStandardMaterial
                color={idx % 2 === 0 ? "#FFD166" : "#FF8FA3"}
                emissive={idx % 2 === 0 ? "#FFAA33" : "#FF5E7E"}
                emissiveIntensity={0.9}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

export type StageProps = {
  stage: StageName;
  timeOfDay: TimeOfDay;
  frame: number;
  showDangerLine?: boolean;
  slidingNoteProgress?: number; // 0..1 でベンチ上を滑る折り紙メモ
  showNotePile?: boolean;
  monitorText?: string;
  clockText?: string;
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
  const grassTex = useStudTexture("#5C8D58", "#4E7A4B", 24);
  const roadTex = useStudTexture("#3A4052", "#313747", 18);
  const tileTex = useStudTexture("#D9DEE8", "#C8CFDE", 16);
  const stoneTex = useStudTexture("#8C92A4", "#7C8294", 18);
  const monitorTex = useMonitorTexture(monitorText);

  const noteColors = ["#FFD166", "#FF8FA3", "#8ECAE6", "#B7E4C7", "#CDB4DB"];

  return (
    <group>
      {/* ライティング＆フォグ */}
      <fog attach="fog" args={[preset.fogColor, preset.fogNear, preset.fogFar]} />
      <ambientLight color={preset.ambientColor} intensity={preset.ambientIntensity} />
      <hemisphereLight
        args={[preset.hemiSky, preset.hemiGround, preset.hemiIntensity]}
      />
      <directionalLight
        position={preset.sunPos}
        color={preset.sunColor}
        intensity={preset.sunIntensity}
      />

      {/* 1. 住宅街（TownStreet） */}
      {stage === "TownStreet" ? (
        <group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
            <planeGeometry args={[80, 80]} />
            <meshStandardMaterial map={grassTex} roughness={0.85} />
          </mesh>
          {/* 道路（+0.01 でZファイティング防止） */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -4]}>
            <planeGeometry args={[60, 7]} />
            <meshStandardMaterial map={roadTex} roughness={0.8} />
          </mesh>
          {/* 歩道 */}
          <mesh position={[0, 0.06, 1.5]}>
            <boxGeometry args={[60, 0.12, 3.6]} />
            <meshStandardMaterial color="#B9C0CE" roughness={0.8} />
          </mesh>
          {/* ブロック住宅群（奥） */}
          {[
            { x: -11, c: "#E8C7A8", roof: "#7A453B", h: 5.2 },
            { x: -4.2, c: "#C4D7E8", roof: "#3F5470", h: 6.0 },
            { x: 3.4, c: "#EAD9B7", roof: "#8A5B44", h: 5.5 },
            { x: 10.6, c: "#D4C2DC", roof: "#5B4A6E", h: 5.8 },
          ].map((h, i) => (
            <group key={i} position={[h.x, 0, -13]}>
              <mesh position={[0, h.h / 2, 0]}>
                <boxGeometry args={[5.4, h.h, 4.8]} />
                <meshStandardMaterial color={h.c} roughness={0.78} />
              </mesh>
              <mesh position={[0, h.h + 0.45, 0]}>
                <boxGeometry args={[6.0, 0.9, 5.4]} />
                <meshStandardMaterial color={h.roof} roughness={0.75} />
              </mesh>
              {/* 光る窓 */}
              {[-1.3, 1.3].map((wx, wi) => (
                <mesh key={wi} position={[wx, h.h * 0.55, 2.43]}>
                  <boxGeometry args={[1.1, 1.2, 0.06]} />
                  <meshStandardMaterial
                    color={preset.lampOn ? "#FFE29A" : "#8FA9C9"}
                    emissive={preset.lampOn ? "#FFAE42" : "#000000"}
                    emissiveIntensity={preset.lampOn ? 0.9 : 0}
                  />
                </mesh>
              ))}
            </group>
          ))}
          <StreetLamp pos={[-4.5, 0, 2.4]} on={preset.lampOn} />
          <StreetLamp pos={[4.5, 0, 2.4]} on={preset.lampOn} />
          <BlockyTree pos={[-8.5, 0, -8.5]} />
          <BlockyTree pos={[8.2, 0, -8.5]} />
          {showDangerLine ? <DangerLine2m z={-3.5} frame={frame} length={6} /> : null}
        </group>
      ) : null}

      {/* 2. 学校の廊下（SchoolHallway） */}
      {stage === "SchoolHallway" ? (
        <group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
            <planeGeometry args={[34, 14]} />
            <meshStandardMaterial map={tileTex} roughness={0.6} />
          </mesh>
          {/* 奥の壁（ロッカー列） */}
          <mesh position={[0, 3.2, -5.2]}>
            <boxGeometry args={[34, 6.4, 0.4]} />
            <meshStandardMaterial color="#E9EDF5" roughness={0.75} />
          </mesh>
          {/* ロッカー */}
          {Array.from({ length: 10 }, (_, i) => (
            <mesh key={i} position={[-9 + i * 2.0, 1.3, -4.65]}>
              <boxGeometry args={[1.7, 2.6, 0.6]} />
              <meshStandardMaterial color="#7C96B8" roughness={0.55} />
            </mesh>
          ))}
          {/* 大きな窓枠（光が差し込む） */}
          {[-6, 0, 6].map((wx, i) => (
            <mesh key={i} position={[wx, 3.9, -4.96]}>
              <boxGeometry args={[4.2, 1.8, 0.08]} />
              <meshStandardMaterial
                color="#DDF1FF"
                emissive="#B8DCFF"
                emissiveIntensity={0.65}
              />
            </mesh>
          ))}
          {/* 床に落ちる窓光の帯 */}
          {[-6, 0, 6].map((wx, i) => (
            <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[wx, 0.015, -1.2]}>
              <planeGeometry args={[3.6, 4.4]} />
              <meshBasicMaterial color="#FFF7DE" transparent opacity={0.18} />
            </mesh>
          ))}
          {showDangerLine ? <DangerLine2m z={0} frame={frame} length={9} /> : null}
        </group>
      ) : null}

      {/* 3. 夕焼けの公園ベンチ（ParkBench） */}
      {stage === "ParkBench" ? (
        <group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
            <planeGeometry args={[90, 90]} />
            <meshStandardMaterial map={grassTex} roughness={0.85} />
          </mesh>
          {/* 公園の砂利道 */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 1.2]}>
            <planeGeometry args={[50, 5.5]} />
            <meshStandardMaterial color="#C8B69E" roughness={0.9} />
          </mesh>
          {/* 長い木製ベンチ（左右端 2.6m 離れて座れる） */}
          <group position={[0, 0, 0]}>
            <mesh position={[0, 0.56, 0]}>
              <boxGeometry args={[4.2, 0.14, 0.9]} />
              <meshStandardMaterial color="#8B5A3C" roughness={0.78} />
            </mesh>
            <mesh position={[0, 1.12, -0.38]}>
              <boxGeometry args={[4.2, 0.72, 0.12]} />
              <meshStandardMaterial color="#7C4E33" roughness={0.78} />
            </mesh>
            {[-1.7, 0, 1.7].map((lx, i) => (
              <mesh key={i} position={[lx, 0.28, 0]}>
                <boxGeometry args={[0.18, 0.56, 0.76]} />
                <meshStandardMaterial color="#2C303D" roughness={0.6} />
              </mesh>
            ))}
          </group>

          {/* ベンチ上を滑る折り紙メモ */}
          {slidingNoteProgress !== undefined ? (
            <mesh
              position={[-1.35 + slidingNoteProgress * 2.7, 0.66, 0.08]}
              rotation={[0, slidingNoteProgress * 0.4, 0]}
            >
              <boxGeometry args={[0.32, 0.03, 0.24]} />
              <meshStandardMaterial color="#FFF3C4" emissive="#FFE082" emissiveIntensity={0.35} />
            </mesh>
          ) : null}

          {/* 積み上がる折り紙メモの束 */}
          {showNotePile ? (
            <group position={[0, 0.64, 0.05]}>
              {Array.from({ length: 14 }, (_, i) => (
                <mesh
                  key={i}
                  position={[
                    Math.sin(i * 1.9) * 0.65,
                    (i % 5) * 0.032,
                    Math.cos(i * 2.3) * 0.16,
                  ]}
                  rotation={[0, (i * 0.7) % Math.PI, 0]}
                >
                  <boxGeometry args={[0.28, 0.025, 0.22]} />
                  <meshStandardMaterial color={noteColors[i % noteColors.length]} />
                </mesh>
              ))}
            </group>
          ) : null}

          <StreetLamp pos={[-4.2, 0, -1.6]} on={preset.lampOn} />
          <StreetLamp pos={[4.2, 0, -1.6]} on={preset.lampOn} />
          <BlockyTree pos={[-8, 0, -6]} leafColor="#786342" scale={1.15} />
          <BlockyTree pos={[8.5, 0, -6.5]} leafColor="#7D5C3E" scale={1.1} />
          {/* 遠景の観覧車 */}
          <FerrisWheel pos={[6, 0, -24]} frame={frame} />
        </group>
      ) : null}

      {/* 4. 16歳の相性判定式広場（CeremonySquare） */}
      {stage === "CeremonySquare" ? (
        <group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
            <planeGeometry args={[70, 70]} />
            <meshStandardMaterial map={stoneTex} roughness={0.8} />
          </mesh>
          {/* 光る相性判定ゲート */}
          <group position={[0, 0, -2]}>
            <mesh position={[-2.6, 2.8, 0]}>
              <boxGeometry args={[0.7, 5.6, 0.9]} />
              <meshStandardMaterial color="#E6EBF5" />
            </mesh>
            <mesh position={[2.6, 2.8, 0]}>
              <boxGeometry args={[0.7, 5.6, 0.9]} />
              <meshStandardMaterial color="#E6EBF5" />
            </mesh>
            <mesh position={[0, 5.5, 0]}>
              <boxGeometry args={[6.2, 0.85, 1.0]} />
              <meshStandardMaterial
                color="#FFE28A"
                emissive="#FFB732"
                emissiveIntensity={1.2}
              />
            </mesh>
            {/* ゲートの光のカーテン */}
            <mesh position={[0, 2.7, 0]}>
              <planeGeometry args={[4.5, 5.0]} />
              <meshBasicMaterial color="#7CFFB2" transparent opacity={0.18} side={THREE.DoubleSide} />
            </mesh>
          </group>
          <BlockyTree pos={[-9, 0, -6]} />
          <BlockyTree pos={[9, 0, -6]} />
        </group>
      ) : null}

      {/* 5. 町役場地下・改名機ルーム（RegistryRoom） */}
      {stage === "RegistryRoom" ? (
        <group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
            <planeGeometry args={[28, 28]} />
            <meshStandardMaterial color="#1B2030" roughness={0.75} />
          </mesh>
          <mesh position={[0, 4, -5.5]}>
            <boxGeometry args={[28, 8, 0.5]} />
            <meshStandardMaterial color="#161A28" roughness={0.8} />
          </mesh>
          {/* 改名機本体コンソール */}
          <group position={[0, 0, -2.2]}>
            <mesh position={[0, 1.4, 0]}>
              <boxGeometry args={[3.4, 2.8, 1.2]} />
              <meshStandardMaterial color="#252C40" roughness={0.5} metalness={0.35} />
            </mesh>
            {/* モニター画面 */}
            <mesh position={[0, 2.15, 0.63]}>
              <planeGeometry args={[2.8, 1.4]} />
              <meshBasicMaterial map={monitorTex} />
            </mesh>
            {/* 台座＋光る赤いスイッチ */}
            <mesh position={[0, 0.65, 1.15]}>
              <boxGeometry args={[1.1, 1.3, 0.9]} />
              <meshStandardMaterial color="#1F2435" roughness={0.55} />
            </mesh>
            <mesh position={[0, 1.36, 1.15]}>
              <cylinderGeometry args={[0.24, 0.28, 0.14, 20]} />
              <meshStandardMaterial
                color="#FF3B4E"
                emissive="#FF1E38"
                emissiveIntensity={2.0}
              />
            </mesh>
            <pointLight position={[0, 2.1, 1.8]} color="#68C8FF" intensity={6} distance={10} />
            <pointLight position={[0, 1.6, 1.4]} color="#FF3B4E" intensity={3.5} distance={6} />
          </group>
        </group>
      ) : null}
    </group>
  );
};
