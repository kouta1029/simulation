// ブロック人形（独自デザイン）：立方体の頭＋直方体の胴、直方体の腕と脚。アニメ調（輪郭線＋2段階の陰）。
// 関節は肩・腰・首だけで、まるっこい人形（Person）と同じポーズ・表情・持つ物をそのまま使える。
// Person から look.style === "block" のときに呼ばれる。原点は足元の中心、正面は +z。
import React from "react";
import { REST, Vec3 } from "./actions";
import { BLOCK_BODIES, SEAT_H } from "./bodies";
import { BlockHair } from "./BlockHair";
import { Face } from "./Face";
import type { PersonProps } from "./Person";
import { Held, Spoon } from "./Props";
import { Cube } from "./Shape";

const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `#${[f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
};

/** 腕・脚：上から順に色の違う区間を積んだ角柱（軸は上端） */
const Limb: React.FC<{
  w: number;
  d: number;
  parts: { len: number; c: string; grow?: number }[];
}> = ({ w, d, parts }) => {
  let y = 0;
  return (
    <>
      {parts.map((p, i) => {
        const g = p.grow ?? 0;
        const node = (
          <Cube
            key={i}
            p={[0, y - p.len / 2, g / 2]}
            sz={[w + g * 0.4, p.len, d + g]}
            c={p.c}
          />
        );
        y -= p.len;
        return node;
      })}
    </>
  );
};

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

  // ---- 腕：袖の長さは服で決まる ----
  const hand = Math.min(b.armW, b.armLen * 0.25);
  const sleeve = top === "tshirt" || dress ? b.armLen * 0.35 : b.armLen - hand;
  const armParts = [
    { len: sleeve, c: look.topColor },
    ...(top === "suit" ? [{ len: 0.03, c: "#F4F4F4" }] : []),
    { len: b.armLen - sleeve - (top === "suit" ? 0.03 : 0), c: look.skin },
  ];

  // ---- 脚：ズボン・半ズボン・スカート ----
  const shoeH = b.legLen * 0.18;
  const rest = b.legLen - shoeH;
  const legParts =
    look.bottom === "pants" && !dress
      ? [
          { len: rest, c: look.bottomColor },
          { len: shoeH, c: look.shoeColor, grow: 0.04 },
        ]
      : look.bottom === "shorts" && !dress
        ? [
            { len: rest * 0.45, c: look.bottomColor, grow: 0.01 },
            { len: rest * 0.35, c: look.skin },
            { len: rest * 0.2, c: "#F2F2F2" },
            { len: shoeH, c: look.shoeColor, grow: 0.04 },
          ]
        : [
            {
              len: rest * 0.75,
              c: old ? shade(look.bottomColor, 0.7) : look.skin,
            },
            {
              len: rest * 0.25,
              c: old ? shade(look.bottomColor, 0.7) : "#F2F2F2",
            },
            { len: shoeH, c: look.shoeColor, grow: 0.04 },
          ];
  const skirtLen = b.legLen * (old ? 0.78 : kid ? 0.55 : 0.62);
  const skirtColor = dress ? look.topColor : look.bottomColor;

  // ---- 姿勢 ----
  const sitK = pose.sit;
  const hipY = b.legLen + sitK * Math.max(0, SEAT_H - b.legLen);
  const legX = b.torsoW / 2 - b.legW / 2 - 0.005;
  const armX = b.torsoW / 2 + b.armW / 2 + 0.01;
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

  // ---- 服の前面の飾り ----
  const fz = b.torsoD / 2 + 0.006;
  const flatBox = (
    key: string,
    p: Vec3,
    sz: [number, number],
    c: string,
    out = 0,
  ) => (
    <Cube
      key={key}
      p={[p[0], p[1], fz + out]}
      sz={[sz[0], sz[1], 0.01]}
      c={c}
      line={false}
    />
  );
  const front: React.ReactNode[] = [];
  if (top === "suit") {
    front.push(
      flatBox("shirt", [0, H * 0.78, 0], [b.torsoW * 0.3, H * 0.44], "#F7F7F7"),
      flatBox(
        "tie",
        [0, H * 0.7, 0],
        [b.torsoW * 0.09, H * 0.5],
        look.accentColor,
        0.006,
      ),
      flatBox(
        "btn",
        [b.torsoW * 0.07, H * 0.3, 0],
        [0.026, 0.026],
        shade(look.topColor, 0.55),
      ),
    );
  } else if (top === "hoodie") {
    front.push(
      flatBox(
        "pocket",
        [0, H * 0.22, 0],
        [b.torsoW * 0.62, H * 0.24],
        shade(look.topColor, 0.82),
      ),
      flatBox(
        "s1",
        [-b.torsoW * 0.1, H * 0.74, 0],
        [0.018, H * 0.3],
        look.accentColor,
      ),
      flatBox(
        "s2",
        [b.torsoW * 0.1, H * 0.74, 0],
        [0.018, H * 0.3],
        look.accentColor,
      ),
      <Cube
        key="hood"
        p={[0, H * 0.94, -b.torsoD / 2 - 0.035]}
        sz={[b.torsoW * 0.78, H * 0.22, 0.08]}
        c={shade(look.topColor, 0.9)}
      />,
    );
  } else if (top === "cardigan") {
    front.push(
      flatBox("inner", [0, H / 2, 0], [b.torsoW * 0.26, H], look.accentColor),
      ...[0.25, 0.5, 0.75].map((k) =>
        flatBox(
          `b${k}`,
          [b.torsoW * 0.17, H * k, 0],
          [0.026, 0.026],
          shade(look.topColor, 0.5),
          0.004,
        ),
      ),
    );
  } else if (top === "apron") {
    front.push(
      flatBox(
        "apron",
        [0, H * 0.4, 0],
        [b.torsoW * 0.78, H * 0.8],
        look.accentColor,
        0.004,
      ),
      flatBox(
        "pk",
        [0, H * 0.25, 0],
        [b.torsoW * 0.4, H * 0.15],
        shade(look.accentColor, 0.85),
        0.01,
      ),
    );
  } else if (dress) {
    front.push(
      flatBox(
        "collar",
        [0, H * 0.93, 0],
        [b.torsoW * 0.42, H * 0.1],
        look.accentColor,
      ),
    );
  } else {
    front.push(
      flatBox(
        "neck",
        [0, H * 0.95, 0],
        [b.torsoW * 0.36, H * 0.07],
        shade(look.topColor, 0.78),
      ),
    );
  }

  return (
    <group position={position} rotation={[0, facing, 0]}>
      {shadow ? (
        <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[b.torsoW * 0.75, 24]} />
          <meshBasicMaterial color="#000" transparent opacity={0.22} />
        </mesh>
      ) : null}
      {spoon && (spoon.state === "fall" || spoon.state === "floor") ? (
        <Spoon
          p={[
            -b.torsoW * 0.45,
            spoon.state === "floor"
              ? 0.02
              : 0.02 + (hipY + H * 0.4) * (1 - spoon.k * spoon.k),
            b.torsoD * 0.9,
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
          {/* 脚 */}
          {[1, -1].map((side) => (
            <group
              key={`leg${side}`}
              position={[side * legX, 0, 0]}
              rotation={legRot(side === 1 ? pose.legL : pose.legR, side)}
            >
              <Limb w={b.legW} d={b.legW} parts={legParts} />
            </group>
          ))}
          {/* スカート（腰についていて脚とは別に動く） */}
          {skirt ? (
            <group rotation={[-0.35 * sitK, 0, 0]}>
              <Cube
                p={[0, -skirtLen / 2 + 0.02, 0.01 * sitK]}
                sz={[b.torsoW + 0.06, skirtLen, b.torsoD + 0.08]}
                c={skirtColor}
              />
            </group>
          ) : null}
          {/* 胴（腰を軸に曲がる） */}
          <group
            rotation={[pose.torso[0] + b.stoop, pose.torso[1], pose.torso[2]]}
          >
            <Cube
              p={[0, H / 2, 0]}
              sz={[b.torsoW, H, b.torsoD]}
              c={look.topColor}
            />
            {front}
            {look.scarf ? (
              <group>
                <Cube
                  p={[0, H * 0.97, 0]}
                  sz={[b.torsoW * 0.8, H * 0.14, b.torsoD + 0.06]}
                  c={look.scarf}
                />
                <Cube
                  p={[b.torsoW * 0.18, H * 0.72, fz + 0.03]}
                  sz={[b.torsoW * 0.16, H * 0.42, 0.04]}
                  r={[0.08, 0, 0.06]}
                  c={look.scarf}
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
                <group position={[0, b.armW / 2, 0]}>
                  <Limb w={b.armW} d={b.armW} parts={armParts} />
                </group>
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
                <Cube p={[0, 0, 0]} sz={[s, s, s]} c={look.skin} />
                {/* 耳 */}
                {look.hair !== "long" && look.hair !== "bob"
                  ? [-1, 1].map((side) => (
                      <Cube
                        key={`ear${side}`}
                        p={[side * (s / 2 + 0.014), -s * 0.04, 0]}
                        sz={[0.028, s * 0.18, s * 0.14]}
                        c={shade(look.skin, 0.93)}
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
