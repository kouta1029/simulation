// ブロック人形の顔（BLOCKER 規格 4.1・4.2）：頭の前面に、形を切り抜いた陰なしの板を重ねて描く。画像は使わない。
// 配置は顔の面（頭の前面の幅86%・高さ82%）の上の割合で決める：眉 V0.71、目 V0.48・U0.29/0.71、口 V0.22、ほお V0.36・U0.18/0.82。
// 目：太い上まつげの線・白目・大きな瞳（上はまぶたで切れる）・ハイライト。眉：太い帯。口：線か、歯と舌の見える開いた口。
import React from "react";
import * as THREE from "three";
import { Ring } from "./Shape";
import type { Expression } from "./Face";

type P = [number, number];

const LASH = "#1E1614";
const MOUTH_IN = "#5A1A1E";
const TONGUE = "#E0504E";
const BLUSH = "#FF8F9C";
const LOWER = "#7A564A";
const TEAR = "#8FD3FF";

/** 点の列を塗りつぶした板（陰なし）。z は重なりの順（前ほど大きく） */
const Poly: React.FC<{ pts: P[]; c: string; z: number; opacity?: number }> = ({
  pts,
  c,
  z,
  opacity = 1,
}) => {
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
        polygonOffset
        polygonOffsetFactor={-1}
        toneMapped={false}
      />
    </mesh>
  );
};

const N = 24;
const range = (a: number, b: number, n = N) =>
  Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const arch = (u: number, k = 1) =>
  Math.pow(Math.max(0, Math.sin(Math.PI * u)), k);

/** y(u) に沿った帯（太さ t(u)） */
const band = (
  x0: number,
  x1: number,
  y: (u: number) => number,
  t: (u: number) => number,
): P[] => {
  const us = range(0, 1);
  return [
    ...us.map((u): P => [x0 + (x1 - x0) * u, y(u) + t(u) / 2]),
    ...us.map((u): P => [x0 + (x1 - x0) * u, y(u) - t(u) / 2]).reverse(),
  ];
};

/** 折れ線に沿った帯（「＞」の目など） */
const polyline = (pts: P[], t: number): P[] => {
  const up: P[] = [];
  const dn: P[] = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    const nx = (-dy / l) * (t / 2);
    const ny = (dx / l) * (t / 2);
    up.push([p[0] + nx, p[1] + ny]);
    dn.push([p[0] - nx, p[1] - ny]);
  });
  return [...up, ...dn.reverse()];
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

const ellipse = (cx: number, cy: number, rx: number, ry: number): P[] =>
  range(0, Math.PI * 2, 32).map(
    (a): P => [cx + rx * Math.cos(a), cy + ry * Math.sin(a)],
  );

/** だ円を、上下の輪郭の内側に切り取る（瞳がまぶたで切れる） */
const clipped = (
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
    const x = Math.min(x1, Math.max(x0, cx + rx * Math.cos(a)));
    const u = (x - x0) / (x1 - x0);
    return [x, Math.max(bot(u), Math.min(top(u), cy + ry * Math.sin(a)))];
  });

const mix = (a: string, b: string, k: number) =>
  "#" + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();

// ---------- 表情ごとの部品（規格 4.2 の表） ----------
type EyeMode =
  | "open" // 開（標準）
  | "wide" // 大きく見開き
  | "glare" // 吊り目＋半目
  | "wet" // 潤み目
  | "jito" // ジト目（上まぶたが直線）
  | "up" // 上目づかい
  | "smug" // 半目＋流し目
  | "worry" // 目じりが少し下がる
  | "arc" // 弓なりの閉じ目（∩）
  | "x" // ＞＜
  | "shut"; // 閉じた線（眠い・まばたき）

type MouthMode =
  | "smileLine" // 軽い微笑み（∪の線）
  | "smileOpen" // 開いた笑顔
  | "laughOpen" // 大きく開いた笑顔
  | "oval" // 小さな縦だ円
  | "trap" // 歯の見える逆台形
  | "frownSmall" // 小さな逆U
  | "frown" // 下向きの曲線
  | "flat" // 短い横の線
  | "openFrown" // 開いた逆U
  | "smirk" // 片側だけ上がる
  | "yawn"; // 小さく開いた口

