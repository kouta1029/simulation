// 画面に重ねる文字の部品。位置はショートのUIに隠れない領域（SAFE）に収める。
import React from "react";
import { interpolate } from "remotion";
import { C, fontFamily, handFont, K, SAFE } from "./theme";

const CX = (SAFE.left + SAFE.right) / 2; // 文字を置く横の中心
const AREA_W = SAFE.right - SAFE.left;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const pop = (local: number, delay = 0) => {
  const t = local - delay;
  return {
    opacity: interpolate(t, [0, 4], [0, 1], clamp),
    scale: interpolate(t, [0, 5, 8], [0.6, 1.08, 1], clamp),
  };
};

/** 「もしも【転売】が消えたら？」→【】の中をキーワードの色に */
const Keyword: React.FC<{ text: string }> = ({ text }) => (
  <>
    {text.split(/(【[^】]*】)/).map((part, i) =>
      part.startsWith("【") ? (
        <span key={i} style={{ color: C.key }}>
          {part.slice(1, -1)}
        </span>
      ) : (
        <span key={i}>{part}</span>
      ),
    )}
  </>
);

/** 画面上部のタイトル。big=1 で冒頭の大きさ、0 で本編中の小さな見出し */
export const TitleBar: React.FC<{
  title: string;
  big: number;
  opacity?: number;
}> = ({ title, big, opacity = 1 }) => {
  const size = interpolate(big, [0, 1], [46, 80]);
  return (
    <div
      style={{
        position: "absolute",
        top: SAFE.top + interpolate(big, [0, 1], [6, 24]),
        left: SAFE.left,
        width: AREA_W,
        textAlign: "center",
        fontFamily,
        fontWeight: 900,
        fontSize: size,
        lineHeight: 1.25,
        color: C.text,
        textShadow: `${C.outline}, ${C.shadow}`,
        whiteSpace: "pre-line",
        opacity,
      }}
    >
      <Keyword text={title} />
    </div>
  );
};

/** タイトルの下の状況説明（あなた視点の1行） */
export const Situation: React.FC<{
  text: string;
  opacity: number;
  titleLines: number;
}> = ({ text, opacity, titleLines }) => (
  <div
    style={{
      position: "absolute",
      top: SAFE.top + 24 + titleLines * 100 + 14,
      left: SAFE.left,
      width: AREA_W,
      textAlign: "center",
      fontFamily,
      fontWeight: 700,
      fontSize: 36,
      color: C.sub,
      textShadow: `${C.outline}, ${C.shadow}`,
      opacity,
    }}
  >
    {text}
  </div>
);

/** ナレーションの字幕（画面下、UIの上） */
export const Caption: React.FC<{ text: string; local: number }> = ({
  text,
  local,
}) => (
  <div
    style={{
      position: "absolute",
      bottom: 1920 - SAFE.bottom + 30,
      left: SAFE.left,
      width: AREA_W,
      textAlign: "center",
      fontFamily,
      fontWeight: 900,
      // 1行が長いときは、最後の1〜2文字だけが次の行に落ちないよう文字を小さくして1行に収める（下限40px）
      fontSize: Math.max(
        40,
        Math.min(
          52,
          Math.floor(
            (AREA_W * 0.95) /
              Math.max(...text.split("\n").map((l) => [...l].length)),
          ),
        ),
      ),
      lineHeight: 1.3,
      color: C.text,
      textShadow: `${C.outline}, ${C.shadow}`,
      whiteSpace: "pre-line",
      opacity: interpolate(local, [0, 4], [0, 1], clamp),
      translate: `0px ${interpolate(local, [0, 6], [16, 0], clamp)}px`,
    }}
  >
    {text}
  </div>
);

