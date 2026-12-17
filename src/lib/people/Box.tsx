import React from "react";

/** 色つきの箱（人物はすべてこれの組み合わせ） */
export const Box: React.FC<{
  p: [number, number, number];
  s: [number, number, number];
  c: string;
  r?: [number, number, number];
}> = ({ p, s, c, r }) => (
  <mesh position={p} rotation={r}>
    <boxGeometry args={s} />
    <meshLambertMaterial color={c} />
  </mesh>
);
