// ブロック人形の登場人物。体型（6種）＋見た目（髪・服・色）＋ポーズ＋表情で描く。
// 原点は足元の中心。正面は +z 方向（facing で回す）。three の要素なので <ThreeCanvas> の中に置く。
import React from "react";
import { BODIES } from "./bodies";
import { Box } from "./Box";
import { Expression, Face } from "./Face";
import { Hair } from "./Hair";
import { Look } from "./looks";
import { Pose, REST, Vec3 } from "./actions";

export type PersonProps = {
  look: Look;
  pose?: Pose;
  expression?: Expression;
  position?: Vec3;
  facing?: number; // 向き [rad]。0=正面（+z）、π/2=右を向く、π=後ろ向き
  frame?: number; // まばたき用
  seed?: number; // まばたきのタイミングをずらす
  shadow?: boolean;
};

const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};

/** 腕・脚のように、上から順に色の違う区間を積んだ棒（軸は上端） */
const Limb: React.FC<{ w: number; d: number; parts: { len: number; c: string; grow?: number }[] }> = ({ w, d, parts }) => {
  let y = 0;
  return (
    <>
      {parts.map((p, i) => {
        const g = p.grow ?? 0;
        const node = <Box key={i} p={[0, y - p.len / 2, g / 2]} s={[w + g * 0.4, p.len, d + g]} c={p.c} />;
        y -= p.len;
        return node;
      })}
    </>
  );
};

