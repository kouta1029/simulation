import React from "react";
import { Audio } from "@remotion/media";
import { interpolate, Sequence, Series, staticFile } from "remotion";
import { DUR, START, TOTAL } from "./durations";
import { Back, Balloons, FireCar, Hook, Puddle, SkySound, You } from "./scenes";

// ショート：もし空気が1分だけ消えたら？（約42秒・ナレーションなし、文字だけで伝える）
export const AIR_SCENES = [
  { name: "冒頭", component: Hook },
  { name: "空と音", component: SkySound },
  { name: "風船", component: Balloons },
  { name: "火と車", component: FireCar },
  { name: "あなた", component: You },
  { name: "水たまり", component: Puddle },
  { name: "空気が戻る", component: Back },
].map((s, i) => ({ ...s, durationInFrames: DUR[i] }));

export const AIR_DURATION = TOTAL;
const GONE_FROM = START[1]; // 空気が消えるフレーム
const BACK_FROM = START[6]; // 空気が戻るフレーム
const fadeIn = (f: number) => interpolate(f, [0, 20], [0, 1], { extrapolateRight: "clamp" });

const clampOpts = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const AirVideo: React.FC = () => (
  <>
    {/* 全編に小さく流すBGM */}
    <Audio
      src={staticFile("audio/air/bgm-soft.wav")}
      volume={(f) => 0.22 * interpolate(f, [0, 30, TOTAL - 45, TOTAL], [0, 1, 1, 0], clampOpts)}
    />
    {/* 空気がある間だけ街の音が鳴る。消えた瞬間に無音になる */}
    <Sequence durationInFrames={GONE_FROM} layout="none">
      <Audio src={staticFile("audio/air/city.wav")} volume={0.4} loop />
    </Sequence>
    {/* 空気がない間は、体の中を伝わる自分の心臓の音だけ */}
    <Sequence from={GONE_FROM + 15} durationInFrames={BACK_FROM - GONE_FROM - 15} layout="none">
      <Audio src={staticFile("audio/air/heart.wav")} volume={(f) => 0.35 * fadeIn(f)} loop />
    </Sequence>
    <Sequence from={BACK_FROM} layout="none">
      <Audio src={staticFile("audio/air/city.wav")} volume={(f) => 0.4 * fadeIn(f)} loop />
    </Sequence>
    <Series>
      {AIR_SCENES.map(({ name, component: C, durationInFrames }) => (
        <Series.Sequence key={name} name={name} durationInFrames={durationInFrames}>
          <C />
        </Series.Sequence>
      ))}
    </Series>
  </>
);
