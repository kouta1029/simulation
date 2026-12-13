// EXP-001：自動運転100%の信号ゼロ都市 —— 交通シミュレーション本体
//
// 街：N×N の交差点が格子状に並ぶ（端どうしがつながったトーラス。境界の影響を除くため）
//     左側通行、片側1車線。交差点の間隔 L[m]。
// 車：全車が自動運転。追従は IDM（反応の遅れなし）。
// 交差点の制御：
//   - "signal"：固定周期の信号（基準）。青の方向の車だけが進入でき、対向とぶつかる右折は譲る。
//   - "aim"   ：信号なしの予約方式（Dresner & Stone 2008 の自律型交差点管理を簡略化）。
//               先頭の車が「この時刻に、この速さで通過したい」と交差点に通信で要求し、
//               交差点内のマス目（タイル）が他車と重ならなければ許可される。
//               許可が届くまでは停止線で止まれるように走る。
// 通信：要求→返答に往復の遅延 latency[s] がかかり、確率 loss で返答が失われる
//       （失われた予約は交差点側では有効のまま残り、その時間帯を無駄に塞ぐ）。
// 進入の条件：出口側の道路に空きがあること（交差点内で止まらない）。
// すべてシード付き乱数で決定論的。

import { rng } from "../traffic/sim.ts";

// ---------------------------------------------------------------- 設定
export type Control = "signal" | "aim";

export type CityConfig = {
  n: number; // 交差点の数（一辺）
  spacing: number; // 交差点の間隔 [m]
  vehicles: number; // 街にいる車の台数
  control: Control;
  latency: number; // 通信の往復遅延 [s]（aim のみ）
  loss: number; // 返答が失われる確率（aim のみ）
  duration: number; // 計算する時間 [s]
  seed: number;
  /** 出口の道路に残す空き（台）。0＝満杯の直前まで入れる */
  exitReserve?: number;
  /** 長く待った車を優先する（待ち時間がこの秒数を超えた車がいる方向を優先） */
  starvationLimit?: number;
  signalCycle?: number; // 信号の周期 [s]
  record?: { from: number; to: number; hz: number }; // 映像用に車の状態を記録する区間
  /**
   * 出入りのある街：目的地に着いた車は街から出て（駐車）、dwell 秒以内にまた街へ入ってくる。
   * maxActive を決めると、管制AIが「街の中の台数」がそれを超えないよう流入を止める（流入制限）。
   */
  demand?: { dwell: number; maxActive?: number };
  debug?: boolean;
};

export const DT = 0.1;
export const REC = 13; // 記録する値の数（車1台あたり）
export const H = 10; // 交差点の中心から停止線までの距離 [m]
export const LANE = 3.5; // 車線幅 [m]
export const CAR_LEN = 4.6;
export const CAR_W = 1.8;
export const WHEELBASE = 2.7;

// 自動運転車の運転（反応の遅れなし）
export const AV = {
  v0: 50 / 3.6, // 制限速度 50km/h
  T: 1.0, // 車間時間 [s]
  s0: 2.0, // 停止時の車間 [m]
  a: 2.0, // 加速 [m/s^2]
  b: 2.5, // 快適な減速 [m/s^2]
  bMax: 6.0, // 最大減速
  aLat: 2.5, // 曲がるときの横加速度の上限 [m/s^2]
};

// ---------------------------------------------------------------- 幾何
// 方向：0=東(+x) 1=南(+z) 2=西(-x) 3=北(-z)
export const DIRS: [number, number][] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
// 進行方向の左（左側通行なので車線は左寄り）
const leftOf = (d: number): [number, number] => [DIRS[d][1], -DIRS[d][0]];
export const turnTo = (din: number, turn: Turn) =>
  turn === "S" ? din : turn === "L" ? (din + 3) % 4 : (din + 1) % 4;
export type Turn = "S" | "L" | "R";

type Pt = { x: number; z: number };

/** 交差点内の通り道（交差点の中心を原点とした座標） */
export type Movement = {
  din: number;
  dout: number;
  turn: Turn;
  pts: Pt[]; // 0.25m おきの点
  len: number;
  vMax: number; // 曲がれる最大速度
  // タイルごとの占有区間（車の先端の位置 s の範囲）
  tiles: { tile: number; sFrom: number; sTo: number }[];
};

const GRID = 4; // 交差点を 4×4 のタイルに分ける
const TILE = (2 * H) / GRID;

const bezier = (a: Pt, c: Pt, b: Pt, t: number): Pt => ({
  x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * c.x + t * t * b.x,
  z: (1 - t) * (1 - t) * a.z + 2 * (1 - t) * t * c.z + t * t * b.z,
});

