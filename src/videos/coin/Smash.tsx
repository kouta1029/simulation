import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS, fontFamily, SAFE } from "../checkout/theme";
import { Cam, project, V3 } from "./camera";
import { BLOCK, Chip, Lab3D, LabCoin } from "./Lab3D";
import { COINS, DENT_AIR, DENT_VAC, FOAM_FORCE, kmh, V_VAC, VT } from "./physics";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const SLOW = 100; // 100倍スロー
const FPS = 30;
export const CAM: Cam = { pos: [0.02, 0.101, 0.86], target: [0.02, 0.076, 0], fov: 38 };
const START_Y = 0.2; // 画面に入ってくる高さ [m]

export const SIDES = [
  { key: "vac", cx: -0.07, v: V_VAC, dent: DENT_VAC, color: COLORS.a, title: "空気なし" },
  { key: "air", cx: 0.07, v: VT, dent: DENT_AIR, color: COLORS.b, title: "空気あり" },
] as const;

/** 当たってからの深さ：一定の抵抗（圧縮強さ×面積）で減速して止まる */
const depthAt = (v: number, maxD: number, tau: number) => {
  if (tau <= 0) return 0;
  const a = FOAM_FORCE / COINS.yen1.mass;
  const tStop = v / a;
  return tau >= tStop ? maxD : Math.min(maxD, v * tau - 0.5 * a * tau * tau);
};

export const fmtDepth = (d: number) => (d >= 0.01 ? `${(d * 100).toFixed(1)}cm` : `${(d * 1000).toFixed(1)}mm`);

const rnd = (i: number) => {
  const x = Math.sin(i * 91.7 + 13.1) * 43758.5453;
  return x - Math.floor(x);
};

/** 飛び散る発泡スチロールのかけら（見た目の演出。数や飛び方は計算していない） */
const chipsAt = (cx: number, since: number): Chip[] => {
  const t = since / FPS;
  if (t <= 0 || t > 1.5) return [];
  return Array.from({ length: 16 }).map((_, i) => {
    const ang = (rnd(i) - 0.5) * 2.4;
    const sp = 0.25 + rnd(i + 30) * 0.35;
    const y = Math.max(0.002, BLOCK.h + Math.cos(ang) * sp * t - 0.5 * 2.2 * t * t);
    return { x: cx + Math.sin(ang) * sp * t, y, z: -0.01 + (rnd(i + 60) - 0.5) * 0.4 * t, s: 0.002 + rnd(i + 90) * 0.003 };
  });
};

const Ruler: React.FC<{ cx: number; depth: number; color: string }> = ({ cx, depth, color }) => {
  const x = cx + 0.017;
  const p = (y: number) => project(CAM, [x, y, 0.001] as V3);
  const top = p(BLOCK.h);
  const ticks = Array.from({ length: 11 }).map((_, i) => ({ i, q: p(BLOCK.h - i * 0.01) }));
  const bar = p(BLOCK.h - depth);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, zIndex: 12 }}>
      <line x1={top.x} y1={top.y} x2={ticks[10].q.x} y2={ticks[10].q.y} stroke="#0B1026" strokeWidth={4} />
      {ticks.map(({ i, q }) => (
        <g key={i}>
          <line x1={q.x} y1={q.y} x2={q.x + (i % 5 === 0 ? 26 : 14)} y2={q.y} stroke="#0B1026" strokeWidth={i % 5 === 0 ? 4 : 2.5} />
          {i % 5 === 0 ? (
            <text x={q.x + 30} y={q.y + 9} fontFamily={fontFamily} fontWeight={900} fontSize={26} fill="#0B1026">
              {i}cm
            </text>
          ) : null}
        </g>
      ))}
      {depth > 0.002 ? <line x1={top.x - 2} y1={top.y} x2={bar.x - 2} y2={bar.y} stroke={color} strokeWidth={9} /> : null}
    </svg>
  );
};

/**
 * 発泡スチロールの台2つ（左＝空気なし、右＝空気あり）。
 * impact：その硬貨が台に当たるフレーム（シーン内）。null なら硬貨を出さない。
 */
