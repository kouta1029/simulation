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
  // ---- ブロック人形だけで使う寸法（docs/block/blocker-spec.md） ----
  headH?: number; // 頭の高さ（head は幅）
  headD?: number; // 頭の奥行き
  headScale?: number; // 年齢による頭の倍率（顔の部品・感情マークの大きさ）
  legD?: number; // 脚の奥行き
  neckGap?: number; // 胴の上面から頭の底までのすき間（首が見える）
  hipGap?: number; // 股関節から胴の底までのすき間
  shoulderGap?: number; // 胴の側面と腕のすき間
  legGap?: number; // 左右の脚のすき間
  kid?: boolean; // 子供（目を少し下・大きめに）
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
 * ブロック人形の寸法（BLOCKER 規格。単位はメートル。docs/block/blocker-spec.md）。
 * 頭は幅0.50×高さ0.46×奥行0.46を基準に、年齢で 0.90〜1.02 倍だけ変え、頭身の差は胴・脚・肩幅で作る。
 * 男の子・女の子＝児童（2.5頭身）、男性・女性＝成人（3.5頭身）、おじいさん・おばあさん＝シニア（3.3頭身・前傾）。
 * 女性の体型は「スリム」の補正（胴の幅・奥行0.88、腕0.85、脚0.90、頭の幅0.98）。
 */
type Age = {
  headScale: number;
  torso: [number, number, number];
  arm: [number, number];
  leg: [number, number, number];
  neckGap: number;
  hipGap: number;
  shoulderGap: number;
  legGap: number;
  stoop: number;
};
const AGES: Record<"child" | "adult" | "senior", Age> = {
  child: {
    headScale: 0.95,
    torso: [0.34, 0.34, 0.24],
    arm: [0.125, 0.32],
    leg: [0.16, 0.285, 0.18],
    neckGap: 0.023,
    hipGap: 0.015,
    shoulderGap: 0.014,
    legGap: 0.018,
    stoop: 0,
  },
  adult: {
    headScale: 1.02,
    torso: [0.44, 0.54, 0.28],
    arm: [0.155, 0.52],
    leg: [0.205, 0.585, 0.22],
    neckGap: 0.036,
    hipGap: 0.02,
    shoulderGap: 0.018,
    legGap: 0.022,
    stoop: 0,
  },
  senior: {
    headScale: 1.0,
    torso: [0.41, 0.49, 0.27],
    arm: [0.145, 0.47],
    leg: [0.19, 0.515, 0.205],
    neckGap: 0.025,
    hipGap: 0.02,
    shoulderGap: 0.016,
    legGap: 0.02,
    stoop: 0.08,
  },
};
const SLIM = { torsoW: 0.88, torsoD: 0.88, arm: 0.85, leg: 0.9, headW: 0.98 };
const block = (
  label: string,
  age: keyof typeof AGES,
  female: boolean,
): Body => {
  const a = AGES[age];
  const m = female ? SLIM : { torsoW: 1, torsoD: 1, arm: 1, leg: 1, headW: 1 };
  return {
    label,
    head: 0.5 * a.headScale * m.headW,
    headH: 0.46 * a.headScale,
    headD: 0.46 * a.headScale,
    headScale: a.headScale,
    torsoW: a.torso[0] * m.torsoW,
    torsoH: a.torso[1],
    torsoD: a.torso[2] * m.torsoD,
    armW: a.arm[0] * m.arm,
    armLen: a.arm[1],
    legW: a.leg[0] * m.leg,
    legLen: a.leg[1],
    legD: a.leg[2] * m.leg,
    neckGap: a.neckGap,
    hipGap: a.hipGap,
    shoulderGap: a.shoulderGap,
    legGap: a.legGap,
    stoop: a.stoop,
    female,
    kid: age === "child",
    sink: 0,
  };
};

export const BLOCK_BODIES: Record<BodyType, Body> = {
  boy: block("男の子", "child", false),
  girl: block("女の子", "child", true),
  man: block("男性", "adult", false),
  woman: block("女性", "adult", true),
  grandpa: block("おじいさん", "senior", false),
  grandma: block("おばあさん", "senior", true),
};

/** 見た目のスタイルに合った寸法（block＝ブロック人形、それ以外＝まるっこい人形） */
export const bodyOf = (look: { body: BodyType; style?: "round" | "block" }) =>
  look.style === "block" ? BLOCK_BODIES[look.body] : BODIES[look.body];

/** 頭の高さ（まるっこい人形は球なので直径） */
export const headHOf = (b: Body) => b.headH ?? b.head;

/** 立ったときの全体の高さ */
export const heightOf = (b: Body) =>
  b.legLen +
  (b.hipGap ?? 0) +
  b.torsoH +
  (b.neckGap ?? -(b.sink ?? HEAD_SINK)) +
  headHOf(b);
