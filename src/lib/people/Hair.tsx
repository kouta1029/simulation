// 髪型：頭（半径 R の球、中心が原点）より少し大きな球を後ろ上にずらしてかぶせ、
// 髪型ごとの部品（しっぽ・おだんご・ツンツンなど）を足す。顔の前は自然に空く。
import React from "react";
import { HairStyle } from "./looks";
import { Ball, Cyl, Pill } from "./Shape";

const TIE = "#E8475F"; // 髪ゴム

export const Hair: React.FC<{
  s: number;
  style: HairStyle;
  color: string;
  cap?: string;
  cowlick?: boolean;
}> = ({ s, style, color: c, cap, cowlick }) => {
  const R = s / 2;
  // かぶせる球：大きさ k、上へ up、後ろへ back（R に対する割合）
  const bowl = (
    k: number,
    up: number,
    back: number,
    sc: [number, number, number] = [1, 1, 1],
    key = "bowl",
  ) => (
    <Ball
      key={key}
      rad={R * k}
      p={[0, up * R, -back * R]}
      s={sc}
      c={c}
      seg={28}
    />
  );

  let parts: React.ReactNode[] = [];
  switch (style) {
    case "short":
      parts = [bowl(1.05, 0.12, 0.12)];
      break;
    case "sidepart":
      // 横に流した前髪のふくらみ
      parts = [
        bowl(1.05, 0.12, 0.12),
        <Ball
          key="f"
          rad={R * 0.42}
          p={[-0.32 * R, 0.62 * R, 0.5 * R]}
          s={[1.3, 0.55, 0.8]}
          r={[0, 0, 0.35]}
          c={c}
        />,
      ];
      break;
    case "spiky":
      parts = [
        bowl(1.04, 0.1, 0.12),
        ...[-0.5, -0.17, 0.17, 0.5].flatMap((x, i) => [
          <Cyl
            key={`a${i}`}
            top={0}
            bottom={0.16 * R}
            h={0.42 * R}
            p={[x * R, 0.98 * R, 0.25 * R]}
            r={[0.5, 0, -x * 0.9]}
            c={c}
            seg={10}
          />,
          <Cyl
            key={`b${i}`}
            top={0}
            bottom={0.16 * R}
            h={0.38 * R}
            p={[x * R, 0.9 * R, -0.35 * R]}
            r={[-0.5, 0, -x * 0.9]}
            c={c}
            seg={10}
          />,
        ]),
      ];
      break;
    case "buzz":
      parts = [bowl(1.02, 0.14, 0.14)];
      break;
    case "bald":
      // てっぺんは地肌、耳の上と後ろだけ髪
      parts = [
        <Ball
          key="l"
          rad={R * 0.32}
          p={[-0.82 * R, 0.08 * R, -0.25 * R]}
          s={[0.6, 1, 1.2]}
          c={c}
        />,
        <Ball
          key="r"
          rad={R * 0.32}
          p={[0.82 * R, 0.08 * R, -0.25 * R]}
          s={[0.6, 1, 1.2]}
          c={c}
        />,
        <Ball
          key="b"
          rad={R * 0.5}
          p={[0, 0.02 * R, -0.72 * R]}
          s={[1.5, 0.7, 0.6]}
          c={c}
        />,
      ];
      break;
    case "bob":
      parts = [bowl(1.09, 0.02, 0.16, [1.02, 1.08, 1])];
      break;
    case "long":
      parts = [
        bowl(1.08, 0.06, 0.15, [1.02, 1.04, 1]),
        <Pill
          key="back"
          rad={R * 0.72}
          len={R * 2.4}
          p={[0, -0.55 * R, -0.45 * R]}
          s={[1.2, 1, 0.55]}
          c={c}
        />,
      ];
      break;
    case "ponytail":
      parts = [
        bowl(1.05, 0.12, 0.12),
        <Ball key="tie" rad={R * 0.13} p={[0, 0.3 * R, -1.05 * R]} c={TIE} />,
        <Pill
          key="tail"
          rad={R * 0.24}
          len={R * 1.1}
          p={[0, -0.12 * R, -1.18 * R]}
          r={[-0.25, 0, 0]}
          c={c}
        />,
      ];
      break;
    case "twintails":
      parts = [
        bowl(1.06, 0.1, 0.12),
        ...[-1, 1].flatMap((side) => [
          <Ball
            key={`t${side}`}
            rad={R * 0.12}
            p={[side * 0.92 * R, 0.25 * R, -0.25 * R]}
            c={TIE}
          />,
          <Pill
            key={`p${side}`}
            rad={R * 0.22}
            len={R * 1.05}
            p={[side * 1.12 * R, -0.18 * R, -0.28 * R]}
            r={[0, 0, side * 0.25]}
            c={c}
          />,
        ]),
      ];
      break;
    case "bun":
      parts = [
        bowl(1.04, 0.1, 0.12),
        <Ball key="bun" rad={R * 0.36} p={[0, 0.92 * R, -0.5 * R]} c={c} />,
      ];
      break;
  }

  return (
    <group>
      {parts}
      {/* アホ毛（頭のてっぺんでくるっとはねた毛） */}
      {cowlick && !cap ? (
        <group
          position={[0.08 * R, 1.12 * R, 0.05 * R]}
          rotation={[0.2, 0, -0.5]}
        >
          <Pill rad={R * 0.045} len={R * 0.42} p={[0, 0.16 * R, 0]} c={c} />
          <Pill
            rad={R * 0.04}
            len={R * 0.24}
            p={[0.08 * R, 0.36 * R, 0]}
            r={[0, 0, -1.2]}
            c={c}
          />
        </group>
      ) : null}
      {cap ? (
        <group>
          {/* 上にずらした平たい球なので、顔（まゆより下）は隠れない */}
          <Ball
            rad={R * 1.08}
            p={[0, 0.6 * R, -0.04 * R]}
            s={[1, 0.55, 1]}
            c={cap}
            seg={28}
          />
          <Cyl
            top={R * 0.62}
            bottom={R * 0.62}
            h={R * 0.06}
            p={[0, 0.42 * R, 0.8 * R]}
            s={[1, 1, 0.75]}
            r={[0.12, 0, 0]}
            c={cap}
          />
        </group>
      ) : null}
    </group>
  );
};
