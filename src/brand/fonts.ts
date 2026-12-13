import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";
import { fontFamily as jpFamily } from "../fonts";

// SIMULOG のフォント規定
// - 日本語テロップ：Noto Sans JP（Bold / Medium）
// - 経過時間・数値カウンター：Roboto Mono（等幅）
// どちらもリポジトリ内のファイルから読み込む（SIL Open Font License 1.1）

export const FONT_JP = jpFamily;
export const FONT_MONO = "Roboto Mono";

loadFont({
  family: FONT_MONO,
  url: staticFile("fonts/RobotoMono-VF-latin.woff2"),
  weight: "100 700",
  format: "woff2",
});