const buildMovement = (din: number, turn: Turn): Movement => {
  const dout = turnTo(din, turn);
  const [dx, dz] = DIRS[din];
  const [ox, oz] = DIRS[dout];
  const li = leftOf(din);
  const lo = leftOf(dout);
  const off = LANE / 2;
  const a = { x: -dx * H + li[0] * off, z: -dz * H + li[1] * off };
  const b = { x: ox * H + lo[0] * off, z: oz * H + lo[1] * off };
  const c = turn === "S" ? { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 } : { x: li[0] * off + lo[0] * off, z: li[1] * off + lo[1] * off };
  // 細かくサンプルして等間隔に並べ直す
  const raw: Pt[] = [];
  for (let i = 0; i <= 400; i++) raw.push(bezier(a, c, b, i / 400));
  const cum = [0];
  for (let i = 1; i < raw.length; i++) cum.push(cum[i - 1] + Math.hypot(raw[i].x - raw[i - 1].x, raw[i].z - raw[i - 1].z));
  const len = cum[cum.length - 1];
  const pts: Pt[] = [];
  let k = 0;
  for (let s = 0; s <= len + 1e-9; s += 0.25) {
    while (k < cum.length - 2 && cum[k + 1] < s) k++;
    const w = (s - cum[k]) / Math.max(1e-9, cum[k + 1] - cum[k]);
    pts.push({ x: raw[k].x + (raw[k + 1].x - raw[k].x) * w, z: raw[k].z + (raw[k + 1].z - raw[k].z) * w });
  }
  // 曲率から曲がれる速度（ベジェの最小半径の近似）
  const radius = turn === "S" ? Infinity : turn === "L" ? H - off : H + off;
  const vMax = Math.min(AV.v0, Math.sqrt(AV.aLat * radius));
  // タイル占有：車の中心線上の点から半径 1.3m の円が触れるタイル
  const tiles = new Map<number, { sFrom: number; sTo: number }>();
  pts.forEach((p, i) => {
    const s = i * 0.25;
    for (let ty = 0; ty < GRID; ty++) {
      for (let tx = 0; tx < GRID; tx++) {
        const x0 = -H + tx * TILE;
        const z0 = -H + ty * TILE;
        const cx = Math.max(x0, Math.min(p.x, x0 + TILE));
        const cz = Math.max(z0, Math.min(p.z, z0 + TILE));
        if (Math.hypot(p.x - cx, p.z - cz) < 1.3) {
          const id = ty * GRID + tx;
          const cur = tiles.get(id);
          if (cur) cur.sTo = s;
          else tiles.set(id, { sFrom: s, sTo: s });
        }
      }
    }
  });
  return {
    din,
    dout,
    turn,
    pts,
    len,
    vMax,
    // 車の先端が sFrom に来てから、後端が sTo を抜けるまで
    tiles: [...tiles.entries()].map(([tile, r]) => ({ tile, sFrom: r.sFrom, sTo: r.sTo + CAR_LEN })),
  };
};

export const MOVES: Movement[][] = [0, 1, 2, 3].map((din) => (["S", "L", "R"] as Turn[]).map((t) => buildMovement(din, t)));
export const moveOf = (din: number, turn: Turn) => MOVES[din][turn === "S" ? 0 : turn === "L" ? 1 : 2];

/** 通り道上の位置と向き */
export const pointOnMove = (m: Movement, s: number) => {
  const i = Math.max(0, Math.min(m.pts.length - 2, Math.floor(s / 0.25)));
  const w = Math.max(0, Math.min(1, s / 0.25 - i));
  const a = m.pts[i];
  const b = m.pts[i + 1];
  return { x: a.x + (b.x - a.x) * w, z: a.z + (b.z - a.z) * w, heading: Math.atan2(b.z - a.z, b.x - a.x) };
};

// ---------------------------------------------------------------- 状態
type Res = {
  tA: number; // 停止線を通過する時刻
  vc: number; // 交差点内の速さ
  known: boolean; // 許可の返答が車に届いたか
  knownAt: number;
  lost: boolean; // 返答が失われた
};

export type Vehicle = {
  id: number;
  link: number; // いる道路（交差点内のときは出口の道路）
  s: number; // 道路上の先端の位置 [m]（交差点内のときは通り道上の位置）
  v: number;
  acc: number;
  inX: boolean; // 交差点内にいる
  node: number; // 次の（または今いる）交差点
  turn: Turn; // 次の交差点での曲がり方
  res: Res | null;
  pendingUntil: number; // 要求の返答を待っている（この時刻に届く）
  pendingResult: "grant" | "reject" | "lost" | null;
  waitSince: number; // 停止線で待ち始めた時刻
  dist: number; // 走った距離（タイヤの回転用）
  tripStart: number;
  tripLeft: number; // あと何交差点で目的地か
  tripLen: number; // 今の移動の交差点数
  parked: boolean; // 街の外にいる
  readyAt: number; // この時刻から街へ入りたい
};

