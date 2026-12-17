// 登場人物：まるっこいアニメ調の人形。大きな球の頭＋楕円体の胴、短いカプセルの腕と脚、丸い手と靴。
// 体型（6種）＋見た目（髪・服・色）＋ポーズ＋表情で描く。関節は肩・腰・首だけなので、角度を決めるだけで動く。
// 原点は足元の中心。正面は +z 方向（facing で回す）。three の要素なので <ThreeCanvas> の中に置く。
import React from "react";
import { Pose, REST, Vec3 } from "./actions";
import { BODIES, HEAD_SINK, SEAT_H } from "./bodies";
import { Expression, Face } from "./Face";
import { Hair } from "./Hair";
import { Look } from "./looks";
import { Ball, Cyl, Pill } from "./Shape";
import { Held, HoldItem, Spoon } from "./Props";
import { BlockPerson } from "./BlockPerson";

export type { HoldItem };

export const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `#${[f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
};

const HEAD_WIDE = 1.06; // 頭は少し横長（おもち型）

export type PersonProps = {
  look: Look;
  pose?: Pose;
  expression?: Expression;
  position?: Vec3;
  facing?: number; // 向き [rad]。0=正面（+z）、π/2=右を向く、π=後ろ向き
  frame?: number; // まばたき用
  seed?: number; // まばたきのタイミングをずらす
  shadow?: boolean;
  /**
   * スプーン：hand＝右手に持つ、fall＝手から床へ落ちている途中（k は 0→1）、floor＝足元の床に落ちている
   */
  spoon?: { state: "hand" | "fall" | "floor" | "none"; k: number };
  /** 右手に持つ物（スプーン以外）。電話・スマホを見る動作のときは書かなくてもスマホを持つ */
  hold?: HoldItem;
  /** 今の表情になってからのフレーム数（ブロック人形の感情マークが飛び出す動き）。なければ最初から出ている */
  faceAge?: number;
};

export const Person: React.FC<PersonProps> = (props) => {
  // ブロック人形は別の描き方（ポーズ・表情・持つ物の扱いは共通）
  if (props.look.style === "block") return <BlockPerson {...props} />;
  const {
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
  } = props;
  const b = BODIES[look.body];
  const s = b.head;
  const R = s / 2;
  const old = look.body === "grandpa" || look.body === "grandma";
  const kid = look.body === "boy" || look.body === "girl";
  const top = look.top;
  const dress = top === "dress";
  const skirt = look.bottom === "skirt" || dress;
  const H = b.torsoH;

  // ---- 胴（楕円体）。y の高さでの前面の位置（服の飾りを貼る） ----
  const ry = H * 0.58;
  const cy = H * 0.5;
  const frontZ = (y: number) =>
    (b.torsoD / 2) * Math.sqrt(Math.max(0, 1 - ((y - cy) / ry) ** 2));

  // ---- 腕：袖の長さは服で決まる ----
  const shortSleeve = top === "tshirt" || dress;
  const armR = b.armW / 2;

  // ---- 脚 ----
  const legR = b.legW / 2;
  const legColor =
    look.bottom === "pants" && !dress
      ? look.bottomColor
      : old
        ? shade(look.bottomColor, 0.7)
        : look.skin;
  const shorts = look.bottom === "shorts" && !dress;
  const skirtColor = dress ? look.topColor : look.bottomColor;
  const skirtLen = b.legLen * (old ? 0.85 : kid ? 0.6 : 0.7) + H * 0.2;

  // ---- 姿勢 ----
  const sitK = pose.sit;
  const hipY = b.legLen + sitK * Math.max(0, SEAT_H - b.legLen); // 座ると座面の高さへ（子供は足がぶらぶら）
  const legX = b.torsoW * 0.22;
  const armX = b.torsoW / 2 - armR * 0.3;
  const shoulderY = H * 0.8;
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

  // ---- 服の前面の飾り（胴の表面に平たい形を貼る） ----
  const at = (y: number, out = 0): Vec3 => [0, y, frontZ(y) + out];
  const flat = (rx: number, ryy: number): [number, number, number] => [
    rx,
    ryy,
    0.02,
  ];
  const front: React.ReactNode[] = [];
  if (top === "suit") {
    front.push(
      <Ball
        key="shirt"
        rad={1}
        s={flat(b.torsoW * 0.17, H * 0.26)}
        p={at(H * 0.8, -0.012)}
        c="#F7F7F7"
        line={false}
      />,
      <Ball
        key="knot"
        rad={b.torsoW * 0.045}
        p={at(H * 0.9, 0.005)}
        c={look.accentColor}
        line={false}
      />,
      <Pill
        key="tie"
        rad={b.torsoW * 0.04}
        len={H * 0.36}
        p={at(H * 0.7, 0.004)}
        c={look.accentColor}
        line={false}
      />,
      ...[0.42, 0.24].map((k) => (
        <Ball
          key={`b${k}`}
          rad={0.016}
          p={at(H * k, 0.002)}
          c={shade(look.topColor, 0.55)}
          line={false}
          flat
        />
      )),
    );
  } else if (top === "hoodie") {
    front.push(
      <Pill
        key="hood"
        rad={H * 0.13}
        len={b.torsoW * 0.75}
        p={[0, H * 0.93, -b.torsoD * 0.28]}
        r={[0, 0, Math.PI / 2]}
        c={shade(look.topColor, 0.9)}
      />,
      ...[-1, 1].map((x) => (
        <Pill
          key={`s${x}`}
          rad={0.01}
          len={H * 0.26}
          p={[x * b.torsoW * 0.09, H * 0.74, frontZ(H * 0.74) + 0.004]}
          c={look.accentColor}
          line={false}
          flat
        />
      )),
      <Ball
        key="pocket"
        rad={1}
        s={flat(b.torsoW * 0.28, H * 0.11)}
        p={at(H * 0.3, -0.006)}
        c={shade(look.topColor, 0.82)}
        line={false}
      />,
    );
  } else if (top === "cardigan") {
    front.push(
      <Ball
        key="inner"
        rad={1}
        s={flat(b.torsoW * 0.12, H * 0.45)}
        p={at(H * 0.55, -0.012)}
        c={look.accentColor}
        line={false}
      />,
      ...[0.72, 0.52, 0.32].map((k) => (
        <Ball
          key={`b${k}`}
          rad={0.018}
          p={[b.torsoW * 0.13, H * k, frontZ(H * k) - 0.002]}
          c={shade(look.topColor, 0.5)}
          line={false}
          flat
        />
      )),
    );
  } else if (top === "apron") {
    front.push(
      <Ball
        key="apron"
        rad={1}
        s={flat(b.torsoW * 0.36, H * 0.42)}
        p={at(H * 0.42, -0.008)}
        c={look.accentColor}
        line
      />,
      <Ball
        key="pk"
        rad={1}
        s={flat(b.torsoW * 0.16, H * 0.07)}
        p={at(H * 0.3, 0.006)}
        c={shade(look.accentColor, 0.85)}
        line={false}
      />,
    );
  } else if (dress) {
    front.push(
      <Ball
        key="collar"
        rad={1}
        s={flat(b.torsoW * 0.2, H * 0.08)}
        p={at(H * 0.94, -0.01)}
        c={look.accentColor}
        line={false}
      />,
    );
  } else {
    front.push(
      <Ball
        key="neck"
        rad={1}
        s={flat(b.torsoW * 0.16, H * 0.06)}
        p={at(H * 0.95, -0.012)}
        c={shade(look.topColor, 0.78)}
        line={false}
      />,
    );
  }

  return (
    <group position={position} rotation={[0, facing, 0]}>
      {shadow ? (
        <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[b.torsoW * 0.7, 24]} />
          <meshBasicMaterial color="#000" transparent opacity={0.22} />
        </mesh>
      ) : null}
      {/* 床に落ちていく／落ちたスプーン（右手の前あたりから床へ） */}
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
          {/* 脚（腰が関節）＋丸い靴 */}
          {[1, -1].map((side) => (
            <group
              key={`leg${side}`}
              position={[side * legX, 0, 0]}
              rotation={legRot(side === 1 ? pose.legL : pose.legR, side)}
            >
              <Pill
                rad={legR}
                len={b.legLen + legR}
                p={[0, -b.legLen / 2 + legR / 2, 0]}
                c={legColor}
              />
              {shorts ? (
                <Pill
                  rad={legR * 1.25}
                  len={b.legLen * 0.5}
                  p={[0, -b.legLen * 0.15, 0]}
                  c={look.bottomColor}
                />
              ) : null}
              <Ball
                rad={legR * 1.25}
                s={[1, 0.62, 1.45]}
                p={[0, -b.legLen + legR * 0.78, legR * 0.45]}
                c={look.shoeColor}
              />
            </group>
          ))}
          {/* スカート・ワンピースの裾（腰についていて脚とは別に動く） */}
          {skirt ? (
            <group rotation={[-0.4 * sitK, 0, 0]}>
              <Cyl
                top={b.torsoW * 0.46}
                bottom={b.torsoW * (old ? 0.56 : 0.64)}
                h={skirtLen}
                p={[0, H * 0.2 - skirtLen / 2, 0]}
                s={[1, 1, b.torsoD / b.torsoW]}
                c={skirtColor}
              />
            </group>
          ) : null}
          {/* 胴（腰を軸に曲がる） */}
          <group
            rotation={[pose.torso[0] + b.stoop, pose.torso[1], pose.torso[2]]}
          >
            <Ball
              rad={1}
              s={[b.torsoW / 2, ry, b.torsoD / 2]}
              p={[0, cy, 0]}
              c={look.topColor}
              seg={28}
            />
            {/* ズボン・スカートの腰まわり（胴の下半分を下の服の色に） */}
            {!dress ? (
              <Ball
                rad={1}
                s={[b.torsoW / 2 + 0.006, H * 0.3, b.torsoD / 2 + 0.006]}
                p={[0, H * 0.14, 0]}
                c={skirt ? skirtColor : look.bottomColor}
                seg={28}
              />
            ) : null}
            {front}
            {/* マフラー（首まわりの輪＋前に垂れる端） */}
            {look.scarf ? (
              <group>
                <Ball
                  rad={1}
                  s={[b.torsoW * 0.42, H * 0.12, b.torsoD * 0.5]}
                  p={[0, H * 0.95, 0]}
                  c={look.scarf}
                  seg={24}
                />
                <Pill
                  rad={b.torsoW * 0.07}
                  len={H * 0.45}
                  p={[b.torsoW * 0.15, H * 0.72, frontZ(H * 0.72) + 0.02]}
                  r={[0.1, 0, 0.08]}
                  c={look.scarf}
                />
              </group>
            ) : null}
            {/* 腕（肩が関節）＋丸い手 */}
            {[1, -1].map((side) => (
              <group
                key={`arm${side}`}
                position={[side * armX, shoulderY, 0]}
                rotation={armRot(side === 1 ? pose.armL : pose.armR, side)}
              >
                <Pill
                  rad={armR}
                  len={b.armLen}
                  p={[0, -b.armLen / 2 + armR, 0]}
                  c={shortSleeve ? look.skin : look.topColor}
                />
                {shortSleeve ? (
                  <Pill
                    rad={armR * 1.3}
                    len={b.armLen * 0.45}
                    p={[0, -b.armLen * 0.12, 0]}
                    c={look.topColor}
                  />
                ) : null}
                <Ball
                  rad={armR * 1.3}
                  p={[0, -b.armLen + armR * 0.9, 0]}
                  c={look.skin}
                />
                {side === -1 && hold !== "none" ? (
                  <group position={[0, -b.armLen + armR * 0.6, 0]}>
                    <Held
                      item={hold}
                      reach={Math.max(0.2, hipY + shoulderY - b.armLen)}
                    />
                  </group>
                ) : null}
                {side === -1 && spoon?.state === "hand" ? (
                  <Spoon
                    p={[0, -b.armLen + armR * 0.2, armR * 1.4]}
                    r={[-1.2, 0, 0]}
                  />
                ) : null}
              </group>
            ))}
            {/* 頭（首を軸に回る。老人は前かがみの分だけ顔を起こす） */}
            <group
              position={[0, H - HEAD_SINK, 0]}
              rotation={[
                pose.head[0] - b.stoop * 0.8,
                pose.head[1],
                pose.head[2],
              ]}
            >
              <group position={[0, R, 0]} scale={[HEAD_WIDE, 1, 1]}>
                <Ball rad={R} c={look.skin} seg={32} />
                {/* 耳 */}
                {look.hair !== "long" && look.hair !== "bob"
                  ? [-1, 1].map((side) => (
                      <Ball
                        key={`ear${side}`}
                        rad={R * 0.16}
                        s={[0.6, 1, 0.9]}
                        p={[side * R * 0.98, -R * 0.05, -R * 0.05]}
                        c={look.skin}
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
                />
                <Hair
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
