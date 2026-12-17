// アニメ調（2段階の陰＋黒い輪郭線）の形。登場人物はすべてこの部品の組み合わせで描く。
// 輪郭線は「少し大きくした同じ形を、裏面だけ黒く描く」方法（反転ハル）。
import React from "react";
import * as THREE from "three";

export const INK = "#1E1A24"; // 輪郭線の色
const LINE = 0.014; // 輪郭線の太さ

// 2段階の陰（暗い・明るい）。コードで作る小さなグラデーション画像
const GRAD = (() => {
  const t = new THREE.DataTexture(
    new Uint8Array([150, 150, 150, 255, 255, 255, 255, 255]),
    2,
    1,
    THREE.RGBAFormat,
  );
  t.minFilter = THREE.NearestFilter;
  t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
})();

type Common = {
  p?: [number, number, number];
  r?: [number, number, number]; // 回転
  c: string;
  line?: boolean; // 輪郭線（顔の小さな部品などは false）
  flat?: boolean; // 陰をつけない（目・口など）
};

const Mat: React.FC<{ c: string; flat?: boolean }> = ({ c, flat }) =>
  flat ? (
    <meshBasicMaterial color={c} />
  ) : (
    <meshToonMaterial color={c} gradientMap={GRAD} />
  );
const Ink: React.FC = () => (
  <meshBasicMaterial color={INK} side={THREE.BackSide} />
);

/** 球（s で楕円体にできる） */
export const Ball: React.FC<
  Common & { rad: number; s?: [number, number, number]; seg?: number }
> = ({ p, r, c, line = true, flat, rad, s = [1, 1, 1], seg = 20 }) => (
  <group position={p} rotation={r} scale={s}>
    <mesh>
      <sphereGeometry args={[rad, seg, Math.round(seg * 0.75)]} />
      <Mat c={c} flat={flat} />
    </mesh>
    {line ? (
      <mesh scale={(rad + LINE) / rad}>
        <sphereGeometry args={[rad, seg, Math.round(seg * 0.75)]} />
        <Ink />
      </mesh>
    ) : null}
  </group>
);

/** カプセル（y 方向。len は両端の丸みを含む全長。中心が原点） */
export const Pill: React.FC<
  Common & { rad: number; len: number; s?: [number, number, number] }
> = ({ p, r, c, line = true, flat, rad, len, s = [1, 1, 1] }) => {
  const mid = Math.max(0.0001, len - 2 * rad);
  return (
    <group position={p} rotation={r} scale={s}>
      <mesh>
        <capsuleGeometry args={[rad, mid, 6, 16]} />
        <Mat c={c} flat={flat} />
      </mesh>
      {line ? (
        <mesh
          scale={[
            (rad + LINE) / rad,
            (len + 2 * LINE) / len,
            (rad + LINE) / rad,
          ]}
        >
          <capsuleGeometry args={[rad, mid, 6, 16]} />
          <Ink />
        </mesh>
      ) : null}
    </group>
  );
};

/** 円柱・円すい台（y 方向。中心が原点） */
export const Cyl: React.FC<
  Common & {
    top: number;
    bottom: number;
    h: number;
    s?: [number, number, number];
    seg?: number;
  }
> = ({
  p,
  r,
  c,
  line = true,
  flat,
  top,
  bottom,
  h,
  s = [1, 1, 1],
  seg = 20,
}) => {
  const big = Math.max(top, bottom);
  return (
    <group position={p} rotation={r} scale={s}>
      <mesh>
        <cylinderGeometry args={[top, bottom, h, seg]} />
        <Mat c={c} flat={flat} />
      </mesh>
      {line ? (
        <mesh
          scale={[(big + LINE) / big, (h + 2 * LINE) / h, (big + LINE) / big]}
        >
          <cylinderGeometry args={[top, bottom, h, seg]} />
          <Ink />
        </mesh>
      ) : null}
    </group>
  );
};

/** 箱（ブロック人形用）。sz は [幅, 高さ, 奥行き] */
export const Cube: React.FC<Common & { sz: [number, number, number] }> = ({
  p,
  r,
  c,
  line = true,
  flat,
  sz,
}) => (
  <group position={p} rotation={r}>
    <mesh>
      <boxGeometry args={sz} />
      <Mat c={c} flat={flat} />
    </mesh>
    {line ? (
      <mesh
        scale={sz.map((v) => (v + 2 * LINE) / v) as [number, number, number]}
      >
        <boxGeometry args={sz} />
        <Ink />
      </mesh>
    ) : null}
  </group>
);

/** 輪（めがねなど。xy 平面） */
export const Ring: React.FC<{
  p?: [number, number, number];
  r?: [number, number, number];
  rad: number;
  tube: number;
  c: string;
}> = ({ p, r, rad, tube, c }) => (
  <mesh position={p} rotation={r}>
    <torusGeometry args={[rad, tube, 8, 24]} />
    <meshBasicMaterial color={c} />
  </mesh>
);