export const Person: React.FC<PersonProps> = ({ look, pose = REST, expression = "normal", position = [0, 0, 0], facing = 0, frame = 0, seed = 0, shadow = true }) => {
  const b = BODIES[look.body];
  const s = b.head;
  const old = look.body === "grandpa" || look.body === "grandma";
  const kid = look.body === "boy" || look.body === "girl";
  const top = look.top;
  const skirt = look.bottom === "skirt" || top === "dress";
  const skirtColor = top === "dress" ? look.topColor : look.bottomColor;

  // ---- 腕：袖の長さは服で決まる ----
  const hand = Math.min(b.armW * 1.0, b.armLen * 0.25);
  const sleeve = top === "tshirt" || top === "dress" ? b.armLen * 0.35 : b.armLen - hand;
  const sleeveColor = top === "apron" ? look.topColor : look.topColor;
  const armParts = [
    { len: sleeve, c: sleeveColor },
    ...(top === "suit" ? [{ len: 0.03, c: "#F4F4F4" }] : []),
    { len: b.armLen - sleeve - (top === "suit" ? 0.03 : 0), c: look.skin },
  ];

  // ---- 脚：ズボン・半ズボン・スカート（スカートの下は素足＋くつ下） ----
  const shoeH = b.legLen * 0.16;
  const rest = b.legLen - shoeH;
  const legParts =
    look.bottom === "pants" && top !== "dress"
      ? [{ len: rest, c: look.bottomColor }, { len: shoeH, c: look.shoeColor, grow: 0.04 }]
      : look.bottom === "shorts" && top !== "dress"
        ? [{ len: rest * 0.42, c: look.bottomColor, grow: 0.01 }, { len: rest * 0.38, c: look.skin }, { len: rest * 0.2, c: "#F2F2F2" }, { len: shoeH, c: look.shoeColor, grow: 0.04 }]
        : [{ len: rest * 0.75, c: old ? shade(look.bottomColor, 0.7) : look.skin }, { len: rest * 0.25, c: old ? shade(look.bottomColor, 0.7) : "#F2F2F2" }, { len: shoeH, c: look.shoeColor, grow: 0.04 }];
  const skirtLen = b.legLen * (old ? 0.78 : kid ? 0.5 : 0.62);

  // ---- 姿勢 ----
  const sitK = pose.sit;
  const hipY = b.legLen; // 座るときは同じ高さのまま脚を前へ（いすの高さ＝脚の長さ）
  const legX = b.torsoW / 2 - b.legW / 2 - 0.005;
  const armX = b.torsoW / 2 + b.armW / 2 + 0.005;
  const shoulderY = b.torsoH - b.armW / 2;
  const legRot = (r: Vec3, side: number): Vec3 => [r[0] - (Math.PI / 2) * sitK, r[1] * side, r[2] * side];
  const armRot = (r: Vec3, side: number): Vec3 => [r[0], r[1] * side, r[2] * side];
  const blink = (frame + seed * 41) % 110 < 4;

  // ---- 服の前面の飾り ----
  const fz = b.torsoD / 2 + 0.004;
  const front: React.ReactNode[] = [];
  if (top === "suit") {
    front.push(
      <Box key="shirt" p={[0, b.torsoH * 0.78, fz]} s={[b.torsoW * 0.3, b.torsoH * 0.44, 0.008]} c="#F4F4F4" />,
      <Box key="tie" p={[0, b.torsoH * 0.7, fz + 0.006]} s={[b.torsoW * 0.09, b.torsoH * 0.5, 0.008]} c={look.accentColor} />,
      <Box key="btn" p={[b.torsoW * 0.06, b.torsoH * 0.32, fz]} s={[0.025, 0.025, 0.01]} c={shade(look.topColor, 0.6)} />,
    );
  } else if (top === "hoodie") {
    front.push(
      <Box key="pocket" p={[0, b.torsoH * 0.22, fz]} s={[b.torsoW * 0.62, b.torsoH * 0.24, 0.012]} c={shade(look.topColor, 0.85)} />,
      <Box key="s1" p={[-b.torsoW * 0.1, b.torsoH * 0.75, fz]} s={[0.018, b.torsoH * 0.3, 0.008]} c={look.accentColor} />,
      <Box key="s2" p={[b.torsoW * 0.1, b.torsoH * 0.75, fz]} s={[0.018, b.torsoH * 0.3, 0.008]} c={look.accentColor} />,
      <Box key="hood" p={[0, b.torsoH * 0.95, -b.torsoD / 2 - 0.03]} s={[b.torsoW * 0.8, b.torsoH * 0.22, 0.08]} c={shade(look.topColor, 0.9)} />,
    );
  } else if (top === "cardigan") {
    front.push(
      <Box key="inner" p={[0, b.torsoH / 2, fz]} s={[b.torsoW * 0.26, b.torsoH, 0.008]} c={look.accentColor} />,
      ...[0.25, 0.5, 0.75].map((k) => <Box key={`b${k}`} p={[b.torsoW * 0.17, b.torsoH * k, fz + 0.004]} s={[0.025, 0.025, 0.01]} c={shade(look.topColor, 0.55)} />),
    );
  } else if (top === "apron") {
    front.push(
      <Box key="apron" p={[0, b.torsoH * 0.4, fz + 0.004]} s={[b.torsoW * 0.78, b.torsoH * 0.8, 0.01]} c={look.accentColor} />,
      <Box key="pk" p={[0, b.torsoH * 0.25, fz + 0.01]} s={[b.torsoW * 0.4, b.torsoH * 0.16, 0.008]} c={shade(look.accentColor, 0.85)} />,
    );
  } else if (top === "dress") {
    front.push(<Box key="collar" p={[0, b.torsoH * 0.92, fz]} s={[b.torsoW * 0.42, b.torsoH * 0.1, 0.008]} c={look.accentColor} />);
  } else {
    front.push(<Box key="neck" p={[0, b.torsoH * 0.95, fz]} s={[b.torsoW * 0.36, b.torsoH * 0.07, 0.008]} c={shade(look.topColor, 0.8)} />);
  }

  return (
    <group position={position} rotation={[0, facing, 0]}>
      {shadow ? (
        <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[b.torsoW * 0.75, 24]} />
          <meshBasicMaterial color="#000" transparent opacity={0.22} />
        </mesh>
      ) : null}
      <group position={[0, pose.lift, 0]} rotation={[pose.lean, 0, 0]}>
        <group position={[0, hipY, 0]}>
          {/* 脚 */}
          {[1, -1].map((side) => (
            <group key={`leg${side}`} position={[side * legX, 0, 0]} rotation={legRot(side === 1 ? pose.legL : pose.legR, side)}>
              <Limb w={b.legW} d={b.legW} parts={legParts} />
            </group>
          ))}
          {/* スカート（腰についていて脚とは別に動く） */}
          {skirt ? (
            <group rotation={[-0.35 * sitK, 0, 0]}>
              <Box p={[0, -skirtLen / 2 + 0.02, 0.01 * sitK]} s={[b.torsoW + 0.06, skirtLen, b.torsoD + 0.08]} c={skirtColor} />
            </group>
          ) : null}
          {top === "apron" ? <Box p={[0, -b.legLen * 0.25, b.torsoD / 2 + 0.03]} s={[b.torsoW * 0.78, b.legLen * 0.5, 0.012]} c={look.accentColor} /> : null}
          {/* 胴（腰を軸に曲がる） */}
          <group rotation={[pose.torso[0] + b.stoop, pose.torso[1], pose.torso[2]]}>
            <Box p={[0, b.torsoH / 2, 0]} s={[b.torsoW, b.torsoH, b.torsoD]} c={look.topColor} />
            {front}
            {/* 腕 */}
            {[1, -1].map((side) => (
              <group key={`arm${side}`} position={[side * armX, shoulderY, 0]} rotation={armRot(side === 1 ? pose.armL : pose.armR, side)}>
                <group position={[0, b.armW / 2, 0]}>
                  <Limb w={b.armW} d={b.armW} parts={armParts} />
                </group>
              </group>
            ))}
            {/* 頭（首を軸に回る。老人は前かがみの分だけ顔を起こす） */}
            <group position={[0, b.torsoH, 0]} rotation={[pose.head[0] - b.stoop * 0.8, pose.head[1], pose.head[2]]}>
              <group position={[0, s / 2, 0]}>
                <Box p={[0, 0, 0]} s={[s, s, s]} c={look.skin} />
                {/* 耳 */}
                {look.hair !== "long" && look.hair !== "bob" ? (
                  [-1, 1].map((side) => <Box key={`ear${side}`} p={[side * (s / 2 + 0.012), -s * 0.04, 0]} s={[0.03, s * 0.18, s * 0.14]} c={shade(look.skin, 0.93)} />)
                ) : null}
                <Face
                  s={s}
                  expression={expression}
                  mouth={pose.mouth}
                  blink={blink}
                  blush={b.female || kid}
                  glasses={look.glasses}
                  mustache={look.mustache ? look.hairColor : undefined}
                  old={old}
                />
                <Hair s={s} style={look.hair} color={look.hairColor} cap={look.cap} />
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};
