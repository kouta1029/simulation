import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { COLORS, fontFamily as sans } from "../checkout/theme";
import { Cam, project } from "../coin/camera";
import { Bottom, Clock, Shade, serif, SmallTitle } from "../street/ui";
import { DUR } from "./durations";
import { Globe } from "./Globe";
import { CARS, EarthStreet3D, STALL } from "./Street3D";
import { fmtClock, kmh, looseShift, STOP, V_TOKYO } from "./world";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.45, 0, 0.55, 1);
const SPEED = `時速${Math.round(kmh(V_TOKYO) / 10) * 10}km`.replace("1360", "1,360");

const lin = (t0: number, t1: number) => (k: number) => t0 + (t1 - t0) * k;
/** 各シーンの時刻（シーン内の進み具合 0〜1 → 地面が止まってからの秒）。効果音の位置もここから決める */
export const SCENE_TIME = [
  lin(-DUR[0] / 30, 0),
  lin(0, 0.015), // 400倍スロー
  lin(0, 1), // 5倍スロー
  lin(1, 3),
  lin(3, 3),
  lin(3, 3),
  lin(3, 3),
];
export const timeAtFrame = (i: number, f: number) => SCENE_TIME[i](Math.min(1, Math.max(0, f / DUR[i])));

const mixCam = (a: Cam, b: Cam, k: number): Cam => {
  const m = (x: number, y: number) => x + (y - x) * k;
  return {
    pos: [m(a.pos[0], b.pos[0]), m(a.pos[1], b.pos[1]), m(a.pos[2], b.pos[2])],
    target: [m(a.target[0], b.target[0]), m(a.target[1], b.target[1]), m(a.target[2], b.target[2])],
    fov: m(a.fov, b.fov),
  };
};

const Title: React.FC = () => (
  <SmallTitle>
    もし<span style={{ color: "#7FD4FF" }}>地球の自転</span>が1秒だけ止まったら？
  </SmallTitle>
);

const TimeClock: React.FC<{ t: number; note?: string }> = ({ t, note }) =>
  t < 0 ? (
    <Clock label="地面が止まるまで" value={fmtClock(t)} color={COLORS.text} note={note} />
  ) : t < STOP ? (
    <Clock label="地面が止まって" value={fmtClock(t)} color="#FF6B6B" note={note} />
  ) : (
    <Clock label="また回りはじめた" value={fmtClock(t)} color="#7FE0A0" note={note} />
  );

const MorningSky: React.FC = () => <AbsoluteFill style={{ background: "linear-gradient(180deg, #5B8FD6 0%, #A9CBEF 45%, #F6D9B8 62%)" }} />;

const Space: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #10183A 0%, #03050F 70%)" }}>
    {Array.from({ length: 120 }).map((_, i) => {
      const x = Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1);
      const y = Math.abs((Math.sin(i * 78.233) * 12345.678) % 1);
      return <div key={i} style={{ position: "absolute", left: x * 1080, top: y * 1920, width: 2.5, height: 2.5, borderRadius: "50%", background: "#fff", opacity: 0.4 + (i % 5) / 10 }} />;
    })}
  </AbsoluteFill>
);

/** 街のシーン：時刻は timeAt、カメラ a→b */
const Shot: React.FC<{
  i: number;
  a: Cam;
  b: Cam;
  children?: (t: number, frame: number, cam: Cam) => React.ReactNode;
}> = ({ i, a, b, children }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [0, DUR[i]], [0, 1], clamp);
  const t = timeAtFrame(i, f);
  const cam = mixCam(a, b, ease(k));
  // 地面が止まった瞬間の揺れ（地面に固定したカメラも一緒に揺さぶられる）
  const jolt = i === 1 ? Math.max(0, 1 - f / 12) : 0;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <MorningSky />
      <AbsoluteFill style={{ translate: `${Math.sin(f * 2.7) * 26 * jolt}px ${Math.cos(f * 3.3) * 18 * jolt}px`, scale: String(1 + 0.04 * jolt) }}>
        <EarthStreet3D cam={cam} t={t} frame={f} />
      </AbsoluteFill>
      <Shade />
      {children ? children(t, f, cam) : null}
    </AbsoluteFill>
  );
};

