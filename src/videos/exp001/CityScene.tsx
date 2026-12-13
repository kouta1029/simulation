import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Box, ModelBoxes, modelMaterial } from "../../brand/stage";
import { BRAND } from "../../brand/theme";
import { rng } from "../traffic/sim";
import { CityRun, DIRS, H, LANE, MOVES, REC, WHEELBASE } from "./city";

/**
 * EXP-001 の3D描画：道路・街区（白模型）・自動運転車（白模型＋状態の発光）・交差点の予約経路
 * 車は「滑らない」ように：前輪の操舵、タイヤの回転（スポークの目印）、加減速での車体の前後傾き、
 * 曲がるときの車体の傾き、ブレーキランプ、を記録値から再現する。
 */

const lin = (hex: string) => new THREE.Color(hex);

// ---------------------------------------------------------------- 記録の補間
export type CarPose = {
  x: number;
  z: number;
  heading: number;
  v: number;
  acc: number;
  steer: number;
  dist: number;
  braking: number;
  waiting: number;
  node: number;
  din: number;
  turn: number;
  res: number;
};

/** 時刻 t（シミュ時間）の車 i の姿勢。記録の間を補間する（端の折り返しは補間しない） */
export const poseAt = (run: CityRun, i: number, t: number): CarPose | null => {
  const fr = run.frames;
  if (!fr.length) return null;
  const hz = run.config.record!.hz;
  const f = Math.max(0, Math.min(fr.length - 1.0001, (t - fr[0].t) * hz));
  const k = Math.floor(f);
  const w = f - k;
  const a = fr[k].cars;
  const b = fr[k + 1].cars;
  const o = i * REC;
  if (!Number.isFinite(a[o])) return null;
  const jump = !Number.isFinite(b[o]) || Math.hypot(b[o] - a[o], b[o + 1] - a[o + 1]) > 20;
  const L = (j: number) => (jump ? a[o + j] : a[o + j] + (b[o + j] - a[o + j]) * w);
  let dh = jump ? 0 : b[o + 2] - a[o + 2];
  dh = Math.atan2(Math.sin(dh), Math.cos(dh));
  return {
    x: L(0),
    z: L(1),
    heading: a[o + 2] + dh * w,
    v: L(3),
    acc: L(4),
    steer: L(5),
    dist: L(6),
    braking: w < 0.5 ? a[o + 7] : b[o + 7],
    waiting: w < 0.5 ? a[o + 8] : b[o + 8],
    node: a[o + 9],
    din: a[o + 10],
    turn: a[o + 11],
    res: w < 0.5 ? a[o + 12] : b[o + 12],
  };
};

// ---------------------------------------------------------------- 道路と街区
const ROAD = lin("#1B2640");
const LINE = lin("#475569");