export const FoamView: React.FC<{
  impact: { vac: number | null; air: number | null };
  hoverTen?: boolean; // 締め用：右の台の上に10円玉を浮かせる
  footnote?: React.ReactNode;
  children?: React.ReactNode;
}> = ({ impact, hoverTen = false, footnote, children }) => {
  const f = useCurrentFrame();
  const coinW = project(CAM, [0.01, BLOCK.h, 0]).x - project(CAM, [-0.01, BLOCK.h, 0]).x;
  const state = SIDES.map((s) => {
    const at = impact[s.key];
    if (at === null) return { ...s, y: 0, depth: 0, visible: false, since: -1 };
    const since = f - at;
    const y = since < 0 ? BLOCK.h + (s.v * -since) / FPS / SLOW : BLOCK.h - depthAt(s.v, s.dent, since / FPS / SLOW);
    return { ...s, y, depth: since < 0 ? 0 : BLOCK.h - y, visible: y < START_Y, since };
  });
  const coins: LabCoin[] = state.filter((s) => s.visible).map((s) => ({ x: s.cx, y: s.y + 0.00075, tilt: 0 }));
  const tenY = BLOCK.h + 0.025 + 0.003 * Math.sin(f * 0.15);
  if (hoverTen) coins.push({ x: SIDES[1].cx, y: tenY, tilt: 0.5, ten: true });
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #2B3566 0%, #0B1026 75%)" }} />
      <AbsoluteFill>
        <Lab3D
          cam={CAM}
          blocks={state.map((s) => ({ cx: s.cx, dent: s.depth }))}
          coins={coins}
          chips={state[0].since > 0 ? chipsAt(SIDES[0].cx, state[0].since) : []}
        />
      </AbsoluteFill>
      {state.map((s) => {
        const lab = project(CAM, [s.cx, BLOCK.h, 0]);
        const coinP = project(CAM, [s.cx, s.y, 0]);
        const trail =
          s.since < 0 && s.visible ? project(CAM, [s.cx, Math.min(START_Y, s.y + (s.v / FPS / SLOW) * 1.5), 0]) : null;
        const shown = s.since >= 0 ? interpolate(s.since, [6, 12], [0, 1], clamp) : 0;
        const pending = impact[s.key] === null;
        return (
          <React.Fragment key={s.key}>
            {trail ? (
              <div
                style={{
                  position: "absolute",
                  left: coinP.x - 30,
                  top: trail.y,
                  width: 60,
                  height: Math.max(0, coinP.y - trail.y),
                  background: `linear-gradient(180deg, transparent, ${s.color})`,
                  opacity: 0.7,
                  zIndex: 11,
                }}
              />
            ) : null}
            <div
              style={{
                position: "absolute",
                left: lab.x - 220,
                width: 440,
                top: lab.y - 215,
                textAlign: "center",
                fontFamily,
                zIndex: 13,
                textShadow: "0 3px 8px rgba(0,0,0,0.9)",
                opacity: hoverTen && s.key === "air" ? 0 : 1,
              }}
            >
              <div style={{ display: "inline-block", fontWeight: 900, fontSize: 34, color: "#0B1026", background: s.color, borderRadius: 10, padding: "0 14px" }}>
                {s.title}
              </div>
              <div style={{ fontWeight: 900, fontSize: 44, color: COLORS.text }}>時速{Math.round(kmh(s.v))}km</div>
              <div style={{ fontWeight: 900, fontSize: 56, color: pending ? COLORS.sub : s.color, opacity: pending ? 1 : shown, lineHeight: 1.1 }}>
                {pending ? "？" : fmtDepth(s.dent)}
                {pending ? null : <span style={{ fontSize: 34 }}>{s.key === "vac" ? " めり込む" : " へこむ"}</span>}
              </div>
            </div>
            <Ruler cx={s.cx} depth={s.depth} color={s.color} />
            {s.visible ? (
              // 硬貨は横から見ると厚さ1.5mmの線にしか見えないので、色の縁取りで目立たせる
              <div
                style={{
                  position: "absolute",
                  left: coinP.x - coinW / 2,
                  top: coinP.y - 9,
                  width: coinW,
                  height: 12,
                  borderRadius: 6,
                  background: "linear-gradient(180deg, #FFFFFF, #AEB4C2)",
                  border: `3px solid ${s.color}`,
                  boxShadow: `0 0 16px ${s.color}`,
                  zIndex: 12,
                }}
              />
            ) : null}
          </React.Fragment>
        );
      })}
      <div
        style={{
          position: "absolute",
          top: 1196,
          left: SAFE.left,
          right: 1080 - SAFE.right,
          textAlign: "center",
          fontFamily,
          fontWeight: 700,
          fontSize: 24,
          color: COLORS.sub,
          lineHeight: 1.35,
          zIndex: 13,
        }}
      >
        {footnote ?? (
          <>
            高さ300mから・100倍スロー｜深さは計算の目安
            <br />
            （発泡スチロール 密度20kg/m³・圧縮強さ100kPaと仮定）
          </>
        )}
      </div>
      {children}
    </AbsoluteFill>
  );
};