// 通りの手前（東）から、西を向いた地面に固定したカメラ
const GROUND_A: Cam = { pos: [0.6, 1.7, 9], target: [0, 4.5, -40], fov: 62 };
const GROUND_B: Cam = { pos: [0.6, 1.7, 7.5], target: [0, 4.8, -40], fov: 60 };
// 上空から。東（+z）が画面の下
const AIR_A: Cam = { pos: [0, 430, 250], target: [0, 0, 165], fov: 60 };
const AIR_B: Cam = { pos: [0, 445, 262], target: [0, 0, 172], fov: 60 };

/** 上空から見たときの、車と屋台の印（実物は小さすぎて見えないため） */
const Markers: React.FC<{ cam: Cam; t: number; label: (shift: number) => string }> = ({ cam, t, label }) => {
  const dz = looseShift(t);
  const items = [...CARS.map((c) => ({ x: c.x, z: c.z, color: c.color })), { x: STALL.x, z: STALL.z, color: "#E63946" }];
  const lead = project(cam, [0, 0, -10 + dz]);
  const from = project(cam, [0, 0, -10]);
  return (
    <AbsoluteFill style={{ zIndex: 12 }}>
      {/* もとの場所から今の場所までの線 */}
      {dz > 1 ? (
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          <line x1={from.x + 90} y1={from.y} x2={lead.x + 90} y2={lead.y} stroke={COLORS.yellow} strokeWidth={6} strokeDasharray="14 10" />
          <circle cx={from.x + 90} cy={from.y} r={8} fill={COLORS.yellow} />
        </svg>
      ) : null}
      {items.map((it, k) => {
        const p = project(cam, [it.x, 1, it.z + dz]);
        return <div key={k} style={{ position: "absolute", left: p.x - 14, top: p.y - 14, width: 28, height: 28, borderRadius: "50%", background: it.color, border: "3px solid #fff", boxShadow: "0 0 10px rgba(0,0,0,0.6)" }} />;
      })}
      <div style={{ position: "absolute", left: lead.x + 120, top: Math.min(lead.y - 40, 880), fontFamily: serif, fontWeight: 900, fontSize: 52, color: COLORS.yellow, textShadow: "0 3px 10px #000", whiteSpace: "nowrap" }}>
        {label(dz)}
      </div>
    </AbsoluteFill>
  );
};

// ① 冒頭
export const Hook: React.FC = () => (
  <Shot i={0} a={GROUND_A} b={GROUND_B}>
    {(t) => (
      <>
        <TimeClock t={t} />
        <div style={{ position: "absolute", top: 600, left: 0, right: 0, textAlign: "center", zIndex: 20, fontFamily: serif, textShadow: "0 4px 18px #000, 0 0 4px #000" }}>
          <div style={{ fontSize: 92, fontWeight: 900, color: COLORS.text, lineHeight: 1.18 }}>
            もし<span style={{ color: "#7FD4FF" }}>地球の自転</span>が
            <br />
            1秒だけ止まったら？
          </div>
          <div style={{ fontFamily: sans, fontSize: 36, fontWeight: 700, color: COLORS.text, marginTop: 22, lineHeight: 1.45 }}>
            あなたは今も、{SPEED}で
            <br />
            東へ動いている（東京の場合）
          </div>
        </div>
      </>
    )}
  </Shot>
);

