// カメラのショット（全体／2人／1人に寄る／肩ごし／複数人）と、3D→画面座標の変換
import * as THREE from "three";
import { Vec3 } from "../people/actions";

export type Cam = { pos: Vec3; target: Vec3; fov: number };

export type Shot =
  | { type: "wide" } // 全員が入る引きの画（最低でもセットの全体くらい）
  | { type: "two"; a: string; b: string } // 2人
  | { type: "group"; who: string[] } // 複数人
  | { type: "close"; who: string } // 1人に寄る
  | { type: "over"; from: string; to: string }; // from の肩ごしに to を見る

/** カメラ計算に使う人物の情報（足元の位置と、頭の中心の高さ） */
export type Spot = { x: number; z: number; head: number; hidden?: boolean };

const norm = (v: Vec3): Vec3 => {
  const l = Math.hypot(...v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
// 基本のカメラの向き：正面やや右・やや上から
const DIR = norm([0.16, 0.4, 1]);
const at = (t: Vec3, d: number, dir: Vec3 = DIR): Vec3 => [
  t[0] + dir[0] * d,
  t[1] + dir[1] * d,
  t[2] + dir[2] * d,
];

// 縦長画面（9:16）で、距離 d のときに横に映る幅
const ASPECT = 9 / 16;
const widthAt = (d: number, fov: number) =>
  2 * d * Math.tan(((fov / 2) * Math.PI) / 180) * ASPECT;
/** 横幅 w が収まる距離 */
const distFor = (w: number, fov: number) => w / widthAt(1, fov);

export const WIDE: Cam = {
  pos: at([0, 0.9, 0.4], 8.2),
  target: [0, 0.9, 0.4],
  fov: 34,
};

export const shotCam = (shot: Shot, spots: Record<string, Spot>): Cam => {
  const get = (k: string) => {
    const s = spots[k];
    if (!s) throw new Error(`shot: 登場人物 "${k}" がいません`);
    return s;
  };
  switch (shot.type) {
    case "wide": {
      // 登場している全員が入るように引く（少なくとも基本の全体ショットくらいは引く）
      const ps = Object.values(spots).filter((p) => !p.hidden);
      if (ps.length === 0) return WIDE;
      const xs = ps.map((p) => p.x);
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
      const cz = ps.reduce((sum, p) => sum + p.z, 0) / ps.length;
      const t: Vec3 = [cx, 1.2, cz]; // 人物をやや下に置き、上にタイトル・吹き出しの場所を空ける
      const d = Math.max(
        8.2,
        distFor(Math.max(...xs) - Math.min(...xs) + 1.3, 34),
      );
      return { pos: at(t, d), target: t, fov: 34 };
    }
    case "two":
    case "group": {
      const who = shot.type === "two" ? [shot.a, shot.b] : shot.who;
      const ps = who.map(get);
      const cx = ps.reduce((s, p) => s + p.x, 0) / ps.length;
      const cz = ps.reduce((s, p) => s + p.z, 0) / ps.length;
      const cy = ps.reduce((s, p) => s + p.head, 0) / ps.length - 0.05; // 人物を画面のやや下に置き、上に吹き出しの場所を空ける
      const span = Math.max(...ps.map((p) => Math.abs(p.x - cx))) * 2; // 横に並んだ幅
      return {
        pos: at([cx, cy, cz], Math.max(4.5, distFor(span + 1.5, 34))),
        target: [cx, cy, cz],
        fov: 34,
      };
    }
    case "close": {
      const p = get(shot.who);
      const t: Vec3 = [p.x, p.head + 0.1, p.z]; // 頭をやや下に置き、上に吹き出しの場所を空ける
      return {
        pos: at(t, distFor(1.5, 34), norm([0.2, 0.22, 1])),
        target: t,
        fov: 34,
      };
    }
    case "over": {
      const f = get(shot.from);
      const t = get(shot.to);
      const d = norm([f.x - t.x, 0, f.z - t.z]);
      const side: Vec3 = [-d[2], 0, d[0]];
      const pos: Vec3 = [
        f.x + d[0] * 2.4 + side[0] * 1.4,
        f.head + 1.1,
        f.z + d[2] * 2.4 + side[2] * 1.4,
      ];
      return { pos, target: [t.x, t.head - 0.3, t.z], fov: 34 };
    }
  }
};

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mix3 = (a: Vec3, b: Vec3, k: number): Vec3 => [
  mix(a[0], b[0], k),
  mix(a[1], b[1], k),
  mix(a[2], b[2], k),
];
export const mixCam = (a: Cam, b: Cam, k: number): Cam => ({
  pos: mix3(a.pos, b.pos, k),
  target: mix3(a.target, b.target, k),
  fov: mix(a.fov, b.fov, k),
});

/** カメラを少し寄せる（ゆっくりズームの演出用。k=0.1 で1割寄る） */
export const pushIn = (c: Cam, k: number): Cam => ({
  ...c,
  pos: mix3(c.pos, c.target, k),
});

const tmp = new THREE.PerspectiveCamera();
/** 3Dの点が画面のどこに映るか [px] */
export const project = (cam: Cam, p: Vec3, w: number, h: number) => {
  tmp.fov = cam.fov;
  tmp.aspect = w / h;
  tmp.near = 0.1;
  tmp.far = 200;
  tmp.position.set(...cam.pos);
  tmp.lookAt(new THREE.Vector3(...cam.target));
  tmp.updateMatrixWorld();
  tmp.updateProjectionMatrix();
  const v = new THREE.Vector3(...p).project(tmp);
  return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h, visible: v.z < 1 };
};
