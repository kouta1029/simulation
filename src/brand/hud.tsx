import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { FONT_JP, FONT_MONO } from "./fonts";
import { BRAND, WEIGHT } from "./theme";

/**
 * SIMULOG の HUD 部品（HTML/SVG で画面に重ねる）
 * - HudFrame：四隅のブラケット、左上の実験ID、右上の経過時間、右下の波形アイコン
 * - TelemetryPanel：その実験の指標（値＋小さな推移グラフ）
 * - StateLegend：発光色の凡例
 * - Caption：ナレーション字幕
 * - SubjectTag：3Dの実験体に付けるラベル
 * 文字：日本語は Noto Sans JP（Bold/Medium）、数値は Roboto Mono
 */

const mono: React.CSSProperties = {
  fontFamily: FONT_MONO,
  fontVariantNumeric: "tabular-nums",
  letterSpacing: "0.02em",
};

/** 秒 → "00:00:07.2" */
export const fmtClock = (sec: number, decimals = 1) => {
  const s = Math.max(0, sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const pad = (n: number, w = 2) => String(n).padStart(w, "0");
  const rs = r.toFixed(decimals).padStart(decimals ? 3 + decimals : 2, "0");
  return `${pad(h)}:${pad(m)}:${rs}`;
};

// ---------------------------------------------------------------- 右下：システム波形アイコン（チャンネルの顔）
export const WaveIcon: React.FC<{ t: number; size?: number; color?: string }> = ({
  t,
  size = 44,
  color = BRAND.normal,
}) => {
  const bars = 7;
  return (
    <svg width={size} height={size * 0.6} viewBox="0 0 70 42">
      {Array.from({ length: bars }, (_, i) => {
        const h = 8 + 26 * Math.abs(Math.sin(t * 3.1 + i * 0.9) * Math.cos(t * 1.3 + i * 0.4));
        return (
          <rect key={i} x={4 + i * 9.4} y={21 - h / 2} width={4.4} height={h} rx={2.2} fill={color} opacity={0.9} />
        );
      })}
    </svg>
  );
};

// ---------------------------------------------------------------- 画面枠
export const HudFrame: React.FC<{
  t: number; // 動画の経過秒（アニメーション用）
  expId: string; // 例：EXP-001
  title: string; // 実験名
  condition?: string; // 実験条件の1行
  simSeconds: number; // シミュレーション内の経過時間[秒]
  clockLabel?: string; // 例：SIM CLOCK ×60
  status?: string; // 右下の状態表示
  statusColor?: string;
  intro?: number; // 0→1 で枠が現れる
  showClock?: boolean; // 経過時間を出すか（シミュレーション以外の画面では消す）
}> = ({
  t,
  expId,
  title,
  condition,
  simSeconds,
  clockLabel = "SIM CLOCK",
  status = "観測中",
  statusColor = BRAND.normal,
  intro = 1,
  showClock = true,
}) => {
  const L = 36; // ブラケットの長さ
  const m = 34; // 画面端からの余白
  const br = (style: React.CSSProperties) => (
    <div
      style={{
        position: "absolute",
        width: L,
        height: L,
        borderColor: BRAND.hudLine,
        borderStyle: "solid",
        borderWidth: 0,
        opacity: intro,
        ...style,
      }}
    />
  );
  return (
    <AbsoluteFill style={{ pointerEvents: "none", color: BRAND.hudText }}>
      {br({ left: m, top: m, borderLeftWidth: 2, borderTopWidth: 2 })}
      {br({ right: m, top: m, borderRightWidth: 2, borderTopWidth: 2 })}
      {br({ left: m, bottom: m, borderLeftWidth: 2, borderBottomWidth: 2 })}
      {br({ right: m, bottom: m, borderRightWidth: 2, borderBottomWidth: 2 })}

      {/* 左上：実験ID・実験名・条件 */}
      <div
        style={{
          position: "absolute",
          left: 70,
          top: 62,
          opacity: intro,
          transform: `translateY(${(1 - intro) * -10}px)`,
        }}
      >
        <div style={{ ...mono, fontSize: 20, color: BRAND.hudDim, fontWeight: 500 }}>
          SIMULOG ／ <span style={{ color: BRAND.normal }}>{expId}</span>
        </div>
        <div
          style={{
            fontFamily: FONT_JP,
            fontWeight: WEIGHT.bold,
            fontSize: 40,
            marginTop: 6,
            letterSpacing: "0.04em",
          }}
        >
          {title}
        </div>
        {condition ? (
          <div style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.medium, fontSize: 22, color: BRAND.hudDim, marginTop: 6 }}>
            {condition}
          </div>
        ) : null}
      </div>

      {/* 右上：経過時間 */}
      <div style={{ position: "absolute", right: 70, top: 62, textAlign: "right", opacity: showClock ? intro : 0 }}>
        <div style={{ ...mono, fontSize: 18, color: BRAND.hudDim }}>{clockLabel}</div>
        <div style={{ ...mono, fontSize: 46, fontWeight: 500, marginTop: 2 }}>
          <span style={{ color: BRAND.hudDim, fontSize: 30 }}>T+ </span>
          {fmtClock(simSeconds, 0)}
        </div>
      </div>

      {/* 右下：波形アイコンと状態 */}
      <div
        style={{
          position: "absolute",
          right: 70,
          bottom: 58,
          display: "flex",
          alignItems: "center",
          gap: 12,
          opacity: intro,
        }}
      >
        <div style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.medium, fontSize: 18, color: statusColor }}>{status}</div>
        <WaveIcon t={t} color={statusColor} />
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- 指標パネル
export type Metric = {
  label: string; // 日本語ラベル
  value: string; // 表示する値（整形済み）
  unit?: string;
  color?: string; // 値の色（状態に合わせる）
  history?: number[]; // 推移（0〜1 に正規化済み）
  historyColor?: string;
};

