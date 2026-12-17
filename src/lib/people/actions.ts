// 基本動作。すべて「時刻 t [フレーム] → ポーズ」の関数で、useFrame を使わずフレームから決まる。
// 角度の向き：腕・脚の x がマイナス＝前へ上げる。腕の z は外側へ上げる（左右で符号は自動で反転）。

export type Vec3 = [number, number, number];

export type Pose = {
  lift: number; // 体全体の上下 [頭0.5基準の長さ]
  lean: number; // 体全体の前後の傾き
  torso: Vec3; // 胴（腰を軸に）
  head: Vec3;
  armL: Vec3;
  armR: Vec3;
  legL: Vec3;
  legR: Vec3;
  sit: number; // 0=立つ 1=座る（脚を前へ90度、腰を落とす）
  mouth: number; // 口の開き 0〜1（セリフ用）
};

export const REST: Pose = {
  lift: 0,
  lean: 0,
  torso: [0, 0, 0],
  head: [0, 0, 0],
  armL: [0, 0, 0.06],
  armR: [0, 0, 0.06],
  legL: [0, 0, 0],
  legR: [0, 0, 0],
  sit: 0,
  mouth: 0,
};

export type Action =
  | "idle" // 立つ（呼吸）
  | "walk" // 歩く
  | "run" // 走る
  | "talk" // 話す（身ぶり＋口）
  | "wave" // 手を振る
  | "point" // 指さす
  | "nod" // うなずく
  | "shake" // 首を横に振る
  | "cheer" // バンザイ・喜ぶ
  | "bow" // おじぎ
  | "think" // 考える（あごに手）
  | "crossarms" // 腕を組む
  | "shrug" // 肩をすくめる
  | "give" // 手渡す・差し出す
  | "phone" // スマホを見る
  | "angry" // 怒って足ぶみ
  | "sad" // 落ち込む
  | "surprised" // 驚く
  | "jump" // ジャンプ
  | "sit" // 座る
  | "yawn" // あくび
  | "sigh" // ため息（肩が落ちる）
  | "eat" // 座って食べる（スプーンを口へ）
  | "shakyeat" // 座って、手を震わせながら食べる
  | "drop" // 座ったまま、手からスプーンを落とす
  | "pickup" // 座ったまま、かがんで床の物を拾う
  | "write" // 座って書く（宿題）
  | "carry" // 両手で物を胸の前に持つ（歩くと、持ったまま歩く）
  | "crouch" // 立ったまま、しゃがんで目線を下げる
  | "holdhand" // 片手を横へ差し出す（となりの人と手をつなぐ。歩くと、つないだまま歩く）
  | "sitsad"; // 座ったまま、黙ってうつむく

export const ACTIONS: { id: Action; label: string }[] = [
  { id: "idle", label: "立つ" },
  { id: "walk", label: "歩く" },
  { id: "run", label: "走る" },
  { id: "talk", label: "話す" },
  { id: "wave", label: "手を振る" },
  { id: "point", label: "指さす" },
  { id: "nod", label: "うなずく" },
  { id: "shake", label: "首を振る" },
  { id: "cheer", label: "喜ぶ" },
  { id: "bow", label: "おじぎ" },
  { id: "think", label: "考える" },
  { id: "crossarms", label: "腕を組む" },
  { id: "shrug", label: "肩をすくめる" },
  { id: "give", label: "手渡す" },
  { id: "phone", label: "スマホを見る" },
  { id: "angry", label: "怒る" },
  { id: "sad", label: "落ち込む" },
  { id: "surprised", label: "驚く" },
  { id: "jump", label: "ジャンプ" },
  { id: "sit", label: "座る" },
  { id: "yawn", label: "あくび" },
  { id: "sigh", label: "ため息" },
  { id: "eat", label: "食べる" },
  { id: "shakyeat", label: "震えて食べる" },
  { id: "drop", label: "落とす" },
  { id: "pickup", label: "拾う" },
  { id: "write", label: "書く" },
  { id: "carry", label: "運ぶ" },
  { id: "crouch", label: "しゃがむ" },
  { id: "holdhand", label: "手をつなぐ" },
  { id: "sitsad", label: "座ってうつむく" },
];

const S = Math.sin;
const pose = (p: Partial<Pose>): Pose => ({ ...REST, ...p });
/** 0→1 へなめらかに */
const ease = (x: number) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};