export type Sample = {
  t: number;
  flow: number; // 直近60秒の交差点通過数（台/分）
  meanSpeed: number; // 平均速度 [m/s]
  stoppedFrac: number; // 停止している車の割合
  stalled: number; // 60秒以上だれも通過していない（かつ待ち車がいる）交差点の数
  tripTime: number; // 直近の到着車の平均移動時間（1交差点あたり）[s]
  cancels: number; // 直近60秒の予約取り消し（通信の失敗・遅れ）
  active: number; // 街の中にいる台数
  gateWaiting: number; // 街へ入るのを待っている台数
  trips: number; // 直近60秒に目的地へ着いた台数
};

export type Frame = {
  t: number;
  // 車ごとに REC 個：x, z, heading, v, acc, steer, dist, braking(0/1), waiting(0/1),
  // node（次の交差点）, din（進入方向）, turn（0直進 1左 2右）, 予約（0なし 1返答待ち 2許可済み 3交差点内）
  cars: Float32Array;
  stalledNodes: number[];
};

export type CityRun = {
  config: CityConfig;
  samples: Sample[];
  frames: Frame[];
  summary: {
    flow: number; // 後半の平均（台/分）
    meanSpeed: number;
    stoppedFrac: number;
    stalled: number;
    tripTime: number;
    trips: number; // 1分あたりの到着台数（後半の平均）
    gridlock: boolean;
    conflicts: number; // 安全確認：交差点内で他車と重なった回数（0 であるべき）
  };
};

// ---------------------------------------------------------------- IDM
const idmAcc = (v: number, gap: number, dv: number, v0: number) => {
  const sStar = AV.s0 + Math.max(0, v * AV.T + (v * dv) / (2 * Math.sqrt(AV.a * AV.b)));
  const free = 1 - Math.pow(v / Math.max(v0, 0.1), 4);
  const inter = Math.pow(sStar / Math.max(gap, 0.1), 2);
  return AV.a * (free - inter);
};

/** 距離 D を、今の速さ v から速さ vt に合わせて走りきる時間（加速 a・減速 b の台形） */
export const arrivalTime = (D: number, v: number, vt: number) => {
  if (D <= 0) return 0;
  const acc = v < vt ? AV.a : -AV.b;
  const tChange = Math.abs(vt - v) / AV.a * (acc > 0 ? 1 : AV.a / AV.b);
  const dChange = ((v + vt) / 2) * tChange;
  if (dChange >= D) {
    // 目標速度に届く前に着く：D = v t + acc t^2 / 2
    const disc = v * v + 2 * acc * D;
    if (disc <= 0) return D / Math.max(v, 0.5);
    return (-v + Math.sqrt(disc)) / acc;
  }
  return tChange + (D - dChange) / Math.max(vt, 0.5);
};

