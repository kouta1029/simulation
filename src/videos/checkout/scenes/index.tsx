import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { Panel3D } from "../Panel3D";
import { Cam } from "../Store3D";
import { queueLength } from "../layout";
import { Background, Caption, SimLabel } from "../components";
import { mc1, mc2, peakTime1, peakTime2, PART1, run1, run2, RUN_SECONDS, utilization, zeroWaitShare1 } from "../data";
import { DUR, VOICE_CREDIT } from "../durations";
import { fmtWait } from "../sim";
import { COLORS, fontFamily, PANEL_A, PANEL_B, SAFE } from "../theme";
import { Clock, ResultCard, TwoStores } from "./shared";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// 比較の再生速度：30分間がシーンの長さにちょうど収まる倍率
// 比較1：1台の行列が一番長く続いた区間を60倍速で見せる（どの区間かは時計に表示）
const RUN1_SPEED = 60;
const RUN1_SPAN = (DUR[2] / 30) * RUN1_SPEED;
const run1Start = (() => {
  let best = 0,
    bestS = 0;
  for (let s0 = 0; s0 + RUN1_SPAN <= RUN_SECONDS; s0 += 10) {
    let sum = 0;
    for (let t = s0; t < s0 + RUN1_SPAN; t += 10) sum += queueLength(run1.a, t);
    if (sum > best) {
      best = sum;
      bestS = s0;
    }
  }
  return bestS;
})();
const simAt = (frame: number, speed: number, from = 0) =>
  Math.min(RUN_SECONDS, from + (frame / 30) * speed);

type StoreProps = { t: number; smooth: number; dim?: number; showStats?: boolean };

const Part1Stores: React.FC<StoreProps> = (p) => (
  <TwoStores a={run1.a} b={run1.b} regA={1} regB={4} labelA="レジ1台" labelB="レジ4台" {...p} />
);

const Part2Stores: React.FC<StoreProps> = (p) => (
  <TwoStores
    a={run2.a}
    b={run2.b}
    regA={4}
    regB={4}
    singleB
    labelA="4台・短い列を選ぶ"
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

/** 冒頭フック：1台の行列が一番長いところから、ゆっくり動かす（20倍速） */
const hookT = (frame: number) => peakTime1 + frame * (20 / 30);
const HookStores: React.FC<{ frame: number }> = ({ frame }) => (
  <Part1Stores t={hookT(frame)} smooth={0.25 * 20} showStats={false} />
);

/** 冒頭の画面：1台の店だけを大きく映し、行列にカメラで寄る（締めのループでも使う） */
const HookView: React.FC<{ frame: number }> = ({ frame }) => {
  const k = interpolate(frame, [0, DUR[0] - 10], [0, 1], { ...clamp, easing: Easing.bezier(0.33, 0, 0.2, 1) });
  const mix = (a: number, b: number) => a + (b - a) * k;
  const cam: Cam = {
    pos: [mix(5.2, 2.9), mix(10, 3.9), mix(10, 5.4)],
    target: [mix(4.6, 2.4), mix(0, 0.85), mix(-0.6, 0)],
    fov: mix(30, 34),
  };
  const t = hookT(frame);
  const common = {
    customers: run1.a,
    registers: 1,
    singleLine: false,
    t,
    smooth: 0.25 * 20,
    top: PANEL_A.top,
    height: PANEL_B.top + PANEL_B.height - PANEL_A.top,
    label: "レジ1台",
    color: COLORS.a,
    showStats: false,
    cam,
    extra: (
      <div style={{ fontFamily, fontWeight: 900, fontSize: 32, color: "#111", background: COLORS.yellow, borderRadius: 12, padding: "2px 14px" }}>
        いま並んでいる人 {queueLength(run1.a, t)}人
      </div>
    ),
  };
  return (
    <>
      <div style={{ position: "absolute", inset: 0 }}><Panel3D {...common} layer="3d" /></div>
      <div style={{ position: "absolute", inset: 0, zIndex: 10 }}><Panel3D {...common} layer="html" /></div>
    </>
  );
};

export const Hook: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Frame>
      <HookView frame={f} />
      <Caption instant lines={["レジを4倍にすると", <span style={{ color: COLORS.yellow }}>待ち時間は何分の1？</span>]} size={66} top={SAFE.top + 48} />
    </Frame>
  );
};

export const Expect: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Frame>
      <HookStores frame={f + DUR[0]} />
      <Caption lines={["ふつうに考えたら", <span style={{ color: COLORS.yellow }}>「4分の1」？</span>]} size={70} top={SAFE.top + 48} />
    </Frame>
  );
};