export const CityGround: React.FC<{ n: number; spacing: number; seed?: number }> = ({ n, spacing, seed = 3 }) => {
  const { roads, marks, boxes } = useMemo(() => {
    const roadGeos: THREE.BufferGeometry[] = [];
    const markGeos: THREE.BufferGeometry[] = [];
    const W = LANE * 2;
    const ext = 2; // 端の外側にも少し道路を伸ばす（折り返しを目立たせない）
    const lo = -ext * spacing;
    const hi = (n - 1 + ext) * spacing;
    for (let k = -ext; k < n + ext; k++) {
      const c = k * spacing;
      const gx = new THREE.PlaneGeometry(hi - lo, W);
      gx.rotateX(-Math.PI / 2);
      gx.translate((lo + hi) / 2, 0.02, c);
      roadGeos.push(gx);
      const gz = new THREE.PlaneGeometry(W, hi - lo);
      gz.rotateX(-Math.PI / 2);
      gz.translate(c, 0.021, (lo + hi) / 2);
      roadGeos.push(gz);
      // 中央の破線（交差点の中は描かない）
      for (let j = -ext; j < n + ext - 1; j++) {
        const s0 = j * spacing + H + 2;
        const s1 = (j + 1) * spacing - H - 2;
        for (let s = s0; s < s1; s += 9) {
          const len = Math.min(5, s1 - s);
          const a = new THREE.PlaneGeometry(len, 0.18);
          a.rotateX(-Math.PI / 2);
          a.translate(s + len / 2, 0.03, c);
          markGeos.push(a);
          const b = new THREE.PlaneGeometry(0.18, len);
          b.rotateX(-Math.PI / 2);
          b.translate(c, 0.03, s + len / 2);
          markGeos.push(b);
        }
      }
    }
    // 停止線
    for (let i = -ext; i < n + ext; i++) {
      for (let j = -ext; j < n + ext; j++) {
        for (let d = 0; d < 4; d++) {
          const [dx, dz] = DIRS[d];
          const lx = dz;
          const lz = -dx;
          const g = new THREE.PlaneGeometry(dx !== 0 ? 0.35 : LANE * 0.9, dx !== 0 ? LANE * 0.9 : 0.35);
          g.rotateX(-Math.PI / 2);
          g.translate(i * spacing - dx * H + lx * LANE / 2, 0.031, j * spacing - dz * H + lz * LANE / 2);
          markGeos.push(g);
        }
      }
    }
    // 街区の建物（白模型の低層〜中層）
    const r = rng(seed);
    const bx: Box[] = [];
    const inner = spacing - W - 8;
    for (let i = -ext; i < n + ext - 1; i++) {
      for (let j = -ext; j < n + ext - 1; j++) {
        const x0 = i * spacing + W / 2 + 4;
        const z0 = j * spacing + W / 2 + 4;
        const cells = 4;
        const cw = inner / cells;
        for (let a = 0; a < cells; a++) {
          for (let b = 0; b < cells; b++) {
            if (a > 0 && a < cells - 1 && b > 0 && b < cells - 1 && r() < 0.7) continue; // 中庭
            const w = cw * (0.6 + r() * 0.3);
            const d = cw * (0.6 + r() * 0.3);
            const h = 4 + r() * 10 + (r() < 0.15 ? 12 + r() * 16 : 0);
            bx.push({ x: x0 + a * cw + cw / 2, z: z0 + b * cw + cw / 2, w, d, h });
          }
        }
      }
    }
    return { roads: mergeGeometries(roadGeos), marks: mergeGeometries(markGeos), boxes: bx };
  }, [n, spacing, seed]);
  const roadMat = useMemo(() => new THREE.MeshStandardMaterial({ color: ROAD, roughness: 0.95 }), []);
  const markMat = useMemo(() => new THREE.MeshBasicMaterial({ color: LINE }), []);
  return (
    <>
      <mesh geometry={roads} material={roadMat} receiveShadow />
      <mesh geometry={marks} material={markMat} />
      <ModelBoxes boxes={boxes} />
    </>
  );
};

// ---------------------------------------------------------------- 自動運転車（白模型）
const WHEEL_R = 0.34;

const carGeometries = () => {
  // 車体：下半分と、少し後ろ寄りのキャビン（どちらも角を丸めた箱）
  const lower = new RoundedBoxGeometry(4.5, 0.78, 1.82, 3, 0.18);
  lower.translate(0, 0.32 + 0.39, 0);
  const cabin = new RoundedBoxGeometry(2.5, 0.62, 1.62, 3, 0.22);
  cabin.translate(-0.25, 0.32 + 0.78 + 0.27, 0);
  const body = mergeGeometries([lower, cabin]);
  // 窓の帯（暗いガラス）
  const glass = new RoundedBoxGeometry(2.36, 0.4, 1.66, 2, 0.12);
  glass.translate(-0.25, 0.32 + 0.78 + 0.25, 0);
  // タイヤ（軸は z）＋回転が見える白いスポーク
  const tire = new THREE.CylinderGeometry(WHEEL_R, WHEEL_R, 0.24, 20);
  tire.rotateX(Math.PI / 2);
  const spoke = new THREE.BoxGeometry(WHEEL_R * 1.5, 0.07, 0.26);
  const spoke2 = spoke.clone().rotateZ(Math.PI / 2);
  const spokes = mergeGeometries([spoke, spoke2]);
  // ライト：前（2灯）と後ろ（横一文字）
  const hl = mergeGeometries([0.62, -0.62].map((z) => new THREE.BoxGeometry(0.08, 0.12, 0.42).translate(2.24, 0.82, z)));
  const tl = new THREE.BoxGeometry(0.08, 0.1, 1.5).translate(-2.25, 0.86, 0);
  // 屋根の状態ライト
  const roof = new THREE.BoxGeometry(0.9, 0.06, 0.24).translate(-0.3, 0.32 + 0.78 + 0.6, 0);
  return { body, glass, tire, spokes, hl, tl, roof };
};

