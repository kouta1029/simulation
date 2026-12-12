import React from "react";
import { Audio } from "@remotion/media";
import { Series, staticFile } from "remotion";
import { DUR, NARRATION } from "./durations";
import { Ending, Expect, Hook, Result1, Result2, Run1, Run2, Setup2 } from "./scenes";

// ショート：レジ1台 vs 4台（約40秒・10シーン連鎖型テンプレートに沿う）
export const SCENES = [
  { name: "冒頭フック", component: Hook, durationInFrames: DUR[0] },
  { name: "一般の予想", component: Expect, durationInFrames: DUR[1] },
  { name: "比較1 1台vs4台", component: Run1, durationInFrames: DUR[2] },
  { name: "結果1", component: Result1, durationInFrames: DUR[3] },
  { name: "問い 並び方", component: Setup2, durationInFrames: DUR[4] },
  { name: "比較2 4列vs1列", component: Run2, durationInFrames: DUR[5] },
  { name: "結果2", component: Result2, durationInFrames: DUR[6] },
  { name: "締め・ループ", component: Ending, durationInFrames: DUR[7] },
];

export const CHECKOUT_DURATION = SCENES.reduce((s, x) => s + x.durationInFrames, 0);

export const CheckoutVideo: React.FC = () => (
  <Series>
    {SCENES.map(({ name, component: C, durationInFrames }, i) => (
      <Series.Sequence key={name} name={name} durationInFrames={durationInFrames}>
        <C />
        <Audio src={staticFile(`voice/checkout/${NARRATION[i].file}`)} />
      </Series.Sequence>
    ))}
  </Series>
);
