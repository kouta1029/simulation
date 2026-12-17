import manifestJson from "../../../../public/voice/ep01-shared-letter/manifest.json";
import { EpisodeConfig, VoiceManifest } from "../../types";
import { EP01_SCENES_3D } from "./scenes3d";

const manifest = manifestJson as VoiceManifest;

export const EP01_CONFIG: EpisodeConfig = {
  id: "ep01-shared-letter",
  title: "名前に1文字でも同じ文字があると、絶対に付き合えない町",
  ruleHook: "ルール：名前に『1文字でも同じ文字』があると\n絶対に付き合えない",
  manifest,
  scenes3d: EP01_SCENES_3D,
  // Roblox Studio録画後に以下を有効化すると自動で映像が差し替わります:
  // footageFiles: {
  //   short: "footage/ep01-shared-letter/short.mp4",
  //   wide: "footage/ep01-shared-letter/wide.mp4",
  // },
  cuts: {
    cut01: {
      bgmMood: "melancholy",
      showHookBanner: true,
      stageHint: "夜明け前の住宅街｜ランタンを掲げる案内人ノア、奥に『さくら』と『りく』",
      sfx: [{ name: "lantern_bell", atSec: 0.1, volume: 0.55 }],
    },
    cut02: {
      bgmMood: "melancholy",
      locationLabel: "町のルール実演｜共通文字：『く』",
      stageHint: "『さくら』と『りく』が2m以内に近づいた瞬間、赤い警報ラインが発動",
      sfx: [{ name: "alarm_buzz", atSec: 4.5, volume: 0.45 }],
    },
    cut03: {
      bgmMood: "melancholy",
      locationLabel: "町役場 地下｜改名ルーム",
      stageHint: "薄暗い地下に光る『改名機』と深夜0時の時計イメージ（後半の伏線）",
    },
    cut04: {
      bgmMood: "melancholy",
      locationLabel: "学校の廊下｜朝",
      stageHint: "主人公『はる』が幼馴染『はるか』を見つめる（『は』『る』の2文字が赤く点滅）",
    },
    cut05: {
      bgmMood: "melancholy",
      locationLabel: "接近禁止ライン｜2.0m",
      stageHint: "真上俯瞰：廊下ですれ違う2人の間に見えない2mの境界線",
    },
    cut06: {
      bgmMood: "melancholy",
      locationLabel: "放課後｜夕焼けの公園ベンチ",
      stageHint: "ベンチの端と端（2.1m）に座り、はるが折り紙メモをスッと滑らせる",
      sfx: [{ name: "paper_slide", atSec: 7.2, volume: 0.55 }],
    },
    cut07: {
      bgmMood: "melancholy",
      locationLabel: "3年間の秘密",
      stageHint: "夕焼けのベンチの上を何枚ものカラフルな折り紙メモが滑っていく",
      noteCounter: { from: 1, to: 100, unit: "通" },
      sfx: [
        { name: "paper_slide", atSec: 2.0, volume: 0.42 },
        { name: "paper_slide", atSec: 6.2, volume: 0.42 },
      ],
    },
    cut08: {
      bgmMood: "tension",
      locationLabel: "16歳の春｜相性判定式",
      stageHint: "広場の判定ゲートで『はるか』と『れん』（共通文字0）が公式マッチ",
      sfx: [{ name: "chime_gold", atSec: 4.2, volume: 0.4 }],
    },
    cut09: {
      bgmMood: "tension",
      locationLabel: "その夜｜公園",
      stageHint: "100通のメモ箱を抱えて立ち上がり、夜の町役場へ駆け出すはる",
    },
    cut10: {
      bgmMood: "tension",
      locationLabel: "町役場 地下｜23:30",
      stageHint: "改名機に新しい名前『そら』を入力し、震える手で赤いスイッチを押す",
      sfx: [{ name: "button_press", atSec: 5.5, volume: 0.65 }],
    },
    cut11: {
      bgmMood: "silence",
      locationLabel: "00:00",
      stageHint: "深夜0時の鐘とともに、画面全体を包む白い閃光（記憶消去）",
      whiteFlashAtSec: 1.8,
      sfx: [{ name: "flash_whoosh", atSec: 1.5, volume: 0.72 }],
    },
    cut12: {
      bgmMood: "melancholy",
      locationLabel: "翌朝｜学校の廊下",
      stageHint: "『そら』に変わった主人公。すれ違った少女の頭上には『みお』の文字——2人は赤の他人",
    },
    cut13: {
      bgmMood: "melancholy",
      locationLabel: "放課後｜夕焼けの公園ベンチ",
      stageHint: "手元のメモに導かれて来たベンチに、同じ100通の箱を抱えて涙をこらえる『みお』",
    },
    cut14: {
      bgmMood: "warm",
      locationLabel: "101通目のメモ｜共通文字：0",
      stageHint: "2m以内へ踏み込んでも警報は鳴らず、『そら』と『みお』のバッジが金色に輝く",
      letterCard: {
        title: "101通目の折り紙メモ",
        body: "ごめんね、はる。\n私も名前を捨てて『みお』になるね。\nあなたが私を忘れても、\nもう一度、君と恋をするために。",
        atSec: 0.8,
        durationSec: 6.4,
      },
      sfx: [{ name: "chime_gold", atSec: 9.2, volume: 0.68 }],
    },
    cut15a: {
      bgmMood: "warm",
      stageHint: "夕焼けのベンチで初めて隣り合って座る『そら』と『みお』",
    },
    cut15b: {
      bgmMood: "warm",
      stageHint: "笑い合う2人からカメラがゆっくり引いていく（観覧車の遠景）",
    },
    cut16: {
      bgmMood: "melancholy",
      locationLabel: "町の記録係｜ノア",
      stageHint: "街灯の下でランタンを下ろすノア。視聴者へ名前かぶり＆次回ルール募集を投げかける",
      sfx: [{ name: "lantern_bell", atSec: 0.3, volume: 0.5 }],
    },
  },
};

export const EP01_DURATION_FRAMES = manifest.totalFrames;
