// 手に持つ小物（スプーン・スマホ・コップ・鉛筆・杖）。まるっこい人形とブロック人形で共通
import React from "react";
import { Vec3 } from "./actions";
import { Ball, Cyl, Pill } from "./Shape";

/** スプーン（柄＋丸い先） */
export const Spoon: React.FC<{ p?: Vec3; r?: Vec3 }> = ({ p, r }) => (
  <group position={p} rotation={r}>
    <Pill rad={0.012} len={0.16} c="#C9CED6" />
    <Ball rad={0.028} s={[1, 1.3, 0.45]} p={[0, 0.095, 0]} c="#C9CED6" />
  </group>
);

export type HoldItem = "phone" | "cup" | "pencil" | "cane" | "none";

/** 手に持つ小物（右手の先が原点。腕の向きに沿って y がマイナス＝指先の方向） */
export const Held: React.FC<{ item: HoldItem; reach: number }> = ({
  item,
  reach,
}) => {
  switch (item) {
    case "phone":
      return (
        <group position={[0, -0.02, 0.05]} rotation={[-1.3, 0, 0]}>
          <Pill rad={0.035} len={0.16} s={[1, 1, 0.35]} c="#2B2F38" />
          <Ball
            rad={1}
            s={[0.026, 0.06, 0.006]}
            p={[0, 0, 0.012]}
            c="#7FB8E6"
            line={false}
            flat
          />
        </group>
      );
    case "cup":
      return (
        <Cyl
          top={0.05}
          bottom={0.042}
          h={0.1}
          p={[0, -0.03, 0.06]}
          c="#F4F1EA"
        />
      );
    case "pencil":
      return (
        <Cyl
          top={0.01}
          bottom={0.01}
          h={0.14}
          p={[0, -0.04, 0.03]}
          r={[-1.0, 0, 0]}
          c="#F2B134"
        />
      );
    case "cane":
      // 手から床までの杖（腕が下を向いているとき床に届く長さ）
      return (
        <group>
          <Pill rad={0.022} len={reach} p={[0, -reach / 2, 0.03]} c="#7A5230" />
          <Pill
            rad={0.022}
            len={0.1}
            p={[0, 0.02, 0.06]}
            r={[Math.PI / 2, 0, 0]}
            c="#7A5230"
          />
        </group>
      );
    default:
      return null;
  }
};
