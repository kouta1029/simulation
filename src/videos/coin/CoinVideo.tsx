import React from "react";
import { Audio } from "@remotion/media";
import { interpolate, Sequence, Series, staticFile } from "remotion";
import { DROP_FRAMES, DUR, NARRATION, TOTAL } from "./durations";
import { AirToo, Drop, Ending, HIT_F, Hook, Why } from "./scenes";

// ショート：300mのビルから1円玉（約25秒）
export const COIN_SCENES = [
  { name: "冒頭 空気なし", component: Hook },
  { name: "空気あり", component: AirToo },
  { name: "落下", component: Drop },
  { name: "理由", component: Why },
  { name: "締め・ループ", component: Ending },
].map((s, i) => ({ ...s, durationInFrames: DUR[i] }));

export const COIN_DURATION = TOTAL;

// 着地の音を鳴らすフレーム（シーン内）
const THUDS: Record<string, number[]> = { "冒頭 空気なし": [HIT_F], 空気あり: [HIT_F], 落下: [DROP_FRAMES] };

export const CoinVideo: React.FC = () => (
  <>
    <Audio
      src={staticFile("audio/bgm.wav")}
      volume={(f) =>
        0.25 *
        interpolate(f, [0, 8, TOTAL - 20, TOTAL], [0.6, 1, 1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      }
    />
    <Series>
      {COIN_SCENES.map(({ name, component: C, durationInFrames }, i) => (
        <Series.Sequence key={name} name={name} durationInFrames={durationInFrames}>
          <C />
          <Audio src={staticFile(`voice/coin/${NARRATION[i].file}`)} />
          {i > 0 && i !== 1 ? <Audio src={staticFile("audio/whoosh.wav")} volume={0.3} /> : null}
          {(THUDS[name] ?? []).map((at) => (
            <Sequence key={at} from={at} layout="none">
              <Audio src={staticFile("audio/thud.wav")} volume={name === "空気あり" ? 0.25 : 0.7} />
            </Sequence>
          ))}
        </Series.Sequence>
      ))}
    </Series>
  </>
);
