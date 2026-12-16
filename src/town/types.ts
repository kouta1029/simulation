import type { Cut3DSpec } from "./render3d/Town3DScene";

export type AspectMode = "short" | "wide";

export type BgmMood = "melancholy" | "tension" | "warm" | "silence";

export type SfxName =
  | "lantern_bell"
  | "alarm_buzz"
  | "chime_gold"
  | "paper_slide"
  | "button_press"
  | "flash_whoosh";

export type VoiceLineManifest = {
  index: number;
  cutId: string;
  beat: string;
  role: string;
  speakerName: string;
  text: string;
  subtitle: string;
  file: string | null;
  speechSeconds: number;
  pauseAfter: number;
  startSec: number;
  durationSec: number;
  frames: number;
  kana: string;
};

export type VoiceManifest = {
  episodeId: string;
  fps: number;
  estimated: boolean;
  credits: string[];
  totalSeconds: number;
  totalFrames: number;
  lines: VoiceLineManifest[];
};

export type SfxCue = {
  name: SfxName;
  atSec: number;
  volume?: number;
};

export type CutOverlayConfig = {
  bgmMood: BgmMood;
  locationLabel?: string;
  stageHint?: string;
  showHookBanner?: boolean;
  noteCounter?: {
    from: number;
    to: number;
    unit: string;
  };
  letterCard?: {
    title: string;
    body: string;
    atSec: number;
    durationSec: number;
  };
  whiteFlashAtSec?: number;
  sfx?: SfxCue[];
};

export type EpisodeConfig = {
  id: string;
  title: string;
  ruleHook: string;
  manifest: VoiceManifest;
  /** Roblox Studio録画を public/footage/<id>/ に置いた場合に優先使用 */
  footageFiles?: {
    short?: string;
    wide?: string;
  };
  /** 録画素材未配置時に Remotion + Three.js で本番3Dレンダリングするための演出定義 */
  scenes3d?: Record<string, Cut3DSpec>;
  cuts: Record<string, CutOverlayConfig>;
};

export type CompilationEntry = {
  episode: EpisodeConfig;
  chapterTitle: string;
  /** 総集編では本編アウトロ（最後のカット）を省き、ノアの幕間トークへ繋げる */
  trimOutroCut?: boolean;
  interludeText?: string;
  interludeDurationFrames?: number;
};

export type CompilationConfig = {
  id: string;
  title: string;
  subtitle: string;
  introDurationFrames: number;
  epilogueTitle?: string;
  epilogueBody?: string;
  epilogueDurationFrames?: number;
  entries: CompilationEntry[];
};
