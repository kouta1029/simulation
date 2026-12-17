// ブロック人形（独自デザイン）：角を丸めた立方体の頭＋箱の胴・腕・脚。輪郭線なしの、やわらかい陰影のフィギュア風。
// ふわっとした束の髪、白目と色つきの瞳の大きな目、前を開けたパーカー、太めのパンツ、厚底スニーカー、四角いこぶし。
// 関節は肩・腰・首だけで、まるっこい人形（Person）と同じポーズ・表情・持つ物をそのまま使える。
// Person から look.style === "block" のときに呼ばれる。原点は足元の中心、正面は +z。
import React from "react";
import { REST, Vec3 } from "./actions";
import { BLOCK_BODIES, SEAT_H } from "./bodies";
import { BlockHair } from "./BlockHair";
import { Face } from "./Face";
import type { PersonProps } from "./Person";
import { Held, Spoon } from "./Props";
import { RBox } from "./SoftShape";

const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `#${[f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
};

const SOLE = "#9AA3AE"; // スニーカーの底
const INNER = "#F4F4F2"; // パーカーの中の白いシャツ

export const BlockPerson: React.FC<PersonProps> = ({
  look,
  pose = REST,
  expression = "normal",
  position = [0, 0, 0],
  facing = 0,
  frame = 0,
  seed = 0,
  shadow = true,
  spoon,
  hold = "none",
}) => {
  const b = BLOCK_BODIES[look.body];
  const s = b.head;
  const old = look.body === "grandpa" || look.body === "grandma";
  const kid = look.body === "boy" || look.body === "girl";
  const top = look.top;
  const dress = top === "dress";
  const skirt = look.bottom === "skirt" || dress;
  const H = b.torsoH;
  const W = b.torsoW;
  const D = b.torsoD;

  // ---- 姿勢 ----
  const sitK = pose.sit;
  const hipY = b.legLen * (1 - sitK) + SEAT_H * sitK; // 座ると腰が座面の高さに
  const legX = W / 2 - b.legW / 2 - 0.01;
  const armX = W / 2 + b.armW / 2 + 0.012;
  const shoulderY = H - b.armW / 2;
  const legRot = (r: Vec3, side: number): Vec3 => [
    r[0] - (Math.PI / 2) * sitK,
    r[1] * side,
    r[2] * side,
  ];
  const armRot = (r: Vec3, side: number): Vec3 => [
    r[0],
    r[1] * side,
    r[2] * side,
  ];
  const blink = (frame + seed * 41) % 110 < 4;

  // ---- 腕：袖（服の色）＋袖口＋四角いこぶし ----
  const shortSleeve = top === "tshirt" || dress;
  const fist = b.armW * 1.22;
  const sleeveLen = shortSleeve ? b.armLen * 0.4 : b.armLen - fist * 0.55;
  const cuff =
    !shortSleeve &&
    (top === "hoodie" || top === "cardigan" || top === "longsleeve");
  const Arm = (
    <>
      {shortSleeve ? (
        <RBox
          p={[0, -b.armLen / 2 + 0.01, 0]}
          sz={[b.armW * 0.9, b.armLen, b.armW * 0.9]}
          c={look.skin}
        />
      ) : null}
      <RBox
        p={[0, -sleeveLen / 2 + b.armW * 0.15, 0]}
        sz={[
          b.armW * (shortSleeve ? 1.12 : 1),
          sleeveLen,
          b.armW * (shortSleeve ? 1.12 : 1),
        ]}
        c={look.topColor}
      />
      {cuff ? (
        <RBox
          p={[0, -sleeveLen + b.armW * 0.2, 0]}
          sz={[b.armW * 1.1, b.armW * 0.3, b.armW * 1.1]}
          c={shade(look.topColor, 0.82)}
        />
      ) : null}
      {top === "suit" ? (
        <RBox
          p={[0, -sleeveLen + b.armW * 0.12, 0]}
          sz={[b.armW * 0.92, b.armW * 0.18, b.armW * 0.92]}
          c={INNER}
        />
      ) : null}
      <RBox
        p={[0, -b.armLen + fist * 0.25, 0]}
        sz={[fist, fist, fist]}
        c={look.skin}
        round={0.22}
      />
    </>
  );

  // ---- 脚：太めのパンツ（カーゴのポケットと裾）、スカートの下は素足、厚底スニーカー ----
  const shoeH = b.legLen * 0.2;
  const pants = look.bottom === "pants" && !dress;
  const shorts = look.bottom === "shorts" && !dress;
  const legLen = b.legLen - shoeH * 0.6;
  const cargo = pants && top !== "suit" && !old;
  const Leg = (side: number) => (
    <>
      {pants ? (
        <>
          <RBox
            p={[0, -legLen / 2, 0]}
            sz={[b.legW * 1.15, legLen, b.legW * 1.15]}
            c={look.bottomColor}
          />
          {cargo ? (
            <RBox
              p={[side * b.legW * 0.6, -legLen * 0.45, 0]}
              sz={[b.legW * 0.18, legLen * 0.22, b.legW * 0.7]}
              c={shade(look.bottomColor, 0.85)}
            />
          ) : null}
          <RBox
            p={[0, -legLen + b.legW * 0.12, 0]}
            sz={[b.legW * 1.22, b.legW * 0.3, b.legW * 1.22]}
            c={shade(look.bottomColor, 0.85)}
          />
        </>
      ) : (
        <>
          <RBox
            p={[0, -legLen / 2, 0]}
            sz={[b.legW * 0.9, legLen, b.legW * 0.9]}
            c={old ? shade(look.bottomColor, 0.7) : look.skin}
          />
          {shorts ? (
            <RBox
              p={[0, -legLen * 0.22, 0]}
              sz={[b.legW * 1.18, legLen * 0.46, b.legW * 1.18]}
              c={look.bottomColor}
            />
          ) : null}
          {!old ? (
            <RBox
              p={[0, -legLen + b.legW * 0.25, 0]}
              sz={[b.legW * 0.95, b.legW * 0.5, b.legW * 0.95]}
              c={INNER}
            />
          ) : null}
        </>
      )}
      {/* 厚底スニーカー：つま先が前に出る */}
      <RBox
        p={[0, -b.legLen + shoeH * 0.62, b.legW * 0.22]}
        sz={[b.legW * 1.28, shoeH * 0.72, b.legW * 1.75]}
        c={look.shoeColor}
        round={0.3}
      />
      <RBox
        p={[0, -b.legLen + shoeH * 0.16, b.legW * 0.24]}
        sz={[b.legW * 1.34, shoeH * 0.32, b.legW * 1.82]}
        c={SOLE}
        round={0.3}
      />
    </>
  );
  const skirtLen = b.legLen * (old ? 0.7 : kid ? 0.5 : 0.48);
  const skirtColor = dress ? look.topColor : look.bottomColor;

  // ---- 胴の前面・背中の飾り ----
  const fz = D / 2;
  const front: React.ReactNode[] = [];
  if (top === "hoodie") {
    // 前を開けたパーカー：中に白いシャツ、ひも、背中のフード
    front.push(
      <RBox
        key="inner"
        p={[0, H * 0.48, fz - 0.005]}
        sz={[W * 0.36, H * 0.96, 0.03]}
        c={INNER}
        round={0.3}
      />,
      ...[-1, 1].map((sd) => (
        <RBox
          key={`edge${sd}`}
          p={[sd * W * 0.2, H * 0.48, fz + 0.004]}
          sz={[W * 0.05, H * 0.96, 0.03]}
          c={shade(look.topColor, 0.85)}
          round={0.3}
        />
      )),
      ...[-1, 1].map((sd) => (
        <RBox
          key={`str${sd}`}
          p={[sd * W * 0.13, H * 0.72, fz + 0.02]}
          sz={[0.016, H * 0.34, 0.016]}
          c="#FFFFFF"
          round={0.4}
        />
      )),
      <RBox
        key="hood"
        p={[0, H * 0.9, -D * 0.42]}
        sz={[W * 0.86, H * 0.32, D * 0.5]}
        c={shade(look.topColor, 0.92)}
        round={0.35}
      />,
    );
  } else if (top === "suit") {
    front.push(
      <RBox
        key="shirt"
        p={[0, H * 0.78, fz]}
        sz={[W * 0.28, H * 0.44, 0.02]}
        c={INNER}
        round={0.3}
      />,
      <RBox
        key="tie"
        p={[0, H * 0.7, fz + 0.012]}
        sz={[W * 0.08, H * 0.48, 0.02]}
        c={look.accentColor}
        round={0.3}
      />,
      <RBox
        key="btn"
        p={[W * 0.08, H * 0.3, fz + 0.006]}
        sz={[0.03, 0.03, 0.01]}
        c={shade(look.topColor, 0.55)}
        round={0.3}
      />,
    );
  } else if (top === "cardigan") {
    front.push(
      <RBox
        key="inner"
        p={[0, H / 2, fz - 0.005]}
        sz={[W * 0.28, H, 0.03]}
        c={look.accentColor}
        round={0.3}
      />,
      ...[0.28, 0.5, 0.72].map((k) => (
        <RBox
          key={`b${k}`}
          p={[W * 0.17, H * k, fz + 0.006]}
          sz={[0.03, 0.03, 0.01]}
          c={shade(look.topColor, 0.5)}
          round={0.3}
        />
      )),
    );
  } else if (top === "apron") {
    front.push(
      <RBox
        key="apron"
        p={[0, H * 0.4, fz + 0.005]}
        sz={[W * 0.78, H * 0.8, 0.02]}
        c={look.accentColor}
        round={0.3}
      />,
    );
  } else if (dress) {
    front.push(
      <RBox
        key="collar"
        p={[0, H * 0.93, fz]}
        sz={[W * 0.42, H * 0.1, 0.02]}
        c={look.accentColor}
        round={0.3}
      />,
    );
  } else {
    front.push(
      <RBox
        key="neck"
        p={[0, H * 0.96, fz]}
        sz={[W * 0.36, H * 0.06, 0.02]}
        c={shade(look.topColor, 0.8)}
        round={0.3}
      />,
    );
  }

  return (
    <group position={position} rotation={[0, facing, 0]}>
      {shadow ? (
        <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[W * 0.78, 24]} />
          <meshBasicMaterial color="#000" transparent opacity={0.22} />
        </mesh>
      ) : null}
      {spoon && (spoon.state === "fall" || spoon.state === "floor") ? (
        <Spoon
          p={[
            -W * 0.45,
            spoon.state === "floor"
              ? 0.02
              : 0.02 + (hipY + H * 0.4) * (1 - spoon.k * spoon.k),
            D * 0.9,
          ]}
          r={
            spoon.state === "floor"
              ? [Math.PI / 2, 0, 0.6]
              : [spoon.k * 4, 0, spoon.k * 2]
          }
        />
      ) : null}
      <group position={[0, pose.lift, 0]} rotation={[pose.lean, 0, 0]}>
        <group position={[0, hipY, 0]}>
          {[1, -1].map((side) => (
            <group
              key={`leg${side}`}
              position={[side * legX, 0, 0]}
              rotation={legRot(side === 1 ? pose.legL : pose.legR, side)}
            >
              {Leg(side)}
            </group>
          ))}
          {skirt ? (
            <group rotation={[-0.35 * sitK, 0, 0]}>
              <RBox
                p={[0, -skirtLen / 2 + 0.04, 0.01 * sitK]}
                sz={[W + 0.08, skirtLen, D + 0.1]}
                c={skirtColor}
                round={0.2}
              />
            </group>
          ) : null}
          {/* 胴（腰を軸に曲がる） */}
          <group
            rotation={[pose.torso[0] + b.stoop, pose.torso[1], pose.torso[2]]}
          >
            <RBox p={[0, H / 2, 0]} sz={[W, H, D]} c={look.topColor} />
            {/* 腰まわり（パンツ・スカートの色） */}
            {!dress ? (
              <RBox
                p={[0, H * 0.06, 0]}
                sz={[W * 1.01, H * 0.16, D * 1.01]}
                c={skirt ? skirtColor : look.bottomColor}
              />
            ) : null}
            {front}
            {look.scarf ? (
              <group>
                <RBox
                  p={[0, H * 0.97, 0]}
                  sz={[W * 0.82, H * 0.15, D + 0.07]}
                  c={look.scarf}
                  round={0.4}
                />
                <RBox
                  p={[W * 0.18, H * 0.72, fz + 0.035]}
                  sz={[W * 0.16, H * 0.42, 0.04]}
                  r={[0.08, 0, 0.06]}
                  c={look.scarf}
                  round={0.3}
                />
              </group>
            ) : null}
            {/* 腕（肩が関節） */}
            {[1, -1].map((side) => (
              <group
                key={`arm${side}`}
                position={[side * armX, shoulderY, 0]}
                rotation={armRot(side === 1 ? pose.armL : pose.armR, side)}
              >
                <group position={[0, b.armW / 2, 0]}>{Arm}</group>
                {side === -1 && hold !== "none" ? (
                  <group position={[0, -b.armLen + b.armW, 0]}>
                    <Held
                      item={hold}
                      reach={Math.max(0.2, hipY + shoulderY - b.armLen)}
                    />
                  </group>
                ) : null}
                {side === -1 && spoon?.state === "hand" ? (
                  <Spoon
                    p={[0, -b.armLen + b.armW * 0.7, b.armW * 1.2]}
                    r={[-1.2, 0, 0]}
                  />
                ) : null}
              </group>
            ))}
            {/* 頭（首を軸に回る。老人は前かがみの分だけ顔を起こす） */}
            <group
              position={[0, H, 0]}
              rotation={[
                pose.head[0] - b.stoop * 0.8,
                pose.head[1],
                pose.head[2],
              ]}
            >
              <group position={[0, s / 2, 0]}>
                <RBox p={[0, 0, 0]} sz={[s, s, s]} c={look.skin} round={0.14} />
                {look.hair !== "long" && look.hair !== "bob"
                  ? [-1, 1].map((side) => (
                      <RBox
                        key={`ear${side}`}
                        p={[side * (s / 2 + 0.012), -s * 0.05, 0]}
                        sz={[0.03, s * 0.2, s * 0.15]}
                        c={shade(look.skin, 0.95)}
                        round={0.4}
                      />
                    ))
                  : null}
                <Face
                  s={s}
                  expression={expression}
                  mouth={pose.mouth}
                  blink={blink}
                  blush={b.female || kid}
                  glasses={look.glasses}
                  mustache={look.mustache ? look.hairColor : undefined}
                  old={old}
                  mole={look.mole}
                  flat
                  eyeStyle="anime"
                  eyeColor={look.eyeColor}
                  lashes={b.female}
                  skin={look.skin}
                />
                <BlockHair
                  s={s}
                  style={look.hair}
                  color={look.hairColor}
                  cap={look.cap}
                  cowlick={look.cowlick}
                />
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};
