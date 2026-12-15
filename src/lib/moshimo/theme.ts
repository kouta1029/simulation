import { loadFont } from "@remotion/google-fonts/NotoSansJP";
import { loadFont as loadHand } from "@remotion/google-fonts/KleeOne";

export const { fontFamily } = loadFont("normal", { weights: ["700", "900"] });
/** 手書き風（感動ストーリーのメッセージカード） */
export const { fontFamily: handFont } = loadHand("normal", {
  weights: ["600"],
});

export const W = 1080;
export const H = 1920;
export const FPS = 30;

// ショートのUIに隠れない領域（上288px・下672px・左65px・右192pxを避ける）
export const SAFE = { top: 288, bottom: H - 672, left: 65, right: W - 192 };

export const C = {
  text: "#FFFFFF",
  key: "#FFC93C", // タイトルのキーワード
  sub: "#E6ECF5",
  ink: "#1C2230",
  a: "#2F9BFF", // 選択肢A
  b: "#FF4F5E", // 選択肢B
  stamp: "#E8323C",
  shadow: "0 4px 14px rgba(0,0,0,0.55)",
  outline:
    "-3px -3px 0 #1C2230, 3px -3px 0 #1C2230, -3px 3px 0 #1C2230, 3px 3px 0 #1C2230, 0 3px 0 #1C2230, 0 -3px 0 #1C2230, 3px 0 0 #1C2230, -3px 0 0 #1C2230",
};

/** 感動ストーリー用の色 */
export const K = {
  cream: "#FFF6E6",
  paper: "#FFFDF7",
  ink: "#4A3B32",
  key: "#FFD59A", // タイトルのキーワード（やわらかい橙）
  shadow: "0 4px 16px rgba(40,25,10,0.55)",
};
