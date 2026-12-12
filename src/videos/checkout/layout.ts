// シミュレーション結果から、時刻 t における各客の床上の位置 [m] を求める。
// x: レジから奥へ向かう方向（行列が伸びる向き）、z: レジの並び方向。
import { Customer, waitOf } from "./sim";

export const LANE_GAP = 1.3; // レジ同士の間隔 [m]
export const SERVE_X = 1.3; // 会計中に立つ位置
export const QUEUE_GAP = 0.85; // 行列の間隔
export const FORK_X = 3.4; // 1列並びの先頭
export const ENTRY_X = 17; // 入口（ここから歩いてくる）
export const MAX_X = 14.5; // これより奥は画面外

export const laneZ = (lane: number, registers: number) =>
  (lane - (registers - 1) / 2) * LANE_GAP;

type P = { x: number; z: number };

const rawPos = (
  c: Customer,
  all: Customer[],
  registers: number,
  single: boolean,
  time: number,
): P => {
  const z0 = single ? 0 : laneZ(c.lane, registers);
  if (time < c.arrive) return { x: ENTRY_X, z: z0 };
  if (time < c.start) {
    const ahead = all.filter(
      (o) => o.lane === c.lane && o.arrive < c.arrive && o.start > time,
    ).length;
    const x = single ? FORK_X + QUEUE_GAP * ahead : SERVE_X + QUEUE_GAP * (ahead + 1);
    return { x: Math.min(x, ENTRY_X), z: z0 };
  }
  const zr = laneZ(c.register, registers);
  if (time < c.end) return { x: SERVE_X, z: zr };
  // 会計後：レジの横の通路へよけて、手前（-x）へ出ていく
  const out = time - c.end;
  return {
    x: SERVE_X - Math.max(0, out - 4) * 0.35,
    z: zr + Math.min(1, out / 4) * (LANE_GAP / 2),
  };
};

export type Placed = {
  id: number;
  x: number;
  z: number;
  waited: number; // その時点までに待った時間 [秒]
  serving: boolean;
  moving: number; // 0〜1 移動中の度合い（歩きの上下動に使う）
};

/** 直前 smooth[秒] の位置を平均して、詰める・歩く動きをなめらかにする */
export const place = (
  all: Customer[],
  registers: number,
  single: boolean,
  t: number,
  smooth: number,
): Placed[] => {
  const vis = all.filter((c) => c.arrive - smooth <= t && c.end + 90 > t);
  return vis.flatMap((c) => {
    const N = 6;
    let x = 0,
      z = 0;
    const pts: P[] = [];
    for (let i = 0; i < N; i++) {
      const p = rawPos(c, all, registers, single, t - (smooth * i) / (N - 1));
      pts.push(p);
      x += p.x;
      z += p.z;
    }
    x /= N;
    z /= N;
    if (x > MAX_X + 2 || x < -5) return [];
    const moving = Math.min(
      1,
      Math.hypot(pts[0].x - pts[N - 1].x, pts[0].z - pts[N - 1].z) / 0.4,
    );
    const waiting = t >= c.arrive && t < c.start;
    return [
      {
        id: c.id,
        x,
        z,
        waited: waiting ? t - c.arrive : t < c.arrive ? 0 : waitOf(c),
        serving: t >= c.start && t < c.end,
        moving,
      },
    ];
  });
};

export const queueLength = (all: Customer[], t: number) =>
  all.filter((c) => c.arrive <= t && c.start > t).length;
