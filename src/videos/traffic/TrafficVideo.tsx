import React from "react";
import { Audio } from "@remotion/media";
import { Series, staticFile } from "remotion";
import { Subtitle } from "./components";
import { NARRATION, NARRATION_TEXT } from "./data";
import * as S from "./scenes";
import * as G from "./sagScenes";
import { FPS } from "./theme";

// 長尺：なぜ何もない道で渋滞が起きるのか（横 1920×1080）
// base はシミュレーションを見せたい最低の長さ[秒]。ナレーションが長ければそちらに合わせて延びる
const LIST: { name: string; C: React.FC; base: number }[] = [
  { name: "hook1", C: S.Hook1, base: 7 },
  { name: "hook2", C: S.Hook2, base: 10 },
  { name: "title", C: S.Title, base: 8.5 },
  { name: "rules", C: S.Rules, base: 14 },
  { name: "realexp", C: S.RealExp, base: 8.5 },
  { name: "start", C: S.Start, base: 10 },
  { name: "brake", C: S.Brake, base: 7 },
  { name: "chain1", C: S.Chain1, base: 9 },
  { name: "chain2", C: S.Chain2, base: 9 },
  { name: "why", C: S.Why, base: 14 },
  { name: "grow", C: S.Grow, base: 14 },
  { name: "wave", C: S.Wave, base: 18 },
  { name: "timespace", C: S.TimeSpaceScene, base: 17 },
  { name: "result1", C: S.Result1, base: 14 },
  { name: "q2", C: S.Q2, base: 4 },
  { name: "cars1", C: S.Cars1, base: 9 },
  { name: "cars2", C: S.Cars2, base: 18 },
  { name: "flow1", C: S.Flow1, base: 10 },
  { name: "flow2", C: S.Flow2, base: 13 },
  { name: "flow3", C: S.Flow3, base: 9 },
  { name: "q3", C: S.Q3, base: 4 },
  { name: "gap1", C: S.Gap1, base: 12 },
  { name: "gap2", C: S.Gap2, base: 15 },
  { name: "gap3", C: S.Gap3, base: 6 },
  { name: "q4", C: S.Q4, base: 6 },
  { name: "abs1", C: S.Abs1, base: 15 },
  { name: "abs2", C: S.Abs2, base: 12 },
  { name: "abs3", C: S.Abs3, base: 11 },
  { name: "abs4", C: S.Abs4, base: 11 },
  { name: "real", C: S.Real, base: 9 },
  { name: "sagq", C: G.SagQ, base: 7 },
  { name: "sag1", C: G.Sag1, base: 13 },
  { name: "sag2", C: G.Sag2, base: 12 },
  { name: "sag3", C: G.Sag3, base: 15 },
  { name: "sag4", C: G.Sag4, base: 12 },
  { name: "sag5", C: G.Sag5, base: 17 },
  { name: "sag6", C: G.Sag6, base: 16 },
  { name: "sag7", C: G.Sag7, base: 15 },
  { name: "sag8", C: G.Sag8, base: 16 },
  { name: "sag9", C: G.Sag9, base: 9 },
  { name: "sag10", C: G.Sag10, base: 14 },
  { name: "sag11", C: G.Sag11, base: 16 },
  { name: "advice", C: S.Advice, base: 14 },
  { name: "next", C: S.Next, base: 10 },
];

const PAD = 0.6; // 読み終わってから次へ移るまでの余白 [秒]

export const SCENES = LIST.map((s, i) => {
  if (NARRATION[i].scene !== s.name)
    throw new Error(`台本とシーンの順番が違います: ${s.name}`);
  return {
    ...s,
    durationInFrames: Math.ceil(
      Math.max(s.base, NARRATION[i].seconds + PAD) * FPS,
    ),
  };
});

export const TRAFFIC_DURATION = SCENES.reduce(
  (s, x) => s + x.durationInFrames,
  0,
);

export const TrafficVideo: React.FC = () => (
  <Series>
    {SCENES.map(({ name, C, durationInFrames }, i) => (
      <Series.Sequence
        key={name}
        name={name}
        durationInFrames={durationInFrames}
      >
        <C />
        <Subtitle text={NARRATION_TEXT[i]} seconds={NARRATION[i].seconds} />
        <Audio src={staticFile(`voice/traffic/${NARRATION[i].file}`)} />
      </Series.Sequence>
    ))}
  </Series>
);
