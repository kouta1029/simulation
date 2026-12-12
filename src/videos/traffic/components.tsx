import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, fontFamily } from "./theme";

export const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

const shadow = "0 4px 0 rgba(0,0,0,0.55), 0 0 22px rgba(0,0,0,0.65)";

/** 左上：シミュレーションであることを常に明示 */
export const SimLabel: React.FC<{ text?: string }> = ({
  text = "交通シミュレーション｜計算モデルによる再現",
}) => (
  <div
    style={{
      position: "absolute",
      top: 40,
      left: 56,
      padding: "8px 22px",
      borderRadius: 999,
      background: "rgba(0,0,0,0.35)",
      border: "2px solid rgba(255,255,255,0.25)",
      color: COLORS.sub,
      fontFamily,
      fontWeight: 700,
      fontSize: 26,
    }}
  >
    {text}
  </div>
);

/** 色の凡例 */
export const Legend: React.FC<{ absorber?: boolean }> = ({ absorber }) => (
  <div
    style={{
      position: "absolute",
      top: 104,
      left: 62,
      color: COLORS.sub,
      fontFamily,
      fontWeight: 700,
      fontSize: 24,
    }}
  >
    <span style={{ color: COLORS.green }}>●</span> 流れている
    <span style={{ color: COLORS.yellow, marginLeft: 20 }}>●</span> ノロノロ
    <span style={{ color: COLORS.red, marginLeft: 20 }}>●</span> 止まっている
    {absorber ? (
      <>
        <span style={{ color: COLORS.blue, marginLeft: 20 }}>●</span>{" "}
        車間をあける車
      </>
    ) : null}
  </div>
);

/** 右上：経過時間・平均速度・止まっている台数 */
export const Hud: React.FC<{
  t: number;
  mean: number;
  stopped: number;
  speed?: string;
}> = ({ t, mean, stopped, speed }) => (
  <div
    style={{
      position: "absolute",
      top: 34,
      right: 60,
      textAlign: "right",
      color: COLORS.text,
      fontFamily,
      fontWeight: 700,
      fontVariantNumeric: "tabular-nums",
      textShadow: shadow,
      lineHeight: 1.2,
    }}
  >
    <div style={{ color: COLORS.sub, fontSize: 28 }}>
      経過 {Math.max(0, Math.floor(t))}秒{speed ? `（${speed}）` : ""}
    </div>
    <div style={{ fontSize: 60, fontWeight: 900 }}>
      平均 {mean.toFixed(0)}
      <span style={{ fontSize: 32 }}> km/h</span>
    </div>
    <div style={{ fontSize: 32, color: stopped > 0 ? COLORS.red : COLORS.sub }}>
      止まっている車 {stopped}台
    </div>
  </div>
);

/** 2つの道路を並べたときの見出しと数字（x は画面上の中心） */
export const RingLabel: React.FC<{
  x: number;
  title: string;
  mean: number;
  stopped: number;
  color?: string;
}> = ({ x, title, mean, stopped, color }) => (
  <div
    style={{
      position: "absolute",
      top: 150,
      left: x - 330,
      width: 660,
      textAlign: "center",
      color: COLORS.text,
      fontFamily,
      fontWeight: 900,
      textShadow: shadow,
      fontVariantNumeric: "tabular-nums",
    }}
  >
    <div style={{ fontSize: 52, color: color ?? COLORS.text }}>{title}</div>
    <div style={{ fontSize: 34, fontWeight: 700 }}>
      平均 {mean.toFixed(0)} km/h ・{" "}
      <span style={{ color: stopped > 0 ? COLORS.red : COLORS.sub }}>
        止まっている {stopped}台
      </span>
    </div>
  </div>
);

/** 字幕：ナレーションを文ごとに区切って、文字数に応じた時間だけ表示する */
export const Subtitle: React.FC<{ text: string; seconds: number }> = ({
  text,
  seconds,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const parts = text.match(/[^。？！…]+[。？！…]*/g) ?? [text];
  const lens = parts.map((p) => p.length);
  const total = lens.reduce((s, l) => s + l, 0);
  const t = frame / fps;
  let acc = 0;
  let idx = parts.length - 1;
  for (let i = 0; i < parts.length; i++) {
    acc += (lens[i] / total) * seconds;
    if (t < acc) {
      idx = i;
      break;
    }
  }
  if (t > seconds + 0.4) return null;
  const line = parts[idx].replace(/。$/, "");
  return (
    <div
      style={{
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        padding: "70px 160px 42px",
        background: "linear-gradient(transparent, rgba(5,8,20,0.82) 50%)",
        textAlign: "center",
        color: COLORS.text,
        fontFamily,
        fontWeight: 800,
        fontSize: 48,
        lineHeight: 1.35,
        textShadow: "0 3px 0 rgba(0,0,0,0.7)",
      }}
    >
      {line}
    </div>
  );
};

/** ポップインする大見出し */
export const Headline: React.FC<{
  children: React.ReactNode;
  from?: number;
  top?: number;
  size?: number;
  color?: string;
}> = ({ children, from = 0, top = 380, size = 96, color }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 80,
        right: 80,
        textAlign: "center",
        fontFamily,
        fontWeight: 900,
        fontSize: size,
        lineHeight: 1.2,
        color: color ?? COLORS.text,
        textShadow: shadow,
        opacity: interpolate(frame, [from, from + 5], [0, 1], clamp),
        scale: interpolate(frame, [from, from + 0.35 * fps], [0.85, 1], {
          ...clamp,
          easing: Easing.bezier(0.34, 1.56, 0.64, 1),
        }),
      }}
    >
      {children}
    </div>
  );
};

