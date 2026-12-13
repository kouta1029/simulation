import * as THREE from "three";
import { H, W } from "../checkout/theme";

export type V3 = [number, number, number];
export type Cam = { pos: V3; target: V3; fov: number };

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
