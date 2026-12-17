import React, { useMemo } from "react";
import * as THREE from "three";
import { actionPose, Pose as PeoplePose } from "../../lib/people/actions";
import { BlockPerson } from "../../lib/people/BlockPerson";
import { BLOCK_BODIES } from "../../lib/people/bodies";
import { Expression as PeopleExpression } from "../../lib/people/Face";
import { Look } from "../../lib/people/looks";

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

type AvatarPreset = {
  look: Look;
  seed: number;
  hasLantern?: boolean;
  hasNoahHat?: boolean;
  hasCuteHairpins?: boolean;
  hasHeadphones?: boolean;
  hasBackpack?: boolean;
};

/**
 * BLOCKER 統一規格（docs/block/blocker-spec.md）および
 * 10キャラバリエーションシート（ボーイ / キュート / クール / ガール / インテリ / 探検家ベース）に準拠したキャスト。
 */
export const AVATAR_PRESETS: Record<string, AvatarPreset> = {
  // オリジナル新キャラ：ミナト（音楽好きのヘッドホン少年／インディゴ束髪＋山吹色パーカー＋ヘッドホン＋リュック）
  Minato: {
    seed: 10,
    hasHeadphones: true,
    hasBackpack: true,
    look: {
      style: "block",
      body: "man",
      skin: "#FFDBC5",
      hair: "spiky",
      hairColor: "#283354",
      cowlick: true,
      top: "hoodie",
      topColor: "#E6A82E",
      accentColor: "#FFFFFF",
      bottom: "pants",
      bottomColor: "#2B303A",
      shoeColor: "#F4F6FA",
      eyeColor: "#38B6FF",
    },
  },
  // ⑨ 探検家ベース（濃紺ロングコート＆つば広ハット＋琥珀色ランタンの案内人ノア）
  Noah: {
    seed: 1,
    hasLantern: true,
    hasNoahHat: true,
    look: {
      style: "block",
      body: "man",
      skin: "#FAD6B8",
      hair: "short",
      hairColor: "#3D2B22",
      top: "cardigan",
      topColor: "#1E2A48",
      accentColor: "#F5B841",
      bottom: "pants",
      bottomColor: "#141A2E",
      shoeColor: "#3B2F2F",
      eyeColor: "#3E6FB0",
    },
  },
  // ① ボーイ（茶色スパイキー束髪＋ロイヤルブルーの前開きパーカー＋白紐）
  Haru: {
    seed: 2,
    look: {
      style: "block",
      body: "man",
      skin: "#FFDBC5",
      hair: "spiky",
      hairColor: "#4A2E1E",
      top: "hoodie",
      topColor: "#2668C4",
      accentColor: "#FFFFFF",
      bottom: "pants",
      bottomColor: "#252932",
      shoeColor: "#F2F4F8",
      eyeColor: "#4A2E1E",
    },
  },
  // ⑩ キュート（チョコブラウンボブ＋左サイド黄色ヘアピン2本＋ミントグリーンパーカー）
  Haruka: {
    seed: 3,
    hasCuteHairpins: true,
    look: {
      style: "block",
      body: "woman",
      skin: "#FFE0CC",
      hair: "bob",
      hairColor: "#5C3926",
      top: "hoodie",
      topColor: "#8ED1B4",
      accentColor: "#FFFFFF",
      bottom: "skirt",
      bottomColor: "#3B4454",
      shoeColor: "#F7F8FA",
      eyeColor: "#5C3926",
    },
  },
  // ③ クール（ダークチャコール束髪＋ネイビーキャップ＋濃紺パーカー）
  Ren: {
    seed: 4,
    look: {
      style: "block",
      body: "man",
      skin: "#F8D5BC",
      hair: "short",
      hairColor: "#23262E",
      cap: "#23304A",
      top: "hoodie",
      topColor: "#243048",
      accentColor: "#9BA7BC",
      bottom: "pants",
      bottomColor: "#1E222B",
      shoeColor: "#DCE2EC",
      eyeColor: "#2E384D",
    },
  },
  // ② ガール（オレンジブラウンのポニーテール＋パステルピンクパーカー）
  MobSakura: {
    seed: 5,
    look: {
      style: "block",
      body: "woman",
      skin: "#FFE0CC",
      hair: "ponytail",
      hairColor: "#B86636",
      top: "hoodie",
      topColor: "#F4A7BE",
      accentColor: "#FFFFFF",
      bottom: "skirt",
      bottomColor: "#3C4257",
      shoeColor: "#FFF5F8",
      eyeColor: "#9C4E2B",
    },
  },
  // ⑥ インテリ（ダークフォレストグリーン束髪＋黒縁メガネ＋フォレストグリーンパーカー）
  MobRiku: {
    seed: 6,
    look: {
      style: "block",
      body: "man",
      skin: "#FAD6B8",
      hair: "spiky",
      hairColor: "#224432",
      glasses: true,
      top: "hoodie",
      topColor: "#2D6A4F",
      accentColor: "#FFFFFF",
      bottom: "pants",
      bottomColor: "#252B36",
      shoeColor: "#E8ECF2",
      eyeColor: "#2D5A43",
    },
  },
};

