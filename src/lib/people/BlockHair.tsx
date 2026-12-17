// ブロック人形の髪型：頭（一辺 s の立方体、中心が原点、正面 +z）にかぶせる「土台」＋「束」（角すい）。
// 束を前髪・横・後ろ・てっぺんに並べて、ふわっとしたアニメ風の髪にする。
import React from "react";
import { HairStyle } from "./looks";
import { MAT, MatCtx, RBox, SBall, Spike } from "./SoftShape";

const TIE = "#E8475F"; // 髪ゴム

type Chunk = {
  at: [number, number, number];
  rx: number;
  rz: number;
  len: number;
  rad: number;
};

/** 束を並べる。at は s を1とした位置、rx は前後の傾き（π＝真下、+で前へ）、rz は左右の傾き */
const chunks = (s: number, c: string, list: Chunk[], key: string) =>
  list.map((k, i) => (
    <Spike
      key={`${key}${i}`}
      p={[k.at[0] * s, k.at[1] * s, k.at[2] * s]}
      r={[k.rx, 0, k.rz]}
      rad={k.rad * s}
      len={k.len * s * 1.7}
      sides={4}
      c={c}
    />
  ));

/** 前髪：おでこの上から下向き・少し前向きの束（xs で横の位置、lean で横へ流す） */
const fringe = (xs: number[], len: number, lean = 0): Chunk[] =>
  xs.map((x, i) => ({
    at: [x, 0.52, 0.45],
    rx: Math.PI - 0.55,
    rz: lean + (i % 2 ? 0.15 : -0.15) + x * 0.6,
    len: len * 0.72 * (i % 2 ? 0.85 : 1), // 前髪の先は眉の上で止める（規格 4.1：眉 V0.71）
    rad: 0.15,
  }));
/** 横：耳の上から下向き・外向き */
const sides = (len: number): Chunk[] =>
  [-1, 1].flatMap((sd) => [
    {
      at: [sd * 0.45, 0.32, 0.2],
      rx: Math.PI - 0.2,
      rz: sd * -0.55,
      len,
      rad: 0.13,
    },
    {
      at: [sd * 0.45, 0.3, -0.15],
      rx: Math.PI + 0.25,
      rz: sd * -0.65,
      len: len * 0.95,
      rad: 0.13,
    },
  ]);
/** 後ろ：後頭部から下向き・後ろ向き */
const back = (len: number): Chunk[] =>
  [-0.32, -0.1, 0.12, 0.32].map((x, i) => ({
    at: [x, 0.3, -0.42],
    rx: Math.PI + 0.65 + (i % 2) * 0.15,
    rz: x * 0.8,
    len: len * (i % 2 ? 0.85 : 1),
    rad: 0.15,
  }));
/** てっぺん：外向き・上向きにはねる（根元から外へ放射状） */
const top = (len: number, n = 8): Chunk[] =>
  Array.from({ length: n }).map((_, i) => {
    const a = (i / n) * Math.PI * 2 + 0.3;
    const x = Math.sin(a) * 0.3;
    const z = Math.cos(a) * 0.26 - 0.06;
    return {
      at: [x, 0.5, z],
      rx: z * 2.4,
      rz: -x * 2.6,
      len: len * (0.75 + (i % 3) * 0.17),
      rad: 0.15,
    };
  });

