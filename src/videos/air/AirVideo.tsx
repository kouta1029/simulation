import React from "react";
import { Audio } from "@remotion/media";
import { interpolate, Sequence, Series, staticFile } from "remotion";
import { DUR, NARRATION, START, TOTAL } from "./durations";
import { Back, Balloons, FireCar, Hook, Puddle, SkySound, You } from "./scenes";

// ショート：もし空気が1分だけ消えたら？（約32秒）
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

export const AirVideo: React.FC = () => (
  <>
    {/* 空気がある間だけ、街の音とBGMが鳴る。消えた瞬間に無音になる */}
    <Sequence durationInFrames={GONE_FROM} layout="none">
      <Audio src={staticFile("audio/air/city.wav")} volume={0.55} />
      <Audio src={staticFile("audio/air/bgm.wav")} volume={0.3} />
    </Sequence>
    {/* 空気がない間は、体の中を伝わる自分の心臓の音だけ */}
    <Sequence from={GONE_FROM + 15} durationInFrames={BACK_FROM - GONE_FROM - 15} layout="none">
      <Audio src={staticFile("audio/air/heart.wav")} volume={(f) => 0.45 * fadeIn(f)} />
    </Sequence>
    <Sequence from={BACK_FROM} layout="none">
      <Audio src={staticFile("audio/air/city.wav")} volume={(f) => 0.55 * fadeIn(f)} />
      <Audio src={staticFile("audio/air/bgm.wav")} volume={(f) => 0.3 * fadeIn(f) * interpolate(f, [DUR[6] - 20, DUR[6]], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
    </Sequence>
    <Series>
      {AIR_SCENES.map(({ name, component: C, durationInFrames }, i) => (
        <Series.Sequence key={name} name={name} durationInFrames={durationInFrames}>
          <C />
          <Audio src={staticFile(`voice/air/${NARRATION[i].file}`)} />
        </Series.Sequence>
      ))}
    </Series>
  </>
);