// ② 地面だけが止まる（400倍スロー）
export const Stop: React.FC = () => (
  <Shot i={1} a={GROUND_B} b={GROUND_B}>
    {(t, f) => (
      <>
        <Title />
        <TimeClock t={t} note="400倍スロー｜地面に固定したカメラ" />
        {f < DUR[1] / 2 ? (
          <Bottom main="地面だけが、急に止まる" sub="建物は地面に固定されているので一緒に止まる" />
        ) : (
          <Bottom from={DUR[1] / 2} main="車も屋台も、東へ進む" sub={`固定されていないものは${SPEED}のまま`} />
        )}
      </>
    )}
  </Shot>
);

// ③ 上空から：1秒で約380m（5倍スロー）
export const Aerial: React.FC = () => (
  <Shot i={2} a={AIR_A} b={AIR_B}>
    {(t, _f, cam) => (
      <>
        <Title />
        <TimeClock t={t} note="5倍スロー" />
        <Markers cam={cam} t={t} label={(d) => `${Math.round(d)}m`} />
        <Bottom main="空気も一緒に、東へ" sub="音速をこえる風が吹き抜け、雷のような衝撃波（ソニックブーム）が起きる" />
      </>
    )}
  </Shot>
);

// ④ 1秒後、また回りはじめる
export const Resume: React.FC = () => (
  <Shot i={3} a={AIR_B} b={AIR_B}>
    {(t, _f, cam) => (
      <>
        <Title />
        <TimeClock t={t} />
        <Markers cam={cam} t={t} label={() => "約380m"} />
        <Bottom main="1秒後、また回りはじめる" sub="飛ばされたものは約380m東で止まる。建物も根元に大きな力を受ける" />
      </>
    )}
  </Shot>
);

// ⑤ 場所で速さがちがう
export const Places: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Space />
      <Globe frame={f} show={interpolate(f, [10, 25], [0, 1], clamp)} />
      <Title />
      <Bottom main="場所で速さがちがう" sub="地面の速さは赤道でいちばん速く、北極点では0" />
    </AbsoluteFill>
  );
};

// ⑥ その日は1秒長くなる
export const Leap: React.FC = () => {
  const f = useCurrentFrame();
  const sec = f < 45 ? 59 : 60;
  return (
    <Shot i={5} a={GROUND_A} b={GROUND_B}>
      {() => (
        <>
          <Title />
          <div style={{ position: "absolute", top: 560, left: 0, right: 0, textAlign: "center", zIndex: 20, fontFamily: serif, fontWeight: 900, textShadow: "0 4px 18px #000" }}>
            <div style={{ fontSize: 40, color: COLORS.text }}>その日の終わり</div>
            <div style={{ fontSize: 150, lineHeight: 1, color: sec === 60 ? COLORS.yellow : COLORS.text, fontVariantNumeric: "tabular-nums" }}>23:59:{sec}</div>
          </div>
          <Bottom main="その日は、1秒長くなる" sub="地球の向きが1秒おくれる。時計を合わせるには「うるう秒」が1回必要" />
        </>
      )}
    </Shot>
  );
};

// ⑦ 助かるのはどこ？
export const Ask: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Space />
      <Globe frame={f + DUR[4]} show={0} />
      <Title />
      <div style={{ position: "absolute", top: 560, left: 0, right: 0, textAlign: "center", zIndex: 20, fontFamily: serif, fontWeight: 900, textShadow: "0 4px 16px #000", opacity: interpolate(f, [5, 15], [0, 1], clamp) }}>
        <div style={{ fontSize: 92, color: COLORS.yellow }}>助かるのはどこ？</div>
        <div style={{ fontFamily: sans, fontSize: 44, color: COLORS.text, fontWeight: 900, marginTop: 24, lineHeight: 1.6 }}>
          ① 北極点
          <br />
          ② 飛行機の中
          <br />
          ③ 地下室
        </div>
        <div style={{ fontFamily: sans, fontSize: 36, color: COLORS.text, fontWeight: 700, marginTop: 24 }}>コメントで教えて</div>
      </div>
    </AbsoluteFill>
  );
};
