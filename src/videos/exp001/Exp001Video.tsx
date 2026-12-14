import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Series, staticFile } from "remotion";
import { BRAND } from "../../brand/theme";
import { NarrSubtitle } from "./parts";
import { NARRATION, NARRATION_TEXT } from "./runs";
import * as S from "./scenes";

// EXP-001 本編：信号ゼロ都市（横 1920×1080）
// 各シーンはナレーションの長さ＋余白で決まる。min は映像（早回しなど）を見せたい最低の長さ[秒]
const LIST: { name: string; C: React.FC; min?: number }[] = [
  { name: "hook1", C: S.Hook1 },
  { name: "hook2", C: S.Hook2 },
  { name: "hook3", C: S.Hook3 },
  { name: "title", C: S.Title, min: 11 },
  { name: "setup1", C: S.Setup1 },
  { name: "setup2", C: S.Setup2 },
  { name: "calib1", C: S.Calib1 },
  { name: "calib2", C: S.Calib2 },
  { name: "calib3", C: S.Calib3 },
  { name: "signal1", C: S.Signal1 },
  { name: "signal2", C: S.Signal2 },
  { name: "aim1", C: S.Aim1 },
  { name: "aim2", C: S.Aim2 },
  { name: "aim3", C: S.Aim3 },
  { name: "compare1", C: S.Compare1 },
  { name: "compare2", C: S.Compare2 },
  { name: "compare3", C: S.Compare3 },
  { name: "tip1", C: S.Tip1 },
  { name: "tip2", C: S.Tip2 },
  { name: "tip3", C: S.Tip3 },
  { name: "grid1", C: S.Grid1 },
  { name: "grid2", C: S.Grid2, min: 9 },
  { name: "grid3", C: S.Grid3, min: 10 },
  { name: "grid4", C: S.Grid4 },
  { name: "mech1", C: S.Mech1 },
  { name: "mech2", C: S.Mech2 },
  { name: "mech3", C: S.Mech3 },
  { name: "lat1", C: S.Lat1 },
  { name: "lat2", C: S.Lat2 },
  { name: "abq", C: S.AbQ },
  { name: "ab1", C: S.Ab1 },
  { name: "ab2", C: S.Ab2, min: 11 },
  { name: "ab3", C: S.Ab3 },
  { name: "ab4", C: S.Ab4 },
  { name: "ab5", C: S.Ab5 },
  { name: "concl1", C: S.Concl1 },
  { name: "concl2", C: S.Concl2 },
  { name: "limits", C: S.Limits },
  { name: "next", C: S.Next, min: 10 },
];

const FPS = 30;
const PAD = 1.0; // 読み終わってから次へ移るまでの余白 [秒]

export const EXP001_SCENES = LIST.map((s, i) => {
  if (NARRATION[i].scene !== s.name) throw new Error(`台本とシーンの順番が違います: ${s.name}`);
  return { ...s, durationInFrames: Math.ceil(Math.max(s.min ?? 0, NARRATION[i].seconds + PAD) * FPS) };
});

export const EXP001_DURATION = EXP001_SCENES.reduce((s, x) => s + x.durationInFrames, 0);

// ナレーションが流れている区間 [開始, 終了]（フレーム）。BGM はこの間だけ音量を下げる
const VOICE_SPANS = (() => {
  let at = 0;
  return EXP001_SCENES.map((s, i) => {
    const span: [number, number] = [at, at + NARRATION[i].seconds * FPS];
    at += s.durationInFrames;
    return span;
  });
})();

const BGM_UNDER = 0.05; // 声の下（声より約14dB小さく）
const BGM_OPEN = 0.12; // 声のない間
const RAMP = 0.35 * FPS;

const bgmVolume = (f: number) => {
  // 最も近いナレーション区間からの距離で、なめらかに上げ下げする
  let d = Infinity;
  for (const [a, b] of VOICE_SPANS) {
    if (f >= a - RAMP && f <= b + RAMP) {
      d = f < a ? a - f : f > b ? f - b : 0;
      break;
    }
  }
  const k = d === Infinity ? 1 : Math.min(1, d / RAMP);
  return BGM_UNDER + (BGM_OPEN - BGM_UNDER) * k;
};

export const Exp001Video: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: BRAND.space }}>
    <Series>
      {EXP001_SCENES.map(({ name, C, durationInFrames }, i) => (
        <Series.Sequence key={name} name={name} durationInFrames={durationInFrames}>
          <C />
          <NarrSubtitle text={NARRATION_TEXT[i]} seconds={NARRATION[i].seconds} />
          <Audio src={staticFile(`voice/exp001/${NARRATION[i].file}`)} />
        </Series.Sequence>
      ))}
    </Series>
    <Audio src={staticFile("music/exp001-bgm.wav")} volume={bgmVolume} />
  </AbsoluteFill>
);