/** 動作 a の、開始から t フレーム目のポーズ */
export const actionPose = (a: Action, t: number): Pose => {
  const breath = S(t * 0.1) * 0.012;
  switch (a) {
    case "idle":
      return pose({
        lift: breath,
        armL: [0, 0, 0.06 + S(t * 0.1) * 0.02],
        armR: [0, 0, 0.06 + S(t * 0.1) * 0.02],
        head: [0, S(t * 0.03) * 0.08, 0],
      });
    case "walk": {
      const w = S(t * 0.35);
      return pose({
        lift: Math.abs(S(t * 0.35)) * 0.03,
        legL: [w * 0.6, 0, 0],
        legR: [-w * 0.6, 0, 0],
        armL: [-w * 0.55, 0, 0.06],
        armR: [w * 0.55, 0, 0.06],
      });
    }
    case "run": {
      const w = S(t * 0.6);
      return pose({
        lift: Math.abs(S(t * 0.6)) * 0.08,
        lean: 0.18,
        legL: [w * 1.0, 0, 0],
        legR: [-w * 1.0, 0, 0],
        armL: [-w * 1.1, 0, 0.12],
        armR: [w * 1.1, 0, 0.12],
      });
    }
    case "talk": {
      const g = S(t * 0.18);
      return pose({
        lift: breath,
        armR: [-0.5 - g * 0.25, 0, 0.25],
        armL: [-0.15 + g * 0.1, 0, 0.1],
        head: [S(t * 0.25) * 0.05, S(t * 0.07) * 0.12, 0],
        mouth: Math.max(0, S(t * 0.6)),
      });
    }
    case "wave":
      return pose({
        lift: breath,
        armR: [0, 0, 2.6 + S(t * 0.45) * 0.3],
        head: [0, 0, S(t * 0.45) * 0.06],
        mouth: 0.4,
      });
    case "point":
      return pose({
        lift: breath,
        armR: [-1.55, -0.2, 0],
        head: [0.05, -0.1, 0],
        torso: [0, -0.15, 0],
      });
    case "nod":
      return pose({
        lift: breath,
        head: [Math.max(0, S(t * 0.4)) * 0.35, 0, 0],
      });
    case "shake":
      return pose({ lift: breath, head: [0, S(t * 0.55) * 0.45, 0] });
    case "cheer": {
      const b = 0.5 - 0.5 * Math.cos(t * 0.4); // 1秒に約2回、なめらかにはねる（速い・カクッとした動きはちらついて見える）
      return pose({
        lift: b * 0.1,
        armL: [-0.3, 0, 2.7 + b * 0.2],
        armR: [-0.3, 0, 2.7 + b * 0.2],
        head: [-0.15, 0, 0],
        mouth: 0.8,
      });
    }
    case "bow": {
      const k = ease((t % 60) / 18) - ease(((t % 60) - 36) / 18);
      return pose({
        torso: [0.9 * k, 0, 0],
        head: [0.2 * k, 0, 0],
        armL: [0.3 * k, 0, 0.04],
        armR: [0.3 * k, 0, 0.04],
      });
    }
    case "think":
      return pose({
        lift: breath,
        armR: [-2.2, 0, -0.55],
        armL: [-0.6, 0, -0.5],
        head: [0.05, 0.1, 0.15 + S(t * 0.08) * 0.05],
      });
    case "crossarms":
      return pose({
        lift: breath,
        armL: [-1.05, 0, -0.75],
        armR: [-0.95, 0, -0.75],
        head: [-0.05, S(t * 0.05) * 0.1, 0],
      });
    case "shrug": {
      const k = ease((t % 45) / 10) - ease(((t % 45) - 30) / 10);
      return pose({
        lift: k * 0.02,
        armL: [-0.7 * k, 0, 0.5 * k + 0.06],
        armR: [-0.7 * k, 0, 0.5 * k + 0.06],
        head: [0, 0, 0.18 * k],
      });
    }
    case "give":
      return pose({
        lift: breath,
        armL: [-1.25, 0, -0.12],
        armR: [-1.25, 0, -0.12],
        torso: [0.12, 0, 0],
        head: [0.1, 0, 0],
      });
    case "phone":
      return pose({
        lift: breath,
        armR: [-1.35, 0, -0.45],
        armL: [-1.2, 0, -0.35],
        head: [0.4, 0, 0],
      });
    case "angry": {
      const s = S(t * 0.5);
      return pose({
        lift: Math.max(0, s) * 0.03,
        legL: [Math.max(0, s) * -0.4, 0, 0],
        legR: [Math.max(0, -s) * -0.4, 0, 0],
        armL: [0.2, 0, 0.35 + Math.abs(s) * 0.15],
        armR: [0.2, 0, 0.35 + Math.abs(s) * 0.15],
        torso: [0.1, 0, 0],
        head: [0.1, 0, S(t * 1.5) * 0.04],
        mouth: 0.5,
      });
    }
    case "sad":
      return pose({
        torso: [0.25, 0, 0],
        head: [0.45, 0, 0],
        armL: [0.15, 0, 0.02],
        armR: [0.15, 0, 0.02],
        lift: S(t * 0.05) * 0.005,
      });
    case "surprised": {
      const k = ease(t / 6);
      const j = Math.max(0, S(Math.min(t, 10) * 0.31)) * 0.12;
      return pose({
        lift: j,
        lean: -0.12 * k,
        armL: [-0.6 * k, 0, 0.9 * k],
        armR: [-0.6 * k, 0, 0.9 * k],
        head: [-0.12 * k, 0, 0],
        mouth: k,
      });
    }
    case "jump": {
      const c = (t % 30) / 30;
      const up = Math.max(0, S(c * Math.PI)) * 0.45;
      return pose({
        lift: up,
        armL: [-0.4, 0, 1.2 * (up > 0.05 ? 1 : 0.2)],
        armR: [-0.4, 0, 1.2 * (up > 0.05 ? 1 : 0.2)],
        legL: [-0.25 * (up > 0.05 ? 1 : 0), 0, 0],
        legR: [0.15 * (up > 0.05 ? 1 : 0), 0, 0],
      });
    }
    case "yawn": {
      // 2秒周期：のびをしながら口を大きく開ける
      const k = ease((t % 60) / 14) - ease(((t % 60) - 34) / 14);
      return pose({
        lift: breath,
        head: [-0.35 * k, 0, 0.05 * k],
        armL: [-0.2, 0, 0.06 + 2.4 * k],
        armR: [-0.4 * k, 0, 0.06 + 0.3 * k],
        torso: [-0.08 * k, 0, 0],
        mouth: k,
      });
    }
    case "sigh": {
      // 肩が落ちて、頭が下がる（ゆっくり）
      const k = ease(t / 20);
      return pose({
        lift: -0.02 * k,
        torso: [0.15 * k, 0, 0],
        head: [0.35 * k, 0, 0],
        armL: [0.05, 0, 0.02],
        armR: [0.05, 0, 0.02],
        mouth: t < 25 ? 0.3 * k : 0,
      });
    }
    case "eat": {
      // 2秒に1回、スプーンを口へ運ぶ
      const k = ease((t % 60) / 15) - ease(((t % 60) - 25) / 15);
      return pose({
        sit: 1,
        armR: [-0.9 - 1.0 * k, 0, -0.35 * k],
        armL: [-0.7, 0, -0.15],
        head: [0.12 - 0.15 * k, 0, 0],
        lift: breath * 0.5,
      });
    }
    case "shakyeat": {
      // ゆっくり運び、手が小きざみに震える
      const k = ease((t % 90) / 30) - ease(((t % 90) - 45) / 30);
      const tremble = S(t * 2.3) * 0.05 + S(t * 3.7) * 0.03;
      return pose({
        sit: 1,
        armR: [-0.85 - 0.8 * k + tremble, 0, -0.3 * k + tremble],
        armL: [-0.65, 0, -0.15],
        head: [0.15 - 0.1 * k, 0, S(t * 1.9) * 0.02],
        torso: [0.08, 0, 0],
      });
    }
    case "drop": {
      // 手がビクッとはねてから止まる（スプーンが落ちる）
      const k = ease(t / 5) - ease((t - 8) / 10);
      return pose({
        sit: 1,
        armR: [-1.1 + 0.5 * k, 0, 0.35 * k],
        armL: [-0.7, 0, -0.15],
        head: [0.25 * ease(t / 12), 0, 0],
      });
    }
    case "pickup": {
      // かがんで、床へ手をのばして、起き上がる（約1.3秒）
      const k = ease(t / 14) - ease((t - 24) / 14);
      return pose({
        sit: 1,
        torso: [0.75 * k, 0, 0],
        head: [0.25 * k, 0, 0],
        armR: [-0.5 + 0.55 * k, 0, 0.15 * k],
        armL: [-0.55, 0, 0.05],
      });
    }
    case "write": {
      // 鉛筆を小さく動かす。頭は手元を見る
      return pose({
        sit: 1,
        armR: [-1.0 + S(t * 0.9) * 0.06, 0, -0.35 + S(t * 0.6) * 0.06],
        armL: [-0.85, 0, -0.2],
        head: [0.35, 0, S(t * 0.05) * 0.04],
        torso: [0.12, 0, 0],
      });
    }
    case "carry":
      // 両手で胸の前に持つ。こぼさないよう少し前かがみで、手元を見る
      return pose({
        lift: breath,
        armL: [-1.15, 0, -0.3],
        armR: [-1.15, 0, -0.3],
        head: [0.25, 0, 0],
        torso: [0.08, 0, 0],
      });
    case "crouch": {
      // 前かがみに腰を落とし、顔は前（相手の目線）へ
      const k = ease(t / 12);
      return pose({
        lift: -0.06 * k,
        torso: [0.55 * k, 0, 0],
        head: [-0.4 * k, 0, 0],
        legL: [-0.5 * k, 0, 0],
        legR: [-0.5 * k, 0, 0],
        armL: [-0.4 * k, 0, 0.1],
        armR: [-0.4 * k, 0, 0.1],
      });
    }
    case "holdhand":
      return pose({
        lift: breath,
        armR: [-0.35, 0, 0.55],
        head: [0, -0.15, 0],
      });
    case "sitsad": {
      // ゆっくり頭が下がり、肩も少し落ちる
      const k = ease(t / 30);
      return pose({
        sit: 1,
        torso: [0.18 * k, 0, 0],
        head: [0.5 * k, 0, 0],
        armL: [-0.5, 0, 0.02],
        armR: [-0.5, 0, 0.02],
        lift: S(t * 0.05) * 0.004,
      });
    }
    case "sit":
      return pose({
        sit: 1,
        armL: [-0.55, 0, 0.04],
        armR: [-0.55, 0, 0.04],
        lift: breath * 0.5,
      });
  }
};

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mix3 = (a: Vec3, b: Vec3, k: number): Vec3 => [
  mix(a[0], b[0], k),
  mix(a[1], b[1], k),
  mix(a[2], b[2], k),
];

