import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, fontFamily, SAFE_SHORT, SAFE_WIDE } from "./theme";
import { AspectMode } from "./types";

/** 折り紙メモの通数カウンター（例: 1通 → 100通） */
export const NoteCounterBadge: React.FC<{
  aspect: AspectMode;
  from: number;
  to: number;
  unit: string;
  durationFrames: number;
}> = ({ aspect, from, to, unit, durationFrames }) => {
  const frame = useCurrentFrame();
  const safe = aspect === "short" ? SAFE_SHORT : SAFE_WIDE;
  const progress = interpolate(frame, [10, Math.max(20, durationFrames - 25)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const count = Math.round(from + (to - from) * (1 - Math.pow(1 - progress, 2.2)));

  return (
    <div
      style={{
        position: "absolute",
        top: safe.top + 88,
        left: safe.left,
        fontFamily,
        background: "rgba(18, 22, 42, 0.85)",
        border: `2px solid ${COLORS.gold}`,
        borderRadius: 16,
        padding: "14px 26px",
        color: COLORS.gold,
        display: "flex",
        alignItems: "baseline",
        gap: 8,
        boxShadow: "0 10px 28px rgba(0,0,0,0.45)",
      }}
    >
      <span style={{ fontSize: 24, fontWeight: 700, color: COLORS.subInk }}>交わしたメモ</span>
      <span style={{ fontSize: 56, fontWeight: 900, fontVariantNumeric: "tabular-nums" }}>
        {count}
      </span>
      <span style={{ fontSize: 28, fontWeight: 700 }}>{unit}</span>
    </div>
  );
};

/** 101通目の折り紙メモ拡大カード */
export const LetterCardOverlay: React.FC<{
  aspect: AspectMode;
  title: string;
  body: string;
  startFrame: number;
  durationFrames: number;
}> = ({ aspect, title, body, startFrame, durationFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = frame - startFrame;
  if (local < 0 || local > durationFrames) {
    return null;
  }

  const pop = spring({ frame: local, fps, config: { damping: 16, stiffness: 140 } });
  const exitOpacity = interpolate(
    local,
    [durationFrames - 12, durationFrames],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        paddingTop: aspect === "short" ? 340 : 140,
        pointerEvents: "none",
        opacity: exitOpacity,
      }}
    >
      <div
        style={{
          fontFamily,
          width: aspect === "short" ? 760 : 860,
          background: COLORS.paperBg,
          color: COLORS.paperInk,
          borderRadius: 14,
          padding: "28px 34px",
          border: "3px solid #D7C6A5",
          boxShadow: "0 24px 60px rgba(0,0,0,0.6)",
          transform: `scale(${0.86 + 0.14 * pop}) rotate(-1.0deg)`,
        }}
      >
        <div
          style={{
            fontSize: 20,
            fontWeight: 700,
            color: "#8A6D3B",
            marginBottom: 10,
            letterSpacing: "0.08em",
          }}
        >
          {title}
        </div>
        <div
          style={{
            fontSize: aspect === "short" ? 30 : 32,
            fontWeight: 700,
            lineHeight: 1.6,
            whiteSpace: "pre-line",
          }}
        >
          {body}
        </div>
      </div>
    </div>
  );
};

/** 深夜0時の記憶消去・白い閃光演出 */
export const WhiteFlashOverlay: React.FC<{ triggerFrame: number }> = ({ triggerFrame }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(
    frame,
    [triggerFrame - 4, triggerFrame + 4, triggerFrame + 24],
    [0, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  if (opacity <= 0.01) {
    return null;
  }
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: "#FFFFFF",
        opacity,
        pointerEvents: "none",
      }}
    />
  );
};

/** Roblox Studio 録画素材を配置する前でも全編タイミング・音・字幕を確認できるストーリーボード背景 */
export const StoryboardFallbackBg: React.FC<{
  cutId: string;
  beat: string;
  stageHint?: string;
  bgmMood: string;
}> = ({ cutId, beat, stageHint, bgmMood }) => {
  const bg =
    bgmMood === "warm"
      ? "linear-gradient(160deg, #3A1F3D 0%, #B85D43 60%, #F2A65A 100%)"
      : bgmMood === "tension"
        ? "linear-gradient(160deg, #0D0E1B 0%, #26142B 65%, #3B1822 100%)"
        : "linear-gradient(160deg, #0E152B 0%, #1F2B4D 60%, #2F3E66 100%)";

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: bg,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        fontFamily,
        color: "rgba(255,255,255,0.88)",
        padding: 64,
        textAlign: "center",
      }}
    >
      <div
        style={{
          fontSize: 24,
          letterSpacing: "0.14em",
          color: COLORS.gold,
          fontWeight: 700,
          marginBottom: 12,
        }}
      >
        ROBLOX STUDIO FOOTAGE SLOT · {cutId.toUpperCase()} ({beat})
      </div>
      <div style={{ fontSize: 38, fontWeight: 900, maxWidth: 840, lineHeight: 1.45 }}>
        {stageHint ?? "Roblox Studio 録画映像を配置すると自動で差し替わります"}
      </div>
      <div style={{ marginTop: 18, fontSize: 22, color: COLORS.subInk }}>
        BGM Mood: {bgmMood}
      </div>
    </div>
  );
};