export const BlockHair: React.FC<{
  s: number;
  style: HairStyle;
  color: string;
  cap?: string;
  cowlick?: boolean;
}> = ({ s, style, color: c, cap, cowlick }) => {
  // 土台：頭の上半分と後ろ・横をおおう（顔の前は空ける）
  const base = (down = -0.05) => [
    <RBox
      key="b-top"
      p={[0, 0.4 * s, -0.03 * s]}
      sz={[s * 1.1, s * 0.32, s * 1.1]}
      c={c}
      round={0.3}
    />,
    <RBox
      key="b-back"
      p={[0, ((0.5 + down) / 2) * s, -0.5 * s]}
      sz={[s * 1.1, (0.55 - down) * s, s * 0.16]}
      c={c}
      round={0.3}
    />,
    ...[-1, 1].map((sd) => (
      <RBox
        key={`b-side${sd}`}
        p={[sd * 0.52 * s, 0.22 * s, -0.12 * s]}
        sz={[s * 0.14, s * 0.5, s * 0.8]}
        c={c}
        round={0.3}
      />
    )),
  ];

  let parts: React.ReactNode[] = [];
  switch (style) {
    case "short":
      parts = [
        ...base(),
        ...chunks(
          s,
          c,
          [
            ...fringe([-0.3, -0.1, 0.1, 0.3], 0.26),
            ...sides(0.22),
            ...back(0.22),
            ...top(0.26, 7),
          ],
          "c",
        ),
      ];
      break;
    case "spiky":
      parts = [
        ...base(),
        ...chunks(
          s,
          c,
          [
            ...fringe([-0.32, -0.12, 0.08, 0.28], 0.3),
            ...sides(0.26),
            ...back(0.28),
            ...top(0.38, 9),
          ],
          "c",
        ),
      ];
      break;
    case "sidepart":
      // 前髪を片側へ流す
      parts = [
        ...base(),
        ...chunks(
          s,
          c,
          [
            ...fringe([-0.34, -0.16, 0.02, 0.2], 0.3, 0.45),
            ...sides(0.2),
            ...back(0.2),
            ...top(0.16, 4),
          ],
          "c",
        ),
      ];
      break;
    case "buzz":
      parts = [
        <RBox
          key="buzz"
          p={[0, 0.32 * s, -0.04 * s]}
          sz={[s * 1.06, s * 0.42, s * 1.06]}
          c={c}
          round={0.3}
        />,
        <RBox
          key="buzzb"
          p={[0, 0.1 * s, -0.48 * s]}
          sz={[s * 1.06, s * 0.5, s * 0.12]}
          c={c}
          round={0.3}
        />,
        ...chunks(s, c, fringe([-0.25, 0, 0.25], 0.12), "c"),
      ];
      break;
    case "bald":
      // てっぺんは地肌、耳の上と後ろだけ
      parts = [
        ...[-1, 1].map((sd) => (
          <RBox
            key={`bs${sd}`}
            p={[sd * 0.52 * s, 0.05 * s, -0.18 * s]}
            sz={[s * 0.14, s * 0.3, s * 0.62]}
            c={c}
            round={0.3}
          />
        )),
        <RBox
          key="bk"
          p={[0, 0.05 * s, -0.52 * s]}
          sz={[s * 1.06, s * 0.3, s * 0.12]}
          c={c}
          round={0.3}
        />,
        ...chunks(
          s,
          c,
          [-1, 1].map((sd) => ({
            at: [sd * 0.55, 0.05, -0.1] as [number, number, number],
            rx: Math.PI,
            rz: sd * -0.6,
            len: 0.12,
            rad: 0.08,
          })),
          "c",
        ),
      ];
      break;
    case "bob":
      parts = [
        ...base(-0.35),
        ...[-1, 1].map((sd) => (
          <RBox
            key={`bob${sd}`}
            p={[sd * 0.53 * s, -0.02 * s, 0.05 * s]}
            sz={[s * 0.16, s * 0.75, s * 1.0]}
            c={c}
            round={0.3}
          />
        )),
        ...chunks(
          s,
          c,
          [...fringe([-0.3, -0.1, 0.1, 0.3], 0.24), ...top(0.14, 4)],
          "c",
        ),
      ];
      break;
    case "long":
      parts = [
        ...base(-0.35),
        ...[-1, 1].map((sd) => (
          <RBox
            key={`ls${sd}`}
            p={[sd * 0.53 * s, -0.15 * s, 0.05 * s]}
            sz={[s * 0.16, s * 1.0, s * 1.0]}
            c={c}
            round={0.3}
          />
        )),
        <RBox
          key="lb"
          p={[0, -0.45 * s, -0.5 * s]}
          sz={[s * 1.1, s * 1.3, s * 0.18]}
          c={c}
          round={0.3}
        />,
        ...chunks(
          s,
          c,
          [
            ...fringe([-0.3, -0.1, 0.1, 0.3], 0.24),
            ...[-0.35, 0, 0.35].map((x) => ({
              at: [x, -1.05, -0.5] as [number, number, number],
              rx: Math.PI + 0.1,
              rz: x * 0.4,
              len: 0.2,
              rad: 0.12,
            })),
          ],
          "c",
        ),
      ];
      break;
    case "ponytail":
      parts = [
        ...base(),
        ...chunks(
          s,
          c,
          [...fringe([-0.28, -0.08, 0.12, 0.3], 0.22), ...sides(0.18)],
          "c",
        ),
        <SBall key="tie" rad={s * 0.09} p={[0, 0.2 * s, -0.62 * s]} c={TIE} />,
        <RBox
          key="tail"
          p={[0, -0.15 * s, -0.7 * s]}
          sz={[s * 0.24, s * 0.6, s * 0.2]}
          r={[0.2, 0, 0]}
          c={c}
          round={0.4}
        />,
        ...chunks(
          s,
          c,
          [
            {
              at: [0, -0.42, -0.76],
              rx: Math.PI + 0.2,
              rz: 0,
              len: 0.2,
              rad: 0.12,
            },
          ],
          "t",
        ),
      ];
      break;
    case "twintails":
      parts = [
        ...base(),
        ...chunks(s, c, [...fringe([-0.3, -0.1, 0.1, 0.3], 0.24)], "c"),
        ...[-1, 1].flatMap((sd) => [
          <SBall
            key={`ti${sd}`}
            rad={s * 0.08}
            p={[sd * 0.6 * s, 0.2 * s, -0.15 * s]}
            c={TIE}
          />,
          <RBox
            key={`tt${sd}`}
            p={[sd * 0.68 * s, -0.12 * s, -0.15 * s]}
            sz={[s * 0.2, s * 0.55, s * 0.2]}
            r={[0, 0, sd * 0.15]}
            c={c}
            round={0.4}
          />,
          ...chunks(
            s,
            c,
            [
              {
                at: [sd * 0.72, -0.38, -0.15],
                rx: Math.PI,
                rz: sd * -0.2,
                len: 0.18,
                rad: 0.1,
              },
            ],
            `tc${sd}`,
          ),
        ]),
      ];
      break;
    case "bun":
      parts = [
        ...base(),
        ...chunks(s, c, [...fringe([-0.25, 0, 0.25], 0.16)], "c"),
        <SBall key="bun" rad={s * 0.22} p={[0, 0.62 * s, -0.25 * s]} c={c} />,
      ];
      break;
  }

  return (
    <MatCtx.Provider value={MAT.hair}>
      {parts}
      {/* アホ毛（頭のてっぺんでくるっとはねた毛） */}
      {cowlick && !cap ? (
        <Spike
          p={[0.05 * s, 0.55 * s, 0.1 * s]}
          r={[0.5, 0, -0.6]}
          rad={0.05 * s}
          len={0.3 * s}
          sides={4}
          c={c}
        />
      ) : null}
      {cap ? (
        <group>
          <RBox
            p={[0, 0.42 * s, -0.02 * s]}
            sz={[s * 1.12, s * 0.36, s * 1.12]}
            c={cap}
            round={0.35}
          />
          <RBox
            p={[0, 0.26 * s, 0.62 * s]}
            sz={[s * 0.9, s * 0.05, s * 0.4]}
            r={[0.12, 0, 0]}
            c={cap}
            round={0.4}
          />
        </group>
      ) : null}
    </MatCtx.Provider>
  );
};