// ---------------------------------------------------------------- シミュレーション
export const runCity = (cfg: CityConfig): CityRun => {
  const r = rng(cfg.seed);
  const N = cfg.n;
  const nodes = N * N;
  const linkLen = cfg.spacing - 2 * H;
  const cap = Math.floor((linkLen - AV.s0) / (CAR_LEN + AV.s0));
  const exitReserve = cfg.exitReserve ?? 0;
  const cycle = cfg.signalCycle ?? 60;
  const nodeXY = (n: number) => ({ x: (n % N) * cfg.spacing, z: Math.floor(n / N) * cfg.spacing });
  const nextNode = (n: number, d: number) => {
    const i = (n % N + DIRS[d][0] + N) % N;
    const j = (Math.floor(n / N) + DIRS[d][1] + N) % N;
    return j * N + i;
  };
  const linkOf = (fromNode: number, d: number) => fromNode * 4 + d;
  const linkDir = (l: number) => l % 4;
  const linkTo = (l: number) => nextNode(Math.floor(l / 4), l % 4);

  const pickTurn = (): Turn => {
    const u = r();
    return u < 0.6 ? "S" : u < 0.8 ? "L" : "R";
  };

  // 道路ごとの車の並び（先頭から）
  const queues: number[][] = Array.from({ length: nodes * 4 }, () => []);
  const incoming = new Int32Array(nodes * 4); // 交差点内にいて、この道路へ出ていく車の数
  const lastOut: number[] = new Array(nodes * 4).fill(-1); // この道路から最後に交差点へ入った車

  // 予約表：交差点ごと・タイルごとの占有区間
  const table: { t0: number; t1: number; id: number }[][][] = Array.from({ length: nodes }, () =>
    Array.from({ length: GRID * GRID }, () => []),
  );
  const lastCross = new Float64Array(nodes);

  const V: Vehicle[] = [];
  // 初期配置：道路に均等にばらまく
  const perLink = cfg.vehicles / (nodes * 4);
  if (perLink > cap) throw new Error(`台数が多すぎます（道路1本に ${cap} 台まで）`);
  const order = Array.from({ length: nodes * 4 }, (_, i) => i);
  let id = 0;
  for (let k = 0; k < cfg.vehicles; k++) {
    const l = order[k % order.length];
    const slot = Math.floor(k / order.length);
    const spacing = linkLen / (Math.ceil(perLink) + 1);
    const s = linkLen - spacing * (slot + 1) + (r() - 0.5) * 2;
    const veh: Vehicle = {
      id: id++,
      link: l,
      s: Math.max(0, s),
      v: AV.v0 * 0.6,
      acc: 0,
      inX: false,
      node: linkTo(l),
      turn: pickTurn(),
      res: null,
      pendingUntil: -1,
      pendingResult: null,
      waitSince: -1,
      dist: 0,
      tripStart: 0,
      tripLeft: 0,
      tripLen: 0,
      parked: false,
      readyAt: 0,
    };
    V.push(veh);
    queues[l].push(veh.id);
  }
  for (const q of queues) q.sort((a, b) => V[b].s - V[a].s);
  for (const veh of V) {
    veh.tripLen = 3 + Math.floor(r() * 10);
    veh.tripLeft = veh.tripLen;
  }
  let gateWaiting = 0; // 流入待ちの台数（記録用）
  let gateOrder: Vehicle[] | null = null;
  // 流入制限がある場合、上限を超える分は最初から街の外で待たせる
  if (cfg.demand?.maxActive !== undefined) {
    for (const veh of V.slice(cfg.demand.maxActive)) {
      const q = queues[veh.link];
      q.splice(q.indexOf(veh.id), 1);
      veh.parked = true;
      veh.readyAt = r() * cfg.demand.dwell;
      veh.tripStart = veh.readyAt;
    }
  }

  const greenFor = (node: number, din: number, t: number) => {
    // 南北（din=1,3）が前半、東西が後半。各相の最後3秒は黄（新たな進入なし）
    const ph = (t + (node % 2) * 0) % cycle;
    const half = cycle / 2;
    const ns = din === 1 || din === 3;
    const inNS = ph < half - 3;
    const inEW = ph >= half && ph < cycle - 3;
    const end = ns ? half - 3 : cycle - 3;
    return { green: ns ? inNS : inEW, endIn: ns ? end - ph : end - ph };
  };

  // タイルを使う時間帯：停止線を速さ ve で越え、加速しながら抜ける（遅れに備えて後ろを長めにとる）
  const tileSpan = (tl: { sFrom: number; sTo: number }, tA: number, ve: number, vc: number) => {
    const buf = 0.6;
    return [tA + arrivalTime(tl.sFrom, ve, vc) - buf, tA + arrivalTime(tl.sTo, ve, vc) * 1.2 + buf];
  };
  const tilesFree = (node: number, m: Movement, tA: number, ve: number, vc: number, t: number) => {
    for (const tl of m.tiles) {
      const [t0, t1] = tileSpan(tl, tA, ve, vc);
      for (const iv of table[node][tl.tile]) {
        if (iv.t1 < t) continue;
        if (t0 < iv.t1 && iv.t0 < t1) return false;
      }
    }
    return true;
  };
  const reserve = (node: number, m: Movement, tA: number, ve: number, vc: number, vid: number) => {
    for (const tl of m.tiles) {
      const [t0, t1] = tileSpan(tl, tA, ve, vc);
      table[node][tl.tile].push({ t0, t1, id: vid });
    }
  };
  const release = (node: number, vid: number) => {
    for (const list of table[node]) {
      for (let i = list.length - 1; i >= 0; i--) if (list[i].id === vid) list.splice(i, 1);
    }
  };
  const purge = (t: number) => {
    for (const tiles of table) for (const list of tiles) {
      let w = 0;
      for (let i = 0; i < list.length; i++) if (list[i].t1 >= t) list[w++] = list[i];
      list.length = w;
    }
  };

  const exitLink = (veh: Vehicle) => linkOf(veh.node, turnTo(linkDir(veh.link), veh.turn));
  const exitHasRoom = (veh: Vehicle) => {
    const ex = exitLink(veh);
    if (queues[ex].length + incoming[ex] >= cap - exitReserve) return false;
    // 出口の入り口付近で止まっている車がいれば入らない（交差点内で止まらないため）
    const q = queues[ex];
    if (q.length) {
      const tail = V[q[q.length - 1]];
      if (tail.s < CAR_LEN + AV.s0 + 3 && tail.v < 3) return false;
    }
    return true;
  };

  // 交差点の管理者が要求を判断する
  const decide = (veh: Vehicle, t: number, tReq: number, Dreq: number, vReq: number) => {
    const din = linkDir(veh.link);
    const m = moveOf(din, veh.turn);
    // 交差点内の速さ：曲がれる上限（直進は制限速度）
    const vc = m.vMax;
    // 要求を出した時点の状態から、加減速を考えて停止線に着く時刻を見積もる
    // 返答が車に届くのは tReq + latency。それまで車は停止線に向けて減速を続けるので、
    // 返答後に残る距離と速さから到着時刻を見積もる（遅れを見込んだ設計）
    const lat = cfg.control === "aim" ? cfg.latency : 0;
    const vAt = vReq * Math.max(0, 1 - lat * 0.35);
    const dAt = Math.max(0.5, Dreq - ((vReq + vAt) / 2) * lat);
    let tA = tReq + lat + arrivalTime(dAt, vAt, vc);
    // 停止線を越えるときの速さ（止まりかけの車は遅い）
    const ve = Math.max(1, Math.min(vc, Math.sqrt(vAt * vAt + 2 * AV.a * dAt)));
    tA = Math.max(tA, t + 0.3);
    if (!exitHasRoom(veh)) return null;
    // 長く待っている他の方向の車がいるなら譲る（優先権の強制調停）
    if (cfg.starvationLimit !== undefined) {
      for (let d = 0; d < 4; d++) {
        if (d === din) continue;
        const l = linkOf(nextNode(veh.node, (d + 2) % 4), d);
        const q = queues[l];
        if (!q.length) continue;
        const f = V[q[0]];
        if (f.waitSince >= 0 && t - f.waitSince > cfg.starvationLimit && !(veh.waitSince >= 0 && veh.waitSince <= f.waitSince)) return null;
      }
    }
    if (cfg.control === "signal") {
      const g = greenFor(veh.node, din, tA);
      const gNow = greenFor(veh.node, din, t);
      if (!gNow.green || !g.green) return null;
      if (tA - t + m.len / vc > gNow.endIn + 3) return null; // 黄が終わるまでに抜けきれない
    }
    if (!tilesFree(veh.node, m, tA, ve, vc, t)) return null;
    return { tA, vc, ve };
  };

  const samples: Sample[] = [];
  const frames: Frame[] = [];
  let crossLog: number[] = []; // 通過した時刻
  let cancelLog: number[] = [];
  let tripLog: { t: number; per: number }[] = [];
  let conflicts = 0;

  const steps = Math.round(cfg.duration / DT);
  const accs = new Float64Array(V.length);
  const recEvery = cfg.record ? Math.max(1, Math.round(1 / (cfg.record.hz * DT))) : 0;

  for (let step = 0; step <= steps; step++) {
    const t = step * DT;
    if (step % 50 === 0) purge(t);

    // ---- 0) 街の外から入ってくる車（流入制限があれば台数を守る）
    if (step % 10 === 0) gateOrder = null;
    if (cfg.demand) {
      let active = 0;
      for (const veh of V) if (!veh.parked) active++;
      const limit = cfg.demand.maxActive ?? Infinity;
      gateWaiting = 0;
      // 入りたくなった順（先着順）に入れる
      if (step % 10 === 0 || !gateOrder) gateOrder = V.filter((v) => v.parked).sort((a, b) => a.readyAt - b.readyAt);
      for (const veh of gateOrder) {
        if (!veh.parked || t < veh.readyAt) continue;
        if (active >= limit) {
          gateWaiting++;
          continue;
        }
        const l = Math.floor(r() * nodes * 4);
        const q = queues[l];
        const clear = incoming[l] === 0 && (!q.length || V[q[q.length - 1]].s > CAR_LEN + AV.s0 + 6);
        if (!clear) {
          gateWaiting++;
          continue;
        }
        veh.parked = false;
        veh.link = l;
        veh.node = linkTo(l);
        veh.s = 0;
        veh.v = 5;
        veh.inX = false;
        veh.res = null;
        veh.pendingUntil = -1;
        veh.pendingResult = null;
        veh.waitSince = -1;
        veh.turn = pickTurn();
        q.push(veh.id);
        active++;
      }
    }

    // ---- 1) 予約の要求と返答
    for (const q of queues) {
      if (!q.length) continue;
      const veh = V[q[0]];
      const D = linkLen - veh.s;
      // 返答の到着
      if (veh.pendingUntil >= 0 && t >= veh.pendingUntil) {
        veh.pendingUntil = -1;
        if (veh.pendingResult === "grant" && veh.res) {
          veh.res.known = true;
          veh.res.knownAt = t;
        } else if (veh.pendingResult === "lost") {
          // 返答が来ない：時間切れまで待ってから再要求（交差点側の予約は残ったまま）
          if (veh.res) veh.res = null;
          cancelLog.push(t);
        }
        veh.pendingResult = null;
      }
      if (veh.res || veh.pendingUntil >= 0) continue;
      if (D > 70) continue; // 停止線の手前70mから要求する
      if (cfg.control === "signal") {
        const g = decide(veh, t, t, D, veh.v);
        if (g) {
          veh.res = { tA: g.tA, vc: g.vc, known: true, knownAt: t, lost: false };
          reserve(veh.node, moveOf(linkDir(veh.link), veh.turn), g.tA, g.ve, g.vc, veh.id);
        }
        continue;
      }
      // aim：要求は latency/2 後に交差点へ届き、判断される（車の状態は送信時のもの）
      const tArrive = t + cfg.latency / 2;
      const g = decide(veh, tArrive, t, D, veh.v);
      const lost = r() < cfg.loss;
      if (g) {
        reserve(veh.node, moveOf(linkDir(veh.link), veh.turn), g.tA, g.ve, g.vc, veh.id);
        veh.res = lost ? null : { tA: g.tA, vc: g.vc, known: false, knownAt: -1, lost: false };
        veh.pendingResult = lost ? "lost" : "grant";
        // 失われた返答は、時間切れ（遅延＋1秒）まで分からない
        veh.pendingUntil = t + (lost ? cfg.latency + 1.0 : cfg.latency);
      } else {
        veh.pendingResult = lost ? "lost" : "reject";
        veh.pendingUntil = t + (lost ? cfg.latency + 1.0 : cfg.latency) + 0.2;
      }
    }

    // ---- 2) 加速度
    const inXByNode = new Map<number, Vehicle[]>();
    for (const veh of V) if (veh.inX && !veh.parked) (inXByNode.get(veh.node) ?? inXByNode.set(veh.node, []).get(veh.node)!).push(veh);
    for (const veh of V) {
      if (veh.parked) continue;
      let a: number;
      if (!veh.inX) {
        const q = queues[veh.link];
        const idx = q.indexOf(veh.id);
        const D = linkLen - veh.s;
        const v0 = AV.v0;
        if (idx > 0) {
          const lead = V[q[idx - 1]];
          a = idmAcc(veh.v, lead.s - CAR_LEN - veh.s, veh.v - lead.v, v0);
        } else {
          // 先頭の車
          const m = moveOf(linkDir(veh.link), veh.turn);
          const res = veh.res && veh.res.known ? veh.res : null;
          if (!res) {
            // 許可がない：停止線で止まる
            a = idmAcc(veh.v, D - 0.5, veh.v, v0);
            if (D < 0.6) a = Math.min(a, -veh.v / DT);
          } else {
            // 許可あり：予約時刻ちょうどに停止線へ着くよう速さを合わせる
            const tLeft = res.tA - t;
            const vDes = tLeft > 0.05 ? Math.min(AV.v0, D / tLeft) : res.vc;
            a = Math.max(-AV.bMax, Math.min(AV.a, (vDes - veh.v) * 1.2));
            // 交差点に入る速さを守る
            if (veh.v > res.vc) a = Math.min(a, (res.vc * res.vc - veh.v * veh.v) / (2 * Math.max(D, 0.5)));
            // 予約時刻より早く着いてしまう場合だけ、停止線の手前で待つ
            if (t < res.tA - 0.6 && D < 4) a = Math.min(a, idmAcc(veh.v, D - 0.5, veh.v, v0));
            // 前に出た車（交差点内や出口の道路）に近づきすぎない
            const lo = lastOut[veh.link];
            if (lo >= 0) {
              const L = V[lo];
              const ahead = L.inX ? L.s : L.link === exitLink(veh) ? moveOf(linkDir(veh.link), veh.turn).len + L.s : Infinity;
              if (ahead < 60) a = Math.min(a, idmAcc(veh.v, D + ahead - CAR_LEN, veh.v - L.v, v0));
            }
            void m;
          }
        }
      } else {
        // 交差点内：一定の速さで抜ける。出口の道路の最後尾に近づきすぎない
        const m = moveOf(linkDir(veh.link), veh.turn);
        a = (Math.min(m.vMax, Math.max(veh.res?.vc ?? 4, 3)) - veh.v) * 1.0;
        const ex = queues[exitLink(veh)];
        if (ex.length) {
          const tail = V[ex[ex.length - 1]];
          a = Math.min(a, idmAcc(veh.v, m.len - veh.s + tail.s - CAR_LEN, veh.v - tail.v, AV.v0));
        }
        // 同じ出口へ向かう車（同じ道路から先に入った車や、別の方向から合流する車）のうち、出口に近い車に続く
        const myLeft = m.len - veh.s;
        const myExit = exitLink(veh);
        for (const o of inXByNode.get(veh.node) ?? []) {
          if (o === veh) continue;
          const mo = moveOf(linkDir(o.link), o.turn);
          const sameLane = o.link === veh.link && o.turn === veh.turn && o.s > veh.s;
          const oLeft = mo.len - o.s;
          if (sameLane) a = Math.min(a, idmAcc(veh.v, o.s - veh.s - CAR_LEN, veh.v - o.v, AV.v0));
          else if (exitLink(o) === myExit && oLeft < myLeft) a = Math.min(a, idmAcc(veh.v, myLeft - oLeft - CAR_LEN, veh.v - o.v, AV.v0));
        }
      }
      accs[veh.id] = Math.max(-AV.bMax, Math.min(AV.a, a));
    }

    // ---- 3) 位置の更新と、道路・交差点の出入り
    for (const veh of V) {
      if (veh.parked) continue;
      const a = accs[veh.id];
      const v1 = Math.max(0, veh.v + a * DT);
      const ds = Math.max(0, (veh.v + v1) / 2 * DT);
      veh.acc = (v1 - veh.v) / DT;
      veh.v = v1;
      veh.s += ds;
      veh.dist += ds;
      if (!veh.inX) {
        const D = linkLen - veh.s;
        if (D < 0.6 && veh.v < 0.3 && veh.waitSince < 0) veh.waitSince = t;
        // 予約時刻を大きく過ぎた（通信の遅れで間に合わない）→ 取り消して出し直す
        if (veh.res && veh.res.known && t > veh.res.tA + 0.3 && veh.s < linkLen) {
          release(veh.node, veh.id);
          veh.res = null;
          cancelLog.push(t);
        }
        if (veh.s >= linkLen) {
          // 出口の入り口が詰まっていれば、予約があっても入らない（交差点内で止まらない）
          const exq = veh.res ? queues[exitLink(veh)] : [];
          const blocked = exq.length > 0 && V[exq[exq.length - 1]].s < CAR_LEN + AV.s0 + 2 && V[exq[exq.length - 1]].v < 2;
          if (blocked && veh.res) {
            release(veh.node, veh.id);
            veh.res = null;
            cancelLog.push(t);
          }
          if (!veh.res || !veh.res.known || t < veh.res.tA - 0.3) {
            veh.s = linkLen; // 許可なし・早すぎるときは入らない（安全側）
            veh.v = 0;
            continue;
          }
          // 交差点へ
          const q = queues[veh.link];
          q.shift();
          lastOut[veh.link] = veh.id;
          veh.inX = true;
          veh.s = veh.s - linkLen;
          incoming[exitLink(veh)]++;
          veh.waitSince = -1;
          lastCross[veh.node] = t;
          crossLog.push(t);
        }
      } else {
        const m = moveOf(linkDir(veh.link), veh.turn);
        if (veh.s >= m.len) {
          const ex = exitLink(veh);
          incoming[ex]--;
          release(veh.node, veh.id);
          veh.inX = false;
          veh.s = veh.s - m.len;
          veh.link = ex;
          veh.node = linkTo(ex);
          veh.res = null;
          veh.turn = pickTurn();
          veh.tripLeft--;
          if (veh.tripLeft <= 0) {
            tripLog.push({ t, per: (t - veh.tripStart) / Math.max(1, veh.tripLen) });
            veh.tripLen = 3 + Math.floor(r() * 10);
            veh.tripLeft = veh.tripLen;
            veh.tripStart = t;
            if (cfg.demand) {
              // 目的地に着いた：街から出る
              veh.parked = true;
              veh.readyAt = t + r() * cfg.demand.dwell;
              veh.tripStart = veh.readyAt; // 移動時間は「入りたくなった時刻」から（流入待ちも含む）
              veh.v = 0;
              continue;
            }
          }
          queues[ex].push(veh.id);
        }
      }
    }

    // ---- 安全確認：同じ交差点内の2台が近すぎないか（1秒ごと）
    if (step % 10 === 0) {
      const byNode = new Map<number, Vehicle[]>();
      for (const veh of V) if (veh.inX && !veh.parked) (byNode.get(veh.node) ?? byNode.set(veh.node, []).get(veh.node)!).push(veh);
      for (const [, list] of byNode) {
        for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
          const A = list[i];
          const B = list[j];
          const pa = pointOnMove(moveOf(linkDir(A.link), A.turn), A.s);
          const pb = pointOnMove(moveOf(linkDir(B.link), B.turn), B.s);
          if (Math.hypot(pa.x - pb.x, pa.z - pb.z) < 1.6) {
            conflicts++;
            if (cfg.debug)
              console.log("conflict", t.toFixed(1), A.node, `${linkDir(A.link)}${A.turn}`, A.s.toFixed(1), A.v.toFixed(1), A.res?.tA.toFixed(1), "|", `${linkDir(B.link)}${B.turn}`, B.s.toFixed(1), B.v.toFixed(1), B.res?.tA.toFixed(1));
          }
        }
      }
    }

    // ---- 記録
    if (step % 10 === 0) {
      const t0 = t - 60;
      crossLog = crossLog.filter((x) => x > t0);
      cancelLog = cancelLog.filter((x) => x > t0);
      tripLog = tripLog.filter((x) => x.t > t0);
      let vs = 0;
      let stopped = 0;
      let active = 0;
      for (const veh of V) {
        if (veh.parked) continue;
        active++;
        vs += veh.v;
        if (veh.v < 0.5) stopped++;
      }
      let stalled = 0;
      for (let n = 0; n < nodes; n++) {
        let waiting = false;
        for (let d = 0; d < 4; d++) {
          const q = queues[linkOf(nextNode(n, (d + 2) % 4), d)];
          if (q.length && V[q[0]].waitSince >= 0) waiting = true;
        }
        if (waiting && t - lastCross[n] > 60) stalled++;
      }
      samples.push({
        t,
        flow: crossLog.length,
        meanSpeed: vs / Math.max(1, active),
        stoppedFrac: stopped / Math.max(1, active),
        active,
        gateWaiting,
        trips: tripLog.length,
        stalled,
        tripTime: tripLog.length ? tripLog.reduce((s, x) => s + x.per, 0) / tripLog.length : NaN,
        cancels: cancelLog.length,
      });
    }
    if (cfg.record && t >= cfg.record.from && t <= cfg.record.to && step % recEvery === 0) {
      const cars = new Float32Array(V.length * REC);
      for (const veh of V) {
        if (veh.parked) {
          cars.fill(NaN, veh.id * REC, veh.id * REC + REC);
          continue;
        }
        let x: number, z: number, heading: number, steer = 0;
        if (veh.inX) {
          const m = moveOf(linkDir(veh.link), veh.turn);
          const p = pointOnMove(m, veh.s);
          const p2 = pointOnMove(m, veh.s + WHEELBASE);
          const c = nodeXY(veh.node);
          x = c.x + p.x;
          z = c.z + p.z;
          heading = p.heading;
          let dh = p2.heading - p.heading;
          dh = Math.atan2(Math.sin(dh), Math.cos(dh));
          steer = Math.max(-0.6, Math.min(0.6, dh * 1.4));
        } else {
          const d = linkDir(veh.link);
          const from = nodeXY(Math.floor(veh.link / 4));
          const lo = leftOf(d);
          x = from.x + DIRS[d][0] * (H + veh.s) + lo[0] * LANE / 2;
          z = from.z + DIRS[d][1] * (H + veh.s) + lo[1] * LANE / 2;
          heading = Math.atan2(DIRS[d][1], DIRS[d][0]);
        }
        const o = veh.id * REC;
        cars[o] = x;
        cars[o + 1] = z;
        cars[o + 2] = heading;
        cars[o + 3] = veh.v;
        cars[o + 4] = veh.acc;
        cars[o + 5] = steer;
        cars[o + 6] = veh.dist;
        cars[o + 7] = veh.acc < -0.8 || (veh.v < 0.3 && !veh.inX) ? 1 : 0;
        cars[o + 8] = !veh.inX && veh.waitSince >= 0 ? 1 : 0;
        cars[o + 9] = veh.node;
        cars[o + 10] = linkDir(veh.link);
        cars[o + 11] = veh.turn === "S" ? 0 : veh.turn === "L" ? 1 : 2;
        cars[o + 12] = veh.inX ? 3 : veh.res && veh.res.known ? 2 : veh.pendingUntil >= 0 ? 1 : 0;
      }
      const stalledNodes: number[] = [];
      for (let n = 0; n < nodes; n++) if (t - lastCross[n] > 60) stalledNodes.push(n);
      frames.push({ t, cars, stalledNodes });
    }
  }

  const tail = samples.filter((s) => s.t > cfg.duration * 0.6);
  const avg = (f: (s: Sample) => number) => tail.reduce((a, s) => a + (Number.isFinite(f(s)) ? f(s) : 0), 0) / Math.max(1, tail.length);
  const last = samples[samples.length - 1];
  return {
    config: cfg,
    samples,
    frames,
    summary: {
      flow: avg((s) => s.flow),
      meanSpeed: avg((s) => s.meanSpeed),
      stoppedFrac: avg((s) => s.stoppedFrac),
      stalled: last.stalled,
      tripTime: avg((s) => s.tripTime),
      trips: avg((s) => s.trips),
      gridlock: last.flow < 1,
      conflicts,
    },
  };
};
