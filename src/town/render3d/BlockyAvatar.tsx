import React, { useMemo } from "react";
import * as THREE from "three";

export type Expression = "neutral" | "happy" | "sad" | "shock" | "blush" | "cry" | "determined";
export type Pose =
  | "idle"
  | "walk"
  | "run"
  | "sit"
  | "slideNote"
  | "reachOut"
  | "shock"
  | "cry"
  | "lantern";

export type BadgeState = "normal" | "danger" | "gold" | "hidden";

export type CharacterStyle = {
  skin: string;
  shirt: string;
  pants: string;
  hair: string;
  hairStyle: "short" | "bob" | "hat_coat" | "slick";
  accent?: string;
  hasLantern?: boolean;
};

export const CHARACTER_PRESETS: Record<string, CharacterStyle> = {
  Noah: {
    skin: "#F4D5B8",
    shirt: "#1D2847",
    pants: "#13192C",
    hair: "#1F2433",
    hairStyle: "hat_coat",
    accent: "#F5B841",
    hasLantern: true,
  },
  Haru: {
    skin: "#F6D4B1",
    shirt: "#5E9ED6",
    pants: "#23304A",
    hair: "#1E222E",
    hairStyle: "short",
    accent: "#DCEEFF",
  },
  Haruka: {
    skin: "#FCE0C6",
    shirt: "#F4E8D4",
    pants: "#523B4B",
    hair: "#6B442E",
    hairStyle: "bob",
    accent: "#E05A6D",
  },
  Ren: {
    skin: "#F3D3B3",
    shirt: "#4B5566",
    pants: "#202530",
    hair: "#4A5262",
    hairStyle: "slick",
    accent: "#9BA7BC",
  },
  MobSakura: {
    skin: "#FADCC2",
    shirt: "#EC8FA6",
    pants: "#3A3F54",
    hair: "#4A3128",
    hairStyle: "bob",
  },
  MobRiku: {
    skin: "#F2CFA9",
    shirt: "#62B58F",
    pants: "#2E3A4A",
    hair: "#2A2B36",
    hairStyle: "short",
  },
};

