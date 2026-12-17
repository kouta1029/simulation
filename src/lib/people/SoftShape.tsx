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

/**
 * 素材のつや（BLOCKER 規格 1.3）。セミマットな樹脂・ソフビのおもちゃの質感。
 * 服 0.68／肌 0.58／髪 0.48（金属感 0.02）／ひも・ファスナー 0.35／めがね枠など小物 0.28（金属感 0.10）。
 */
export const MAT = {
  cloth: { rough: 0.68, metal: 0 },
  skin: { rough: 0.58, metal: 0 },
  hair: { rough: 0.48, metal: 0.02 },
  trim: { rough: 0.35, metal: 0 },
  gear: { rough: 0.28, metal: 0.1 },
} as const;
type Mat = { rough: number; metal: number };
/** 中の部品の素材をまとめて決める（髪全体を「髪」にするなど） */
export const MatCtx = React.createContext<Mat>(MAT.cloth);

const Soft: React.FC<{ c: string; mat?: Mat }> = ({ c, mat }) => {
  const ctx = React.useContext(MatCtx);
  const m = mat ?? ctx;
  return (
    <meshStandardMaterial color={c} roughness={m.rough} metalness={m.metal} />
  );
};

/** 角を丸めた箱。round は角の丸み（短い辺に対する割合）、rad を書けば丸みの半径そのもの */
export const RBox: React.FC<
  Common & {
    sz: [number, number, number];
    round?: number;
    rad?: number;
    seg?: number;
    mat?: Mat;
  }
> = ({ p, r, c, sz, round = 0.12, rad, seg = 3, mat }) => (
  <mesh position={p} rotation={r}>
    <roundedBoxGeometry
      args={[
        sz[0],
        sz[1],
        sz[2],
        seg,
        Math.min(rad ?? Math.min(...sz) * round, Math.min(...sz) / 2 - 1e-4),
      ]}
    />
    <Soft c={c} mat={mat} />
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
