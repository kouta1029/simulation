import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { Caption } from "../checkout/components";
import { ResultCard } from "../checkout/scenes/shared";
import { COLORS, fontFamily, SAFE } from "../checkout/theme";
import { Cam, dolly, project, V3 } from "./camera";
import { City3D, CoinState } from "./City3D";
import { DROP_RATE, DUR, VOICE_CREDIT } from "./durations";
import { CoinTag, DropClock, Ghosts, Impact } from "./Overlay";
import {
  air, ENERGY_RATIO, EQUIV_DROP, heightAt, KE_AIR, KE_VAC, kmh, speedAt, T_AIR, T_VAC, VT, VT_EDGE,
} from "./physics";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.45, 0, 0.2, 1);

type Kind = "vac" | "air";
const SIDE: Record<Kind, number> = { vac: -1, air: 1 };
const COLOR: Record<Kind, string> = { vac: COLORS.a, air: COLORS.b };
const TITLE: Record<Kind, string> = { vac: "空気なし", air: "空気あり" };
const DROP_X = 50.5;
const Z = 19.5;

/** 屋上のふちに置いた硬貨 */
const restPos = (k: Kind): V3 => [SIDE[k] * 49.985, 300.001, Z];
/** 落下中の位置 */
const dropPos = (k: Kind, t: number): V3 => [SIDE[k] * DROP_X, heightAt(k, t), Z];

// 引きの画面：地面が y=1240、屋上が y≈600 に来るように
const WIDE: Cam = { pos: [0, 131, 2690], target: [0, 131, 0], fov: 19 };
// 寄りの画面：屋上の内側から、ふちの硬貨ごしに300m下の街を見下ろす
const CLOSE: Cam = { pos: [49.925, 300.091, 19.5], target: [50.5, 299.272, 19.5], fov: 55 };

const restCoins = (kind: "yen1" | "yen10"): CoinState[] =>
  (["vac", "air"] as Kind[]).map((k) => ({ pos: restPos(k), kind, tilt: 0, spin: 0.4 }));

const flutter = (k: Kind, t: number) =>
  k === "air" ? { tilt: 0.35 * Math.sin(2 * Math.PI * 1.3 * t), spin: t * 2 } : { tilt: t * 3, spin: t * 1.5 };

const dropCoins = (t: number): CoinState[] =>
  (["vac", "air"] as Kind[]).map((k) => ({ pos: dropPos(k, t), kind: "yen1", ...flutter(k, t) }));

const fmtSpeed = (v: number) => `時速${Math.round(kmh(v))}km`;
const fmtHeight = (h: number) => (h <= 0 ? "地面" : `高さ${Math.round(h)}m`);

/** 夜空（3Dの後ろに敷く） */
const Sky: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(180deg, #070B1F 0%, #111A44 40%, #2E2A66 52%, #141B3D 60%)" }} />
);

const SimLabel: React.FC = () => (
  <div
    style={{
      position: "absolute",
      top: SAFE.top + 4,
      left: SAFE.left + 15,
      padding: "6px 20px",
      borderRadius: 999,
      background: "rgba(255,255,255,0.10)",
      border: "2px solid rgba(255,255,255,0.25)",
      color: COLORS.sub,
      fontFamily,
      fontWeight: 700,
      fontSize: 28,
      zIndex: 30,
    }}
  >
    物理シミュレーション｜空気抵抗あり・なし
  </div>
);

const Frame: React.FC<{ cam: Cam; coins: CoinState[]; children?: React.ReactNode; label?: boolean }> = ({
  cam, coins, children, label = true,
}) => (
  <AbsoluteFill style={{ overflow: "hidden" }}>
    <Sky />
    <AbsoluteFill>
      <City3D cam={cam} coins={coins} />
    </AbsoluteFill>
    <AbsoluteFill style={{ zIndex: 10 }}>{children}</AbsoluteFill>
    {label ? <SimLabel /> : null}
  </AbsoluteFill>
);

