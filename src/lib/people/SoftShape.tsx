// ブロック人形用の「やわらかい陰影のフィギュア」質感の部品。輪郭線なし、角を少し丸めた箱。
import React from "react";
import { extend } from "@react-three/fiber";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

extend({ RoundedBoxGeometry });

// three の拡張要素の型（<roundedBoxGeometry /> を JSX で使うため）
declare module "@react-three/fiber" {
  interface ThreeElements {
    roundedBoxGeometry: { args?: [number, number, number, number?, number?] };
  }
}

type Common = {
  p?: [number, number, number];
  r?: [number, number, number];
  c: string;
};

/** フィギュアのような少しつやのある素材 */
const Soft: React.FC<{ c: string }> = ({ c }) => (
  <meshStandardMaterial color={c} roughness={0.55} metalness={0} />
);

/** 角を丸めた箱。round は角の丸み（短い辺に対する割合） */
export const RBox: React.FC<
  Common & { sz: [number, number, number]; round?: number }
> = ({ p, r, c, sz, round = 0.12 }) => (
  <mesh position={p} rotation={r}>
    <roundedBoxGeometry
      args={[sz[0], sz[1], sz[2], 3, Math.min(...sz) * round]}
    />
    <Soft c={c} />
  </mesh>
);

/** 角すい（髪の束）。根元が原点、先が +y 方向。sides は面の数（4〜6でとがった束） */
export const Spike: React.FC<
  Common & {
    rad: number;
    len: number;
    sides?: number;
    s?: [number, number, number];
  }
> = ({ p, r, c, rad, len, sides = 5, s = [1, 1, 1] }) => (
  <group position={p} rotation={r} scale={s}>
    {/* 角すいの面を斜めに向ける（ねじりは束の中だけ。外側の傾きの向きは変えない） */}
    <mesh position={[0, len / 2, 0]} rotation={[0, Math.PI / 4, 0]}>
      <coneGeometry args={[rad, len, sides]} />
      <Soft c={c} />
    </mesh>
  </group>
);

/** 球（楕円体） */
export const SBall: React.FC<
  Common & { rad: number; s?: [number, number, number] }
> = ({ p, r, c, rad, s = [1, 1, 1] }) => (
  <mesh position={p} rotation={r} scale={s}>
    <sphereGeometry args={[rad, 20, 14]} />
    <Soft c={c} />
  </mesh>
);
