// 見た目の組み合わせ：体型＋髪型＋服装＋色＋小物。毎回の登場人物はこれを変えて作る。
import { BodyType } from "./bodies";

export type HairStyle =
  | "short" // 短髪
  | "sidepart" // 七三分け
  | "spiky" // ツンツン
  | "buzz" // 坊主
  | "bald" // 横だけ残った薄毛
  | "bob" // ボブ
  | "long" // ロング
  | "ponytail" // ポニーテール
  | "twintails" // ツインテール
  | "bun"; // おだんご

export type TopStyle =
  | "tshirt" // 半袖
  | "longsleeve" // 長袖
  | "suit" // スーツ（シャツ＋ネクタイ）
  | "hoodie" // パーカー
  | "cardigan" // カーディガン
  | "dress" // ワンピース（下は自動でスカート）
  | "apron"; // エプロン

export type BottomStyle = "pants" | "shorts" | "skirt";

export type Look = {
  body: BodyType;
  skin: string;
  hair: HairStyle;
  hairColor: string;
  top: TopStyle;
  topColor: string;
  accentColor: string; // ネクタイ・エプロン・パーカーのひもなど
  bottom: BottomStyle;
  bottomColor: string;
  shoeColor: string;
  glasses?: boolean;
  mustache?: boolean;
  cap?: string; // 帽子の色（なしなら undefined）
  scarf?: string; // マフラーの色（なしなら undefined）
  mole?: boolean; // 左目の下のほくろ（手がかり用）
  cowlick?: boolean; // 頭のてっぺんのはね毛（アホ毛。手がかり用）
  style?: "round" | "block"; // 描き方：round＝まるっこい人形（省略時）、block＝ブロック人形
  eyeColor?: string; // 瞳の色（ブロック人形のアニメ風の目）
};

export const SKINS = ["#FFDDBF", "#F6C9A0", "#E8B285", "#C98E5F", "#8D5A3B"];
export const HAIR_COLORS = {
  black: "#22201F",
  brown: "#5A3A24",
  light: "#9B6A3C",
  gray: "#B9B9B9",
  white: "#E8E8E8",
};

/** 6体型の基本の見た目 */
/** 瞳の色（ブロック人形のアニメ風の目）：こげ茶・赤茶・青・緑・灰・はちみつ色 */
export const EYE_COLORS = [
  "#3A2A1E",
  "#8A4A2A",
  "#3E6FB0",
  "#4F7A5A",
  "#5B6470",
  "#B07A2A",
];

export const BASE_LOOKS: Record<BodyType, Look> = {
  boy: {
    eyeColor: "#5A3A24",
    body: "boy",
    skin: SKINS[0],
    hair: "short",
    hairColor: HAIR_COLORS.black,
    top: "tshirt",
    topColor: "#3E8ED0",
    accentColor: "#FFFFFF",
    bottom: "shorts",
    bottomColor: "#2F3B52",
    shoeColor: "#E9E9E9",
  },
  girl: {
    eyeColor: "#C0623A",
    body: "girl",
    skin: SKINS[0],
    hair: "twintails",
    hairColor: HAIR_COLORS.brown,
    top: "dress",
    topColor: "#F08BA8",
    accentColor: "#FFFFFF",
    bottom: "skirt",
    bottomColor: "#F08BA8",
    shoeColor: "#C0392B",
  },
  man: {
    eyeColor: "#3A2A1E",
    body: "man",
    skin: SKINS[1],
    hair: "sidepart",
    hairColor: HAIR_COLORS.black,
    top: "suit",
    topColor: "#2E3A55",
    accentColor: "#C0392B",
    bottom: "pants",
    bottomColor: "#2E3A55",
    shoeColor: "#2A1E17",
  },
  woman: {
    eyeColor: "#4F7A5A",
    body: "woman",
    skin: SKINS[0],
    hair: "long",
    hairColor: HAIR_COLORS.brown,
    top: "longsleeve",
    topColor: "#F2E6D0",
    accentColor: "#B5651D",
    bottom: "skirt",
    bottomColor: "#6B7A8F",
    shoeColor: "#5A3A24",
  },
  grandpa: {
    eyeColor: "#5B6470",
    body: "grandpa",
    skin: SKINS[2],
    hair: "bald",
    hairColor: HAIR_COLORS.gray,
    top: "cardigan",
    topColor: "#8C7B5A",
    accentColor: "#E9E2D0",
    bottom: "pants",
    bottomColor: "#5B5B5B",
    shoeColor: "#3A2A1E",
    glasses: true,
    mustache: true,
  },
  grandma: {
    eyeColor: "#6B4A2E",
    body: "grandma",
    skin: SKINS[1],
    hair: "bun",
    hairColor: HAIR_COLORS.white,
    top: "cardigan",
    topColor: "#9C6B8E",
    accentColor: "#F3E9F0",
    bottom: "skirt",
    bottomColor: "#4F5D75",
    shoeColor: "#3A2A1E",
    glasses: true,
  },
};