/** 背景を暗くする（3Dの上に図やカードを重ねるとき） */
export const Dim: React.FC<{ opacity: number }> = ({ opacity }) => (
  <AbsoluteFill style={{ backgroundColor: `rgba(8,11,28,${opacity})` }} />
);

/** 結果の比較カード */
export const CompareCard: React.FC<{
  title: string;
  rows: {
    label: string;
    before: string;
    after: string;
    good?: boolean;
    note?: string;
  }[];
  beforeLabel: string;
  afterLabel: string;
  from?: number;
}> = ({ title, rows, beforeLabel, afterLabel, from = 0 }) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute",
        top: 150,
        left: 260,
        right: 260,
        padding: "40px 60px",
        borderRadius: 32,
        background: "rgba(14,20,48,0.92)",
        border: "2px solid rgba(255,255,255,0.15)",
        fontFamily,
        color: COLORS.text,
        opacity: interpolate(frame, [from, from + 8], [0, 1], clamp),
      }}
    >
      <div
        style={{
          fontSize: 48,
          fontWeight: 900,
          textAlign: "center",
          marginBottom: 26,
        }}
      >
        {title}
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.3fr 1fr 0.4fr 1fr",
          rowGap: 22,
          alignItems: "center",
        }}
      >
        <div />
        <div
          style={{
            fontSize: 30,
            color: COLORS.sub,
            textAlign: "center",
            fontWeight: 700,
          }}
        >
          {beforeLabel}
        </div>
        <div />
        <div
          style={{
            fontSize: 30,
            color: COLORS.sub,
            textAlign: "center",
            fontWeight: 700,
          }}
        >
          {afterLabel}
        </div>
        {rows.map((r, i) => {
          const o = interpolate(
            frame,
            [from + 15 + i * 25, from + 25 + i * 25],
            [0, 1],
            clamp,
          );
          return (
            <React.Fragment key={r.label}>
              <div style={{ fontSize: 36, fontWeight: 700, opacity: o }}>
                {r.label}
              </div>
              <div
                style={{
                  fontSize: 58,
                  fontWeight: 900,
                  textAlign: "center",
                  opacity: o,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {r.before}
              </div>
              <div
                style={{
                  fontSize: 50,
                  textAlign: "center",
                  color: COLORS.sub,
                  opacity: o,
                }}
              >
                →
              </div>
              <div
                style={{
                  fontSize: 64,
                  fontWeight: 900,
                  textAlign: "center",
                  color: r.good ? COLORS.green : COLORS.red,
                  opacity: o,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {r.after}
                {r.note ? (
                  <div style={{ fontSize: 28, fontWeight: 700 }}>{r.note}</div>
                ) : null}
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

/** 文字だけのカード（出典の紹介など） */
export const InfoCard: React.FC<{
  lines: React.ReactNode[];
  sub?: string;
  from?: number;
  top?: number;
}> = ({ lines, sub, from = 0, top = 300 }) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 300,
        right: 300,
        padding: "44px 60px",
        borderRadius: 32,
        background: "rgba(14,20,48,0.9)",
        border: "2px solid rgba(255,255,255,0.15)",
        fontFamily,
        color: COLORS.text,
        textAlign: "center",
        opacity: interpolate(frame, [from, from + 8], [0, 1], clamp),
      }}
    >
      {lines.map((l, i) => (
        <div
          key={i}
          style={{ fontSize: 50, fontWeight: 900, lineHeight: 1.35 }}
        >
          {l}
        </div>
      ))}
      {sub ? (
        <div
          style={{
            marginTop: 22,
            fontSize: 26,
            color: COLORS.sub,
            fontWeight: 500,
          }}
        >
          {sub}
        </div>
      ) : null}
    </div>
  );
};
