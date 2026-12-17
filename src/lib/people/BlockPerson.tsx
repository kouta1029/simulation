// ブロック人形（独自デザイン）：角を丸めた立方体の頭＋箱の胴・腕・脚。輪郭線なしの、やわらかい陰影のフィギュア風。
// ふわっとした束の髪、白目と色つきの瞳の大きな目、前を開けたパーカー、太めのパンツ、厚底スニーカー、四角いこぶし。
// 関節は肩・腰・首だけで、まるっこい人形（Person）と同じポーズ・表情・持つ物をそのまま使える。
// Person から look.style === "block" のときに呼ばれる。原点は足元の中心、正面は +z。
import React from "react";
import { REST, Vec3 } from "./actions";
import { BLOCK_BODIES, SEAT_H } from "./bodies";
import { BlockHair } from "./BlockHair";
import { AnimeFace, EMOTION_OF } from "./AnimeFace";
import { EmotionIcon } from "./EmotionIcon";
import type { PersonProps } from "./Person";
import { Held, Spoon } from "./Props";
import { MAT, RBox } from "./SoftShape";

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
  faceAge,
}) => {
  const b = BLOCK_BODIES[look.body];
  const s = b.head; // 頭の幅
  const hh = b.headH ?? s; // 頭の高さ
  const hd = b.headD ?? s; // 頭の奥行き
  const hs = b.headScale ?? 1;
  const hipGap = b.hipGap ?? 0;
  const neckGap = b.neckGap ?? 0;
  const legD = b.legD ?? b.legW;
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
  // 関節（規格 2.2）：股関節は脚の幅の半分＋すき間の半分、肩は胴の側面からすき間をあける
  const legX = b.legW / 2 + (b.legGap ?? 0.02) / 2;
  const armX = W / 2 + (b.shoulderGap ?? 0.012) + b.armW / 2;
  const shoulderY = H - b.armW * 0.42;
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
  const fist = b.armW * 1.1;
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
          mat={MAT.skin}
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
        round={0.2}
        mat={MAT.skin}
      />
    </>
  );

  // ---- 脚：太めのパンツ（カーゴのポケットと裾）、スカートの下は素足、厚底スニーカー ----
  const shoeH = Math.min(0.1, b.legLen * 0.24); // 脚の下 0.1m が靴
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
            sz={[b.legW, legLen, legD]}
            c={look.bottomColor}
          />
          {cargo ? (
            <RBox
              p={[side * b.legW * 0.5, -legLen * 0.45, 0]}
              sz={[b.legW * 0.14, legLen * 0.22, legD * 0.6]}
              c={shade(look.bottomColor, 0.85)}
            />
          ) : null}
          <RBox
            p={[0, -legLen + b.legW * 0.12, 0]}
            sz={[b.legW * 1.06, b.legW * 0.28, legD * 1.06]}
            c={shade(look.bottomColor, 0.85)}
          />
        </>
      ) : (
        <>
          <RBox
            p={[0, -legLen / 2, 0]}
            sz={[b.legW * 0.85, legLen, legD * 0.85]}
            c={old ? shade(look.bottomColor, 0.7) : look.skin}
            mat={old ? undefined : MAT.skin}
          />
          {shorts ? (
            <RBox
              p={[0, -legLen * 0.22, 0]}
              sz={[b.legW * 1.04, legLen * 0.46, legD * 1.04]}
              c={look.bottomColor}
            />
          ) : null}
          {!old ? (
            <RBox
              p={[0, -legLen + b.legW * 0.25, 0]}
              sz={[b.legW * 0.9, b.legW * 0.5, legD * 0.9]}
              c={INNER}
            />
          ) : null}
        </>
      )}
      {/* 厚底スニーカー：つま先が前に出る */}
      <RBox
        p={[0, -b.legLen + shoeH * 0.62, legD * 0.16]}
        sz={[b.legW * 1.08, shoeH * 0.72, legD * 1.32]}
        c={look.shoeColor}
        round={0.3}
      />
      <RBox
        p={[0, -b.legLen + shoeH * 0.16, legD * 0.18]}
        sz={[b.legW * 1.12, shoeH * 0.32, legD * 1.38]}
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
          p={[sd * W * 0.13, H * 0.72, fz + 0.006 + 0.008]}
          sz={[0.016, H * 0.34, 0.016]}
          c="#FFFFFF"
          round={0.4}
          mat={MAT.trim}
        />
      )),
      <RBox
        key="hood"
        p={[0, H - 0.05, -D / 2 - 0.03]}
        sz={[W * 0.8, 0.2, 0.12]}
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
          {/* 胴（腰を軸に曲がる。股関節の上にすき間 hipGap） */}
          <group
            position={[0, hipGap, 0]}
            rotation={[pose.torso[0] + b.stoop, pose.torso[1], pose.torso[2]]}
          >
            <RBox
              p={[0, H / 2, 0]}
              sz={[W, H, D]}
              c={look.topColor}
              rad={0.025 * hs}
            />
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
                      reach={Math.max(
                        0.2,
                        hipY + hipGap + shoulderY - b.armLen,
                      )}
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
            {/* 首（胴にめり込み、すき間 neckGap の分だけ見える） */}
            {neckGap > 0 ? (
              <RBox
                p={[0, H + neckGap / 2, 0]}
                sz={[
                  Math.min(0.15, W * 0.4),
                  neckGap + 0.05,
                  Math.min(0.15, D * 0.6),
                ]}
                c={shade(look.skin, 0.92)}
                round={0.3}
                mat={MAT.skin}
              />
            ) : null}
            {/* 頭（首を軸に回る。老人は前かがみの分だけ顔を起こす） */}
            <group
              position={[0, H + neckGap, 0]}
              rotation={[
                pose.head[0] - b.stoop * 0.8,
                pose.head[1],
                pose.head[2],
              ]}
            >
              <group position={[0, hh / 2, 0]}>
                <RBox
                  p={[0, 0, 0]}
                  sz={[s, hh, hd]}
                  c={look.skin}
                  rad={0.035 * hs}
                  seg={4}
                  mat={MAT.skin}
                />
                {look.hair !== "long" && look.hair !== "bob"
                  ? [-1, 1].map((side) => (
                      <RBox
                        key={`ear${side}`}
                        p={[side * s * 0.5, 0.19 * hs - hh / 2, -0.02 * hs]}
                        sz={[0.045 * hs, 0.095 * hs, 0.05 * hs]}
                        c={shade(look.skin, 0.95)}
                        rad={0.015 * hs}
                        seg={2}
                        mat={MAT.skin}
                      />
                    ))
                  : null}
                <AnimeFace
                  w={s}
                  h={hh}
                  d={hd}
                  expression={expression}
                  mouth={pose.mouth}
                  blink={blink}
                  blush={b.female || kid}
                  kid={b.kid ?? kid}
                  glasses={look.glasses}
                  mustache={look.mustache ? look.hairColor : undefined}
                  old={old}
                  mole={look.mole}
                  eyeColor={look.eyeColor ?? "#5A3A24"}
                  lashes={b.female}
                />
                {/* 髪は一辺 s の立方体の頭に合わせて作ってあるので、頭の高さ・奥行きに合わせて縮める */}
                <group scale={[1, hh / s, hd / s]}>
                  <BlockHair
                    s={s}
                    style={look.hair}
                    color={look.hairColor}
                    cap={look.cap}
                    cowlick={look.cowlick}
                  />
                </group>
                {/* 感情マーク：頭の右上（汗・キラキラはほおの横） */}
                {EMOTION_OF[expression] ? (
                  <EmotionIcon
                    kind={EMOTION_OF[expression]!}
                    p={
                      EMOTION_OF[expression] === "sweat" ||
                      EMOTION_OF[expression] === "sparkle"
                        ? [-s * 0.62, -hh * 0.08, hd * 0.5 + 0.03]
                        : [-s * 0.68, hh * 0.42, 0.05]
                    }
                    size={
                      (EMOTION_OF[expression] === "sweat" ? 0.12 : 0.18) * hs
                    }
                    age={faceAge}
                  />
                ) : null}
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};
