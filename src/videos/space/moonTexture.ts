import * as THREE from "three";
import { rng } from "../traffic/sim";

/**
 * 月の表面テクスチャを手続き的に作る（外部画像を使わないのでライセンスの心配がない）。
 * - 色（アルベド）：明るい高地と暗い「海」、若いクレーターの明るい放射状の筋
 * - 高さ（バンプ）：お椀型のくぼみと盛り上がった縁を持つクレーター
 * 正距円筒図法（横 2:1）。中央（u=0.5）が地球に向く表側で、海を多めに置く。
 * 乱数の種が固定なので、どのタブで作っても同じ模様になる。
 */

const W = 2048;
const H = 1024;

// 3次元のバリューノイズ（球面上で継ぎ目が出ないよう、xyz で評価する）
const hash = (x: number, y: number, z: number) => {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const smooth = (t: number) => t * t * (3 - 2 * t);
const noise3 = (x: number, y: number, z: number) => {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);
  const xf = smooth(x - xi);
  const yf = smooth(y - yi);
  const zf = smooth(z - zi);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const c = (dx: number, dy: number, dz: number) =>
    hash(xi + dx, yi + dy, zi + dz);
  return l(
    l(l(c(0, 0, 0), c(1, 0, 0), xf), l(c(0, 1, 0), c(1, 1, 0), xf), yf),
    l(l(c(0, 0, 1), c(1, 0, 1), xf), l(c(0, 1, 1), c(1, 1, 1), xf), yf),
    zf,
  );
};
const fbm = (x: number, y: number, z: number, oct: number) => {
  let s = 0;
  let a = 0.5;
  let f = 1;
  for (let i = 0; i < oct; i++) {
    s += a * noise3(x * f + 17.3 * i, y * f, z * f);
    f *= 2.03;
    a *= 0.5;
  }
  return s;
};

let cached: { map: THREE.DataTexture; bump: THREE.DataTexture } | null = null;

export const moonTextures = () => {
  if (cached) return cached;
  const albedo = new Float32Array(W * H);
  const height = new Float32Array(W * H);

  // 1) 高地と海（大きなまだら）＋細かなざらつき
  for (let j = 0; j < H; j++) {
    const lat = Math.PI / 2 - ((j + 0.5) / H) * Math.PI;
    const cl = Math.cos(lat);
    const y = Math.sin(lat);
    for (let i = 0; i < W; i++) {
      const lon = ((i + 0.5) / W - 0.5) * 2 * Math.PI;
      const x = Math.cos(lon) * cl; // 表側（地球向き）が +x
      const z = -Math.sin(lon) * cl;
      const big = fbm(x * 1.6 + 3, y * 1.6, z * 1.6, 4);
      const nearSide = Math.max(0, x) * 0.16 * (1 - Math.abs(y) * 0.6);
      const maria = THREE.MathUtils.smoothstep(big + nearSide, 0.5, 0.6);
      const fine = fbm(x * 18, y * 18, z * 18, 4);
      const k = j * W + i;
      albedo[k] = (0.6 - 0.32 * maria) * (0.86 + 0.28 * fine);
      height[k] = -0.25 * maria + 0.12 * (fine - 0.5);
    }
  }

  // 2) クレーター（小さいものほど多い）
  const r = rng(20261212);
  const N = 2600;
  for (let n = 0; n < N; n++) {
    const u = r();
    const rad = 0.0035 * Math.pow(0.11 / 0.0035, Math.pow(u, 3.2)); // [rad]
    const lon = r() * 2 * Math.PI - Math.PI;
    const lat = Math.asin(2 * r() - 1);
    const young = rad > 0.012 && r() < 0.18;
    const ci = ((lon / (2 * Math.PI) + 0.5) * W) | 0;
    const cj = ((0.5 - lat / Math.PI) * H) | 0;
    const ry = (rad / Math.PI) * H;
    const rx = ry / Math.max(0.15, Math.cos(lat));
    const depth = 0.9 * Math.pow(rad / 0.01, 0.6);
    const reach = young ? 6 : 1.8; // 若いクレーターは放射状の筋を遠くまで
    const rays = young ? 9 + ((r() * 8) | 0) : 0;
    const phase = r() * 10;
    const j0 = Math.max(0, Math.floor(cj - ry * reach));
    const j1 = Math.min(H - 1, Math.ceil(cj + ry * reach));
    for (let j = j0; j <= j1; j++) {
      const dy = (j - cj) / ry;
      const span = Math.ceil(rx * reach);
      for (let di = -span; di <= span; di++) {
        const dx = di / rx;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > reach) continue;
        const i = (((ci + di) % W) + W) % W;
        const k = j * W + i;
        if (d < 1) {
          height[k] += -depth * (1 - d * d) * 0.5;
          albedo[k] *= 0.93;
        }
        height[k] += depth * 0.35 * Math.exp(-(((d - 1) / 0.16) ** 2));
        if (young) {
          const ang = Math.atan2(dy, dx);
          const streak = Math.pow(Math.abs(Math.sin(ang * rays + phase)), 24);
          const fall = Math.exp(-(d - 1) / 1.6);
          const halo = d < 1.6 ? 0.18 * (1 - Math.abs(d - 1.1) / 0.6) : 0;
          albedo[k] += (d > 1 ? 0.16 * streak * fall : 0) + Math.max(0, halo);
        }
      }
    }
  }

  // 3) テクスチャに詰める
  let hmin = Infinity;
  let hmax = -Infinity;
  for (let k = 0; k < W * H; k++) {
    hmin = Math.min(hmin, height[k]);
    hmax = Math.max(hmax, height[k]);
  }
  const col = new Uint8Array(W * H * 4);
  const bump = new Uint8Array(W * H * 4);
  for (let k = 0; k < W * H; k++) {
    const a = Math.max(0, Math.min(1, albedo[k]));
    const s = Math.round(Math.pow(a, 1 / 2.2) * 255);
    // ほんのり黄みを帯びた灰色
    col[k * 4] = Math.min(255, s + 3);
    col[k * 4 + 1] = Math.min(255, s + 1);
    col[k * 4 + 2] = s;
    col[k * 4 + 3] = 255;
    const h = Math.round(((height[k] - hmin) / (hmax - hmin)) * 255);
    bump[k * 4] = bump[k * 4 + 1] = bump[k * 4 + 2] = h;
    bump[k * 4 + 3] = 255;
  }
  const make = (data: Uint8Array, srgb: boolean) => {
    const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    t.flipY = true; // 1行目（北極）が上に来るように
    t.needsUpdate = true;
    return t;
  };
  cached = { map: make(col, true), bump: make(bump, false) };
  return cached;
};
