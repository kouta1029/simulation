import * as THREE from "three";
import { H, W } from "../checkout/theme";

export type V3 = [number, number, number];
export type Cam = { pos: V3; target: V3; fov: number };

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

/** 寄り⇔引きのカメラ移動。距離は対数で補間して、寄りから引きまで同じ速さに見せる */
export const dolly = (from: Cam, to: Cam, k: number): Cam => {
  // 注視点は後半で移す（前半は硬貨のまわりを見たまま離れる）
  const target = lerp3(from.target, to.target, k * k);
  const off = (c: Cam) => new THREE.Vector3(...c.pos).sub(new THREE.Vector3(...c.target));
  const a = off(from);
  const b = off(to);
  const dist = Math.exp(lerp(Math.log(a.length()), Math.log(b.length()), k));
  const dir = a.clone().normalize().lerp(b.clone().normalize(), k).normalize();
  return {
    pos: [target[0] + dir.x * dist, target[1] + dir.y * dist, target[2] + dir.z * dist],
    target,
    fov: Math.exp(lerp(Math.log(from.fov), Math.log(to.fov), k)),
  };
};

export const toThree = (cam: Cam) => {
  const c = new THREE.PerspectiveCamera(cam.fov, W / H, 0.005, 20000);
  c.position.set(...cam.pos);
  c.lookAt(new THREE.Vector3(...cam.target));
  c.updateMatrixWorld();
  return c;
};

/** 3Dの点を画面のピクセル座標へ（文字やマーカーを3Dに合わせて置くため） */
export const project = (cam: Cam, p: V3) => {
  const c = toThree(cam);
  const v = new THREE.Vector3(...p).project(c);
  return {
    x: ((v.x + 1) / 2) * W,
    y: ((1 - v.y) / 2) * H,
    visible: v.z < 1 && v.z > -1,
    dist: c.position.distanceTo(new THREE.Vector3(...p)),
  };
};
