import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

// 日本語フォントはリポジトリ内のファイルから読み込む（ネットワークなしで書き出せる）
// Noto Sans JP（SIL Open Font License 1.1、public/fonts/OFL.txt）
export const fontFamily = "Noto Sans JP";

loadFont({
  family: fontFamily,
  url: staticFile("fonts/NotoSansJP-VF.ttf"),
  weight: "100 900",
  format: "truetype",
});