export const Run1: React.FC = () => {
  const f = useCurrentFrame();
  const t = simAt(f, RUN1_SPEED, run1Start);
  return (
    <Frame>
      <Part1Stores t={t} smooth={0.12 * RUN1_SPEED} />
      <Clock t={t} speed={RUN1_SPEED} />
      <Caption lines={["同じ客を流して比べる"]} size={68} />
    </Frame>
  );
};

const pct = (x: number) => `${Math.round(x * 100)}%`;

export const Result1: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Frame>
      {/* カードの後ろで1台の店の混雑をリプレイし続ける（静止画面を避ける） */}
      <Part1Stores t={peakTime1 - 60 + f * (30 / 30)} smooth={0.25 * 30} dim={0.6} showStats={false} />
      <ResultCard
        frame={f}
        labelA="1台"
        labelB="4台"
        rows={[
          { label: "平均待ち", a: fmtWait(mc1.a.mean), b: fmtWait(mc1.b.mean) },
          { label: "最長待ち", a: fmtWait(mc1.a.max), b: fmtWait(mc1.b.max) },
          { label: "店員の忙しさ", a: pct(utilization(PART1.perHour, 1)), b: pct(utilization(PART1.perHour, 4)) },
        ]}
        notes={[
          "開店30分・1時間50人を1000回計算した平均",
          `（4台は1000回中${Math.round(zeroWaitShare1 * 1000)}回で待ち0秒）`,
          "忙しさ＝客数×平均会計60秒÷レジ台数",
        ]}
      />
      <Caption lines={["4分の1どころか", <span style={{ color: COLORS.yellow }}>ほぼ待ちゼロ</span>]} size={70} top={SAFE.top + 48} />
    </Frame>
  );
};

/** 並び方の問い：比較2の店を60倍速で動かし始める */
const SETUP2_SPEED = 60;
const setup2End = (DUR[4] / 30) * SETUP2_SPEED;

export const Setup2: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Frame>
      <Part2Stores t={(f / 30) * SETUP2_SPEED} smooth={0.25 * SETUP2_SPEED} showStats={false} />
      <Caption lines={["じゃあ4台なら", <span style={{ color: COLORS.yellow }}>どう並ぶのが速い？</span>]} size={66} top={SAFE.top + 48} />
    </Frame>
  );
};

export const Run2: React.FC = () => {
  const f = useCurrentFrame();
  const RUN2_SPEED = Math.round((RUN_SECONDS - setup2End) / (DUR[5] / 30));
  const t = simAt(f, RUN2_SPEED, setup2End);
  return (
    <Frame>
      <Part2Stores t={t} smooth={0.12 * RUN2_SPEED} />
      <Clock t={t} speed={RUN2_SPEED} />
      <Caption lines={["混雑時：1時間に200人"]} size={68} />
    </Frame>
  );
};

const meanCut = Math.round((1 - mc2.b.mean / mc2.a.mean) * 10); // 何割へったか
const maxRatio = mc2.b.max / mc2.a.max;
const maxLabel = maxRatio > 0.45 && maxRatio < 0.55 ? "約半分" : `${Math.round(maxRatio * 100)}%`;

export const Result2: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Frame>
      {/* 背景は「短い列を選ぶ」店だけ（列ごとの差が出ている時間帯をリプレイ） */}
      <Panel3D
        customers={run2.a}
        registers={4}
        singleLine={false}
        t={peakTime2 - 60 + f}
        smooth={0.25 * 30}
        top={PANEL_A.top}
        height={PANEL_B.top + PANEL_B.height - PANEL_A.top}
        label="4台・短い列を選ぶ"
        color={COLORS.a}
        showStats={false}
        dim={0.6}
        layer="3d"
      />
      <ResultCard
        frame={f}
        labelA="短い列"
        labelB="1列"
        rows={[
          { label: "平均待ち", a: fmtWait(mc2.a.mean), b: fmtWait(mc2.b.mean) },
          { label: "最長待ち", a: fmtWait(mc2.a.max), b: fmtWait(mc2.b.max) },
        ]}
        notes={["開店30分・1時間200人を1000回計算した平均", "列の乗り換えなし・レジまで歩く時間は0とした場合"]}
      />
      <Caption lines={[`平均は約${meanCut}割減`, <span style={{ color: COLORS.yellow }}>{`最長待ちは${maxLabel}`}</span>]} size={70} top={SAFE.top + 48} />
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
        <Caption lines={["あなたの近所の店は", <span style={{ color: COLORS.yellow }}>何台で何列？</span>]} size={80} top={SAFE.top + 90} />
        <div style={{ position: "absolute", top: SAFE.top + 56, left: 0, right: 0, textAlign: "center", fontFamily, fontWeight: 700, fontSize: 28, color: COLORS.sub }}>
          {VOICE_CREDIT}
        </div>
      </div>
      <div style={{ position: "absolute", inset: 0, opacity: back }}>
        <HookView frame={0} />
      </div>
    </Frame>
  );
};
