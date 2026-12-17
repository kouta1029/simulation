import { Cut3DSpec } from "../../render3d/Town3DScene";

/**
 * 第1話「名前に1文字でも同じ文字があると、絶対に付き合えない町」全17カットの3D演出定義。
 * Roblox Studio 録画素材が未配置の間、この3Dシーンが本番映像として自動レンダリングされる。
 */
export const EP01_SCENES_3D: Record<string, Cut3DSpec> = {
  // Beat 1: 冒頭フック（夜明け前の街灯下、ランタンを掲げるノア＋奥のさくら・りく）
  cut01: {
    stage: "TownStreet",
    timeOfDay: "dawn",
    showDangerLine: true,
    camera: {
      from: { pos: [0, 2.2, 6.2], lookAt: [0, 1.5, 0.5], fov: 44 },
      to: { pos: [0.8, 2.5, 8.6], lookAt: [0, 1.5, -2.5], fov: 48 },
    },
    actors: [
      {
        preset: "Noah",
        fromPos: [0, 0.12, 1.5],
        lookAt: [0, 0.12, 8],
        pose: "lantern",
        expression: "neutral",
      },
      {
        preset: "MobSakura",
        fromPos: [-2.1, 0.01, -3.5],
        lookAt: [2, 0.01, -3.5],
        pose: "idle",
        expression: "sad",
        badge: { label: "さくら", state: "danger", highlight: ["く"] },
      },
      {
        preset: "MobRiku",
        fromPos: [2.1, 0.01, -3.5],
        lookAt: [-2, 0.01, -3.5],
        pose: "idle",
        expression: "sad",
        badge: { label: "りく", state: "danger", highlight: ["く"] },
      },
    ],
  },

  // Beat 2: 世界観とルール実演（さくら・りくが近づいて赤警報発動）
  cut02: {
    stage: "TownStreet",
    timeOfDay: "day",
    showDangerLine: true,
    camera: {
      from: { pos: [-3.8, 2.6, 3.8], lookAt: [0, 1.4, -3.5], fov: 46 },
      to: { pos: [3.8, 2.6, 3.8], lookAt: [0, 1.4, -3.5], fov: 46 },
    },
    actors: [
      {
        preset: "MobSakura",
        fromPos: [-2.8, 0.01, -3.5],
        toPos: [-1.4, 0.01, -3.5],
        lookAt: [3, 0.01, -3.5],
        pose: "shock",
        expression: "shock",
        badge: { label: "さくら", state: "danger", highlight: ["く"] },
      },
      {
        preset: "MobRiku",
        fromPos: [2.8, 0.01, -3.5],
        toPos: [1.4, 0.01, -3.5],
        lookAt: [-3, 0.01, -3.5],
        pose: "shock",
        expression: "shock",
        badge: { label: "りく", state: "danger", highlight: ["く"] },
      },
    ],
  },

  // Beat 2: 伏線提示（町役場地下・改名機へゆっくり寄り）
  cut03: {
    stage: "RegistryRoom",
    timeOfDay: "registry_dark",
    monitorText: "改名機",
    camera: {
      from: { pos: [0, 2.4, 6.2], lookAt: [0, 1.8, -2.0], fov: 48 },
      to: { pos: [0, 2.1, 3.4], lookAt: [0, 1.8, -2.0], fov: 42 },
    },
    actors: [],
  },

  // Beat 3: 主人公はると幼馴染はるか（朝の廊下・2文字被り）
  cut04: {
    stage: "SchoolHallway",
    timeOfDay: "morning",
    showDangerLine: true,
    camera: {
      from: { pos: [-0.8, 2.2, 6.8], lookAt: [0.2, 1.3, -0.6], fov: 48 },
      to: { pos: [0.0, 2.2, 5.8], lookAt: [0.2, 1.3, -0.6], fov: 46 },
    },
    actors: [
      {
        preset: "Haru",
        fromPos: [-1.45, 0, 0.3],
        lookAt: [1.55, 0, -1.2],
        pose: "idle",
        expression: "sad",
        badge: { label: "はる", state: "danger", highlight: ["は", "る"] },
      },
      {
        preset: "Haruka",
        fromPos: [1.55, 0, -1.2],
        lookAt: [-1.45, 0, 0.3],
        pose: "idle",
        expression: "happy",
        badge: { label: "はるか", state: "danger", highlight: ["は", "る"] },
      },
    ],
  },

  // Beat 3: 真上俯瞰で2mの距離を強調
  cut05: {
    stage: "SchoolHallway",
    timeOfDay: "day",
    showDangerLine: true,
    camera: {
      from: { pos: [0, 9.2, 2.2], lookAt: [0, 0.6, 0], fov: 44 },
      to: { pos: [0, 8.0, 1.6], lookAt: [0, 0.6, 0], fov: 44 },
    },
    actors: [
      {
        preset: "Haru",
        fromPos: [-3.2, 0, -0.4],
        toPos: [-1.6, 0, -0.4],
        lookAt: [2, 0, 0.4],
        pose: "walk",
        expression: "sad",
        badge: { label: "はる", state: "danger", highlight: ["は", "る"] },
      },
      {
        preset: "Haruka",
        fromPos: [3.2, 0, 0.4],
        toPos: [1.6, 0, 0.4],
        lookAt: [-2, 0, -0.4],
        pose: "walk",
        expression: "sad",
        badge: { label: "はるか", state: "danger", highlight: ["は", "る"] },
      },
    ],
  },

  // Beat 4: 夕焼けの公園ベンチ（端と端で折り紙メモを滑らせる）
  cut06: {
    stage: "ParkBench",
    timeOfDay: "sunset",
    slideNote: true,
    camera: {
      from: { pos: [0, 2.2, 7.6], lookAt: [0, 1.25, 0], fov: 48 },
      to: { pos: [0.8, 2.1, 6.8], lookAt: [0, 1.25, 0], fov: 46 },
    },
    actors: [
      {
        preset: "Haru",
        fromPos: [-1.45, 0.2, 0.08],
        lookAt: [1.45, 0.2, 0.08],
        pose: "slideNote",
        expression: "blush",
        badge: { label: "はる", state: "normal" },
      },
      {
        preset: "Haruka",
        fromPos: [1.45, 0.2, 0.08],
        lookAt: [-1.45, 0.2, 0.08],
        pose: "sit",
        expression: "happy",
        badge: { label: "はるか", state: "normal" },
      },
    ],
  },

  // Beat 4: 100通の折り紙メモの積み上げ
  cut07: {
    stage: "ParkBench",
    timeOfDay: "sunset",
    showNotePile: true,
    camera: {
      from: { pos: [-1.4, 2.2, 6.6], lookAt: [0, 1.2, 0], fov: 46 },
      to: { pos: [1.4, 2.2, 6.6], lookAt: [0, 1.2, 0], fov: 46 },
    },
    actors: [
      {
        preset: "Haru",
        fromPos: [-1.45, 0.2, 0.08],
        lookAt: [1.45, 0.2, 0.08],
        pose: "sit",
        expression: "happy",
        badge: { label: "はる", state: "normal" },
      },
      {
        preset: "Haruka",
        fromPos: [1.45, 0.2, 0.08],
        lookAt: [-1.45, 0.2, 0.08],
        pose: "sit",
        expression: "happy",
        badge: { label: "はるか", state: "normal" },
      },
    ],
  },

  // Beat 5: 16歳の相性判定式（はるか × れん 公式マッチ）
  cut08: {
    stage: "CeremonySquare",
    timeOfDay: "day",
    camera: {
      from: { pos: [0, 2.8, 7.6], lookAt: [0, 1.7, -1.8], fov: 46 },
      to: { pos: [-1.2, 2.4, 6.2], lookAt: [-0.2, 1.6, -1.8], fov: 46 },
    },
    actors: [
      {
        preset: "Haruka",
        fromPos: [-0.95, 0, -1.8],
        lookAt: [0, 0, 5],
        pose: "idle",
        expression: "shock",
        badge: { label: "はるか", state: "gold" },
      },
      {
        preset: "Ren",
        fromPos: [0.95, 0, -1.8],
        lookAt: [0, 0, 5],
        pose: "idle",
        expression: "neutral",
        badge: { label: "れん", state: "gold" },
      },
      {
        preset: "Haru",
        fromPos: [-2.4, 0, 2.4],
        lookAt: [-0.8, 0, -1.8],
        pose: "idle",
        expression: "sad",
        badge: { label: "はる", state: "normal" },
      },
    ],
  },

  // Beat 5: 夜の公園から町役場へ駆け出すはる
  cut09: {
    stage: "ParkBench",
    timeOfDay: "night",
    showNotePile: true,
    camera: {
      from: { pos: [-3.2, 2.5, 6.8], lookAt: [-1.0, 1.4, 0.8], fov: 46 },
      to: { pos: [1.8, 2.3, 6.8], lookAt: [2.6, 1.4, 0.8], fov: 46 },
    },
    actors: [
      {
        preset: "Haru",
        fromPos: [-2.2, 0, 1.4],
        toPos: [3.2, 0, 1.4],
        lookAt: [8, 0, 1.4],
        pose: "run",
        expression: "determined",
        badge: { label: "はる", state: "normal" },
      },
    ],
  },

  // Beat 5: 改名機の前（23:30）赤いスイッチに手を伸ばす
  cut10: {
    stage: "RegistryRoom",
    timeOfDay: "registry_dark",
    monitorText: "そら",
    camera: {
      from: { pos: [2.4, 2.4, 5.2], lookAt: [0, 1.6, -1.4], fov: 48 },
      to: { pos: [1.5, 2.2, 4.0], lookAt: [0, 1.6, -1.4], fov: 46 },
    },
    actors: [
      {
        preset: "Haru",
        fromPos: [-0.55, 0, 0.5],
        lookAt: [0, 0, -2.2],
        pose: "reachOut",
        expression: "determined",
        badge: { label: "はる→そら", state: "normal" },
      },
    ],
  },

  // Beat 6: 深夜0時・白フラッシュ
  cut11: {
    stage: "RegistryRoom",
    timeOfDay: "registry_dark",
    monitorText: "00:00",
    camera: {
      from: { pos: [0, 2.2, 5.0], lookAt: [0, 1.8, -2.0], fov: 46 },
      to: { pos: [0, 2.2, 3.6], lookAt: [0, 1.8, -2.0], fov: 44 },
    },
    actors: [
      {
        preset: "Haru",
        fromPos: [0, 0, 0.4],
        lookAt: [0, 0, -2.2],
        pose: "idle",
        expression: "neutral",
        badge: { label: "そら", state: "normal" },
      },
    ],
  },

  // Beat 6 第1転: 翌朝の廊下、赤の他人としてすれ違う「そら」と「みお」
  cut12: {
    stage: "SchoolHallway",
    timeOfDay: "morning",
    camera: {
      from: { pos: [0, 2.2, 6.8], lookAt: [0, 1.4, 0], fov: 48 },
      to: { pos: [0.6, 2.2, 6.2], lookAt: [0, 1.4, 0], fov: 46 },
    },
    actors: [
      {
        preset: "Haru",
        fromPos: [-3.0, 0, -0.6],
        toPos: [2.8, 0, -0.6],
        lookAt: [8, 0, -0.6],
        pose: "walk",
        expression: "sad",
        badge: { label: "そら", state: "normal" },
      },
      {
        preset: "Haruka",
        fromPos: [3.0, 0, 0.8],
        toPos: [-2.8, 0, 0.8],
        lookAt: [-8, 0, 0.8],
        pose: "walk",
        expression: "sad",
        badge: { label: "みお", state: "normal" },
      },
    ],
  },

  // Beat 6: 夕焼けのベンチで同じ箱を抱える「みお」を見つける「そら」
  cut13: {
    stage: "ParkBench",
    timeOfDay: "sunset",
    showNotePile: true,
    camera: {
      from: { pos: [-3.8, 2.4, 6.8], lookAt: [0.4, 1.3, 0], fov: 48 },
      to: { pos: [-1.8, 2.2, 6.0], lookAt: [0.5, 1.3, 0], fov: 46 },
    },
    actors: [
      {
        preset: "Haru",
        fromPos: [-2.8, 0, 1.4],
        toPos: [-0.9, 0, 0.8],
        lookAt: [1.3, 0, 0],
        pose: "walk",
        expression: "shock",
        badge: { label: "そら", state: "normal" },
      },
      {
        preset: "Haruka",
        fromPos: [1.3, 0.2, 0.08],
        lookAt: [1.3, 0.2, 4],
        pose: "cry",
        expression: "cry",
        badge: { label: "みお", state: "normal" },
      },
    ],
  },

  // Beat 6 第2転: 2m以内へ踏み込み、警報が鳴らず金色バッジ点灯
  cut14: {
    stage: "ParkBench",
    timeOfDay: "sunset",
    showNotePile: true,
    camera: {
      from: { pos: [0.4, 2.2, 6.8], lookAt: [0.5, 1.35, 0], fov: 48 },
      to: { pos: [0.5, 2.1, 5.8], lookAt: [0.5, 1.35, 0], fov: 46 },
    },
    actors: [
      {
        preset: "Haru",
        fromPos: [-1.15, 0, 1.18],
        toPos: [0.05, 0, 0.92],
        lookAt: [1.2, 0, 0.08],
        pose: "walk",
        expression: "happy",
        badge: { label: "そら", state: "gold" },
      },
      {
        preset: "Haruka",
        fromPos: [1.2, 0.24, 0.08],
        lookAt: [0.45, 0.24, 2.4],
        pose: "sit",
        expression: "blush",
        badge: { label: "みお", state: "gold" },
      },
    ],
  },

  // Beat 6 セリフA（そら）
  cut15a: {
    stage: "ParkBench",
    timeOfDay: "sunset",
    showNotePile: true,
    camera: {
      from: { pos: [0.7, 1.95, 4.6], lookAt: [0.7, 1.35, 0], fov: 44 },
      to: { pos: [0.7, 2.0, 5.0], lookAt: [0.7, 1.35, 0], fov: 45 },
    },
    actors: [
      {
        preset: "Haru",
        fromPos: [0.32, 0.24, 0.08],
        lookAt: [1.05, 0.24, 2.5],
        pose: "sit",
        expression: "blush",
        badge: { label: "そら", state: "gold" },
      },
      {
        preset: "Haruka",
        fromPos: [1.38, 0.24, 0.08],
        lookAt: [0.65, 0.24, 2.5],
        pose: "sit",
        expression: "happy",
        badge: { label: "みお", state: "gold" },
      },
    ],
  },

  // Beat 6 セリフB（みお・観覧車を背景にゆっくり引く）
  cut15b: {
    stage: "ParkBench",
    timeOfDay: "sunset",
    showNotePile: true,
    camera: {
      from: { pos: [0.85, 2.0, 5.0], lookAt: [0.85, 1.35, 0], fov: 45 },
      to: { pos: [0.85, 2.8, 8.6], lookAt: [0.85, 1.6, -2.0], fov: 50 },
    },
    actors: [
      {
        preset: "Haru",
        fromPos: [0.32, 0.24, 0.08],
        lookAt: [1.05, 0.24, 2.5],
        pose: "sit",
        expression: "happy",
        badge: { label: "そら", state: "gold" },
      },
      {
        preset: "Haruka",
        fromPos: [1.38, 0.24, 0.08],
        lookAt: [0.65, 0.24, 2.5],
        pose: "sit",
        expression: "happy",
        badge: { label: "みお", state: "gold" },
      },
    ],
  },

  // Beat 7: 案内人ノアのアウトロ
  cut16: {
    stage: "TownStreet",
    timeOfDay: "night",
    camera: {
      from: { pos: [0, 2.2, 5.8], lookAt: [0, 1.5, 1.5], fov: 44 },
      to: { pos: [0, 2.5, 7.8], lookAt: [0, 1.5, 1.5], fov: 46 },
    },
    actors: [
      {
        preset: "Noah",
        fromPos: [0, 0.12, 1.5],
        lookAt: [0, 0.12, 8],
        pose: "lantern",
        expression: "happy",
      },
    ],
  },
};