const WHEELS: [number, number, boolean][] = [
  [WHEELBASE / 2 + 0.1, 0.82, true],
  [WHEELBASE / 2 + 0.1, -0.82, true],
  [-WHEELBASE / 2 + 0.1, 0.82, false],
  [-WHEELBASE / 2 + 0.1, -0.82, false],
];

export type CarDraw = CarPose & { focus?: boolean };

export const Cars: React.FC<{ cars: CarDraw[]; capacity: number }> = ({ cars, capacity }) => {
  const m = useMemo(() => {
    const g = carGeometries();
    const glassMat = new THREE.MeshStandardMaterial({ color: lin("#334155"), roughness: 0.35, metalness: 0.1 });
    const tireMat = new THREE.MeshStandardMaterial({ color: lin("#2A3447"), roughness: 0.9 });
    const glowMat = new THREE.MeshBasicMaterial({ toneMapped: false });
    const mk = (geo: THREE.BufferGeometry, mat: THREE.Material, count: number, shadow = false) => {
      const im = new THREE.InstancedMesh(geo, mat, count);
      im.castShadow = shadow;
      im.frustumCulled = false;
      return im;
    };
    return {
      body: mk(g.body, modelMaterial(), capacity, true),
      glass: mk(g.glass, glassMat, capacity),
      tire: mk(g.tire, tireMat, capacity * 4),
      spokes: mk(g.spokes, modelMaterial(), capacity * 4),
      hl: mk(g.hl, glowMat, capacity),
      tl: mk(g.tl, glowMat, capacity),
      roof: mk(g.roof, glowMat, capacity),
    };
  }, [capacity]);

  const M = new THREE.Matrix4();
  const B = new THREE.Matrix4();
  const W = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const one = new THREE.Vector3(1, 1, 1);
  const col = new THREE.Color();
  const cyan = lin(BRAND.normal);
  const red = lin(BRAND.failure);
  const amber = lin(BRAND.focus);
  const head = lin("#E0F2FE");
  const tailDim = lin(BRAND.failure).multiplyScalar(0.6);
  const tailOn = lin(BRAND.failure).multiplyScalar(3.2);
  const n = Math.min(cars.length, capacity);
  for (let i = 0; i < n; i++) {
    const c = cars[i];
    // 車の位置と向き（モデルの前は +x、heading は xz 平面の角度）
    e.set(0, -c.heading, 0, "YXZ");
    q.setFromEuler(e);
    M.compose(new THREE.Vector3(c.x, 0, c.z), q, one);
    // 車体：加速で後ろが沈み（ピッチ）、曲がると外側へ傾く（ロール）
    const pitch = THREE.MathUtils.clamp(c.acc * 0.014, -0.06, 0.04);
    const kappa = Math.tan(c.steer) / WHEELBASE;
    const roll = THREE.MathUtils.clamp(c.v * c.v * kappa * 0.012, -0.05, 0.05);
    e.set(roll, 0, pitch, "XYZ");
    B.compose(new THREE.Vector3(0, 0, 0), new THREE.Quaternion().setFromEuler(e), one);
    const body = M.clone().multiply(B);
    m.body.setMatrixAt(i, body);
    m.glass.setMatrixAt(i, body);
    m.hl.setMatrixAt(i, body);
    m.tl.setMatrixAt(i, body);
    m.roof.setMatrixAt(i, body);
    // タイヤ：回転（走った距離）と前輪の操舵
    const spin = -c.dist / WHEEL_R;
    WHEELS.forEach(([wx, wz, front], k) => {
      e.set(0, front ? -c.steer : 0, spin, "YXZ");
      W.compose(new THREE.Vector3(wx, WHEEL_R, wz), new THREE.Quaternion().setFromEuler(e), one);
      const wm = M.clone().multiply(W);
      m.tire.setMatrixAt(i * 4 + k, wm);
      // スポークはタイヤの外側の面に
      const side = new THREE.Matrix4().makeTranslation(0, 0, wz > 0 ? 0.01 : -0.01);
      m.spokes.setMatrixAt(i * 4 + k, wm.clone().multiply(side));
    });
    // ライト
    m.hl.setColorAt(i, col.copy(head).multiplyScalar(c.focus ? 3 : 1.6));
    m.tl.setColorAt(i, c.braking ? tailOn : tailDim);
    // 屋根の状態ライト：注目＝アンバー、停止・待機＝赤、それ以外＝シアン
    const st = c.focus ? amber : c.waiting || c.v < 0.5 ? red : cyan;
    m.roof.setColorAt(i, col.copy(st).multiplyScalar(c.focus ? 4 : 2.6));
  }
  for (const im of Object.values(m)) {
    const per = im === m.tire || im === m.spokes ? 4 : 1;
    im.count = n * per;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }
  return (
    <>
      {Object.entries(m).map(([k, im]) => (
        <primitive key={k} object={im} />
      ))}
    </>
  );
};