/** セリフの吹き出し。(x, y) は話す人の頭の上の画面位置 */
export const Bubble: React.FC<{
  x: number;
  y: number;
  name: string;
  text: string;
  local: number;
  you?: boolean;
  thought?: boolean;
  minBottom?: number;
}> = ({ x, y, name, text, local, you, thought, minBottom = 0 }) => {
  const width = Math.min(720, 90 + text.length * 46);
  const left = Math.min(Math.max(x - width / 2, SAFE.left), SAFE.right - width);
  const minTop = SAFE.top + 150; // タイトルの下より上には出さない（吹き出しの下端は minTop+150 以上）
  const bottom = Math.max(y - 70, minTop + 150, minBottom);
  const edge = thought ? "#8A94A8" : you ? C.a : C.ink;
  const tailX = Math.min(Math.max(x, left + 40), left + width - 40);
  const p = pop(local);
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: 1080,
        height: 1920,
        opacity: p.opacity,
      }}
    >
      <div
        style={{
          position: "absolute",
          left,
          top: bottom,
          width,
          transform: `translateY(-100%) scale(${p.scale})`,
          transformOrigin: `${tailX - left}px 100%`,
          background: thought ? "#EEF2F8" : "#FFFFFF",
          borderRadius: thought ? 60 : 28,
          border: `5px ${thought ? "dashed" : "solid"} ${edge}`,
          padding: "18px 26px 20px",
          fontFamily,
          boxShadow: "0 8px 20px rgba(0,0,0,0.35)",
        }}
      >
        <div
          style={{
            fontWeight: 900,
            fontSize: 26,
            color: thought ? "#6A7385" : you ? C.a : "#6A7385",
            marginBottom: 4,
          }}
        >
          {thought ? `${name}（心の声）` : name}
        </div>
        <div
          style={{
            fontWeight: 900,
            fontSize: 44,
            lineHeight: 1.3,
            color: thought ? "#4A5468" : C.ink,
          }}
        >
          {text}
        </div>
      </div>
      {/* しっぽ（心の声は小さな丸） */}
      {thought ? (
        <>
          <div
            style={{
              position: "absolute",
              left: tailX - 14,
              top: bottom + 4,
              width: 28,
              height: 28,
              borderRadius: 14,
              background: "#EEF2F8",
              border: `4px solid ${edge}`,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: tailX - 6,
              top: bottom + 40,
              width: 14,
              height: 14,
              borderRadius: 7,
              background: "#EEF2F8",
              border: `3px solid ${edge}`,
            }}
          />
        </>
      ) : null}
      {thought ? null : (
        <div
          style={{
            position: "absolute",
            left: tailX - 16,
            top: bottom - 6,
            width: 0,
            height: 0,
            borderLeft: "16px solid transparent",
            borderRight: "16px solid transparent",
            borderTop: `26px solid ${edge}`,
            transform: `scale(${p.scale})`,
          }}
        />
      )}
    </div>
  );
};

const ChoiceCard: React.FC<{
  tag: "A" | "B";
  text: string;
  style?: React.CSSProperties;
}> = ({ tag, text, style }) => {
  const color = tag === "A" ? C.a : C.b;
  return (
    <div
      style={{
        flex: 1,
        background: "#FFFFFF",
        border: `6px solid ${color}`,
        borderRadius: 30,
        padding: "16px 14px 22px",
        textAlign: "center",
        fontFamily,
        boxShadow: "0 10px 24px rgba(0,0,0,0.35)",
        ...style,
      }}
    >
      <div
        style={{
          display: "inline-block",
          background: color,
          color: "#FFF",
          fontWeight: 900,
          fontSize: 40,
          borderRadius: 16,
          padding: "0 22px",
          marginBottom: 8,
        }}
      >
        {tag}
      </div>
      <div
        style={{
          fontWeight: 900,
          fontSize: 46,
          lineHeight: 1.25,
          color: C.ink,
        }}
      >
        {text}
      </div>
    </div>
  );
};

/** 2択のカード（A は少し先、B はあとから出る） */
export const ChoiceCards: React.FC<{
  A: string;
  B: string;
  local: number;
  top?: number;
}> = ({ A, B, local, top = 450 }) => {
  const a = pop(local, 4);
  const b = pop(local, 14);
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: SAFE.left + 10,
        width: AREA_W - 20,
        display: "flex",
        gap: 26,
        alignItems: "stretch",
      }}
    >
      <ChoiceCard
        tag="A"
        text={A}
        style={{
          opacity: a.opacity,
          transform: `scale(${a.scale}) rotate(-2deg)`,
        }}
      />
      <ChoiceCard
        tag="B"
        text={B}
        style={{
          opacity: b.opacity,
          transform: `scale(${b.scale}) rotate(2deg)`,
        }}
      />
    </div>
  );
};

/** 「1週間後」など、時間が飛ぶ見出し（画面を暗くして大きく出す） */
export const TimeJump: React.FC<{ text: string; local: number }> = ({
  text,
  local,
}) => {
  // 最初のコマから暗くしておき、場面の入れ替わりが見えないようにする
  const dim = interpolate(local, [0, 3, 22, 30], [0.8, 0.88, 0.88, 0], clamp);
  const k = interpolate(local, [0, 6, 24, 30], [0, 1, 1, 0], clamp);
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: `rgba(12,14,22,${dim})`,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 820,
          left: SAFE.left,
          width: AREA_W,
          textAlign: "center",
          fontFamily,
          fontWeight: 900,
          fontSize: 110,
          color: C.text,
          opacity: k,
          letterSpacing: interpolate(k, [0, 1], [40, 4]),
          textShadow: C.shadow,
        }}
      >
        {text}
      </div>
    </div>
  );
};

/** オチのハンコ */
export const Stamp: React.FC<{ text: string; local: number }> = ({
  text,
  local,
}) => {
  const s = interpolate(local, [0, 6, 9], [2.6, 0.92, 1], clamp);
  const o = interpolate(local, [0, 3], [0, 1], clamp);
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: `rgba(10,10,16,${interpolate(local, [0, 6], [0, 0.35], clamp)})`,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 760,
          left: CX,
          transform: `translateX(-50%) rotate(-10deg) scale(${s})`,
          opacity: o,
          border: `12px solid ${C.stamp}`,
          borderRadius: 26,
          padding: "10px 40px 18px",
          fontFamily,
          fontWeight: 900,
          fontSize: Math.min(
            120,
            Math.floor(680 / Math.max(1, [...text].length)),
          ),
          color: C.stamp,
          background: "rgba(255,255,255,0.9)",
          whiteSpace: "nowrap",
          boxShadow: "0 12px 30px rgba(0,0,0,0.4)",
        }}
      >
        {text}
      </div>
    </div>
  );
};