/** 2枚の硬貨の札とストロボの点 */
const DropOverlay: React.FC<{ cam: Cam; t: number; pulseAir?: number; opacity?: number }> = ({ cam, t, pulseAir = 0, opacity = 1 }) => (
  <>
    {(["vac", "air"] as Kind[]).map((k) => {
      const tl = k === "vac" ? T_VAC : T_AIR;
      const pts: V3[] = [];
      for (let s = 1; s <= Math.min(t, tl); s += 1) pts.push(dropPos(k, s));
      const h = heightAt(k, t);
      return (
        <React.Fragment key={k}>
          <Ghosts cam={cam} points={pts} color={COLOR[k]} />
          <CoinTag
            cam={cam}
            pos={dropPos(k, t)}
            color={COLOR[k]}
            side={k === "vac" ? "left" : "right"}
            title={TITLE[k]}
            speed={t > 0 ? fmtSpeed(speedAt(k, t)) : undefined}
            height={fmtHeight(h)}
            pulse={k === "air" ? pulseAir : 0}
            opacity={opacity}
            above={h <= 0}
          />
        </React.Fragment>
      );
    })}
  </>
);

const Two: React.FC<{ a: React.ReactNode; b: React.ReactNode }> = ({ a, b }) => (
  <>
    <span style={{ color: COLORS.a }}>{a}</span>
    {"　"}
    <span style={{ color: COLORS.b }}>{b}</span>
  </>
);

// ① 冒頭フック：屋上のふちの1円玉 → 一気に引いて300mの高さを見せる
export const HookView: React.FC<{ k: number; kind: "yen1" | "yen10" }> = ({ k, kind }) => {
  const cam = dolly(CLOSE, WIDE, k);
  return (
    <Frame cam={cam} coins={restCoins(kind)}>
      {(["vac", "air"] as Kind[]).map((s) => (
        <CoinTag
          key={s}
          cam={cam}
          pos={restPos(s)}
          color={kind === "yen10" ? "#E0915A" : "#E8ECF4"}
          side={s === "vac" ? "left" : "right"}
          title={kind === "yen10" ? "10円玉" : "1円玉"}
          height="高さ300m"
          opacity={interpolate(k, [0.93, 1], [0, 1], clamp)}
        />
      ))}
    </Frame>
  );
};

export const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const k = interpolate(f, [36, DUR[0] - 6], [0, 1], { ...clamp, easing: ease });
  return (
    <>
      <HookView k={k} kind="yen1" />
      <Caption instant top={SAFE.top + 56} size={70} lines={["300mから1円玉", <span style={{ color: COLORS.yellow }}>当たったら危ない？</span>]} />
    </>
  );
};

// ② 条件：左は空気なし、右は空気あり
export const Setup: React.FC = () => (
  <Frame cam={WIDE} coins={dropCoins(0)}>
    <DropOverlay cam={WIDE} t={0} />
    <Caption top={SAFE.top + 60} size={62} lines={[<Two a="左：空気なし" b="右：空気あり" />, "同時に落とす"]} />
  </Frame>
);

// ③ 落下：1.5倍速で、空気なしが着地するまで
export const Drop: React.FC = () => {
  const f = useCurrentFrame();
  const t = (f / 30) * DROP_RATE;
  const fAir = Math.round((1.2 / DROP_RATE) * 30); // 空気ありがほぼ頭打ちになるころ
  const fVac = Math.round((3.8 / DROP_RATE) * 30);
  return (
    <Frame cam={WIDE} coins={dropCoins(t)}>
      <DropOverlay cam={WIDE} t={t} />
      <Caption from={fAir} top={SAFE.top + 60} size={56} color={COLORS.b} lines={["空気あり：すぐ時速24kmで頭打ち"]} />
      <Caption from={fVac} top={SAFE.top + 130} size={56} color={COLORS.a} lines={["空気なし：どんどん加速"]} />
      <DropClock t={t} rate={`${DROP_RATE.toFixed(1)}倍速`} />
    </Frame>
  );
};