// ---------------------------------------------------------------- 交差点の予約経路（許可された車の通り道を光らせる）
export const ReservationPaths: React.FC<{ cars: CarDraw[]; spacing: number; n: number; nearX: number; nearZ: number; radius: number }> = ({
  cars,
  spacing,
  n,
  nearX,
  nearZ,
  radius,
}) => {
  const obj = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(60000 * 3), 3));
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(60000 * 3), 3));
    const mat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false });
    const l = new THREE.LineSegments(g, mat);
    l.frustumCulled = false;
    return l;
  }, []);
  const pos = obj.geometry.getAttribute("position") as THREE.BufferAttribute;
  const colA = obj.geometry.getAttribute("color") as THREE.BufferAttribute;
  let k = 0;
  const cyan = lin(BRAND.normal).multiplyScalar(1.8);
  const amber = lin(BRAND.focus).multiplyScalar(3);
  for (const c of cars) {
    if (c.res < 2) continue;
    const ni = c.node % n;
    const nj = Math.floor(c.node / n);
    // 折り返しの関係で、車に近い側の交差点の位置を使う
    let cx = ni * spacing;
    let cz = nj * spacing;
    if (Math.abs(cx - c.x) > spacing * 1.5) cx += Math.sign(c.x - cx) * n * spacing;
    if (Math.abs(cz - c.z) > spacing * 1.5) cz += Math.sign(c.z - cz) * n * spacing;
    if (Math.hypot(cx - nearX, cz - nearZ) > radius) continue;
    const mv = MOVES[c.din][c.turn];
    const color = c.focus ? amber : cyan;
    for (let i = 0; i + 4 < mv.pts.length && k < 59990; i += 4) {
      const a = mv.pts[i];
      const b = mv.pts[i + 4];
      pos.setXYZ(k, cx + a.x, 0.08, cz + a.z);
      colA.setXYZ(k++, color.r, color.g, color.b);
      pos.setXYZ(k, cx + b.x, 0.08, cz + b.z);
      colA.setXYZ(k++, color.r, color.g, color.b);
    }
  }
  obj.geometry.setDrawRange(0, k);
  pos.needsUpdate = true;
  colA.needsUpdate = true;
  return <primitive object={obj} />;
};