type Brow = {
  tilt: number; // + で内側が下がる（怒り）、- で内側が上がる（困り）
  dy: number; // 上下
  arch: number; // 弓なり
  oneUp?: boolean; // 片方だけ上げる
};

const SPEC: Record<
  Expression,
  { eye: EyeMode; brow: Brow; mouth: MouthMode; inward?: boolean }
> = {
  normal: {
    eye: "open",
    brow: { tilt: 0, dy: 0, arch: 0.015 },
    mouth: "smileLine",
  },
  happy: {
    eye: "arc",
    brow: { tilt: -0.06, dy: 0.04, arch: 0.04 },
    mouth: "smileOpen",
  },
  laugh: {
    eye: "x",
    brow: { tilt: -0.08, dy: 0.08, arch: 0.05 },
    mouth: "laughOpen",
  },
  surprised: {
    eye: "wide",
    brow: { tilt: -0.06, dy: 0.1, arch: 0.04 },
    mouth: "oval",
  },
  angry: {
    eye: "glare",
    brow: { tilt: 0.52, dy: -0.02, arch: 0 },
    mouth: "trap",
  },
  confused: {
    eye: "open",
    brow: { tilt: -0.3, dy: 0.02, arch: 0.01 },
    mouth: "frownSmall",
    inward: true,
  },
  sad: { eye: "wet", brow: { tilt: -0.45, dy: 0.02, arch: 0 }, mouth: "frown" },
  deadpan: {
    eye: "jito",
    brow: { tilt: 0, dy: -0.05, arch: 0 },
    mouth: "flat",
  },
  anxious: {
    eye: "up",
    brow: { tilt: -0.45, dy: 0.04, arch: 0 },
    mouth: "openFrown",
  },
  sly: {
    eye: "smug",
    brow: { tilt: 0.18, dy: 0, arch: 0.01, oneUp: true },
    mouth: "smirk",
  },
  worried: {
    eye: "worry",
    brow: { tilt: -0.32, dy: 0.02, arch: 0 },
    mouth: "frownSmall",
  },
  smile: {
    eye: "arc",
    brow: { tilt: -0.28, dy: 0.02, arch: 0 },
    mouth: "smileLine",
  },
  sleepy: {
    eye: "shut",
    brow: { tilt: -0.05, dy: -0.03, arch: 0 },
    mouth: "yawn",
  },
  cry: { eye: "wet", brow: { tilt: -0.5, dy: 0.03, arch: 0 }, mouth: "frown" },
};

/** 表情ごとの感情マーク（規格 4.3。頭の右上・ほおの横に出す） */
export type EmotionKind =
  | "bang"
  | "anger"
  | "question"
  | "scribble"
  | "sweat"
  | "sparkle";
export const EMOTION_OF: Partial<Record<Expression, EmotionKind>> = {
  surprised: "bang",
  angry: "anger",
  confused: "question",
  deadpan: "scribble",
  anxious: "sweat",
  sly: "sparkle",
};

