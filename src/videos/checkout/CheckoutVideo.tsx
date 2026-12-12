import React from "react";
import { Series } from "remotion";
import { Ending, Expect, Hook, Result1, Result2, Run1, Run2, Setup2 } from "./scenes";

// ショート：レジ1台 vs 4台（約40秒・10シーン連鎖型テンプレートに沿う）
export const SCENES = [
  { name: "冒頭フック", component: Hook, durationInFrames: 90 },
  { name: "一般の予想", component: Expect, durationInFrames: 90 },
  { name: "比較1 1台vs4台", component: Run1, durationInFrames: 300 },
  { name: "結果1", component: Result1, durationInFrames: 120 },
  { name: "問い 並び方", component: Setup2, durationInFrames: 90 },
  { name: "比較2 4列vs1列", component: Run2, durationInFrames: 300 },
  { name: "結果2", component: Result2, durationInFrames: 120 },
  { name: "締め・ループ", component: Ending, durationInFrames: 90 },
] as const;

export const CHECKOUT_DURATION = SCENES.reduce((s, x) => s + x.durationInFrames, 0);

export const CheckoutVideo: React.FC = () => (
  <Series>
    {SCENES.map(({ name, component: C, durationInFrames }) => (
      <Series.Sequence key={name} name={name} durationInFrames={durationInFrames}>
        <C />
      </Series.Sequence>
    ))}
  </Series>
);
