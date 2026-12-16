// ブロック人形の髪型：頭（一辺 s の立方体、中心が原点）にかぶせる箱の組み合わせ（輪郭線つき）
import React from "react";
import { Cube } from "./Shape";
import { HairStyle } from "./looks";

export const BlockHair: React.FC<{ s: number; style: HairStyle; color: string; cap?: string; cowlick?: boolean }> = ({ s, style, color: c, cap, cowlick }) => {
  const e = s * 0.06; // 頭からはみ出す厚み
  const top = s / 2 + e;
  // 頭頂から fr の深さまで覆う（正面では前髪になる）
  const capBox = (fr: number, k = "cap") => (
    <Cube key={k} p={[0, top - (fr + e) / 2, 0]} sz={[s + 2 * e, fr + e, s + 2 * e]} c={c} />
  );
  // 後ろ：頭頂から y までの板
  const back = (y: number, k = "back") => (
    <Cube key={k} p={[0, (top + y) / 2, -s / 2 - e / 2]} sz={[s + 2 * e, top - y, e * 1.2]} c={c} />
  );
  // 横：頭頂から y まで、z1（前）〜後ろ端まで
  const sides = (y: number, z1: number, k = "side") =>
    [-1, 1].map((side) => (
      <Cube
        key={`${k}${side}`}
        p={[side * (s / 2 + e / 2), (top + y) / 2, (z1 + (-s / 2 - e)) / 2]}
        sz={[e * 1.2, top - y, z1 + s / 2 + e]}
        c={c}
      />
    ));

  let parts: React.ReactNode[] = [];
  switch (style) {
    case "short":
      parts = [capBox(s * 0.18), back(-s * 0.15), ...sides(s * 0.05, s * 0.12)];
      break;
    case "sidepart":
      parts = [
        capBox(s * 0.14),
        <Cube key="part" p={[-s * 0.12, s / 2 - s * 0.17, s / 2 + e / 2]} sz={[s * 0.78, s * 0.12, e * 1.2]} c={c} />,
        <Cube key="vol" p={[s * 0.05, top + s * 0.03, 0]} sz={[s * 0.95, s * 0.07, s * 0.9]} c={c} />,
        back(-s * 0.15),
        ...sides(s * 0.05, s * 0.1),
      ];
      break;
    case "spiky":
      parts = [
        capBox(s * 0.17),
        back(-s * 0.12),
        ...sides(s * 0.05, s * 0.12),
        ...[-0.3, -0.1, 0.1, 0.3].flatMap((x, i) => [
          <Cube key={`sp${i}`} p={[x * s, top + s * 0.06, s * 0.15]} sz={[s * 0.2, s * 0.16, s * 0.2]} r={[0.4, 0, x * 1.4]} c={c} />,
          <Cube key={`sq${i}`} p={[x * s, top + s * 0.06, -s * 0.2]} sz={[s * 0.2, s * 0.14, s * 0.2]} r={[-0.3, 0, x * 1.4]} c={c} />,
        ]),
      ];
      break;
    case "buzz":
      parts = [
        <Cube key="b" p={[0, s / 2 - s * 0.03, -s * 0.02]} sz={[s + e * 0.6, s * 0.1, s + e * 0.4]} c={c} />,
        <Cube key="bb" p={[0, s * 0.15, -s / 2 - e * 0.2]} sz={[s + e * 0.6, s * 0.6, e * 0.6]} c={c} />,
      ];
      break;
    case "bald":
      // てっぺんは地肌、耳の上と後ろだけ髪
      parts = [
        ...[-1, 1].map((side) => (
          <Cube key={`bs${side}`} p={[side * (s / 2 + e / 2), s * 0.08, -s * 0.18]} sz={[e * 1.2, s * 0.28, s * 0.65]} c={c} />
        )),
        <Cube key="bk" p={[0, s * 0.08, -s / 2 - e / 2]} sz={[s + 2 * e, s * 0.28, e * 1.2]} c={c} />,
      ];
      break;
    case "bob":
      parts = [capBox(s * 0.22), back(-s * 0.32), ...sides(-s * 0.32, s / 2 + e)];
      break;
    case "long":
      parts = [
        capBox(s * 0.2),
        back(-s * 1.15),
        ...sides(-s * 0.6, s / 2 + e),
      ];
      break;
    case "ponytail":
      parts = [
        capBox(s * 0.17),
        back(-s * 0.2),
        ...sides(s * 0.0, s * 0.15),
        <Cube key="tie" p={[0, s * 0.12, -s / 2 - e * 2]} sz={[s * 0.18, s * 0.12, s * 0.12]} c="#D8455B" />,
        <Cube key="tail" p={[0, -s * 0.25, -s / 2 - e * 2.6]} sz={[s * 0.24, s * 0.65, s * 0.2]} r={[0.15, 0, 0]} c={c} />,
      ];
      break;
    case "twintails":
      parts = [
        capBox(s * 0.2),
        back(-s * 0.2),
        ...sides(s * 0.0, s * 0.15),
        ...[-1, 1].flatMap((side) => [
          <Cube key={`tt${side}`} p={[side * (s / 2 + s * 0.17), -s * 0.12, -s * 0.12]} sz={[s * 0.22, s * 0.6, s * 0.22]} r={[0, 0, side * 0.12]} c={c} />,
          <Cube key={`ti${side}`} p={[side * (s / 2 + s * 0.12), s * 0.18, -s * 0.12]} sz={[s * 0.14, s * 0.12, s * 0.16]} c="#D8455B" />,
        ]),
      ];
      break;
    case "bun":
      parts = [
        capBox(s * 0.13),
        back(-s * 0.12),
        ...sides(s * 0.08, s * 0.12),
        <Cube key="bun" p={[0, top + s * 0.1, -s * 0.22]} sz={[s * 0.38, s * 0.28, s * 0.36]} c={c} />,
      ];
      break;
  }

  return (
    <group>
      {parts}
      {/* アホ毛（頭のてっぺんでくるっとはねた毛） */}
      {cowlick && !cap ? (
        <group position={[s * 0.05, top + s * 0.02, s * 0.05]} rotation={[0.2, 0, -0.45]}>
          <Cube p={[0, s * 0.11, 0]} sz={[s * 0.05, s * 0.22, s * 0.05]} c={c} />
          <Cube p={[s * 0.05, s * 0.22, 0]} sz={[s * 0.12, s * 0.05, s * 0.05]} r={[0, 0, -0.5]} c={c} />
        </group>
      ) : null}
      {cap ? (
        <group>
          <Cube p={[0, top + s * 0.02, 0]} sz={[s + 2.6 * e, s * 0.26, s + 2.6 * e]} c={cap} />
          <Cube p={[0, top - s * 0.09, s / 2 + s * 0.2]} sz={[s * 0.9, s * 0.05, s * 0.42]} c={cap} />
        </group>
      ) : null}
    </group>
  );
};