// ---------- 目 ----------
const Eye: React.FC<{
  side: number;
  mode: EyeMode;
  color: string;
  lashes: boolean;
  W: number;
  A: number; // 白目の高さの半分
  inward?: boolean;
}> = ({ side, mode, color, lashes, W, A, inward }) => {
  const x0 = -W / 2; // 目頭（鼻の側）
  const x1 = W / 2; // 目じり
  if (mode === "arc")
    return (
      <Poly
        z={0.006}
        c={LASH}
        pts={band(
          x0 + 0.03,
          x1 - 0.02,
          (u) => -0.02 + A * 0.6 * arch(u, 0.8),
          () => 0.05,
        )}
      />
    );
  if (mode === "x")
    // 「＞＜」：とがった先が鼻の側
    return (
      <Poly
        z={0.006}
        c={LASH}
        pts={polyline(
          [
            [x1 - 0.05, A * 0.7],
            [x0 + 0.07, 0],
            [x1 - 0.05, -A * 0.7],
          ],
          0.055,
        )}
      />
    );
  if (mode === "shut")
    return (
      <>
        <Poly
          z={0.006}
          c={LASH}
          pts={band(
            x0,
            x1,
            (u) => -0.03 - 0.035 * arch(u) + 0.03 * u,
            (u) => 0.04 + 0.015 * u,
          )}
        />
        {lashes ? (
          <Poly
            z={0.006}
            c={LASH}
            pts={[
              [x1 - 0.02, 0.01],
              [x1 + 0.06, -0.05],
              [x1 - 0.01, -0.02],
            ]}
          />
        ) : null}
      </>
    );

  const wide = mode === "wide";
  const At = A * (wide ? 1.22 : 1);
  const Ab = A * (wide ? 1.15 : 0.9);
  const base = (u: number) => (wide ? 0 : -0.015 + 0.05 * u); // 目じりを少し上げる
  const drop = (u: number) =>
    mode === "glare"
      ? 0.03 + 0.09 * (1 - u) // 目頭側が下がる吊り目＋半目
      : mode === "wet"
        ? 0.03 + 0.04 * u
        : mode === "worry"
          ? 0.02 + 0.05 * u
          : mode === "smug"
            ? At * 0.45
            : 0;
  const bot = (u: number) => base(u) - Ab * arch(u, 0.85);
  const lid = (u: number) => base(u) + At * arch(u, 0.7) - drop(u);
  // ジト目：上まぶたが水平の直線
  const top = (u: number) =>
    Math.max(
      bot(u) + 0.004,
      mode === "jito" ? Math.min(lid(u), base(0.5) + At * 0.2) : lid(u),
    );

  // 瞳（上はまぶたで切れる）。side をかけると、両目が同じ向き（画面上）にずれる
  const small = wide;
  const rx = W * (small ? 0.19 : 0.27);
  const ry = A * (small ? 0.62 : 1.05);
  let ix = small ? 0 : -0.008;
  let iy = small ? 0 : 0.008;
  if (inward) ix -= 0.03; // 寄り目ぎみ
  if (mode === "up") iy += A * 0.3; // 上目づかい
  if (mode === "smug") ix += 0.06 * side; // 流し目（両目とも画面の同じ側）
  if (mode === "jito" || mode === "wet") iy -= A * 0.12;
  const iris = (cx: number, cy: number, ex: number, ey: number) =>
    clipped(cx, cy, ex, ey, x0, x1, top, bot);
  const hl = mode === "wet" ? 1.35 : 1; // 潤み目はハイライトを大きく
  const hx = ix - 0.045 * side; // 光は左上から（両目で同じ向き）
  const lashT = (u: number) => 0.045 + 0.03 * u;

  return (
    <>
      <Poly z={0} c="#FFFFFF" pts={between(x0, x1, top, bot)} />
      <Poly
        z={0.001}
        c={mix(color, "#000000", 0.35)}
        pts={iris(ix, iy, rx, ry)}
      />
      <Poly
        z={0.002}
        c={mix(color, "#FFFFFF", 0.2)}
        pts={iris(ix, iy - ry * 0.3, rx * 0.72, ry * 0.55)}
      />
      <Poly
        z={0.003}
        c="#140C0A"
        pts={iris(ix, iy + 0.006, rx * 0.45, ry * 0.5)}
      />
      <Poly
        z={0.004}
        c="#FFFFFF"
        pts={iris(hx, iy + ry * 0.36, 0.036 * hl, 0.036 * hl)}
      />
      <Poly
        z={0.004}
        c="#FFFFFF"
        pts={iris(ix + 0.04 * side, iy - ry * 0.45, 0.016 * hl, 0.016 * hl)}
      />
      {mode === "wet" ? (
        <Poly
          z={0.004}
          c="#FFFFFF"
          opacity={0.6}
          pts={between(
            x0 + W * 0.2,
            x1 - W * 0.15,
            (u) => bot(0.2 + 0.65 * u) + 0.03,
            (u) => bot(0.2 + 0.65 * u) + 0.004,
          )}
        />
      ) : null}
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
          [x1 + 0.05, top(1) - 0.025],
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
              [x1 - 0.05, top(0.85) + 0.03],
              [x1 + 0.035, top(1) + 0.075],
              [x1 - 0.01, top(0.95) + 0.02],
            ]}
          />
          <Poly
            z={0.006}
            c={LASH}
            pts={[
              [x1 - 0.12, top(0.7) + 0.03],
              [x1 - 0.06, top(0.85) + 0.09],
              [x1 - 0.075, top(0.8) + 0.03],
            ]}
          />
        </>
      ) : null}
      {/* 悲しい：目の下に涙の粒 */}
      {mode === "wet" ? (
        <Poly
          z={0.007}
          c={TEAR}
          pts={drop_(x1 - W * 0.25, bot(0.75) - 0.03, 0.03)}
        />
      ) : null}
    </>
  );
};

