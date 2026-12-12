import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Background, Caption, SimLabel } from "../components";
import { mc1, mc2, peakTime1, run1, run2, RUN_SECONDS } from "../data";
import { COLORS } from "../theme";
import { DUR, VOICE_CREDIT } from "../durations";
import { fontFamily } from "../theme";
import { Clock, ResultCard, TwoStores } from "./shared";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// 1フレームあたりのシミュレーション時間
export const RUN_FRAMES = 300; // 30分を10秒で（180倍速）
const RUN_SPEED = RUN_SECONDS / (RUN_FRAMES / 30);
const SMOOTH_RUN = 0.25 * RUN_SPEED; // 0.25秒ぶんをならす

const Part1Stores: React.FC<{ t: number; smooth: number; dim?: number; showStats?: boolean }> = (p) => (
  <TwoStores
    a={run1.a}
    b={run1.b}
    regA={1}
    regB={4}
    labelA="レジ1台"
    labelB="レジ4台"
    {...p}
  />
);

const Part2Stores: React.FC<{ t: number; smooth: number; dim?: number; showStats?: boolean }> = (p) => (
  <TwoStores
    a={run2.a}
    b={run2.b}
    regA={4}
    regB={4}
    singleB
    labelA="4台・好きな列へ"
    labelB="4台・1列に並ぶ"
    {...p}
  />
);

const Frame: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill>
    <Background />
    {children}
    <SimLabel />
  </AbsoluteFill>
);

/** 冒頭フック：1台の行列が一番長いところから、ゆっくり動かす */
const hookT = (frame: number) => peakTime1 + frame * (20 / 30);

const HookStores: React.FC<{ frame: number }> = ({ frame }) => (
  <Part1Stores t={hookT(frame)} smooth={0.25 * 20} showStats={false} />
);

export const Hook: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Frame>
      <HookStores frame={f} />
      <Caption lines={["レジを4倍にすると", <span style={{ color: COLORS.yellow }}>待ち時間は何分の1？</span>]} size={76} />
    </Frame>
  );
};

export const Expect: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Frame>
      <HookStores frame={f + DUR[0]} />
      <Caption lines={["ふつうに考えたら", <span style={{ color: COLORS.yellow }}>「4分の1」？</span>]} size={84} />
    </Frame>
  );
};

export const Run1: React.FC = () => {
  const f = useCurrentFrame();
  const t = (f / RUN_FRAMES) * RUN_SECONDS;
  return (
    <Frame>
      <Part1Stores t={t} smooth={SMOOTH_RUN} />
      <Clock t={t} speed={RUN_SPEED} />
      <Caption lines={["同じ客を流して比べる"]} size={68} />
    </Frame>
  );
};

const ratio1 = mc1.a.mean / mc1.b.mean;
const ratioLabel = (r: number) => {
  const rounded = r >= 100 ? Math.round(r / 10) * 10 : Math.round(r);
  return `約${rounded}分の1`;
};

export const Result1: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Frame>
      <Part1Stores t={RUN_SECONDS} smooth={0} dim={0.85} />
      <ResultCard
        labelA="1台"
        labelB="4台"
        rows={[
          { label: "平均待ち", a: mc1.a.mean, b: mc1.b.mean },
          { label: "最長待ち", a: mc1.a.max, b: mc1.b.max },
        ]}
        note="1時間に50人・30分間を1000回シミュレーションした平均"
        opacity={interpolate(f, [0, 8], [0, 1], clamp)}
      />
      <Caption lines={["4分の1どころか"]} size={80} />
      <Caption lines={[<span style={{ color: COLORS.yellow }}>{ratioLabel(ratio1)}</span>]} size={96} from={20} top={460} />
    </Frame>
  );
};

export const Setup2: React.FC = () => (
  <Frame>
    <Part2Stores t={0} smooth={0} showStats={false} />
    <Caption lines={["じゃあ4台なら", <span style={{ color: COLORS.yellow }}>どう並ぶのが速い？</span>]} size={76} />
  </Frame>
);

export const Run2: React.FC = () => {
  const f = useCurrentFrame();
  const t = (f / RUN_FRAMES) * RUN_SECONDS;
  return (
    <Frame>
      <Part2Stores t={t} smooth={SMOOTH_RUN} />
      <Clock t={t} speed={RUN_SPEED} />
      <Caption lines={["混雑時：1時間に200人"]} size={68} />
    </Frame>
  );
};

const maxRatio2 = mc2.a.max / mc2.b.max;
const maxLabel =
  maxRatio2 > 1.8 && maxRatio2 < 2.2 ? "最長待ちが約半分に" : `最長待ちが${ratioLabel(maxRatio2)}に`;

export const Result2: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Frame>
      <Part2Stores t={RUN_SECONDS} smooth={0} dim={0.85} />
      <ResultCard
        labelA="好きな列へ"
        labelB="1列に並ぶ"
        rows={[
          { label: "平均待ち", a: mc2.a.mean, b: mc2.b.mean },
          { label: "最長待ち", a: mc2.a.max, b: mc2.b.max },
        ]}
        note="1時間に200人・30分間を1000回シミュレーションした平均"
        opacity={interpolate(f, [0, 8], [0, 1], clamp)}
      />
      <Caption lines={["1列に並ぶと"]} size={80} />
      <Caption lines={[<span style={{ color: COLORS.yellow }}>{maxLabel}</span>]} size={84} from={20} top={460} />
    </Frame>
  );
};

/** 締め：問いかけのあと冒頭の画面に戻してループさせる */
export const Ending: React.FC = () => {
  const f = useCurrentFrame();
  const back = interpolate(f, [DUR[7] - 16, DUR[7] - 1], [0, 1], clamp);
  return (
    <Frame>
      <div style={{ position: "absolute", inset: 0, opacity: 1 - back }}>
        <Part2Stores t={RUN_SECONDS} smooth={0} dim={0.7} showStats={false} />
        <Caption lines={["あなたの近所の店は", <span style={{ color: COLORS.yellow }}>何列？</span>]} size={80} />
        <div style={{ position: "absolute", top: 1180, left: 0, right: 0, textAlign: "center", fontFamily, fontWeight: 500, fontSize: 28, color: COLORS.sub }}>
          {VOICE_CREDIT}
        </div>
      </div>
      <div style={{ position: "absolute", inset: 0, opacity: back }}>
        <HookStores frame={0} />
      </div>
    </Frame>
  );
};