// ④ 空気なしが着地した瞬間で止める
export const Landed: React.FC = () => {
  const f = useCurrentFrame();
  const swap = Math.round(DUR[3] * 0.6);
  const pulse = f > swap ? 0.5 + 0.5 * Math.sin((f - swap) * 0.35) : 0;
  return (
    <Frame cam={WIDE} coins={dropCoins(T_VAC)}>
      <Impact cam={WIDE} pos={dropPos("vac", T_VAC)} frame={f} color={COLORS.a} big />
      <DropOverlay cam={WIDE} t={T_VAC} pulseAir={pulse} />
      {f < swap ? (
        <Caption top={SAFE.top + 60} size={62} lines={[<span style={{ color: COLORS.a }}>空気なし：7.8秒で着地</span>, "時速276km＝新幹線なみ"]} />
      ) : (
        <Caption from={swap} top={SAFE.top + 60} size={62} lines={[<span style={{ color: COLORS.b }}>空気あり：まだ上空</span>, `${Math.round(heightAt("air", T_VAC))}m`]} />
      )}
      <DropClock t={T_VAC} rate="一時停止" />
    </Frame>
  );
};

// ⑤ 空気ありを早送りして着地まで
export const AirLands: React.FC = () => {
  const f = useCurrentFrame();
  const run = DUR[4] - 20;
  const t = interpolate(f, [0, run], [T_VAC, T_AIR], clamp);
  const rate = (T_AIR - T_VAC) / (run / 30);
  const landF = run;
  return (
    <Frame cam={WIDE} coins={dropCoins(t)}>
      <Impact cam={WIDE} pos={dropPos("air", T_AIR)} frame={f - landF} color={COLORS.b} />
      <DropOverlay cam={WIDE} t={t} />
      <Caption top={SAFE.top + 60} size={62} lines={[<span style={{ color: COLORS.b }}>空気あり：{Math.round(T_AIR)}秒で着地</span>, "最後まで時速24km"]} />
      <DropClock t={t} rate={`約${Math.round(rate)}倍速`} />
    </Frame>
  );
};

// ⑥ 結果
export const Result: React.FC = () => {
  const f = useCurrentFrame();
  const kj = (j: number) => (j >= 0.1 ? `${j.toFixed(1)}J` : `${j.toFixed(3)}J`);
  return (
    <Frame cam={WIDE} coins={dropCoins(T_AIR)}>
      <AbsoluteFill style={{ background: "rgba(5,8,24,0.45)", zIndex: 15 }} />
      <Caption instant top={SAFE.top + 60} size={60} lines={["1円玉・高さ300m"]} />
      <ResultCard
        frame={f}
        labelA="空気なし"
        labelB="空気あり"
        rows={[
          { label: "着地まで", a: `${T_VAC.toFixed(1)}秒`, b: `${Math.round(T_AIR)}秒` },
          { label: "着地の速さ", a: `${Math.round(kmh(speedAt("vac", T_VAC)))}km/h`, b: `${Math.round(kmh(VT))}km/h` },
          { label: "勢い", a: kj(KE_VAC), b: kj(KE_AIR) },
        ]}
        notes={[
          `勢いは約${Math.round(ENERGY_RATIO / 10) * 10}分の1`,
          `＝${EQUIV_DROP.toFixed(1)}mから落としたのと同じ速さ`,
        ]}
      />
      <div
        style={{
          position: "absolute",
          top: 1120,
          left: SAFE.left,
          right: 1080 - SAFE.right,
          textAlign: "center",
          fontFamily,
          fontWeight: 700,
          fontSize: 26,
          color: COLORS.sub,
          zIndex: 20,
          background: "rgba(8,12,32,0.85)",
          borderRadius: 16,
          padding: "8px 0",
          opacity: interpolate(f, [70, 80], [0, 1], clamp),
        }}
      >
        ※面を下にしてひらひら落ちる場合の計算。
        <br />
        横向きのまま落ちても最大で時速約{Math.round(kmh(VT_EDGE))}km
      </div>
    </Frame>
  );
};