/** 涙のしずく（上がとがった形） */
const drop_ = (cx: number, cy: number, r: number): P[] => [
  [cx, cy + r * 1.9],
  ...range(Math.PI * 0.2, -Math.PI * 1.2, 16).map(
    (a): P => [cx + r * Math.cos(a), cy + r * Math.sin(a)],
  ),
];

// ---------- 口 ----------
/** 上が平らで下が丸い口（D 字）。corner：口角の上がり */
const OpenMouth: React.FC<{
  w: number;
  h: number;
  corner: number;
  teeth?: boolean;
  tongue?: boolean;
}> = ({ w, h, corner, teeth = true, tongue = true }) => {
  const x0 = -w / 2;
  const x1 = w / 2;
  const top = (u: number) => corner * (2 * u - 1) ** 2 - corner * 0.3;
  const bot = (u: number) => top(u) - h * arch(u, 0.75);
  const tb = (u: number) =>
    Math.max(bot(u), top(u) - Math.min(0.035, h * 0.28));
  return (
    <>
      <Poly z={0} c={MOUTH_IN} pts={between(x0, x1, top, bot)} />
      {tongue ? (
        <Poly
          z={0.001}
          c={TONGUE}
          pts={clipped(
            0,
            top(0.5) - h * 0.95,
            w * 0.3,
            h * 0.5,
            x0,
            x1,
            top,
            bot,
          )}
        />
      ) : null}
      {teeth && h > 0.06 ? (
        <Poly
          z={0.002}
          c="#FFFFFF"
          pts={between(
            x0 + w * 0.14,
            x1 - w * 0.14,
            (u) => top(0.14 + 0.72 * u),
            (u) => tb(0.14 + 0.72 * u),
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
  y?: (u: number) => number;
}> = ({ w, k, y }) => (
  <Poly
    z={0}
    c={MOUTH_IN}
    pts={band(
      -w / 2,
      w / 2,
      y ?? ((u) => -k * arch(u)),
      (u) => 0.022 + 0.01 * arch(u),
    )}
  />
);

const Mouth: React.FC<{ mode: MouthMode; talk: number }> = ({ mode, talk }) => {
  const t = talk > 0.15 ? talk : 0;
  switch (mode) {
    case "smileOpen":
      return <OpenMouth w={0.34} h={0.14 + 0.05 * t} corner={0.04} />;
    case "laughOpen":
      return <OpenMouth w={0.46} h={0.24 + 0.04 * t} corner={0.05} />;
    case "oval": {
      const h = 0.19 + 0.04 * t;
      return (
        <>
          <Poly z={0} c={MOUTH_IN} pts={ellipse(0, 0, 0.065, h / 2)} />
          <Poly
            z={0.001}
            c={TONGUE}
            pts={ellipse(0, -h * 0.28, 0.045, h * 0.2)}
          />
        </>
      );
    }
    case "trap": {
      // 歯の見える逆台形（上が広い）
      const h = 0.13 + 0.05 * t;
      const tw = 0.17;
      const bw = 0.1;
      const out: P[] = [
        [-tw, 0.02],
        [tw, 0.02],
        [bw, -h],
        [-bw, -h],
      ];
      return (
        <>
          <Poly z={0} c={MOUTH_IN} pts={out} />
          <Poly
            z={0.001}
            c={TONGUE}
            pts={[
              [-bw * 0.9, -h + 0.002],
              [bw * 0.9, -h + 0.002],
              [bw * 1.05, -h * 0.65],
              [-bw * 1.05, -h * 0.65],
            ]}
          />
          <Poly
            z={0.002}
            c="#FFFFFF"
            pts={[
              [-tw + 0.02, 0.012],
              [tw - 0.02, 0.012],
              [tw - 0.03, -0.035],
              [-tw + 0.03, -0.035],
            ]}
          />
        </>
      );
    }
    case "openFrown": {
      // 開いた逆U（上が丸く、下が平ら）
      const w = 0.2;
      const h = 0.08 + 0.05 * t;
      return (
        <Poly
          z={0}
          c={MOUTH_IN}
          pts={between(
            -w / 2,
            w / 2,
            (u) => -0.02 + h * arch(u, 0.7),
            (u) => -0.02 + 0.01 * arch(u),
          )}
        />
      );
    }
    case "yawn":
      return (
        <Poly z={0} c={MOUTH_IN} pts={ellipse(0, 0, 0.05, 0.05 + 0.02 * t)} />
      );
    default:
      break;
  }
  // 閉じた口は、話すとき小さく開く
  if (t > 0)
    return (
      <OpenMouth
        w={0.22}
        h={0.04 + 0.1 * t}
        corner={mode === "smileLine" ? 0.02 : -0.01}
      />
    );
  switch (mode) {
    case "smileLine":
      return <LineMouth w={0.22} k={0.035} />;
    case "frownSmall":
      return <LineMouth w={0.14} k={-0.04} />;
    case "frown":
      return <LineMouth w={0.22} k={-0.05} />;
    case "flat":
      return <LineMouth w={0.14} k={0} />;
    case "smirk":
      return (
        <LineMouth
          w={0.24}
          k={0}
          y={(u) => -0.02 * arch(u) + 0.06 * u * u - 0.01}
        />
      );
    default:
      return null;
  }
};

/**
 * ブロック人形の顔。w・h は頭の幅・高さ、d は奥行き。中心は頭の中心。
 * 長さは顔の半幅 R（= w/2）を 1 とする単位で決め、規格の顔の面（幅86%・高さ82%）上の位置に置く。
 */
export const AnimeFace: React.FC<{
  w: number;
  h: number;
  d: number;
  expression: Expression;
  mouth: number;
  blink: boolean;
  blush: boolean;
  kid?: boolean;
  glasses?: boolean;
  mustache?: string;
  old?: boolean;
  mole?: boolean;
  eyeColor: string;
  lashes: boolean;
}> = ({
  w,
  h,
  d,
  expression: ex,
  mouth: talk,
  blink,
  blush,
  kid,
  glasses,
  mustache,
  old,
  mole,
  eyeColor,
  lashes,
}) => {
  const R = w / 2;
  const hh = h / R; // 頭の高さ（R 単位）
  // 顔の面（頭の下から 0.47h が中心、高さ 0.82h）の V を、頭の中心からの高さに直す
  const v = (V: number) => (0.47 + (V - 0.5) * 0.82 - 0.5) * hh;
  const u = (U: number) => (U - 0.5) * 0.86 * 2; // U を R 単位の横位置に
  const spec = SPEC[ex];
  const eyeMode: EyeMode =
    blink && spec.eye !== "wide" && spec.eye !== "x" && spec.eye !== "arc"
      ? "shut"
      : spec.eye;
  const k = kid ? 1.08 : 1; // 子供は目を少し大きく、少し下に
  const EX = -u(0.29);
  const EY = v(0.48) - (kid ? 0.02 * 0.82 * hh : 0);
  const EW = 0.52 * k;
  const EA = 0.19 * k;
  const BY = v(0.71);
  const MY = v(0.22);
  const CY = v(0.36);
  const CX = -u(0.18);

  const blushOn = blush || ex === "happy" || ex === "laugh" || ex === "smile";
  const strongBlush = ex === "happy" || ex === "laugh";

  return (
    <group position={[0, 0, d / 2 + 0.002]} scale={[R, R, 1]}>
      {[-1, 1].map((side) => (
        <group
          key={`eye${side}`}
          position={[side * EX, EY, 0]}
          scale={[side, 1, 1]}
        >
          <Eye
            side={side}
            mode={eyeMode}
            color={eyeColor}
            lashes={lashes}
            W={EW}
            A={EA}
            inward={spec.inward}
          />
        </group>
      ))}
      {[-1, 1].map((side) => {
        const b = spec.brow;
        const up = b.oneUp && side === 1;
        return (
          <group
            key={`brow${side}`}
            position={[side * EX, BY + b.dy + (up ? 0.07 : 0), 0.008]}
            scale={[side, 1, 1]}
          >
            <group rotation={[0, 0, up ? -0.15 : b.tilt]}>
              <Poly
                z={0}
                c={old ? "#9A9A9A" : LASH}
                pts={band(
                  -0.17,
                  0.15,
                  (q) => b.arch * arch(q),
                  (q) => 0.075 - 0.03 * q,
                )}
              />
            </group>
          </group>
        );
      })}
      <group position={[0, MY, 0.004]}>
        <Mouth mode={spec.mouth} talk={talk} />
      </group>
      {blushOn
        ? [-1, 1].map((side) => (
            <group key={`blush${side}`} position={[side * CX, CY, 0.002]}>
              <Poly
                z={0}
                c={BLUSH}
                opacity={strongBlush ? 0.75 : 0.45}
                pts={ellipse(0, 0, 0.13, 0.065)}
              />
              {strongBlush
                ? [-0.05, 0, 0.05].map((dx) => (
                    <Poly
                      key={dx}
                      z={0.001}
                      c="#E0707F"
                      pts={band(
                        dx - 0.012,
                        dx + 0.018,
                        (q) => 0.03 - 0.06 * q,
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
              position={[side * (EX + 0.08), EY - 0.2, 0.01]}
            >
              <Poly
                z={0}
                c={TEAR}
                pts={[
                  [-0.03, 0.06],
                  [0.03, 0.06],
                  [0.045, -0.26],
                  [0, -0.32],
                  [-0.045, -0.26],
                ]}
              />
            </group>
          ))
        : null}
      {mole ? (
        <group position={[0.36, CY - 0.06, 0.003]}>
          <Poly z={0} c="#3A2A24" pts={ellipse(0, 0, 0.03, 0.03)} />
        </group>
      ) : null}
      {mustache
        ? [-1, 1].map((side) => (
            <group
              key={`mu${side}`}
              position={[side * 0.1, MY + 0.1, 0.006]}
              rotation={[0, 0, side * 0.25]}
            >
              <Poly z={0} c={mustache} pts={ellipse(0, 0, 0.13, 0.055)} />
            </group>
          ))
        : null}
      {glasses ? (
        <>
          {/* めがね：顔の面から 0.012 前（規格 eyewearSocket） */}
          {[-1, 1].map((side) => (
            <group
              key={`gl${side}`}
              position={[side * EX, EY, 0.012]}
              scale={[1 / R, 1 / R, 1]}
            >
              <Ring rad={0.27 * R} tube={0.02 * R} c="#3A3340" />
            </group>
          ))}
          <Poly
            z={0.012}
            c="#3A3340"
            pts={band(
              -EX + 0.27,
              EX - 0.27,
              () => EY + 0.05,
              () => 0.03,
            )}
          />
        </>
      ) : null}
    </group>
  );
};