/** 締め：「あなたならどうする？」＋A/B＋コメントへの誘導 */
export const AskCard: React.FC<{
  ask: string;
  A: string;
  B: string;
  local: number;
  fadeOut: number;
}> = ({ ask, A, B, local, fadeOut }) => {
  const t = pop(local);
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: `rgba(10,12,20,${0.5 * t.opacity * (1 - fadeOut)})`,
        opacity: 1 - fadeOut,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 620,
          left: SAFE.left,
          width: AREA_W,
          textAlign: "center",
          fontFamily,
          fontWeight: 900,
          fontSize: 76,
          color: C.text,
          textShadow: `${C.outline}, ${C.shadow}`,
          opacity: t.opacity,
          transform: `scale(${t.scale})`,
        }}
      >
        {ask}
      </div>
      <ChoiceCards A={A} B={B} local={local - 6} top={800} />
      <div
        style={{
          position: "absolute",
          top: 1120,
          left: SAFE.left,
          width: AREA_W,
          textAlign: "center",
          fontFamily,
          fontWeight: 900,
          fontSize: 44,
          color: C.key,
          textShadow: `${C.outline}, ${C.shadow}`,
          opacity: interpolate(local, [26, 32], [0, 1], clamp),
        }}
      >
        コメントで A か B を教えて！
      </div>
    </div>
  );
};

/** 声のクレジット（締めの画面の下に小さく） */
export const Credits: React.FC<{ names: string[]; opacity: number }> = ({
  names,
  opacity,
}) => (
  <div
    style={{
      position: "absolute",
      top: SAFE.bottom - 60,
      left: SAFE.left,
      width: AREA_W,
      textAlign: "center",
      fontFamily,
      fontWeight: 700,
      fontSize: 24,
      lineHeight: 1.4,
      color: "rgba(255,255,255,0.85)",
      textShadow: C.shadow,
      opacity,
    }}
  >
    {names.map((n) => `VOICEVOX:${n}`).join("　")}
  </div>
);

// ---------- 感動ストーリー用 ----------

/** 手書き風のメッセージカード（ゆっくり浮かび上がる） */
export const MessageCard: React.FC<{ text: string; local: number }> = ({
  text,
  local,
}) => {
  const o = interpolate(local, [0, 18], [0, 1], clamp);
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: `rgba(30,20,12,${0.45 * o})`,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 640,
          left: SAFE.left + 20,
          width: AREA_W - 40,
          padding: "56px 44px",
          background: K.paper,
          borderRadius: 18,
          boxShadow: "0 18px 40px rgba(0,0,0,0.35)",
          transform: `rotate(-1.5deg) translateY(${interpolate(local, [0, 18], [24, 0], clamp)}px)`,
          opacity: o,
          fontFamily: handFont,
          fontWeight: 600,
          fontSize: 48,
          lineHeight: 1.7,
          color: K.ink,
          textAlign: "center",
          whiteSpace: "pre-line",
          // 便せんの罫線
          backgroundImage:
            "repeating-linear-gradient(transparent, transparent 90px, rgba(120,90,60,0.18) 91px, transparent 92px)",
        }}
      >
        {text}
      </div>
    </div>
  );
};

/** 自由に答えられる問いかけ（A/Bなし） */
export const AskFree: React.FC<{
  ask: string;
  local: number;
  fadeOut: number;
}> = ({ ask, local, fadeOut }) => {
  const o = interpolate(local, [0, 12], [0, 1], clamp) * (1 - fadeOut);
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: `rgba(30,20,12,${0.5 * o})`,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 700,
          left: SAFE.left,
          width: AREA_W,
          textAlign: "center",
          fontFamily,
          fontWeight: 900,
          fontSize: 62,
          lineHeight: 1.45,
          color: K.cream,
          textShadow: K.shadow,
          whiteSpace: "pre-line",
          opacity: o,
        }}
      >
        {ask}
      </div>
      <div
        style={{
          position: "absolute",
          top: 1080,
          left: SAFE.left,
          width: AREA_W,
          textAlign: "center",
          fontFamily,
          fontWeight: 700,
          fontSize: 40,
          color: K.key,
          textShadow: K.shadow,
          opacity: interpolate(local, [20, 32], [0, 1], clamp) * (1 - fadeOut),
        }}
      >
        コメントで教えてください
      </div>
    </div>
  );
};

/** 思い出の場面のふち取り（セピアのときに四隅を暗くする） */
export const Vignette: React.FC<{ amount: number }> = ({ amount }) => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      opacity: amount,
      background:
        "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(60,35,10,0.55) 100%)",
      pointerEvents: "none",
    }}
  />
);
