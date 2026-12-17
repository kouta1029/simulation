import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { COLORS, fontFamily, SAFE_SHORT, SAFE_WIDE } from "./theme";
import { AspectMode } from "./types";

type Props = {
  aspect: AspectMode;
  subtitle: string;
  role: string;
  ruleHook?: string;
  showHookBanner?: boolean;
  locationLabel?: string;
  credits?: string[];
  showCredits?: boolean;
};

export const SubtitleOverlay: React.FC<Props> = ({
  aspect,
  subtitle,
  role,
  ruleHook,
  showHookBanner,
  locationLabel,
  credits,
  showCredits,
}) => {
  const frame = useCurrentFrame();
  const safe = aspect === "short" ? SAFE_SHORT : SAFE_WIDE;
  const fade = interpolate(frame, [0, 6], [0, 1], { extrapolateRight: "clamp" });

  const accentColor =
    role === "sora"
      ? "#8FD3FF"
      : role === "mio"
        ? "#FFB8C9"
        : role === "noah"
          ? COLORS.noahAmber
          : COLORS.ink;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        fontFamily,
      }}
    >
      {/* 冒頭フックバナー（1行ルール） */}
      {showHookBanner && ruleHook ? (
        <div
          style={{
            position: "absolute",
            top: safe.top,
            left: safe.left,
            right: aspect === "short" ? 1080 - safe.right : 1920 - safe.right,
            display: "flex",
            justifyContent: "center",
            opacity: fade,
          }}
        >
          <div
            style={{
              background: "rgba(12, 16, 32, 0.86)",
              border: `3px solid ${COLORS.gold}`,
              borderRadius: 18,
              padding: aspect === "short" ? "14px 22px" : "14px 32px",
              color: COLORS.gold,
              fontSize: aspect === "short" ? 29 : 32,
              fontWeight: 900,
              textAlign: "center",
              lineHeight: 1.35,
              whiteSpace: "pre-line",
              boxShadow: "0 12px 32px rgba(0,0,0,0.45)",
            }}
          >
            {ruleHook}
          </div>
        </div>
      ) : null}

      {/* 場所・時間帯テロップ */}
      {locationLabel && !showHookBanner ? (
        <div
          style={{
            position: "absolute",
            top: safe.top,
            left: safe.left,
            background: "rgba(10, 14, 28, 0.72)",
            borderLeft: `5px solid ${COLORS.noahAmber}`,
            padding: "8px 18px",
            borderRadius: 8,
            color: COLORS.subInk,
            fontSize: aspect === "short" ? 24 : 24,
            fontWeight: 700,
            opacity: fade,
          }}
        >
          {locationLabel}
        </div>
      ) : null}

      {/* メイン字幕（SAFE領域内・視認性重視の縁取り＋半透明座布団） */}
      <div
        style={{
          position: "absolute",
          left: safe.left,
          right: aspect === "short" ? 1080 - safe.right : 1920 - safe.right,
          bottom: aspect === "short" ? 1920 - safe.bottom : 1080 - safe.bottom,
          display: "flex",
          justifyContent: "center",
          opacity: fade,
        }}
      >
        <div
          style={{
            background: COLORS.backdrop,
            border: `2px solid rgba(255,255,255,0.16)`,
            borderTop: `4px solid ${accentColor}`,
            borderRadius: 16,
            padding: aspect === "short" ? "15px 22px" : "16px 34px",
            color: COLORS.ink,
            fontSize: aspect === "short" ? 30 : 34,
            fontWeight: 700,
            lineHeight: 1.48,
            textAlign: "center",
            whiteSpace: "pre-line",
            textShadow: "0 3px 10px rgba(0,0,0,0.75)",
            maxWidth: aspect === "short" ? 900 : 1480,
          }}
        >
          {subtitle}
        </div>
      </div>

      {/* VOICEVOX クレジット（アウトロに表示） */}
      {showCredits && credits && credits.length > 0 ? (
        <div
          style={{
            position: "absolute",
            left: safe.left,
            right: aspect === "short" ? 1080 - safe.right : 1920 - safe.right,
            bottom: aspect === "short" ? 1920 - safe.bottom - 52 : 24,
            textAlign: "center",
            color: "rgba(216, 225, 248, 0.72)",
            fontSize: 20,
            fontWeight: 500,
          }}
        >
          {credits.join(" / ")}
        </div>
      ) : null}
    </div>
  );
};