// ⑦ 理由：重さと空気の抵抗のつり合い（0.5倍速のスロー）
export const Why: React.FC = () => {
  const f = useCurrentFrame();
  const t = (f / 30) * 0.5;
  const v = air.speed(t);
  const ratio = (v / VT) ** 2; // 抵抗は速さの2乗に比例。終端速度で重さと等しい
  const coin = dropPos("air", t);
  // ビル側から外（街の方）を向いて、硬貨を少し上から見る
  const cam: Cam = { pos: [coin[0] - 0.11, coin[1] + 0.07, coin[2]], target: coin, fov: 40 };
  const c = project(cam, coin);
  const L = 220;
  const up = L * ratio;
  const balanced = ratio > 0.97;
  return (
    <Frame cam={cam} coins={[{ pos: coin, kind: "yen1", ...flutter("air", t) }]}>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, zIndex: 12 }}>
        <defs>
          {["w", "d"].map((id) => (
            <marker key={id} id={id} markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 z" fill={id === "w" ? COLORS.yellow : COLORS.b} />
            </marker>
          ))}
        </defs>
        <line x1={c.x} y1={c.y + 100} x2={c.x} y2={c.y + 100 + L - 40} stroke={COLORS.yellow} strokeWidth={22} markerEnd="url(#w)" />
        {up > 40 ? (
          <line x1={c.x} y1={c.y - 100} x2={c.x} y2={c.y - 100 - up + 40} stroke={COLORS.b} strokeWidth={22} markerEnd="url(#d)" />
        ) : null}
      </svg>
      <div style={{ position: "absolute", right: 1080 - c.x + 36, top: c.y + 100 + L / 2 - 30, fontFamily, fontWeight: 900, fontSize: 46, color: COLORS.yellow, zIndex: 13, textShadow: "0 3px 8px #000" }}>
        重さ
      </div>
      <div style={{ position: "absolute", left: c.x + 36, top: c.y - 100 - Math.max(up, 60) / 2 - 30, whiteSpace: "nowrap", fontFamily, fontWeight: 900, fontSize: 46, color: COLORS.b, zIndex: 13, textShadow: "0 3px 8px #000", opacity: up > 40 ? 1 : 0 }}>
        空気の抵抗
      </div>
      <Caption instant top={SAFE.top + 60} size={58} lines={["軽くて平たいから", "抵抗がすぐ重さとつり合う"]} />
      <div style={{ position: "absolute", top: 510, left: 0, right: 0, textAlign: "center", fontFamily, zIndex: 13, textShadow: "0 3px 8px #000" }}>
        <div style={{ fontWeight: 900, fontSize: 60, color: COLORS.text, fontVariantNumeric: "tabular-nums" }}>
          時速{kmh(v).toFixed(1)}km
          {balanced ? <span style={{ color: COLORS.calm }}>（一定）</span> : null}
        </div>
        <div style={{ fontWeight: 700, fontSize: 30, color: COLORS.sub }}>
          落としてから{t.toFixed(1)}秒（0.5倍速）
        </div>
      </div>
    </Frame>
  );
};

// ⑧ 締め：10円玉で冒頭の画面に戻る（ループ）
export const Ending: React.FC = () => {
  const f = useCurrentFrame();
  const k = interpolate(f, [6, DUR[7] - 4], [1, 0], { ...clamp, easing: ease });
  return (
    <>
      <HookView k={k} kind="yen10" />
      <Caption top={SAFE.top + 56} size={70} lines={["じゃあ10円玉なら？", <span style={{ color: COLORS.yellow }}>予想はコメントで</span>]} />
      <div
        style={{
          position: "absolute",
          top: 1196,
          left: SAFE.left,
          right: 1080 - SAFE.right,
          textAlign: "center",
          fontFamily,
          fontWeight: 700,
          fontSize: 28,
          color: COLORS.text,
          textShadow: "0 3px 8px #000",
          lineHeight: 1.4,
        }}
      >
        ※人のいる場所で物を落とすのは危険。絶対にマネしないで
        <div style={{ fontSize: 24, color: COLORS.sub }}>{VOICE_CREDIT}</div>
      </div>
    </>
  );
};