/** 2つのポーズを混ぜる（動作の切り替えをなめらかにする） */
export const blendPose = (a: Pose, b: Pose, k: number): Pose => ({
  lift: mix(a.lift, b.lift, k),
  lean: mix(a.lean, b.lean, k),
  torso: mix3(a.torso, b.torso, k),
  head: mix3(a.head, b.head, k),
  armL: mix3(a.armL, b.armL, k),
  armR: mix3(a.armR, b.armR, k),
  legL: mix3(a.legL, b.legL, k),
  legR: mix3(a.legR, b.legR, k),
  sit: mix(a.sit, b.sit, k),
  mouth: mix(a.mouth, b.mouth, k),
});

/**
 * 動作を順につなぐ。steps は [開始フレーム, 動作] の並び。
 * 切り替えの前後 blend フレームでなめらかに混ぜる。
 */
export const timeline = (
  steps: [number, Action][],
  frame: number,
  blend = 8,
): Pose => {
  let i = 0;
  while (i + 1 < steps.length && steps[i + 1][0] <= frame) i++;
  const [start, act] = steps[i];
  const cur = actionPose(act, frame - start);
  if (i === 0) return cur;
  const k = ease((frame - start) / blend);
  if (k >= 1) return cur;
  const [pStart, pAct] = steps[i - 1];
  return blendPose(actionPose(pAct, frame - pStart), cur, k);
};

export { ease };

/** 歩きながら別の動作の腕をする（手をつないで歩く・持って歩く）。脚と上下動は歩き、腕と頭はその動作 */
export const ARMS_WHILE_WALKING: Action[] = ["carry", "holdhand"];
export const walkWith = (a: Action, t: number): Pose => {
  const w = actionPose("walk", t);
  const x = actionPose(a, t);
  return { ...w, armL: x.armL, armR: x.armR, head: x.head, torso: x.torso };
};