/** 表情をクリーンな2D Canvasテクスチャとして生成（決定論的・キャッシュ付き） */
const faceCache = new Map<string, THREE.CanvasTexture>();
function getFaceTexture(expr: Expression, skin: string): THREE.CanvasTexture {
  const key = `${expr}:${skin}`;
  const cached = faceCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = skin;
  ctx.fillRect(0, 0, 256, 256);

  // 赤面（blush / happy）
  if (expr === "blush" || expr === "happy") {
    ctx.fillStyle = expr === "blush" ? "rgba(255, 105, 130, 0.45)" : "rgba(255, 120, 140, 0.25)";
    ctx.beginPath();
    ctx.ellipse(72, 152, 24, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(184, 152, 24, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 目
  ctx.fillStyle = "#1B1E28";
  ctx.strokeStyle = "#1B1E28";
  ctx.lineWidth = 10;
  ctx.lineCap = "round";

  if (expr === "happy") {
    ctx.beginPath();
    ctx.arc(88, 122, 18, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(168, 122, 18, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else if (expr === "cry") {
    ctx.beginPath();
    ctx.arc(88, 124, 16, Math.PI * 0.1, Math.PI * 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(168, 124, 16, Math.PI * 0.1, Math.PI * 0.9);
    ctx.stroke();
    // 涙
    ctx.fillStyle = "#7AD7FF";
    ctx.beginPath();
    ctx.ellipse(78, 154, 7, 15, 0.15, 0, Math.PI * 2);
    ctx.ellipse(178, 154, 7, 15, -0.15, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const r = expr === "shock" ? 16 : 13;
    ctx.beginPath();
    ctx.arc(88, 118, r, 0, Math.PI * 2);
    ctx.arc(168, 118, r, 0, Math.PI * 2);
    ctx.fill();
    // 瞳ハイライト
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(83, 113, 4.5, 0, Math.PI * 2);
    ctx.arc(163, 113, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 眉
  ctx.strokeStyle = "#1B1E28";
  ctx.lineWidth = 7;
  if (expr === "sad" || expr === "cry") {
    ctx.beginPath();
    ctx.moveTo(66, 94);
    ctx.lineTo(104, 86);
    ctx.moveTo(190, 94);
    ctx.lineTo(152, 86);
    ctx.stroke();
  } else if (expr === "determined") {
    ctx.beginPath();
    ctx.moveTo(66, 86);
    ctx.lineTo(106, 96);
    ctx.moveTo(190, 86);
    ctx.lineTo(150, 96);
    ctx.stroke();
  }

  // 口
  ctx.strokeStyle = "#2A1F24";
  ctx.lineWidth = 8;
  if (expr === "happy" || expr === "blush") {
    ctx.beginPath();
    ctx.arc(128, 154, 22, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  } else if (expr === "sad" || expr === "cry") {
    ctx.beginPath();
    ctx.arc(128, 182, 20, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
  } else if (expr === "shock") {
    ctx.fillStyle = "#2A1F24";
    ctx.beginPath();
    ctx.ellipse(128, 168, 14, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(110, 164);
    ctx.lineTo(146, 164);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  faceCache.set(key, tex);
  return tex;
}

/** 頭上ひらがな名前バッジ（Billboard風3Dスプライト） */
const badgeCache = new Map<string, THREE.CanvasTexture>();
function getBadgeTexture(
  label: string,
  state: Exclude<BadgeState, "hidden">,
  highlight?: string[],
): THREE.CanvasTexture {
  const key = `${label}|${state}|${(highlight ?? []).join(",")}`;
  const cached = badgeCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 176;
  const ctx = canvas.getContext("2d")!;

  const palette =
    state === "danger"
      ? { bg: "rgba(92, 16, 28, 0.92)", border: "#FF4D5E", base: "#FFE2E6" }
      : state === "gold"
        ? { bg: "rgba(86, 62, 12, 0.94)", border: "#FFD666", base: "#FFF6D6" }
        : { bg: "rgba(18, 24, 44, 0.90)", border: "#C9D8FF", base: "#FFFFFF" };

  // 角丸背景
  const r = 34;
  ctx.fillStyle = palette.bg;
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(14, 14, 484, 148, r);
  ctx.fill();
  ctx.stroke();

  // 文字を1文字ずつ描画（共通文字を赤強調）
  const chars = Array.from(label);
  const hiSet = new Set(highlight ?? []);
  const fontSize = chars.length > 4 ? 62 : 76;
  ctx.font = `900 ${fontSize}px "Noto Sans JP", sans-serif`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";

  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalW = widths.reduce((a, b) => a + b, 0) + Math.max(0, chars.length - 1) * 4;
  let x = (512 - totalW) / 2;

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const w = widths[i];
    const cx = x + w / 2;
    if (hiSet.has(ch)) {
      ctx.fillStyle = "rgba(255, 77, 94, 0.28)";
      ctx.beginPath();
      ctx.roundRect(x - 4, 34, w + 8, 108, 14);
      ctx.fill();
      ctx.fillStyle = "#FF4D5E";
    } else {
      ctx.fillStyle = palette.base;
    }
    ctx.fillText(ch, cx, 92);
    x += w + 4;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  badgeCache.set(key, tex);
  return tex;
}

export type BlockyAvatarProps = {
  preset: string;
  position: [number, number, number];
  rotationY: number;
  pose: Pose;
  expression?: Expression;
  frame: number;
  badge?: {
    label: string;
    state: BadgeState;
    highlight?: string[];
  };
};

export const BlockyAvatar: React.FC<BlockyAvatarProps> = ({
  preset,
  position,
  rotationY,
  pose,
  expression = "neutral",
  frame,
  badge,
}) => {
  const style = CHARACTER_PRESETS[preset] ?? CHARACTER_PRESETS.Haru;
  const t = frame / 30;

  const faceTex = useMemo(() => getFaceTexture(expression, style.skin), [expression, style.skin]);
  const badgeTex = useMemo(() => {
    if (!badge || badge.state === "hidden" || !badge.label) return null;
    return getBadgeTexture(badge.label, badge.state, badge.highlight);
  }, [badge]);

  // 決定論的ポーズ角度
  let leftArmX = 0;
  let rightArmX = 0;
  let leftLegX = 0;
  let rightLegX = 0;
  let headX = 0;
  let bodyYOffset = 0;

  if (pose === "idle") {
    const b = Math.sin(t * 2.2) * 0.04;
    leftArmX = b;
    rightArmX = -b;
  } else if (pose === "walk" || pose === "run") {
    const freq = pose === "run" ? 11.5 : 6.8;
    const amp = pose === "run" ? 0.78 : 0.46;
    const s = Math.sin(t * freq) * amp;
    leftArmX = s;
    rightArmX = -s;
    leftLegX = -s;
    rightLegX = s;
    bodyYOffset = Math.abs(Math.sin(t * freq)) * (pose === "run" ? 0.09 : 0.045);
  } else if (pose === "sit") {
    leftLegX = -1.35;
    rightLegX = -1.35;
    leftArmX = -0.25;
    rightArmX = -0.25;
    bodyYOffset = -0.22;
  } else if (pose === "slideNote") {
    const push = Math.min(1, t / 0.9);
    leftLegX = -1.35;
    rightLegX = -1.35;
    rightArmX = -1.15 * push;
    leftArmX = -0.2;
    bodyYOffset = -0.22;
  } else if (pose === "reachOut") {
    const reach = Math.min(1, t / 0.8);
    rightArmX = -1.42 * reach;
  } else if (pose === "shock") {
    leftArmX = -2.1;
    rightArmX = -2.1;
    headX = -0.18;
  } else if (pose === "cry") {
    headX = 0.38;
    leftArmX = -0.75;
    rightArmX = -0.75;
    bodyYOffset = -0.22;
    leftLegX = -1.35;
    rightLegX = -1.35;
  } else if (pose === "lantern") {
    rightArmX = -1.05 + Math.sin(t * 1.7) * 0.05;
    leftArmX = 0.08;
  }

  const dangerPulse = badge?.state === "danger" ? 1 + Math.sin(t * 9) * 0.06 : 1;

  return (
    <group position={[position[0], position[1] + bodyYOffset, position[2]]} rotation={[0, rotationY, 0]}>
      {/* 足元の影（Zファイティング回避の +0.02 オフセット） */}
      <mesh position={[0, 0.02 - bodyYOffset, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.42, 24]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.32} />
      </mesh>

      {/* 左脚（股関節ピボット y=0.62） */}
      <group position={[-0.15, 0.62, 0]} rotation={[leftLegX, 0, 0]}>
        <mesh position={[0, -0.31, 0]}>
          <boxGeometry args={[0.26, 0.62, 0.28]} />
          <meshStandardMaterial color={style.pants} roughness={0.72} />
        </mesh>
      </group>

      {/* 右脚 */}
      <group position={[0.15, 0.62, 0]} rotation={[rightLegX, 0, 0]}>
        <mesh position={[0, -0.31, 0]}>
          <boxGeometry args={[0.26, 0.62, 0.28]} />
          <meshStandardMaterial color={style.pants} roughness={0.72} />
        </mesh>
      </group>

      {/* 胴体（R6ブロック） */}
      <mesh position={[0, 0.95, 0]}>
        <boxGeometry args={[0.58, 0.64, 0.3]} />
        <meshStandardMaterial color={style.shirt} roughness={0.68} />
      </mesh>

      {/* 衣装アクセント（リボン／ネクタイ／コート裾） */}
      {style.accent && style.hairStyle === "bob" ? (
        <mesh position={[0, 1.15, 0.165]}>
          <boxGeometry args={[0.18, 0.09, 0.04]} />
          <meshStandardMaterial color={style.accent} roughness={0.5} />
        </mesh>
      ) : null}
      {style.hairStyle === "hat_coat" ? (
        <mesh position={[0, 0.56, 0]}>
          <boxGeometry args={[0.62, 0.42, 0.34]} />
          <meshStandardMaterial color={style.shirt} roughness={0.75} />
        </mesh>
      ) : null}

      {/* 左腕（肩ピボット y=1.24） */}
      <group position={[-0.42, 1.24, 0]} rotation={[leftArmX, 0, 0]}>
        <mesh position={[0, -0.28, 0]}>
          <boxGeometry args={[0.24, 0.6, 0.26]} />
          <meshStandardMaterial color={style.shirt} roughness={0.68} />
        </mesh>
        <mesh position={[0, -0.56, 0]}>
          <boxGeometry args={[0.22, 0.12, 0.24]} />
          <meshStandardMaterial color={style.skin} roughness={0.6} />
        </mesh>
      </group>

      {/* 右腕（ノアはランタン保持） */}
      <group position={[0.42, 1.24, 0]} rotation={[rightArmX, 0, 0]}>
        <mesh position={[0, -0.28, 0]}>
          <boxGeometry args={[0.24, 0.6, 0.26]} />
          <meshStandardMaterial color={style.shirt} roughness={0.68} />
        </mesh>
        <mesh position={[0, -0.56, 0]}>
          <boxGeometry args={[0.22, 0.12, 0.24]} />
          <meshStandardMaterial color={style.skin} roughness={0.6} />
        </mesh>
        {style.hasLantern ? (
          <group position={[0, -0.74, 0.14]} rotation={[-rightArmX, 0, 0]}>
            <mesh position={[0, 0.14, 0]}>
              <cylinderGeometry args={[0.02, 0.02, 0.14, 8]} />
              <meshStandardMaterial color="#2C2F3A" metalness={0.6} roughness={0.4} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.18, 0.24, 0.18]} />
              <meshStandardMaterial
                color="#FFD066"
                emissive="#FF9E2C"
                emissiveIntensity={2.2}
                roughness={0.2}
              />
            </mesh>
            <mesh position={[0, 0.13, 0]}>
              <boxGeometry args={[0.22, 0.04, 0.22]} />
              <meshStandardMaterial color="#232632" metalness={0.5} />
            </mesh>
            <mesh position={[0, -0.13, 0]}>
              <boxGeometry args={[0.22, 0.04, 0.22]} />
              <meshStandardMaterial color="#232632" metalness={0.5} />
            </mesh>
            <pointLight color="#FFB84D" intensity={6.5} distance={9} decay={1.8} />
          </group>
        ) : null}
      </group>

      {/* 頭（R6角丸風ヘッド＋前面表情パネル＋髪型/帽子） */}
      <group position={[0, 1.48, 0]} rotation={[headX, 0, 0]}>
        <mesh>
          <boxGeometry args={[0.42, 0.42, 0.42]} />
          <meshStandardMaterial color={style.skin} roughness={0.6} />
        </mesh>
        {/* 表情デカール面 */}
        <mesh position={[0, 0, 0.215]}>
          <planeGeometry args={[0.4, 0.4]} />
          <meshBasicMaterial map={faceTex} />
        </mesh>

        {/* 髪型パーツ */}
        {style.hairStyle === "short" ? (
          <group>
            <mesh position={[0, 0.2, -0.02]}>
              <boxGeometry args={[0.46, 0.14, 0.46]} />
              <meshStandardMaterial color={style.hair} roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.02, -0.21]}>
              <boxGeometry args={[0.45, 0.34, 0.08]} />
              <meshStandardMaterial color={style.hair} roughness={0.8} />
            </mesh>
          </group>
        ) : null}

        {style.hairStyle === "slick" ? (
          <group>
            <mesh position={[0, 0.22, -0.02]}>
              <boxGeometry args={[0.46, 0.15, 0.46]} />
              <meshStandardMaterial color={style.hair} roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.02, -0.21]}>
              <boxGeometry args={[0.44, 0.36, 0.08]} />
              <meshStandardMaterial color={style.hair} roughness={0.7} />
            </mesh>
          </group>
        ) : null}

        {style.hairStyle === "bob" ? (
          <group>
            <mesh position={[0, 0.21, -0.02]}>
              <boxGeometry args={[0.48, 0.14, 0.48]} />
              <meshStandardMaterial color={style.hair} roughness={0.78} />
            </mesh>
            <mesh position={[0, -0.08, -0.22]}>
              <boxGeometry args={[0.48, 0.54, 0.1]} />
              <meshStandardMaterial color={style.hair} roughness={0.78} />
            </mesh>
            <mesh position={[-0.23, -0.06, 0]}>
              <boxGeometry args={[0.08, 0.48, 0.36]} />
              <meshStandardMaterial color={style.hair} roughness={0.78} />
            </mesh>
            <mesh position={[0.23, -0.06, 0]}>
              <boxGeometry args={[0.08, 0.48, 0.36]} />
              <meshStandardMaterial color={style.hair} roughness={0.78} />
            </mesh>
          </group>
        ) : null}

        {style.hairStyle === "hat_coat" ? (
          <group>
            {/* つば広ハット */}
            <mesh position={[0, 0.22, 0]}>
              <cylinderGeometry args={[0.44, 0.46, 0.05, 24]} />
              <meshStandardMaterial color="#182038" roughness={0.75} />
            </mesh>
            <mesh position={[0, 0.35, 0]}>
              <cylinderGeometry args={[0.24, 0.27, 0.24, 24]} />
              <meshStandardMaterial color="#182038" roughness={0.75} />
            </mesh>
            <mesh position={[0, 0.26, 0]}>
              <cylinderGeometry args={[0.275, 0.275, 0.05, 24]} />
              <meshStandardMaterial color="#F5B841" roughness={0.45} />
            </mesh>
          </group>
        ) : null}
      </group>

      {/* 頭上ひらがな名前バッジ（Billboard Sprite） */}
      {badgeTex ? (
        <sprite
          position={[0, 2.22, 0]}
          scale={[1.02 * dangerPulse, 0.35 * dangerPulse, 1]}
        >
          <spriteMaterial map={badgeTex} transparent depthTest={false} />
        </sprite>
      ) : null}
    </group>
  );
};
