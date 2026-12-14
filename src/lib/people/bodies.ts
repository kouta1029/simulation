// 登場人物の基本体型（6種）。ブロックを組み合わせた人形で、長さの単位はメートルではなく「頭の大きさ＝0.5」。
// 頭身は約2.5〜3（大きな四角い頭＋短い体）。

export type BodyType = "boy" | "girl" | "man" | "woman" | "grandpa" | "grandma";

export type Body = {
  label: string;
  head: number; // 頭（立方体）の一辺
  torsoW: number; // 胴の幅
  torsoH: number; // 胴の高さ
  torsoD: number; // 胴の奥行き
  armW: number; // 腕の太さ
  armLen: number; // 腕の長さ
  legW: number; // 脚の太さ
  legLen: number; // 脚の長さ
  stoop: number; // 前かがみ（老人）[rad]
  female: boolean;
};

export const BODIES: Record<BodyType, Body> = {
  boy: { label: "男の子", head: 0.46, torsoW: 0.36, torsoH: 0.34, torsoD: 0.22, armW: 0.13, armLen: 0.34, legW: 0.15, legLen: 0.3, stoop: 0, female: false },
  girl: { label: "女の子", head: 0.46, torsoW: 0.34, torsoH: 0.34, torsoD: 0.21, armW: 0.12, armLen: 0.34, legW: 0.14, legLen: 0.3, stoop: 0, female: true },
  man: { label: "男性", head: 0.5, torsoW: 0.52, torsoH: 0.54, torsoD: 0.28, armW: 0.17, armLen: 0.54, legW: 0.22, legLen: 0.5, stoop: 0, female: false },
  woman: { label: "女性", head: 0.5, torsoW: 0.44, torsoH: 0.5, torsoD: 0.25, armW: 0.15, armLen: 0.5, legW: 0.19, legLen: 0.5, stoop: 0, female: true },
  grandpa: { label: "おじいさん", head: 0.5, torsoW: 0.5, torsoH: 0.5, torsoD: 0.29, armW: 0.16, armLen: 0.5, legW: 0.21, legLen: 0.42, stoop: 0.18, female: false },
  grandma: { label: "おばあさん", head: 0.5, torsoW: 0.44, torsoH: 0.46, torsoD: 0.27, armW: 0.15, armLen: 0.46, legW: 0.19, legLen: 0.4, stoop: 0.2, female: true },
};

export const BODY_TYPES = Object.keys(BODIES) as BodyType[];

/** 立ったときの全体の高さ */
export const heightOf = (b: Body) => b.legLen + b.torsoH + b.head;
