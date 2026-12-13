import React from "react";
import { Audio } from "@remotion/media";
import { interpolate, Sequence, Series, staticFile } from "remotion";
import { DUR, NARRATION, TOTAL } from "./durations";
import { AirLands, Drop, Ending, Hook, Landed, Result, Setup, Why } from "./scenes";
import { IMPACT_F, Smash } from "./Smash";

// ショート：300mのビルから1円玉（約41秒）
export const COIN_SCENES = [
  { name: "冒頭フック", component: Hook },
  { name: "条件", component: Setup },
  { name: "落下", component: Drop },
  { name: "左が着地", component: Landed },
  { name: "右が着地", component: AirLands },
  { name: "めり込み", component: Smash },
  { name: "結果", component: Result },
  { name: "理由", component: Why },
  { name: "締め・ループ", component: Ending },
].map((s, i) => ({ ...s, durationInFrames: DUR[i] }));

export const COIN_DURATION = TOTAL;

// 着地の音を鳴らすフレーム（シーン内）
const THUDS: Record<string, number[]> = { 左が着地: [0], 右が着地: [DUR[4] - 20], めり込み: [IMPACT_F] };
const CARD_ROWS: Record<string, number> = { 結果: 3 };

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
          {i > 0 ? <Audio src={staticFile("audio/whoosh.wav")} volume={0.3} /> : null}
          {(THUDS[name] ?? []).map((at) => (
            <Sequence key={at} from={at} layout="none">
              <Audio src={staticFile("audio/thud.wav")} volume={name === "右が着地" ? 0.35 : 0.7} />
            </Sequence>
          ))}
          {Array.from({ length: CARD_ROWS[name] ?? 0 }).map((_, r) => (
            <Sequence key={r} from={12 + r * 18} layout="none">
              <Audio src={staticFile("audio/ding.wav")} volume={0.35} />
            </Sequence>
          ))}
        </Series.Sequence>
      ))}
    </Series>
  </>
);
