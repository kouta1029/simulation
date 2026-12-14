// 顔：頭の正面に小さな板を貼って描く（目・まゆ・口・ほお・ひげ・めがね）
import React from "react";
import { Box } from "./Box";

export type Expression = "normal" | "happy" | "angry" | "sad" | "surprised" | "sly" | "worried" | "smile" | "sleepy";

export const EXPRESSIONS: { id: Expression; label: string }[] = [
  { id: "normal", label: "ふつう" },
  { id: "happy", label: "笑う" },
  { id: "angry", label: "怒る" },
  { id: "sad", label: "悲しい" },
  { id: "surprised", label: "驚く" },
  { id: "sly", label: "ずるい" },
  { id: "worried", label: "困る" },
  { id: "smile", label: "作り笑い" },
  { id: "sleepy", label: "眠い" },
];

const DARK = "#2A211C";
const MOUTH = "#7A2E2E";
const TONGUE = "#E07A7A";
const BLUSH = "#F3A1A1";

export const Face: React.FC<{
  s: number; // 頭の大きさ
  expression: Expression;
  mouth: number; // 0〜1（話すときの口の開き）
  blink: boolean;
  blush: boolean;
  glasses?: boolean;
  mustache?: string; // ひげの色
  old?: boolean;
}> = ({ s, expression: ex, mouth, blink, blush, glasses, mustache, old }) => {
  const z = s / 2 + 0.004; // 顔の板の位置
  const z2 = z + 0.006; // その上に重ねる
  const ex2 = s * 0.19; // 目の左右の位置
  const ey = s * 0.0; // 目の高さ
  const eyes: React.ReactNode[] = [];
  for (const side of [-1, 1]) {
    const x = side * ex2;
    if (ex === "happy" || ex === "smile") {
      // 「^」の形の目
      eyes.push(
        <Box key={`a${side}`} p={[x - s * 0.035, ey, z]} s={[s * 0.09, s * 0.035, 0.008]} r={[0, 0, 0.6]} c={DARK} />,
        <Box key={`b${side}`} p={[x + s * 0.035, ey, z]} s={[s * 0.09, s * 0.035, 0.008]} r={[0, 0, -0.6]} c={DARK} />,
      );
    } else if (ex === "sleepy") {
      // 半分閉じた目（まぶたの線＋下半分の黒目）
      eyes.push(
        <Box key={`s${side}`} p={[x, ey - s * 0.04, z]} s={[s * 0.1, s * 0.05, 0.008]} c={DARK} />,
        <Box key={`l${side}`} p={[x, ey - s * 0.01, z2]} s={[s * 0.13, s * 0.025, 0.004]} c={DARK} />,
      );
    } else if (blink && ex !== "surprised") {
      eyes.push(<Box key={`c${side}`} p={[x, ey - s * 0.03, z]} s={[s * 0.11, s * 0.03, 0.008]} c={DARK} />);
    } else {
      const big = ex === "surprised";
      const half = ex === "sly";
      const w = s * (big ? 0.11 : ex === "sad" ? 0.085 : 0.095);
      const h = s * (big ? 0.2 : half ? 0.075 : ex === "sad" ? 0.13 : 0.155);
      const y = ey + (half ? -s * 0.03 : 0);
      eyes.push(
        <Box key={`d${side}`} p={[x, y, z]} s={[w, h, 0.008]} c={DARK} />,
        <Box key={`e${side}`} p={[x - w * 0.22, y + h * 0.22, z2]} s={[w * 0.38, Math.min(h * 0.3, s * 0.05), 0.004]} c="#FFFFFF" />,
      );
    }
  }

  // まゆ：内側の端の上下で気持ちを出す（+ で内側が下がる）
  // 作り笑い：目と口は笑っているのに、まゆだけ困っている
  const browTilt = { normal: 0, happy: -0.1, angry: 0.4, sad: -0.35, surprised: -0.05, sly: 0.15, worried: -0.4, smile: -0.32, sleepy: -0.12 }[ex];
  const browY = s * (ex === "surprised" ? 0.22 : ex === "sleepy" ? 0.14 : 0.17);
  const browColor = old ? "#9A9A9A" : DARK;
  const brows = [-1, 1].map((side) => (
    <Box
      key={`br${side}`}
      p={[side * ex2, browY + (ex === "sly" && side === 1 ? s * 0.03 : 0), z]}
      s={[s * 0.15, s * 0.032, 0.008]}
      r={[0, 0, side * browTilt * (ex === "sly" ? (side === 1 ? -1 : 1) : 1)]}
      c={browColor}
    />
  ));

  // 口
  const my = -s * 0.2;
  let m: React.ReactNode;
  const talkH = s * 0.09 * mouth;
  if (ex === "happy") {
    const h = s * 0.09 + talkH * 0.3;
    m = (
      <>
        <Box p={[0, my, z]} s={[s * 0.2, h, 0.008]} c={MOUTH} />
        <Box p={[0, my - h * 0.25, z2]} s={[s * 0.12, h * 0.4, 0.004]} c={TONGUE} />
      </>
    );
  } else if (ex === "smile") {
    // 口を閉じたまま口角だけ上げる（ニッ）
    const w = s * 0.08;
    m = talkH > s * 0.02 ? (
      <Box p={[0, my, z]} s={[s * 0.16, s * 0.03 + talkH, 0.008]} c={MOUTH} />
    ) : (
      <>
        <Box p={[-w * 0.5, my, z]} s={[w, s * 0.03, 0.008]} r={[0, 0, -0.35]} c={DARK} />
        <Box p={[w * 0.5, my, z]} s={[w, s * 0.03, 0.008]} r={[0, 0, 0.35]} c={DARK} />
      </>
    );
  } else if (ex === "sleepy") {
    m = <Box p={[0, my - s * 0.01, z]} s={[s * 0.07, s * 0.05 + talkH, 0.008]} c={MOUTH} />;
  } else if (ex === "surprised") {
    m = <Box p={[0, my - s * 0.01, z]} s={[s * 0.1, s * 0.13 + talkH * 0.3, 0.008]} c={MOUTH} />;
  } else if (ex === "sly") {
    m = <Box p={[s * 0.04, my + s * 0.01, z]} s={[s * 0.14, s * 0.03 + talkH, 0.008]} r={[0, 0, 0.3]} c={DARK} />;
  } else if (ex === "sad" || ex === "worried" || ex === "angry") {
    // への字（両端が下がる）
    const w = s * (ex === "angry" ? 0.08 : 0.065);
    m = talkH > s * 0.02 ? (
      <Box p={[0, my, z]} s={[s * 0.13, s * 0.03 + talkH, 0.008]} c={MOUTH} />
    ) : (
      <>
        <Box p={[-w * 0.45, my, z]} s={[w, s * 0.03, 0.008]} r={[0, 0, ex === "worried" ? -0.25 : 0.3]} c={DARK} />
        <Box p={[w * 0.45, my, z]} s={[w, s * 0.03, 0.008]} r={[0, 0, ex === "worried" ? 0.15 : -0.3]} c={DARK} />
      </>
    );
  } else {
    m = <Box p={[0, my, z]} s={[s * 0.12, s * 0.03 + talkH, 0.008]} c={talkH > s * 0.02 ? MOUTH : DARK} />;
  }

  return (
    <group>
      {eyes}
      {brows}
      {m}
      {blush || ex === "happy" ? (
        <>
          <Box p={[-s * 0.31, -s * 0.1, z]} s={[s * 0.11, s * 0.05, 0.006]} c={BLUSH} />
          <Box p={[s * 0.31, -s * 0.1, z]} s={[s * 0.11, s * 0.05, 0.006]} c={BLUSH} />
        </>
      ) : null}
      {mustache ? <Box p={[0, -s * 0.12, z2]} s={[s * 0.28, s * 0.06, 0.012]} c={mustache} /> : null}
      {glasses
        ? [-1, 1].map((side) => {
            const x = side * ex2;
            const w = s * 0.24;
            const h = s * 0.2;
            const t = s * 0.025;
            return (
              <group key={`g${side}`}>
                <Box p={[x, ey + h / 2, z2 + 0.004]} s={[w, t, 0.008]} c="#3B3B3B" />
                <Box p={[x, ey - h / 2, z2 + 0.004]} s={[w, t, 0.008]} c="#3B3B3B" />
                <Box p={[x - w / 2, ey, z2 + 0.004]} s={[t, h, 0.008]} c="#3B3B3B" />
                <Box p={[x + w / 2, ey, z2 + 0.004]} s={[t, h, 0.008]} c="#3B3B3B" />
                {side === 1 ? <Box p={[0, ey + h * 0.2, z2 + 0.004]} s={[2 * ex2 - w, t, 0.008]} c="#3B3B3B" /> : null}
              </group>
            );
          })
        : null}
    </group>
  );
};
