import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Series, staticFile } from "remotion";
import { BRAND } from "../../brand/theme";
import { NarrSubtitle } from "./parts";
import { NARRATION, NARRATION_TEXT } from "./runs";
import * as S from "./scenes";

// EXP-001 本編：信号ゼロ都市（横 1920×1080）
// base は映像を見せたい最低の長さ[秒]。ナレーションが長ければそちらに合わせて延びる
const LIST: { name: string; C: React.FC; base: number }[] = [
  { name: "hook1", C: S.Hook1, base: 8 },
  { name: "hook2", C: S.Hook2, base: 8 },
  { name: "hook3", C: S.Hook3, base: 8 },
  { name: "title", C: S.Title, base: 12 },
  { name: "setup1", C: S.Setup1, base: 16 },
  { name: "setup2", C: S.Setup2, base: 15 },
  { name: "calib1", C: S.Calib1, base: 11 },
  { name: "calib2", C: S.Calib2, base: 16 },
  { name: "calib3", C: S.Calib3, base: 10 },
  { name: "signal1", C: S.Signal1, base: 14 },
  { name: "signal2", C: S.Signal2, base: 14 },
  { name: "aim1", C: S.Aim1, base: 9 },
  { name: "aim2", C: S.Aim2, base: 16 },
  { name: "aim3", C: S.Aim3, base: 14 },
  { name: "compare1", C: S.Compare1, base: 7 },
  { name: "compare2", C: S.Compare2, base: 14 },
  { name: "compare3", C: S.Compare3, base: 12 },
  { name: "tip1", C: S.Tip1, base: 12 },
  { name: "tip2", C: S.Tip2, base: 11 },
  { name: "tip3", C: S.Tip3, base: 9 },
  { name: "grid1", C: S.Grid1, base: 14 },
  { name: "grid2", C: S.Grid2, base: 15 },
  { name: "grid3", C: S.Grid3, base: 15 },
  { name: "grid4", C: S.Grid4, base: 12 },
  { name: "mech1", C: S.Mech1, base: 10 },
  { name: "mech2", C: S.Mech2, base: 13 },
  { name: "mech3", C: S.Mech3, base: 12 },
  { name: "lat1", C: S.Lat1, base: 12 },
  { name: "lat2", C: S.Lat2, base: 15 },
  { name: "abq", C: S.AbQ, base: 6 },
  { name: "ab1", C: S.Ab1, base: 15 },
  { name: "ab2", C: S.Ab2, base: 16 },
  { name: "ab3", C: S.Ab3, base: 9 },
  { name: "ab4", C: S.Ab4, base: 13 },
  { name: "ab5", C: S.Ab5, base: 14 },
  { name: "concl1", C: S.Concl1, base: 16 },
  { name: "concl2", C: S.Concl2, base: 11 },
  { name: "limits", C: S.Limits, base: 16 },
  { name: "next", C: S.Next, base: 13 },
];

const FPS = 30;
const PAD = 0.8; // 読み終わってから次へ移るまでの余白 [秒]

export const EXP001_SCENES = LIST.map((s, i) => {
  if (NARRATION[i].scene !== s.name) throw new Error(`台本とシーンの順番が違います: ${s.name}`);
  return { ...s, durationInFrames: Math.ceil(Math.max(s.base, NARRATION[i].seconds + PAD) * FPS) };
});

export const EXP001_DURATION = EXP001_SCENES.reduce((s, x) => s + x.durationInFrames, 0);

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
  </AbsoluteFill>
);
