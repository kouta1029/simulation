import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/google-fonts/NotoSerifJP";
import { COLORS, fontFamily as sans, SAFE } from "../checkout/theme";
import { Cam, project, V3 } from "../coin/camera";
import { DUR } from "./durations";
import { BALLOON_POLE, PUDDLE, STALL, Street3D } from "./Street3D";
import { airGone, CONSCIOUS, fmtClock, GONE } from "./world";

const { fontFamily: serif } = loadFont("normal", { weights: ["700", "900"] });
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.45, 0, 0.55, 1);

const SUN_DIR: V3 = [15, 120, 30]; // Street3D の太陽の光と同じ向き（カメラの後ろ上）

const mixCam = (a: Cam, b: Cam, k: number): Cam => {
  const m = (x: number, y: number) => x + (y - x) * k;
  return {
    pos: [m(a.pos[0], b.pos[0]), m(a.pos[1], b.pos[1]), m(a.pos[2], b.pos[2])],
    target: [m(a.target[0], b.target[0]), m(a.target[1], b.target[1]), m(a.target[2], b.target[2])],
    fov: m(a.fov, b.fov),
  };
};

/** 空：空気があれば青空、なければ真っ黒で星が見える。太陽は光の向きに合わせて置く */
const Sky: React.FC<{ t: number; cam: Cam }> = ({ t, cam }) => {
  const gone = airGone(t);
  const n = Math.hypot(...SUN_DIR);
  const sun = project(cam, [cam.pos[0] + (SUN_DIR[0] / n) * 400, cam.pos[1] + (SUN_DIR[1] / n) * 400, cam.pos[2] + (SUN_DIR[2] / n) * 400]);
  return (
    <AbsoluteFill style={{ background: gone ? "#000004" : "linear-gradient(180deg, #2F7DE0 0%, #78B6F2 45%, #CFE6FA 60%)" }}>
      {gone
        ? Array.from({ length: 140 }).map((_, i) => {
            const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
            const y = (Math.sin(i * 78.233) * 12345.678) % 1;
            const s = 1.5 + ((i * 7) % 5) * 0.6;
            return <div key={i} style={{ position: "absolute", left: Math.abs(x) * 1080, top: Math.abs(y) * 1100, width: s, height: s, borderRadius: "50%", background: "#FFFFFF", opacity: 0.5 + ((i * 13) % 10) / 20 }} />;
          })
        : null}
      {sun.visible ? (
        <div
          style={{
            position: "absolute",
            left: sun.x - 40,
            top: sun.y - 40,
            width: 80,
            height: 80,
            borderRadius: "50%",
            background: "#FFFFFF",
            boxShadow: gone ? "0 0 6px #FFFFFF" : "0 0 80px 40px rgba(255,250,220,0.8)",
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};

/** 左上の時計：空気が消えるまで／消えて／戻って */
const Clock: React.FC<{ t: number; note?: string }> = ({ t, note }) => {
  const label = t < 0 ? "空気が消えるまで" : t < GONE ? "空気が消えて" : "空気が戻った";
  const color = t < 0 ? COLORS.text : t < GONE ? "#FF6B6B" : "#7FE0A0";
  return (
    <div style={{ position: "absolute", top: SAFE.top + 70, left: SAFE.left + 10, fontFamily: serif, color, zIndex: 20, textShadow: "0 2px 10px rgba(0,0,0,0.9)" }}>
      <div style={{ fontSize: 30, fontWeight: 700 }}>{label}</div>
      <div style={{ fontSize: 76, fontWeight: 900, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{t < GONE ? fmtClock(t) : ""}</div>
      {note ? <div style={{ fontFamily: sans, fontSize: 26, fontWeight: 700, color: COLORS.sub, marginTop: 4 }}>{note}</div> : null}
    </div>
  );
};

/** 画面上部の小さなタイトル */
const SmallTitle: React.FC = () => (
  <div style={{ position: "absolute", top: SAFE.top + 10, left: 0, right: 0, textAlign: "center", fontFamily: serif, fontWeight: 700, fontSize: 32, color: COLORS.text, zIndex: 20, textShadow: "0 2px 8px #000" }}>
    もし<span style={{ color: "#7FD4FF" }}>空気</span>が1分だけ消えたら？
  </div>
);

/** 画面下の一言＋補足 */
const Bottom: React.FC<{ main: React.ReactNode; sub?: React.ReactNode; from?: number }> = ({ main, sub, from = 0 }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [from, from + 6], [0, 1], clamp);
  return (
    <div style={{ position: "absolute", top: 1020, left: SAFE.left, right: 1080 - SAFE.right, textAlign: "center", zIndex: 20, opacity: o, translate: `0 ${(1 - o) * 20}px` }}>
      <div style={{ fontFamily: serif, fontWeight: 900, fontSize: 66, color: COLORS.text, lineHeight: 1.2, textShadow: "0 3px 12px #000, 0 0 3px #000" }}>{main}</div>
      {sub ? <div style={{ fontFamily: sans, fontWeight: 700, fontSize: 32, color: "#E8ECF8", marginTop: 10, textShadow: "0 2px 8px #000, 0 0 3px #000" }}>{sub}</div> : null}
    </div>
  );
};

/** 1つのシーン：時刻は timeAt、カメラ a→b */
const Shot: React.FC<{
  a: Cam;
  b: Cam;
  dur: number;
  timeAt: (k: number) => number; // シーン内の進み具合 0〜1 → 時刻
  camAt?: (k: number) => number; // カメラの動き方を変えるとき（0〜1 → 0〜1）
  children?: (t: number, frame: number) => React.ReactNode;
}> = ({ a, b, dur, timeAt, camAt, children }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [0, dur], [0, 1], clamp);
  const t = timeAt(k);
  const cam = mixCam(a, b, ease(camAt ? camAt(k) : k));
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Sky t={t} cam={cam} />
      <AbsoluteFill>
        <Street3D cam={cam} t={t} frame={f} />
      </AbsoluteFill>
      {/* 文字を読みやすくするため、上下を少し暗く */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0) 25%, rgba(0,0,0,0) 48%, rgba(0,0,0,0.55) 70%, rgba(0,0,0,0.2) 100%)", zIndex: 5 }} />
      {children ? children(t, f) : null}
    </AbsoluteFill>
  );
};

const lin = (t0: number, t1: number) => (k: number) => t0 + (t1 - t0) * k;
// 火と車：前半はスロー（消える0.3秒前〜0.5秒）、後半で4秒まで進める
const fireTime = (k: number) => (k < 0.5 ? -0.3 + (0.8 * k) / 0.5 : 0.5 + (3.5 * (k - 0.5)) / 0.5);
/** 各シーンの時刻（シーン内の進み具合 0〜1 → 空気が消えてからの秒）。効果音の位置もここから決める */
export const SCENE_TIME = [
  lin(-DUR[0] / 30, 0),
  lin(0, 0.3),
  lin(-0.25, 0.8),
  fireTime,
  lin(4, 12),
  lin(12, 45),
  lin(60, 60 + DUR[6] / 30),
];
/** シーン i のフレーム f での時刻 */
export const timeAtFrame = (i: number, f: number) => SCENE_TIME[i](Math.min(1, Math.max(0, f / DUR[i])));

const STREET_A: Cam = { pos: [0.6, 1.7, 9], target: [0, 5, -40], fov: 62 };
const STREET_B: Cam = { pos: [0.6, 1.7, 5.5], target: [0, 5.5, -40], fov: 60 };
const SKY_UP: Cam = { pos: [0.6, 1.7, 5.5], target: [-1.5, 14, -40], fov: 64 };

// ① 冒頭：空気が消えるまでのカウントダウン
export const Hook: React.FC = () => (
  <Shot a={STREET_A} b={STREET_B} dur={DUR[0]} timeAt={SCENE_TIME[0]}>
    {(t) => (
      <>
        <Clock t={t} />
        <div style={{ position: "absolute", top: 640, left: 0, right: 0, textAlign: "center", zIndex: 20, fontFamily: serif, textShadow: "0 4px 18px #000, 0 0 4px #000" }}>
          <div style={{ fontSize: 100, fontWeight: 900, color: COLORS.text, lineHeight: 1.15 }}>
            もし<span style={{ color: "#7FD4FF" }}>空気</span>が
            <br />
            1分だけ消えたら？
          </div>
          <div style={{ fontFamily: sans, fontSize: 36, fontWeight: 700, color: COLORS.text, marginTop: 20 }}>あなたは今、昼の街にいる</div>
        </div>
      </>
    )}
  </Shot>
);

// ② 空が真っ黒になり、音が消える
export const SkySound: React.FC = () => (
  <Shot a={STREET_B} b={SKY_UP} dur={DUR[1]} timeAt={SCENE_TIME[1]}>
    {(t, f) => (
      <>
        <SmallTitle />
        <Clock t={t} note="スロー" />
        {f < DUR[1] / 2 ? (
          <Bottom main="空が真っ黒になる" sub="青空は空気が日光を散らした色。昼でも星が見える" />
        ) : (
          <Bottom from={DUR[1] / 2} main="そして、音が消える" sub="音を伝える空気がない" />
        )}
      </>
    )}
  </Shot>
);

// ③ 風船がふくらんで破裂（スロー）
const BALLOON_A: Cam = { pos: [-1.8, 2.2, -5.6], target: [BALLOON_POLE.x, 2.6, BALLOON_POLE.z], fov: 50 };
const BALLOON_B: Cam = { pos: [-2.2, 2.3, -6.4], target: [BALLOON_POLE.x, 2.7, BALLOON_POLE.z], fov: 48 };
export const Balloons: React.FC = () => (
  <Shot a={BALLOON_A} b={BALLOON_B} dur={DUR[2]} timeAt={SCENE_TIME[2]}>
    {(t) => (
      <>
        <SmallTitle />
        <Clock t={t} note="同じ瞬間をスローで" />
        <Bottom main="風船は、音もなく破裂" sub="中の空気が外へ押し広げる（押し返す外の空気がない）" />
      </>
    )}
  </Shot>
);

// ④ 火が消え、車のエンジンが止まる
const FIRE_A: Cam = { pos: [-3.0, 2.2, -14.8], target: [STALL.x + 0.3, 1.2, STALL.z], fov: 48 };
const FIRE_B: Cam = { pos: [-1.2, 2.6, -6.5], target: [-1.5, 0.8, -40], fov: 58 };
// 前半はスロー（消える0.3秒前〜0.5秒）、後半で4秒まで進める

export const FireCar: React.FC = () => (
  <Shot a={FIRE_A} b={FIRE_B} dur={DUR[3]} timeAt={SCENE_TIME[3]} camAt={(k) => Math.max(0, (k - 0.5) / 0.5)}>
    {(t) => (
      <>
        <SmallTitle />
        <Clock t={t} note={t < 0.5 ? "同じ瞬間をスローで" : undefined} />
        <Bottom main={t < 1.6 ? "火が消える" : "車のエンジンも止まる"} sub="燃やすための酸素がない" />
      </>
    )}
  </Shot>
);

// ⑤ あなたが意識を保てるのは約10秒
export const You: React.FC = () => (
  <Shot a={STREET_B} b={STREET_A} dur={DUR[4]} timeAt={SCENE_TIME[4]}>
    {(t) => (
      <>
        <SmallTitle />
        <Clock t={t} />
        <div style={{ position: "absolute", top: 560, left: 0, right: 0, textAlign: "center", zIndex: 20, fontFamily: serif, color: t >= CONSCIOUS ? "#FF6B6B" : COLORS.text, textShadow: "0 4px 18px #000" }}>
          <div style={{ fontSize: 40, fontWeight: 700 }}>意識を保てるのは あと</div>
          <div style={{ fontSize: 150, fontWeight: 900, lineHeight: 1 }}>{Math.max(0, Math.ceil(CONSCIOUS - t))}秒</div>
        </div>
        <Bottom main="息は止めずに、吐き出す" sub="止めると、ふくらむ肺の空気で肺が傷つく（NASAの資料などで意識は約9〜12秒）" />
      </>
    )}
  </Shot>
);

// ⑥ 水たまりが沸騰し、やがて凍る（早送り）
const PUDDLE_A: Cam = { pos: [PUDDLE.x + 1.2, 1.5, PUDDLE.z + 2.2], target: [PUDDLE.x, 0.1, PUDDLE.z], fov: 46 };
const PUDDLE_B: Cam = { pos: [PUDDLE.x + 0.8, 1.1, PUDDLE.z + 1.5], target: [PUDDLE.x, 0.1, PUDDLE.z], fov: 44 };
export const Puddle: React.FC = () => (
  <Shot a={PUDDLE_A} b={PUDDLE_B} dur={DUR[5]} timeAt={SCENE_TIME[5]}>
    {(t) => (
      <>
        <SmallTitle />
        <Clock t={t} note="早送り" />
        <Bottom main={t < 22 ? "20℃なのに沸騰" : "そして、凍りはじめる"} sub={t < 22 ? "水を押さえつける空気の重さがない" : "蒸発するときに熱をうばわれる"} />
      </>
    )}
  </Shot>
);

// ⑦ 60秒後、空気が戻る
export const Back: React.FC = () => (
  <Shot a={SKY_UP} b={STREET_A} dur={DUR[6]} timeAt={SCENE_TIME[6]}>
    {(t) => (
      <>
        <SmallTitle />
        <Clock t={t} />
        <Bottom main="60秒後、空気が戻る" sub="犬の実験では、90秒以内なら回復した" />
        <div style={{ position: "absolute", top: 560, left: 0, right: 0, textAlign: "center", zIndex: 20, fontFamily: serif, fontWeight: 900, fontSize: 60, color: COLORS.yellow, textShadow: "0 4px 16px #000", opacity: interpolate(t, [62.5, 62.9], [0, 1], clamp) }}>
          一番こわいのは？
          <div style={{ fontFamily: sans, fontSize: 34, color: COLORS.text, fontWeight: 700 }}>{"①真っ黒な空　②音のない世界　③10秒"}</div>
          <div style={{ fontFamily: sans, fontSize: 30, color: COLORS.text, fontWeight: 700, marginTop: 6 }}>コメントで教えて</div>
        </div>
      </>
    )}
  </Shot>
);
