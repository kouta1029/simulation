import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Caption } from "../checkout/components";
import { COLORS, fontFamily, SAFE } from "../checkout/theme";
import { Cam, project, V3 } from "./camera";
import { City3D, CoinState } from "./City3D";
import { DROP_RATE, DROP_FRAMES, VOICE_CREDIT } from "./durations";
import { CoinTag, DropClock, Ghosts, Impact } from "./Overlay";
import { air, DENT_AIR, DENT_VAC, heightAt, kmh, speedAt, T_AIR, T_VAC, VT } from "./physics";
import { BLOCK } from "./Lab3D";
import { CAM, FoamView, SIDES } from "./Smash";

type Kind = "vac" | "air";
const SIDE: Record<Kind, number> = { vac: -1, air: 1 };
const COLOR: Record<Kind, string> = { vac: COLORS.a, air: COLORS.b };
const TITLE: Record<Kind, string> = { vac: "空気なし", air: "空気あり" };
const DROP_X = 50.5;
const Z = 19.5;

/** 落下中の位置 */
const dropPos = (k: Kind, t: number): V3 => [SIDE[k] * DROP_X, heightAt(k, t), Z];

// 引きの画面：地面が y=1240、屋上が y≈600 に来るように（カメラは動かさない）
const WIDE: Cam = { pos: [0, 131, 2690], target: [0, 131, 0], fov: 19 };

const flutter = (k: Kind, t: number) =>
  k === "air" ? { tilt: 0.35 * Math.sin(2 * Math.PI * 1.3 * t), spin: t * 2 } : { tilt: t * 3, spin: t * 1.5 };

const dropCoins = (t: number): CoinState[] =>
  (["vac", "air"] as Kind[]).map((k) => ({ pos: dropPos(k, t), kind: "yen1", ...flutter(k, t) }));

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

const CityFrame: React.FC<{ cam: Cam; coins: CoinState[]; children?: React.ReactNode }> = ({ cam, coins, children }) => (
  <AbsoluteFill style={{ overflow: "hidden" }}>
    <Sky />
    <AbsoluteFill>
      <City3D cam={cam} coins={coins} />
    </AbsoluteFill>
    <AbsoluteFill style={{ zIndex: 10 }}>{children}</AbsoluteFill>
    <SimLabel />
  </AbsoluteFill>
);

// 台に当たるフレーム（冒頭・空気あり）。効果音もここに合わせる
export const HIT_F = 14;

// ① 冒頭：空気なしの1円玉が発泡スチロールに突き刺さる
export const Hook: React.FC = () => (
  <FoamView impact={{ vac: HIT_F, air: null }}>
    <SimLabel />
    <Caption instant top={SAFE.top + 60} size={68} lines={["300mから1円玉", <span style={{ color: COLORS.a }}>空気がないと…</span>]} />
  </FoamView>
);

// ② 空気ありは、ほとんどへこまない
export const AirToo: React.FC = () => (
  <FoamView impact={{ vac: -200, air: HIT_F }}>
    <SimLabel />
    <Caption instant top={SAFE.top + 60} size={68} lines={[<span style={{ color: COLORS.b }}>でも実際は空気がある</span>]} />
    <Caption from={HIT_F + 20} top={SAFE.top + 145} size={56} color={COLORS.yellow} lines={[`深さの差 約${Math.round(DENT_VAC / DENT_AIR / 10) * 10}倍`]} />
  </FoamView>
);

// ③ ビルから落とす：1.5倍速で、空気なしが着地したら止める
export const Drop: React.FC = () => {
  const f = useCurrentFrame();
  const t = Math.min(T_VAC, (f / 30) * DROP_RATE);
  const landed = f >= DROP_FRAMES;
  const fAir = Math.round((1.0 / DROP_RATE) * 30);
  const cam = WIDE;
  return (
    <CityFrame cam={cam} coins={dropCoins(t)}>
      {landed ? <Impact cam={cam} pos={dropPos("vac", T_VAC)} frame={f - DROP_FRAMES} color={COLORS.a} big /> : null}
      {(["vac", "air"] as Kind[]).map((k) => {
        const pts: V3[] = [];
        for (let s = 1; s <= Math.min(t, k === "vac" ? T_VAC : T_AIR); s += 1) pts.push(dropPos(k, s));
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
              speed={`時速${Math.round(kmh(speedAt(k, t)))}km`}
              height={k === "air" && landed ? `まだ上空${Math.round(h)}m` : h <= 0 ? "着地" : undefined}
              above={h <= 0}
              pulse={k === "air" && landed ? 0.5 + 0.5 * Math.sin((f - DROP_FRAMES) * 0.35) : 0}
            />
          </React.Fragment>
        );
      })}
      {landed ? (
        <Caption from={DROP_FRAMES} top={SAFE.top + 60} size={62} lines={[<span style={{ color: COLORS.a }}>空気なし：もう着地</span>, <span style={{ color: COLORS.b }}>空気あり：まだ上空</span>]} />
      ) : (
        <Caption from={fAir} top={SAFE.top + 60} size={62} lines={[<span style={{ color: COLORS.b }}>空気あり：1秒で時速24km</span>, "そこから速くならない"]} />
      )}
      <DropClock t={t} rate={landed ? "一時停止" : `${DROP_RATE.toFixed(1)}倍速`} />
    </CityFrame>
  );
};

// ④ 理由：重さと空気の抵抗のつり合い（0.5倍速のスロー）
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
    <CityFrame cam={cam} coins={[{ pos: coin, kind: "yen1", ...flutter("air", t) }]}>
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
        <div style={{ fontWeight: 700, fontSize: 30, color: COLORS.sub }}>落としてから{t.toFixed(1)}秒（0.5倍速）</div>
      </div>
    </CityFrame>
  );
};

// ⑤ 締め：同じ台の上に10円玉。冒頭の画面に戻ってループ
export const Ending: React.FC = () => (
  <FoamView
    impact={{ vac: null, air: null }}
    hoverTen
    footnote={
      <span style={{ color: COLORS.text, fontSize: 26 }}>
        ※人のいる場所で物を落とすのは危険。絶対にマネしないで
        <br />
        <span style={{ color: COLORS.sub, fontSize: 22 }}>{VOICE_CREDIT}</span>
      </span>
    }
  >
    <SimLabel />
    <Caption instant top={SAFE.top + 60} size={68} lines={["じゃあ10円玉なら？", <span style={{ color: COLORS.yellow }}>予想はコメントで</span>]} />
    <TenLabel />
  </FoamView>
);

/** 右の台（空気あり）の上に浮かせた10円玉の札 */
const TenLabel: React.FC = () => {
  const p = project(CAM, [SIDES[1].cx, BLOCK.h + 0.025, 0]);
  return (
    <div style={{ position: "absolute", left: p.x - 220, width: 440, top: p.y - 190, textAlign: "center", fontFamily, zIndex: 13, textShadow: "0 3px 8px #000" }}>
      <div style={{ display: "inline-block", fontWeight: 900, fontSize: 34, color: "#0B1026", background: "#E0915A", borderRadius: 10, padding: "0 14px" }}>
        10円玉
      </div>
      <div style={{ fontWeight: 900, fontSize: 44, color: COLORS.text }}>4.5倍重い</div>
    </div>
  );
};