const Spark: React.FC<{ data: number[]; color: string; w?: number; h?: number }> = ({
  data,
  color,
  w = 300,
  h = 36,
}) => {
  if (data.length < 2) return <svg width={w} height={h} />;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - 2 - Math.max(0, Math.min(1, v)) * (h - 4)}`);
  return (
    <svg width={w} height={h} style={{ display: "block" }}>
      <line x1={0} x2={w} y1={h - 1} y2={h - 1} stroke={BRAND.hudLine} strokeWidth={1} />
      <polyline points={pts.join(" ")} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />
      <circle cx={w} cy={pts[pts.length - 1].split(",")[1]} r={3.5} fill={color} />
    </svg>
  );
};

export const TelemetryPanel: React.FC<{
  metrics: Metric[];
  title?: string;
  x?: number; // 右端からの距離
  y?: number; // 上端からの距離
  width?: number;
  appear?: number;
}> = ({ metrics, title = "TELEMETRY", x = 70, y = 200, width = 360, appear = 1 }) => (
  <div
    style={{
      position: "absolute",
      right: x,
      top: y,
      width,
      padding: "18px 22px 10px",
      background: BRAND.hudPanel,
      border: `1px solid ${BRAND.hudLine}`,
      borderRadius: 6,
      backdropFilter: "blur(6px)",
      color: BRAND.hudText,
      opacity: appear,
      transform: `translateX(${(1 - appear) * 24}px)`,
    }}
  >
    <div style={{ ...mono, fontSize: 15, color: BRAND.hudDim, letterSpacing: "0.18em", marginBottom: 10 }}>{title}</div>
    {metrics.map((m) => (
      <div key={m.label} style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <div style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.medium, fontSize: 19, color: BRAND.hudDim }}>{m.label}</div>
          <div style={{ ...mono, fontSize: 30, fontWeight: 500, color: m.color ?? BRAND.hudText }}>
            {m.value}
            {m.unit ? <span style={{ fontSize: 16, color: BRAND.hudDim, marginLeft: 6 }}>{m.unit}</span> : null}
          </div>
        </div>
        {m.history ? <Spark data={m.history} color={m.historyColor ?? m.color ?? BRAND.normal} w={width - 44} /> : null}
      </div>
    ))}
  </div>
);

// ---------------------------------------------------------------- 凡例
export const StateLegend: React.FC<{ appear?: number; labels?: [string, string, string] }> = ({
  appear = 1,
  labels = ["正常", "破綻", "注目サンプル"],
}) => {
  const items: [string, string][] = [
    [BRAND.normal, labels[0]],
    [BRAND.failure, labels[1]],
    [BRAND.focus, labels[2]],
  ];
  return (
    <div style={{ position: "absolute", left: 70, bottom: 58, display: "flex", gap: 26, opacity: appear }}>
      {items.map(([c, l]) => (
        <div key={l} style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <div style={{ width: 12, height: 12, borderRadius: 6, background: c, boxShadow: `0 0 10px ${c}` }} />
          <div style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.medium, fontSize: 18, color: BRAND.hudText }}>{l}</div>
        </div>
      ))}
    </div>
  );
};

// ---------------------------------------------------------------- 字幕
export const Caption: React.FC<{ text: string; t: number; start: number; end: number; bottom?: number }> = ({
  text,
  t,
  start,
  end,
  bottom = 120,
}) => {
  const o = interpolate(t, [start, start + 0.25, end - 0.25, end], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom, display: "flex", justifyContent: "center", opacity: o }}>
      <div
        style={{
          fontFamily: FONT_JP,
          fontWeight: WEIGHT.bold,
          fontSize: 38,
          color: BRAND.hudText,
          padding: "10px 26px",
          background: "rgba(15, 23, 42, 0.62)",
          borderRadius: 6,
          letterSpacing: "0.03em",
          textShadow: "0 2px 10px rgba(0,0,0,0.6)",
        }}
      >
        {text}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- 実験体ラベル（3D位置を画面へ投影して置く）
export const SubjectTag: React.FC<{
  x: number;
  y: number;
  id: string;
  lines: string[];
  color?: string;
  appear?: number;
}> = ({ x, y, id, lines, color = BRAND.focus, appear = 1 }) => (
  <div style={{ position: "absolute", left: x, top: y, opacity: appear, pointerEvents: "none" }}>
    <svg width={90} height={60} style={{ position: "absolute", left: 0, top: -60 }}>
      <polyline points="0,60 40,10 90,10" fill="none" stroke={color} strokeWidth={1.6} />
      <circle cx={0} cy={60} r={4} fill={color} />
    </svg>
    <div
      style={{
        position: "absolute",
        left: 92,
        top: -76,
        padding: "6px 12px",
        background: BRAND.hudPanel,
        borderLeft: `3px solid ${color}`,
        whiteSpace: "nowrap",
      }}
    >
      <div style={{ ...mono, fontSize: 17, color }}>{id}</div>
      {lines.map((l) => (
        <div key={l} style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.medium, fontSize: 16, color: BRAND.hudText }}>
          {l}
        </div>
      ))}
    </div>
  </div>
);