const EXPRESSION_MAP: Record<Expression, PeopleExpression> = {
  neutral: "normal",
  happy: "happy",
  sad: "sad",
  shock: "surprised",
  blush: "happy",
  cry: "cry",
  determined: "angry",
};

function buildPeoplePose(pose: Pose, frame: number): PeoplePose {
  const t = frame / 30;
  switch (pose) {
    case "walk":
      return actionPose("walk", frame);
    case "run":
      return actionPose("run", frame);
    case "sit":
      return actionPose("sit", frame);
    case "cry":
      return actionPose("sitsad", frame);
    case "shock":
      return actionPose("surprised", frame);
    case "slideNote": {
      const base = actionPose("sit", frame);
      const push = Math.min(1, t / 0.9);
      return {
        ...base,
        armR: [-1.15 * push, 0, 0.12],
      };
    }
    case "reachOut": {
      const base = actionPose("idle", frame);
      const reach = Math.min(1, t / 0.8);
      return {
        ...base,
        armR: [-1.35 * reach, 0, 0.08],
      };
    }
    case "lantern": {
      const base = actionPose("idle", frame);
      return {
        ...base,
        armR: [-1.05 + Math.sin(t * 1.7) * 0.05, 0, 0.12],
      };
    }
    case "idle":
    default:
      return actionPose("idle", frame);
  }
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

  const r = 34;
  ctx.fillStyle = palette.bg;
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(14, 14, 484, 148, r);
  ctx.fill();
  ctx.stroke();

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
  const cfg = AVATAR_PRESETS[preset] ?? AVATAR_PRESETS.Haru;
  const body = BLOCK_BODIES[cfg.look.body];
  const peoplePose = useMemo(() => buildPeoplePose(pose, frame), [pose, frame]);
  const peopleExpr = EXPRESSION_MAP[expression] ?? "normal";

  const badgeTex = useMemo(() => {
    if (!badge || badge.state === "hidden" || !badge.label) return null;
    return getBadgeTexture(badge.label, badge.state, badge.highlight);
  }, [badge]);

  const isSeated = pose === "sit" || pose === "slideNote" || pose === "cry";
  // BlockPerson の座り腰高は SEAT_H (0.46m)。公園ベンチ座面 (0.56m) にピタリ合わせるため +0.10m 補正
  const adjY = isSeated ? 0.1 : position[1];
  const headTopY =
    (isSeated ? 0.46 : body.legLen) +
    (body.hipGap ?? 0) +
    body.torsoH +
    (body.neckGap ?? 0) +
    (body.headH ?? body.head);

  const dangerPulse = badge?.state === "danger" ? 1 + Math.sin((frame / 30) * 9) * 0.06 : 1;

  return (
    <group position={[position[0], adjY, position[2]]} rotation={[0, rotationY, 0]}>
      <BlockPerson
        look={cfg.look}
        pose={peoplePose}
        expression={peopleExpr}
        position={[0, 0, 0]}
        facing={0}
        frame={frame}
        seed={cfg.seed}
        shadow={!isSeated}
      />

      {/* ⑩ キュート専用：左サイドの黄色いヘアピン2本 */}
      {cfg.hasCuteHairpins ? (
        <group position={[body.head * 0.46, headTopY - 0.14, body.head * 0.22]} rotation={[0, 0.35, -0.22]}>
          <mesh position={[0, 0.025, 0]}>
            <boxGeometry args={[0.11, 0.022, 0.025]} />
            <meshStandardMaterial color="#FFD644" roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.02, 0]}>
            <boxGeometry args={[0.11, 0.022, 0.025]} />
            <meshStandardMaterial color="#FFD644" roughness={0.35} />
          </mesh>
        </group>
      ) : null}

      {/* ノア専用：濃紺＆金リボンのつば広ハット */}
      {cfg.hasNoahHat ? (
        <group position={[0, headTopY + 0.04, 0]}>
          <mesh position={[0, 0, 0]}>
            <cylinderGeometry args={[0.45, 0.48, 0.055, 24]} />
            <meshStandardMaterial color="#182038" roughness={0.68} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.25, 0.28, 0.24, 24]} />
            <meshStandardMaterial color="#182038" roughness={0.68} />
          </mesh>
          <mesh position={[0, 0.05, 0]}>
            <cylinderGeometry args={[0.285, 0.285, 0.055, 24]} />
            <meshStandardMaterial color="#F5B841" roughness={0.42} />
          </mesh>
        </group>
      ) : null}

      {/* ノア専用：右手の光る琥珀色ランタン */}
      {cfg.hasLantern ? (
        <group
          position={[
            -(body.torsoW / 2 + (body.shoulderGap ?? 0.015) + body.armW / 2),
            body.legLen + body.torsoH * 0.48,
            0.46,
          ]}
        >
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.14, 8]} />
            <meshStandardMaterial color="#2C2F3A" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.19, 0.25, 0.19]} />
            <meshStandardMaterial
              color="#FFD066"
              emissive="#FF9E2C"
              emissiveIntensity={2.2}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[0, 0.135, 0]}>
            <boxGeometry args={[0.23, 0.04, 0.23]} />
            <meshStandardMaterial color="#232632" metalness={0.5} />
          </mesh>
          <mesh position={[0, -0.135, 0]}>
            <boxGeometry args={[0.23, 0.04, 0.23]} />
            <meshStandardMaterial color="#232632" metalness={0.5} />
          </mesh>
          <pointLight color="#FFB84D" intensity={6.5} distance={9} decay={1.8} />
        </group>
      ) : null}

      {/* ミナト専用：BLOCKER規格 headphoneSocket（ブロック調オーバーイヤーヘッドホン） */}
      {cfg.hasHeadphones ? (
        <group position={[0, headTopY - (body.headH ?? body.head) * 0.52, -0.02]}>
          {/* 左右のイヤーカップ（マットダーク＋シアンリング） */}
          {[-1, 1].map((sd) => (
            <group key={sd} position={[sd * (body.head * 0.56), 0, 0]}>
              <mesh>
                <boxGeometry args={[0.1, 0.21, 0.21]} />
                <meshStandardMaterial color="#1E2534" roughness={0.32} metalness={0.12} />
              </mesh>
              <mesh position={[sd * 0.055, 0, 0]}>
                <boxGeometry args={[0.02, 0.13, 0.13]} />
                <meshStandardMaterial
                  color="#38D4FF"
                  emissive="#1EB8F0"
                  emissiveIntensity={0.8}
                  roughness={0.25}
                />
              </mesh>
            </group>
          ))}
          {/* 頭頂アームバンド */}
          <mesh position={[0, (body.headH ?? body.head) * 0.62, 0]}>
            <boxGeometry args={[body.head * 1.16, 0.06, 0.11]} />
            <meshStandardMaterial color="#1E2534" roughness={0.32} metalness={0.12} />
          </mesh>
          {[-1, 1].map((sd) => (
            <mesh
              key={`arm-${sd}`}
              position={[sd * (body.head * 0.56), (body.headH ?? body.head) * 0.32, 0]}
            >
              <boxGeometry args={[0.055, (body.headH ?? body.head) * 0.56, 0.09]} />
              <meshStandardMaterial color="#2C3548" roughness={0.35} metalness={0.15} />
            </mesh>
          ))}
        </group>
      ) : null}

      {/* ミナト専用：BLOCKER規格 backpackSocket（ブロック調リュック） */}
      {cfg.hasBackpack ? (
        <group
          position={[
            0,
            (isSeated ? 0.46 : body.legLen) + (body.hipGap ?? 0) + body.torsoH * 0.52,
            -(body.torsoD * 0.5 + 0.11),
          ]}
        >
          <mesh>
            <boxGeometry args={[body.torsoW * 0.82, body.torsoH * 0.78, 0.2]} />
            <meshStandardMaterial color="#272F40" roughness={0.65} />
          </mesh>
          {/* 外ポケット（山吹色アクセント） */}
          <mesh position={[0, -body.torsoH * 0.14, -0.11]}>
            <boxGeometry args={[body.torsoW * 0.66, body.torsoH * 0.34, 0.06]} />
            <meshStandardMaterial color="#E6A82E" roughness={0.58} />
          </mesh>
          {/* 上部持ち手 */}
          <mesh position={[0, body.torsoH * 0.42, 0]}>
            <boxGeometry args={[0.14, 0.05, 0.06]} />
            <meshStandardMaterial color="#1A202C" roughness={0.6} />
          </mesh>
        </group>
      ) : null}

      {/* 頭上ひらがな名前バッジ（Billboard Sprite） */}
      {badgeTex ? (
        <sprite
          position={[0, headTopY + 0.48, 0]}
          scale={[1.02 * dangerPulse, 0.35 * dangerPulse, 1]}
        >
          <spriteMaterial map={badgeTex} transparent depthTest={false} />
        </sprite>
      ) : null}
    </group>
  );
};
