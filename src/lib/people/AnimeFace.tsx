// ブロック人形の顔（参考の絵柄）：平らな頭の前面に、形を切り抜いた板を重ねて描く。画像は使わない。
// 目：太い上まつげの線・白目・大きな茶色の瞳（上はまぶたで切れる）・ハイライト1つ。
// まゆ：太くまっすぐ。口：上の歯と赤い舌が見える D 字の口。
import React from "react";
import * as THREE from "three";
import { Ring } from "./Shape";
import type { Expression } from "./Face";

type P = [number, number];

const LASH = "#1E1614";
const MOUTH_IN = "#5A1A1E";
const TONGUE = "#E0504E";
const TEETH = "#FFFFFF";
const BLUSH = "#FF8F9C";
const LOWER = "#7A564A";

/** 点の列を塗りつぶした板（陰なし） */
const Poly: React.FC<{
  pts: P[];
  c: string;
  z: number;
  opacity?: number;
}> = ({ pts, c, z, opacity = 1 }) => {
  const key = pts.map((p) => `${p[0].toFixed(4)},${p[1].toFixed(4)}`).join(";");
  const shape = React.useMemo(() => {
    const sh = new THREE.Shape();
    pts.forEach(([x, y], i) => (i === 0 ? sh.moveTo(x, y) : sh.lineTo(x, y)));
    sh.closePath();
    return sh;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return (
    <mesh position={[0, 0, z]}>
      <shapeGeometry args={[shape]} />
      <meshBasicMaterial
        color={c}
        transparent={opacity < 1}
        opacity={opacity}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
};

const N = 24;
const range = (a: number, b: number, n = N) =>
  Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const arch = (u: number, k = 1) =>
  Math.pow(Math.max(0, Math.sin(Math.PI * u)), k);

/** 線（y(u) に沿った帯。太さ t(u)） */
const band = (
  x0: number,
  x1: number,
  y: (u: number) => number,
  t: (u: number) => number,
): P[] => {
  const us = range(0, 1);
  const up = us.map((u): P => [x0 + (x1 - x0) * u, y(u) + t(u) / 2]);
  const dn = us.map((u): P => [x0 + (x1 - x0) * u, y(u) - t(u) / 2]).reverse();
  return [...up, ...dn];
};

/** 上下の輪郭 top(u)・bot(u) で囲んだ形 */
const between = (
  x0: number,
  x1: number,
  top: (u: number) => number,
  bot: (u: number) => number,
): P[] => {
  const us = range(0, 1);
  return [
    ...us.map((u): P => [x0 + (x1 - x0) * u, top(u)]),
    ...us.map((u): P => [x0 + (x1 - x0) * u, bot(u)]).reverse(),
  ];
};

/** だ円を、上下の輪郭の内側に切り取る */
const clippedEllipse = (
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  x0: number,
  x1: number,
  top: (u: number) => number,
  bot: (u: number) => number,
): P[] =>
  range(0, Math.PI * 2, 40).map((a): P => {
    const x = cx + rx * Math.cos(a);
    const u = Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
    const inside = x >= x0 && x <= x1;
    const y = cy + ry * Math.sin(a);
    if (!inside) return [x, Math.max(bot(u), Math.min(top(u), cy))];
    return [x, Math.max(bot(u), Math.min(top(u), y))];
  });

const mix = (a: string, b: string, k: number) =>
  "#" + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();

// ---- 目 ----
const Eye: React.FC<{
  side: number;
  ex: Expression;
  blink: boolean;
  color: string;
  lashes: boolean;
}> = ({ side, ex, blink, color, lashes }) => {
  const W = ex === "surprised" ? 0.5 : 0.56;
  const x0 = -W / 2; // 内側（目頭）
  const x1 = W / 2; // 外側（目じり）
  // 閉じた目
  if (ex === "happy" || ex === "smile") {
    return (
      <Poly
        z={0.006}
        c={LASH}
        pts={band(
          x0 + 0.03,
          x1 - 0.02,
          (u) => -0.03 + 0.09 * arch(u, 0.8),
          () => 0.05,
        )}
      />
    );
  }
  if (ex === "sleepy" || (blink && ex !== "surprised")) {
    return (
      <>
        <Poly
          z={0.006}
          c={LASH}
          pts={band(
            x0,
            x1,
            (u) => -0.03 - 0.04 * arch(u) + 0.03 * u,
            (u) => 0.04 + 0.015 * u,
          )}
        />
        {lashes ? (
          <Poly
            z={0.006}
            c={LASH}
            pts={[
              [x1 - 0.02, 0.01],
              [x1 + 0.07, -0.05],
              [x1 - 0.01, -0.02],
            ]}
          />
        ) : null}
      </>
    );
  }

  const big = ex === "surprised";
  const At = big ? 0.25 : 0.21;
  const Ab = big ? 0.24 : 0.2;
  const base = (u: number) => (big ? 0 : -0.02 + 0.07 * u); // 目じりを少し上げる
  const sadLid = ex === "sad" || ex === "worried" || ex === "cry";
  const drop = (u: number) =>
    ex === "angry"
      ? 0.04 + 0.15 * (1 - u) // 目頭側が下がる
      : sadLid
        ? 0.08 + 0.06 * u // 半分まぶたが下り、目じり側が下がる
        : ex === "sly"
          ? 0.15
          : 0;
  const bot = (u: number) => base(u) - Ab * arch(u, 0.85);
  const top = (u: number) =>
    Math.max(bot(u) + 0.004, base(u) + At * arch(u, 0.7) - drop(u));

  // 瞳（上はまぶたで切れる）
  const ix = big ? 0 : -0.01;
  const iy = (big ? 0 : 0.01) - (sadLid ? 0.03 : 0);
  const rx = big ? 0.1 : 0.155;
  const ry = big ? 0.12 : 0.21;
  const iris = (cx: number, cy: number, ex2: number, ey2: number) =>
    clippedEllipse(cx, cy, ex2, ey2, x0, x1, top, bot);
  // ハイライトは光の向きをそろえる（左上）
  const hx = ix - 0.055 * side;
  const lashT = (u: number) => 0.05 + 0.035 * u;

  return (
    <>
      <Poly z={0} c="#FFFFFF" pts={between(x0, x1, top, bot)} />
      <Poly
        z={0.001}
        c={mix(color, "#000000", 0.3)}
        pts={iris(ix, iy, rx, ry)}
      />
      <Poly
        z={0.002}
        c={mix(color, "#FFFFFF", 0.22)}
        pts={iris(ix, iy - ry * 0.3, rx * 0.72, ry * 0.55)}
      />
      <Poly
        z={0.003}
        c="#160E0C"
        pts={iris(ix, iy + 0.01, rx * 0.42, ry * 0.5)}
      />
      <Poly
        z={0.004}
        c="#FFFFFF"
        pts={iris(hx, iy + ry * 0.38, big ? 0.03 : 0.045, big ? 0.03 : 0.045)}
      />
      <Poly
        z={0.004}
        c="#FFFFFF"
        pts={iris(-hx + 2 * ix + 0.02 * side, iy - ry * 0.5, 0.018, 0.018)}
      />
      {/* 下まぶたの細い線（目じり側） */}
      <Poly
        z={0.005}
        c={LOWER}
        pts={band(
          x0 + W * 0.4,
          x1,
          (u) => bot(0.4 + 0.6 * u),
          () => 0.012,
        )}
      />
      {/* 太い上まつげの線＋目じりのはね */}
      <Poly
        z={0.006}
        c={LASH}
        pts={[
          ...range(0, 1).map(
            (u): P => [x0 - 0.01 + (W + 0.01) * u, top(u) + lashT(u) * 0.75],
          ),
          [x1 + 0.06, top(1) - 0.03],
          ...range(0, 1)
            .reverse()
            .map(
              (u): P => [x0 - 0.01 + (W + 0.01) * u, top(u) - lashT(u) * 0.25],
            ),
        ]}
      />
      {lashes ? (
        <>
          <Poly
            z={0.006}
            c={LASH}
            pts={[
              [x1 - 0.06, top(0.85) + 0.03],
              [x1 + 0.04, top(1) + 0.08],
              [x1 - 0.01, top(0.95) + 0.02],
            ]}
          />
          <Poly
            z={0.006}
            c={LASH}
            pts={[
              [x1 - 0.13, top(0.7) + 0.03],
              [x1 - 0.06, top(0.85) + 0.1],
              [x1 - 0.08, top(0.8) + 0.03],
            ]}
          />
        </>
      ) : null}
    </>
  );
};

// ---- 口 ----
/** 上が平らで下が丸い口（D 字）。corner：口角の上がり（- で下がる） */
const OpenMouth: React.FC<{
  w: number;
  h: number;
  corner: number;
  teeth?: boolean;
}> = ({ w, h, corner, teeth = true }) => {
  const x0 = -w / 2;
  const x1 = w / 2;
  const top = (u: number) => corner * (2 * u - 1) ** 2 - corner * 0.3;
  const bot = (u: number) => top(u) - h * arch(u, 0.75);
  const tongue = clippedEllipse(
    0,
    top(0.5) - h * 0.95,
    w * 0.3,
    h * 0.5,
    x0,
    x1,
    top,
    bot,
  );
  const tTop = (u: number) => top(u) + 0.01;
  const tBot = (u: number) =>
    Math.max(bot(u), top(u) - Math.min(0.04, h * 0.3));
  return (
    <>
      <Poly z={0} c={MOUTH_IN} pts={between(x0, x1, top, bot)} />
      <Poly z={0.001} c={TONGUE} pts={tongue} />
      {teeth && h > 0.06 ? (
        <Poly
          z={0.002}
          c={TEETH}
          pts={between(
            x0 + w * 0.14,
            x1 - w * 0.14,
            (u) => Math.min(tTop(0.14 + 0.72 * u), top(0.14 + 0.72 * u)),
            (u) => tBot(0.14 + 0.72 * u),
          )}
        />
      ) : null}
    </>
  );
};

/** 閉じた口の線。k：+ で ∪（笑み）、- で ∩（への字） */
const LineMouth: React.FC<{
  w: number;
  k: number;
  dx?: number;
  tilt?: number;
}> = ({ w, k, dx = 0, tilt = 0 }) => (
  <group position={[dx, 0, 0]} rotation={[0, 0, tilt]}>
    <Poly
      z={0}
      c={MOUTH_IN}
      pts={band(
        -w / 2,
        w / 2,
        (u) => -k * arch(u),
        (u) => 0.022 + 0.012 * arch(u),
      )}
    />
  </group>
);

export const AnimeFace: React.FC<{
  s: number;
  expression: Expression;
  mouth: number;
  blink: boolean;
  blush: boolean;
  glasses?: boolean;
  mustache?: string;
  old?: boolean;
  mole?: boolean;
  eyeColor: string;
  lashes: boolean;
}> = ({
  s,
  expression: ex,
  mouth: talk,
  blink,
  blush,
  glasses,
  mustache,
  old,
  mole,
  eyeColor,
  lashes,
}) => {
  const R = s / 2;
  const EX = 0.46; // 目の左右の位置
  const EY = 0.0; // 目の高さ
  const MY = -0.6; // 口の高さ

  // まゆ（+ で内側が下がる）
  const tilt = {
    normal: -0.04,
    happy: -0.1,
    angry: 0.5,
    sad: -0.3,
    surprised: -0.08,
    sly: 0.15,
    worried: -0.38,
    smile: -0.2,
    sleepy: -0.05,
    cry: -0.4,
  }[ex];
  const browY = ex === "surprised" ? 0.42 : ex === "angry" ? 0.32 : 0.36;

  let m: React.ReactNode;
  const talking = talk > 0.15;
  if (ex === "happy")
    m = <OpenMouth w={0.56} h={0.24 + 0.06 * talk} corner={0.05} />;
  else if (ex === "normal")
    m = talking ? (
      <OpenMouth w={0.4} h={0.09 + 0.14 * talk} corner={0.03} />
    ) : (
      <OpenMouth w={0.46} h={0.17} corner={0.045} />
    );
  else if (ex === "surprised")
    m = <OpenMouth w={0.28} h={0.22 + 0.05 * talk} corner={-0.03} />;
  else if (ex === "angry")
    m = <OpenMouth w={0.4} h={0.17 + 0.06 * talk} corner={-0.03} />;
  else if (talking)
    m = (
      <OpenMouth
        w={0.22}
        h={0.04 + 0.1 * talk}
        corner={ex === "smile" ? 0.02 : -0.01}
      />
    );
  else if (ex === "smile") m = <LineMouth w={0.34} k={0.06} />;
  else if (ex === "sly")
    m = <LineMouth w={0.28} k={0.03} dx={0.06} tilt={0.25} />;
  else if (ex === "sleepy")
    m = <OpenMouth w={0.12} h={0.1} corner={-0.02} teeth={false} />;
  else m = <LineMouth w={0.24} k={-0.05} />; // 悲しい・困る・泣く

  return (
    <group position={[0, 0, R + 0.004]} scale={[R, R, 1]}>
      {[-1, 1].map((side) => (
        <group
          key={`eye${side}`}
          position={[side * EX, EY, 0]}
          scale={[side, 1, 1]}
        >
          <Eye
            side={side}
            ex={ex}
            blink={blink}
            color={eyeColor}
            lashes={lashes}
          />
        </group>
      ))}
      {[-1, 1].map((side) => {
        const raise = ex === "sly" && side === 1 ? 0.06 : 0;
        const t = ex === "sly" ? (side === 1 ? -0.25 : 0.3) : tilt;
        return (
          <group
            key={`brow${side}`}
            position={[side * EX, browY + raise, 0.008]}
            scale={[side, 1, 1]}
          >
            <group rotation={[0, 0, t]}>
              <Poly
                z={0}
                c={old ? "#9A9A9A" : LASH}
                pts={band(
                  -0.19,
                  0.17,
                  (u) => 0.015 * arch(u),
                  (u) => 0.09 - 0.035 * u,
                )}
              />
            </group>
          </group>
        );
      })}
      <group position={[0, MY, 0.004]}>{m}</group>
      {blush || ex === "happy" || ex === "smile"
        ? [-1, 1].map((side) => (
            <group key={`blush${side}`} position={[side * 0.6, -0.33, 0.002]}>
              <Poly
                z={0}
                c={BLUSH}
                opacity={0.7}
                pts={clippedEllipse(
                  0,
                  0,
                  0.13,
                  0.065,
                  -1,
                  1,
                  () => 1,
                  () => -1,
                )}
              />
              {ex === "happy"
                ? [-0.05, 0, 0.05].map((dx) => (
                    <Poly
                      key={dx}
                      z={0.001}
                      c="#E0707F"
                      pts={band(
                        dx - 0.015,
                        dx + 0.015,
                        (u) => 0.03 - 0.06 * u,
                        () => 0.012,
                      )}
                    />
                  ))
                : null}
            </group>
          ))
        : null}
      {ex === "cry"
        ? [-1, 1].map((side) => (
            <group
              key={`tear${side}`}
              position={[side * (EX + 0.06), EY - 0.2, 0.01]}
            >
              <Poly
                z={0}
                c="#8FD3FF"
                pts={[
                  [-0.03, 0.05],
                  [0.03, 0.05],
                  [0.045, -0.24],
                  [0, -0.3],
                  [-0.045, -0.24],
                ]}
              />
            </group>
          ))
        : null}
      {mole ? (
        <group position={[0.36, -0.34, 0.003]}>
          <Poly
            z={0}
            c="#3A2A24"
            pts={clippedEllipse(
              0,
              0,
              0.03,
              0.03,
              -1,
              1,
              () => 1,
              () => -1,
            )}
          />
        </group>
      ) : null}
      {mustache
        ? [-1, 1].map((side) => (
            <group
              key={`mu${side}`}
              position={[side * 0.1, -0.4, 0.006]}
              rotation={[0, 0, side * 0.25]}
            >
              <Poly
                z={0}
                c={mustache}
                pts={clippedEllipse(
                  0,
                  0,
                  0.13,
                  0.055,
                  -1,
                  1,
                  () => 1,
                  () => -1,
                )}
              />
            </group>
          ))
        : null}
      {glasses ? (
        <>
          {[-1, 1].map((side) => (
            <group
              key={`gl${side}`}
              position={[side * EX, EY, 0.06]}
              scale={[1 / R, 1 / R, 1]}
            >
              <Ring rad={0.27 * R} tube={0.02 * R} c="#3A3340" />
            </group>
          ))}
          <Poly
            z={0.06}
            c="#3A3340"
            pts={band(
              -0.15,
              0.15,
              () => EY + 0.06,
              () => 0.03,
            )}
          />
        </>
      ) : null}
    </group>
  );
};
