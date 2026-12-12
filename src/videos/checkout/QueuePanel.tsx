import React from "react";
import { interpolate, interpolateColors } from "remotion";
import { Customer, fmtWait, waitOf } from "./sim";
import { COLORS, fontFamily } from "./theme";

const REG_X = 70; // レジの左端
const REG_W = 96;
const SERVE_X = REG_X + REG_W + 40; // 会計中の客の中心
const GAP = 64; // 列の間隔
const MAX_X = 800; // これより右は「+N人」にまとめる
const R = 23; // 客の半径

type Pos = { x: number; y: number };

const moodColor = (waited: number) =>
  interpolateColors(waited, [0, 90, 210], [COLORS.calm, COLORS.warn, COLORS.angry]);

/**
 * 1つの店の様子。時刻 t[秒] の状態をシミュレーション結果から描く。
 * 位置は直前 smooth[秒] の平均をとって、列が詰まる動きをなめらかにする。
 */
export const QueuePanel: React.FC<{
  customers: Customer[];
  registers: number;
  singleLine: boolean;
  t: number;
  smooth: number;
  top: number;
  height: number;
  label: string;
  color: string;
  showStats?: boolean;
  dim?: number;
}> = ({
  customers,
  registers,
  singleLine,
  t,
  smooth,
  top,
  height,
  label,
  color,
  showStats = true,
  dim = 0,
}) => {
  const header = 54;
  const rowsTop = top + header;
  const rowH = (height - header) / registers;
  const rowY = (r: number) => rowsTop + rowH * (r + 0.5);
  const lineY = rowsTop + (height - header) / 2;

  const posAt = (c: Customer, time: number): Pos | null => {
    const y0 = singleLine ? lineY : rowY(c.lane);
    if (time < c.arrive) return { x: 1180, y: y0 };
    if (time < c.start) {
      const ahead = customers.filter(
        (o) =>
          o.lane === c.lane && o.arrive < c.arrive && o.start > time,
      ).length;
      const x = singleLine ? SERVE_X + 150 + GAP * ahead : SERVE_X + GAP * (ahead + 1);
      return { x: Math.min(x, MAX_X + 60), y: y0 };
    }
    if (time < c.end) return { x: SERVE_X, y: rowY(c.register) };
    const out = time - c.end;
    return { x: SERVE_X - out * 4, y: rowY(c.register) };
  };

  const visible = customers.filter(
    (c) => c.arrive - smooth <= t && c.end + 120 > t,
  );

  // 右端からはみ出した人数
  const overflow = (lane: number) =>
    customers.filter((c) => {
      if (!(c.arrive <= t && c.start > t && c.lane === lane)) return false;
      const ahead = customers.filter(
        (o) => o.lane === lane && o.arrive < c.arrive && o.start > t,
      ).length;
      const x = singleLine ? SERVE_X + 150 + GAP * ahead : SERVE_X + GAP * (ahead + 1);
      return x > MAX_X;
    }).length;

  const done = customers.filter((c) => c.start <= t);
  const waitingNow = customers.filter((c) => c.arrive <= t && c.start > t);
  const meanWait =
    done.length === 0 ? 0 : done.reduce((s, c) => s + waitOf(c), 0) / done.length;
  const maxWait = Math.max(
    0,
    ...done.map(waitOf),
    ...waitingNow.map((c) => t - c.arrive),
  );

  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - dim }}>
      <div
        style={{
          position: "absolute",
          left: 40,
          right: 40,
          top,
          height,
          borderRadius: 28,
          background: COLORS.panel,
          border: `3px solid ${color}55`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 66,
          top: top + 6,
          fontFamily,
          fontWeight: 900,
          fontSize: 40,
          color,
        }}
      >
        {label}
      </div>
      {showStats ? (
        <div
          style={{
            position: "absolute",
            right: 210,
            top: top + 10,
            fontFamily,
            fontWeight: 700,
            fontSize: 34,
            color: COLORS.text,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          平均待ち <span style={{ color: COLORS.yellow, fontWeight: 900 }}>{fmtWait(meanWait)}</span>
          {"　"}最長 <span style={{ color: COLORS.yellow, fontWeight: 900 }}>{fmtWait(maxWait)}</span>
        </div>
      ) : null}

      {/* 1列並びの誘導ロープ */}
      {singleLine ? (
        <div
          style={{
            position: "absolute",
            left: SERVE_X + 110,
            right: 80,
            top: lineY - R - 8,
            height: 2 * R + 16,
            borderTop: "3px dashed rgba(255,255,255,0.25)",
            borderBottom: "3px dashed rgba(255,255,255,0.25)",
          }}
        />
      ) : null}

      {/* 客 */}
      {visible.map((c) => {
        const N = 6;
        let x = 0,
          y = 0,
          n = 0;
        for (let i = 0; i < N; i++) {
          const p = posAt(c, t - (smooth * i) / (N - 1));
          if (p) {
            x += p.x;
            y += p.y;
            n++;
          }
        }
        x /= n;
        y /= n;
        const waiting = t >= c.arrive && t < c.start;
        const waited = waiting ? t - c.arrive : waitOf(c);
        const fill = t >= c.start ? "#E8ECFF" : moodColor(waited);
        const angry = waited > 150 && t < c.end;
        if (x > MAX_X + 30 && t >= c.arrive && t < c.start) return null;
        if (x < 20) return null;
        return (
          <div
            key={c.id}
            style={{
              position: "absolute",
              left: x - R,
              top: y - R,
              width: 2 * R,
              height: 2 * R,
              borderRadius: "50%",
              background: fill,
              boxShadow: "0 4px 0 rgba(0,0,0,0.35)",
              opacity: interpolate(x, [20, 80], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            <div style={{ position: "absolute", left: 13, top: 15, width: 6, height: 6, borderRadius: 3, background: "#111" }} />
            <div style={{ position: "absolute", left: 27, top: 15, width: 6, height: 6, borderRadius: 3, background: "#111" }} />
            <div
              style={{
                position: "absolute",
                left: 14,
                top: angry ? 29 : 23,
                width: 18,
                height: 9,
                borderRadius: angry ? "9px 9px 0 0" : "0 0 9px 9px",
                border: "3px solid #111",
                borderBottom: angry ? "none" : "3px solid #111",
                borderTop: angry ? "3px solid #111" : "none",
              }}
            />
          </div>
        );
      })}

      {/* レジ */}
      {Array.from({ length: registers }).map((_, r) => {
        const busy = customers.some((c) => c.register === r && c.start <= t && c.end > t);
        return (
          <div
            key={r}
            style={{
              position: "absolute",
              left: REG_X,
              top: rowY(r) - Math.min(rowH * 0.4, 44),
              width: REG_W,
              height: Math.min(rowH * 0.8, 88),
              borderRadius: 14,
              background: busy ? COLORS.register : "#2A3366",
              border: "3px solid #9AA6F0",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily,
              fontWeight: 900,
              fontSize: 28,
              color: "#fff",
            }}
          >
            レジ
          </div>
        );
      })}

      {/* はみ出し人数 */}
      {(singleLine ? [-1] : Array.from({ length: registers }, (_, i) => i)).map((lane) => {
        const n = overflow(lane);
        if (n <= 0) return null;
        const y = singleLine ? lineY : rowY(lane);
        return (
          <div
            key={lane}
            style={{
              position: "absolute",
              left: MAX_X - 10,
              top: y - 26,
              fontFamily,
              fontWeight: 900,
              fontSize: 40,
              color: COLORS.angry,
            }}
          >
            +{n}人
          </div>
        );
      })}
    </div>
  );
};
