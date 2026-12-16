import { EP01_CONFIG } from "../episodes/ep01-shared-letter/config";
import { FPS } from "../theme";
import { CompilationConfig } from "../types";

/**
 * 第1回テーマ別長尺総集編（16:9）の編成テンプレート。
 * 第2話〜第7話が完成したら entries 配列へ追加するだけで約20分の特番が自動構成される。
 */
export const VOL01_NAME_ROMANCE: CompilationConfig = {
  id: "vol01-name-romance",
  title: "【特番】名前が運命を決める町の切ない恋物語まとめ",
  subtitle: "記憶を捨ててまで守りたかった恋——町の記録係・ノアが綴る『名前ルール』傑作選",
  introDurationFrames: 7 * FPS,
  entries: [
    {
      episode: EP01_CONFIG,
      chapterTitle: "第1話：名前に1文字でも同じ文字があると、絶対に付き合えない町",
      trimOutroCut: true,
      interludeText: "100通の折り紙メモが紡いだ再会。次の町では、さらに不思議な名前のルールが待っています。",
      interludeDurationFrames: 5 * FPS,
    },
  ],
  epilogueTitle: "限定エピローグ：102通目のメモ（そらとみおのその後）",
  epilogueBody: "総集編だけの2分間完全新作エピソード配置スロット。\n第2〜5話の完成後に『そらとみおの1年後』を収録して差し替えます。",
  epilogueDurationFrames: 8 * FPS,
};
