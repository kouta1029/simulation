import React from "react";
import { Audio } from "@remotion/media";
import { interpolate, Sequence, Series, staticFile } from "remotion";
import { DUR, START, TOTAL } from "./durations";
import { Aerial, Ask, Hook, Leap, Places, Resume, Stop, timeAtFrame } from "./scenes";

// ショート：もし地球の自転が1秒だけ止まったら？（約40秒・ナレーションなし、文字だけで伝える）
export const EARTH_SCENES = [
  { name: "冒頭", component: Hook },
  { name: "地面が止まる", component: Stop },
  { name: "上空から", component: Aerial },
  { name: "また回る", component: Resume },
  { name: "場所で速さがちがう", component: Places },
  { name: "うるう秒", component: Leap },
  { name: "助かるのはどこ", component: Ask },
].map((s, i) => ({ ...s, durationInFrames: DUR[i] }));

export const EARTH_DURATION = TOTAL;
const clampOpts = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** シーン i の中で、時刻が値 v をこえるフレーム（なければ null） */
const crossFrame = (i: number, v: number) => {
  for (let f = 1; f <= DUR[i]; f++) if (timeAtFrame(i, f - 1) < v && timeAtFrame(i, f) >= v) return f;
  return null;
};

type Sfx = { at: number; src: string; volume: number };
const sfx: Sfx[] = [];
const put = (scene: number, f: number | null, src: string, volume: number) => {
  if (f !== null) sfx.push({ at: START[scene] + f, src, volume });
};
for (const v of [-5, -4, -3, -2, -1]) put(0, crossFrame(0, v), "air/tick", 0.35);
put(1, 0, "earth/stop", 0.8); // 地面が止まる
put(1, 0, "earth/wind", 0.35);
put(1, 90, "earth/wind", 0.35);
put(2, 3, "earth/boom", 0.8); // ソニックブーム
put(2, 3, "earth/wind", 0.5);
for (let i = 1; i < DUR.length; i++) put(i, 4, "air/chime", 0.12);
put(1, DUR[1] / 2, "air/chime", 0.12);
put(5, 45, "earth/leap", 0.4); // 23:59:60

export const EarthVideo: React.FC = () => (
  <>
    <Audio
      src={staticFile("audio/air/bgm-soft.wav")}
      volume={(f) => 0.22 * interpolate(f, [0, 30, TOTAL - 45, TOTAL], [0, 1, 1, 0], clampOpts)}
      loop
    />
    {/* 止まる前の、朝の街の音 */}
    <Sequence durationInFrames={START[1]} layout="none">
      <Audio src={staticFile("audio/air/city.wav")} volume={0.3} loop />
    </Sequence>
    {sfx.map((s, i) => (
      <Sequence key={i} from={s.at} layout="none">
        <Audio src={staticFile(`audio/${s.src}.wav`)} volume={s.volume} />
      </Sequence>
    ))}
    <Series>
      {EARTH_SCENES.map(({ name, component: C, durationInFrames }) => (
        <Series.Sequence key={name} name={name} durationInFrames={durationInFrames}>
          <C />
        </Series.Sequence>
      ))}
    </Series>
  </>
);
