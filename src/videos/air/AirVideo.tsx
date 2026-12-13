import React from "react";
import { Audio } from "@remotion/media";
import { interpolate, Sequence, Series, staticFile } from "remotion";
import { DUR, START, TOTAL } from "./durations";
import { Back, Balloons, FireCar, Hook, Puddle, SkySound, timeAtFrame, You } from "./scenes";
import { CONSCIOUS } from "./world";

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

/** シーン i の中で、時刻が値 v をこえるフレーム（なければ null） */
const crossFrame = (i: number, v: number) => {
  for (let f = 1; f <= DUR[i]; f++) if (timeAtFrame(i, f - 1) < v && timeAtFrame(i, f) >= v) return f;
  return null;
};

type Sfx = { at: number; src: string; volume: number; len?: number };
const sfx: Sfx[] = [];
const put = (scene: number, f: number | null, src: string, volume: number, len?: number) => {
  if (f !== null) sfx.push({ at: START[scene] + f, src, volume, len });
};
// 冒頭：残り5〜1秒で時計のカチッ、最後に音が吸い込まれて消える
for (const v of [-5, -4, -3, -2, -1]) put(0, crossFrame(0, v), "tick", 0.35);
put(0, DUR[0] - 30, "suck", 0.5);
// 字幕が出るとき・切りかわるときの小さなポン（空気がなくても鳴る、画面の演出音）
for (let i = 1; i < DUR.length; i++) put(i, 4, "chime", 0.12);
put(1, DUR[1] / 2, "chime", 0.12);
put(3, crossFrame(3, 1.6), "chime", 0.12);
put(5, crossFrame(5, 22), "chime", 0.12);
// 風船・火のシーンは消える前から始まるので、消えるまでは街の音や火の音が聞こえる
put(2, 0, "city", 0.4, crossFrame(2, 0) ?? 0);
put(3, 0, "city", 0.3, crossFrame(3, 0) ?? 0);
put(3, 0, "crackle", 0.5, crossFrame(3, 0) ?? 0);
// あなた：「あと N秒」が減るたびにカチッ
for (let v = 5; v <= CONSCIOUS; v++) put(4, crossFrame(4, v), "tick", 0.3);
// 空気が戻る：ゴォッ。最後の問いでポン
put(6, 0, "rush", 0.6);
put(6, crossFrame(6, 62.5), "chime", 0.18);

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
    {sfx.map((s, i) => (
      <Sequence key={i} from={s.at} durationInFrames={s.len === undefined ? undefined : Math.max(1, s.len)} layout="none">
        <Audio src={staticFile(`audio/air/${s.src}.wav`)} volume={s.volume} />
      </Sequence>
    ))}
    <Series>
      {AIR_SCENES.map(({ name, component: C, durationInFrames }) => (
        <Series.Sequence key={name} name={name} durationInFrames={durationInFrames}>
          <C />
        </Series.Sequence>
      ))}
    </Series>
  </>
);