/** 基本の見た目の一部だけ変える */
export const makeLook = (
  body: BodyType,
  change: Partial<Omit<Look, "body">> = {},
): Look => ({
  ...BASE_LOOKS[body],
  ...change,
});

// ---- 自動で作り分ける（モブ・群衆用） ----

const TOP_COLORS = [
  "#3E8ED0",
  "#E05A47",
  "#F2B134",
  "#4FA36B",
  "#8E6CC6",
  "#F2E6D0",
  "#2E3A55",
  "#E9E9E9",
  "#D96C9A",
  "#5C6F82",
];
const BOTTOM_COLORS = [
  "#2F3B52",
  "#4A4A4A",
  "#6B7A8F",
  "#3B5B7A",
  "#8C7B5A",
  "#1F2430",
];

const HAIRS: Record<BodyType, HairStyle[]> = {
  boy: ["short", "spiky", "buzz", "sidepart"],
  girl: ["twintails", "ponytail", "bob", "long"],
  man: ["short", "sidepart", "spiky", "buzz"],
  woman: ["long", "bob", "ponytail", "bun"],
  grandpa: ["bald", "buzz", "sidepart"],
  grandma: ["bun", "bob"],
};
const TOPS: Record<BodyType, TopStyle[]> = {
  boy: ["tshirt", "hoodie", "longsleeve"],
  girl: ["dress", "tshirt", "hoodie", "longsleeve"],
  man: ["suit", "tshirt", "hoodie", "longsleeve", "apron"],
  woman: ["longsleeve", "dress", "suit", "cardigan", "apron", "tshirt"],
  grandpa: ["cardigan", "longsleeve", "suit"],
  grandma: ["cardigan", "longsleeve", "apron"],
};

const pick = <T>(arr: readonly T[], n: number) => arr[Math.abs(n) % arr.length];

/** seed から決まった見た目を作る（同じ seed なら毎回同じ人） */
export const randomLook = (body: BodyType, seed: number): Look => {
  const h = (k: number) =>
    Math.floor(Math.abs(Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453));
  const old = body === "grandpa" || body === "grandma";
  const female = body === "girl" || body === "woman" || body === "grandma";
  const top = pick(TOPS[body], h(1));
  const bottom =
    top === "dress"
      ? "skirt"
      : female
        ? pick(["skirt", "pants"] as const, h(2))
        : body === "boy"
          ? pick(["shorts", "pants"] as const, h(2))
          : "pants";
  const hairColors = old
    ? [HAIR_COLORS.gray, HAIR_COLORS.white]
    : [
        HAIR_COLORS.black,
        HAIR_COLORS.black,
        HAIR_COLORS.brown,
        HAIR_COLORS.light,
      ];
  return {
    body,
    skin: pick(SKINS.slice(0, 4), h(3)),
    hair: pick(HAIRS[body], h(4)),
    hairColor: pick(hairColors, h(5)),
    top,
    topColor: pick(TOP_COLORS, h(6)),
    accentColor: pick(["#C0392B", "#FFFFFF", "#F2B134", "#2E3A55"], h(7)),
    bottom,
    bottomColor:
      top === "dress" ? pick(TOP_COLORS, h(6)) : pick(BOTTOM_COLORS, h(8)),
    shoeColor: pick(["#2A1E17", "#E9E9E9", "#3A3A3A", "#5A3A24"], h(9)),
    glasses: h(10) % (old ? 2 : 5) === 0,
    mustache:
      body === "grandpa"
        ? h(11) % 2 === 0
        : body === "man"
          ? h(11) % 7 === 0
          : false,
    cap: !old && h(12) % 6 === 0 ? pick(TOP_COLORS, h(13)) : undefined,
    eyeColor: pick(EYE_COLORS, h(14)),
  };
};
