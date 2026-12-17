// 登場人物の基本体型（6種）。まるっこい人形：大きな球の頭＋カプセルの胴、短い腕と脚。
// 長さの単位はメートルではない（大人の背の高さが約1.35）。頭身は約2〜2.3。

export type BodyType = "boy" | "girl" | "man" | "woman" | "grandpa" | "grandma";

export type Body = {
  label: string;
  head: number; // 頭（球）の直径
  torsoW: number; // 胴の幅
  torsoH: number; // 胴の高さ
  torsoD: number; // 胴の奥行き
  armW: number; // 腕の太さ
  armLen: number; // 腕の長さ（手を含まない）
  legW: number; // 脚の太さ
  legLen: number; // 脚の長さ（腰の高さ）
  stoop: number; // 前かがみ（老人）[rad]
  female: boolean;
  sink?: number; // 頭が胴にめり込む量（省略時 HEAD_SINK）
};

export const BODIES: Record<BodyType, Body> = {
  boy: {
    label: "男の子",
    head: 0.58,
    torsoW: 0.36,
    torsoH: 0.3,
    torsoD: 0.3,
    armW: 0.11,
    armLen: 0.27,
    legW: 0.13,
    legLen: 0.18,
    stoop: 0,
    female: false,
  },
  girl: {
    label: "女の子",
    head: 0.58,
    torsoW: 0.34,
    torsoH: 0.3,
    torsoD: 0.28,
    armW: 0.1,
    armLen: 0.27,
    legW: 0.12,
    legLen: 0.18,
    stoop: 0,
    female: true,
  },
  man: {
    label: "男性",
    head: 0.64,
    torsoW: 0.5,
    torsoH: 0.48,
    torsoD: 0.38,
    armW: 0.14,
    armLen: 0.4,
    legW: 0.17,
    legLen: 0.28,
    stoop: 0,
    female: false,
  },
  woman: {
    label: "女性",
    head: 0.62,
    torsoW: 0.44,
    torsoH: 0.46,
    torsoD: 0.34,
    armW: 0.12,
    armLen: 0.38,
    legW: 0.15,
    legLen: 0.28,
    stoop: 0,
    female: true,
  },
  grandpa: {
    label: "おじいさん",
    head: 0.62,
    torsoW: 0.5,
    torsoH: 0.44,
    torsoD: 0.38,
    armW: 0.13,
    armLen: 0.37,
    legW: 0.16,
    legLen: 0.24,
    stoop: 0.15,
    female: false,
  },
  grandma: {
    label: "おばあさん",
    head: 0.6,
    torsoW: 0.46,
    torsoH: 0.42,
    torsoD: 0.36,
    armW: 0.12,
    armLen: 0.35,
    legW: 0.15,
    legLen: 0.22,
    stoop: 0.18,
    female: true,
  },
};

export const BODY_TYPES = Object.keys(BODIES) as BodyType[];

/** 頭が胴にめり込む量（首がないので少し沈める） */
export const HEAD_SINK = 0.05;
/** 座ったときの腰の高さ（いす・ソファの座面）。子供は足がぶらぶらする */
export const SEAT_H = 0.46;

/**
 * ブロック人形（独自デザイン）の寸法。立方体の頭は大きめで、脚はやや長め（頭身 約3）。
 * 頭・胴・腕・脚がほぼ同じ大きさになるゲームのアバターの比率にはしない。
 */
export const BLOCK_BODIES: Record<BodyType, Body> = {
  boy: {
    label: "男の子",
    head: 0.48,
    torsoW: 0.36,
    torsoH: 0.34,
    torsoD: 0.24,
    armW: 0.12,
    armLen: 0.34,
    legW: 0.14,
    legLen: 0.36,
    stoop: 0,
    female: false,
    sink: 0,
  },
  girl: {
    label: "女の子",
    head: 0.48,
    torsoW: 0.34,
    torsoH: 0.34,
    torsoD: 0.22,
    armW: 0.11,
    armLen: 0.34,
    legW: 0.13,
    legLen: 0.36,
    stoop: 0,
    female: true,
    sink: 0,
  },
  man: {
    label: "男性",
    head: 0.52,
    torsoW: 0.5,
    torsoH: 0.52,
    torsoD: 0.3,
    armW: 0.15,
    armLen: 0.52,
    legW: 0.19,
    legLen: 0.62,
    stoop: 0,
    female: false,
    sink: 0,
  },
  woman: {
    label: "女性",
    head: 0.5,
    torsoW: 0.44,
    torsoH: 0.48,
    torsoD: 0.27,
    armW: 0.13,
    armLen: 0.48,
    legW: 0.17,
    legLen: 0.6,
    stoop: 0,
    female: true,
    sink: 0,
  },
  grandpa: {
    label: "おじいさん",
    head: 0.5,
    torsoW: 0.48,
    torsoH: 0.48,
    torsoD: 0.3,
    armW: 0.15,
    armLen: 0.48,
    legW: 0.19,
    legLen: 0.54,
    stoop: 0.16,
    female: false,
    sink: 0,
  },
  grandma: {
    label: "おばあさん",
    head: 0.48,
    torsoW: 0.44,
    torsoH: 0.45,
    torsoD: 0.28,
    armW: 0.14,
    armLen: 0.45,
    legW: 0.17,
    legLen: 0.5,
    stoop: 0.18,
    female: true,
    sink: 0,
  },
};

/** 見た目のスタイルに合った寸法（block＝ブロック人形、それ以外＝まるっこい人形） */
export const bodyOf = (look: { body: BodyType; style?: "round" | "block" }) =>
  look.style === "block" ? BLOCK_BODIES[look.body] : BODIES[look.body];

/** 立ったときの全体の高さ */
export const heightOf = (b: Body) =>
  b.legLen + b.torsoH - (b.sink ?? HEAD_SINK) + b.head;
