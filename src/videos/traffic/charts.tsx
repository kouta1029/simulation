import React, { useLayoutEffect, useRef } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { results } from "./data";
import { speedColor } from "./RingRoad3D";
import { RingRun } from "./sim";
import { COLORS, fontFamily } from "./theme";
import { clamp } from "./components";

const panel: React.CSSProperties = {
  position: "absolute",
  borderRadius: 28,
  background: "rgba(14,20,48,0.92)",
  border: "2px solid rgba(255,255,255,0.15)",
  fontFamily,
  color: COLORS.text,
};

/** ブレーキの連鎖：ブレーキした車の k 台後ろの車の最低速度 */
export const ChainChart: React.FC<{ upto: number; from?: number }> = ({
  upto,
  from = 0,
}) => {
  const frame = useCurrentFrame();
  const chain = results.chain;
  const W = 1500;
  const H = 420;
  const maxV = 24;
  const bw = W / chain.length;
  return (
    <div
      style={{
        ...panel,
        top: 250,
        left: 210,
        width: W + 100,
        height: H + 190,
        opacity: interpolate(frame, [from, from + 8], [0, 1], clamp),
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 22,
          left: 40,
          fontSize: 38,
          fontWeight: 900,
        }}
      >
        ブレーキした車の、何台うしろまで揺れが伝わる？
        <span style={{ fontSize: 26, color: COLORS.sub, fontWeight: 700 }}>
          {"\u3000"}（各車の一番遅いときの速さ）
        </span>
      </div>
      <svg
        width={W}
        height={H + 60}
        style={{
          position: "absolute",
          left: 50,
          top: 100,
          overflow: "visible",
        }}
      >
        {[10, 20].map((v) => (
          <g key={v}>
            <line
              x1={0}
              x2={W}
              y1={H - (v / maxV) * H}
              y2={H - (v / maxV) * H}
              stroke="rgba(255,255,255,0.12)"
              strokeWidth={2}
            />
            <text
              x={W - 4}
              y={H - (v / maxV) * H - 8}
              fill={COLORS.sub}
              fontSize={22}
              textAnchor="end"
              fontFamily={fontFamily}
            >
              {v} km/h
            </text>
          </g>
        ))}
        {chain.map((c, i) => {
          const shown = interpolate(upto, [i, i + 1], [0, 1], clamp);
          if (shown <= 0) return null;
          const h = Math.max(6, (c.minSpeed / maxV) * H) * shown;
          return (
            <g key={i}>
              <rect
                x={i * bw + 6}
                y={H - h}
                width={bw - 12}
                height={h}
                rx={6}
                fill={
                  c.minSpeed < 1
                    ? COLORS.red
                    : `#${speedColor(c.minSpeed / 3.6).getHexString()}`
                }
              />
              <text
                x={i * bw + bw / 2}
                y={H - h - 12}
                fill={COLORS.text}
                fontSize={24}
                fontWeight={800}
                textAnchor="middle"
                fontFamily={fontFamily}
              >
                {c.minSpeed < 1 ? "停止" : Math.round(c.minSpeed)}
              </text>
              <text
                x={i * bw + bw / 2}
                y={H + 36}
                fill={COLORS.sub}
                fontSize={22}
                textAnchor="middle"
                fontFamily={fontFamily}
              >
                {i === 0 ? "本人" : i}
              </text>
            </g>
          );
        })}
      </svg>
      <div
        style={{
          position: "absolute",
          bottom: 18,
          right: 50,
          fontSize: 24,
          color: COLORS.sub,
        }}
      >
        うしろの台数 →
      </div>
    </div>
  );
};

/** 3台の速さの変化（反応の遅れでブレーキが強まる様子） */
export const SpeedLines: React.FC<{ run: RingRun; progress: number }> = ({
  run,
  progress,
}) => {
  const W = 1300;
  const H = 440;
  const t0 = 8;
  const t1 = 22;
  const maxV = 35;
  const series = [
    { car: 0, label: "ブレーキした車", color: COLORS.yellow },
    { car: 21, label: "1台うしろ", color: "#FF9F43" },
    { car: 10, label: "12台うしろ", color: COLORS.red },
  ];
  const tEnd = t0 + (t1 - t0) * progress;
  const xOf = (t: number) => ((t - t0) / (t1 - t0)) * W;
  const yOf = (v: number) => H - ((v * 3.6) / maxV) * H;
  return (
    <div
      style={{ ...panel, top: 230, left: 260, width: W + 140, height: H + 210 }}
    >
      <div
        style={{
          position: "absolute",
          top: 22,
          left: 40,
          fontSize: 38,
          fontWeight: 900,
        }}
      >
        速さの変化（反応は0.3秒おくれる）
      </div>
      <svg
        width={W + 40}
        height={H + 60}
        style={{
          position: "absolute",
          left: 60,
          top: 100,
          overflow: "visible",
        }}
      >
        {[0, 10, 20, 30].map((v) => (
          <g key={v}>
            <line
              x1={0}
              x2={W}
              y1={yOf(v / 3.6)}
              y2={yOf(v / 3.6)}
              stroke="rgba(255,255,255,0.12)"
              strokeWidth={2}
            />
            <text
              x={-10}
              y={yOf(v / 3.6) + 8}
              fill={COLORS.sub}
              fontSize={22}
              textAnchor="end"
              fontFamily={fontFamily}
            >
              {v}
            </text>
          </g>
        ))}
        <text
          x={W}
          y={H + 44}
          fill={COLORS.sub}
          fontSize={24}
          textAnchor="end"
          fontFamily={fontFamily}
        >
          時間 →
        </text>
        <text
          x={0}
          y={-10}
          fill={COLORS.sub}
          fontSize={22}
          fontFamily={fontFamily}
        >
          km/h
        </text>
        {series.map((s) => {
          const pts: string[] = [];
          for (
            let k = Math.round(t0 * run.sampleHz);
            k <= Math.round(tEnd * run.sampleHz);
            k++
          ) {
            pts.push(
              `${xOf(k / run.sampleHz).toFixed(1)},${yOf(run.vel[k][s.car]).toFixed(1)}`,
            );
          }
          return (
            <polyline
              key={s.car}
              points={pts.join(" ")}
              fill="none"
              stroke={s.color}
              strokeWidth={6}
              strokeLinejoin="round"
            />
          );
        })}
      </svg>
      <div
        style={{
          position: "absolute",
          top: 30,
          right: 40,
          fontSize: 28,
          fontWeight: 700,
          textAlign: "right",
          lineHeight: 1.5,
        }}
      >
        {series.map((s) => (
          <div key={s.car}>
            <span style={{ color: s.color }}>━</span> {s.label}
          </div>
        ))}
      </div>
    </div>
  );
};

/** 時空図：横＝時間、縦＝道路の位置。1台ごとの線を速さで色分けする */
export const TimeSpace: React.FC<{
  run: RingRun;
  tMax: number;
  progress: number;
}> = ({ run, tMax, progress }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const W = 1480;
  const H = 600;
  const L = run.config.length;
  useLayoutEffect(() => {
    const c = ref.current;
    if (!c) return;
    const g = c.getContext("2d")!;
    g.clearRect(0, 0, W, H);
    const kEnd = Math.min(
      run.pos.length - 1,
      Math.round(tMax * progress * run.sampleHz),
    );
    g.lineWidth = 2.5;
    g.lineCap = "round";
    const N = run.pos[0].length;
    for (let i = 0; i < N; i++) {
      for (let k = 1; k <= kEnd; k++) {
        const y0 = run.pos[k - 1][i] % L;
        const y1 = run.pos[k][i] % L;
        if (y1 < y0) continue; // 1周して戻るところは線をつなげない
        g.strokeStyle = `#${speedColor(run.vel[k][i]).getHexString()}`;
        g.beginPath();
        g.moveTo(((k - 1) / run.sampleHz / tMax) * W, H - (y0 / L) * H);
        g.lineTo((k / run.sampleHz / tMax) * W, H - (y1 / L) * H);
        g.stroke();
      }
    }
  }, [run, tMax, progress, L]);
  return (
    <div
      style={{ ...panel, top: 200, left: 140, width: W + 160, height: H + 170 }}
    >
      <div
        style={{
          position: "absolute",
          top: 20,
          left: 40,
          fontSize: 38,
          fontWeight: 900,
        }}
      >
        全22台の動き
        <span style={{ fontSize: 26, color: COLORS.sub, fontWeight: 700 }}>
          {"\u3000"}線＝1台の車{"\u3000"}赤＝止まっている
        </span>
      </div>
      <canvas
        ref={ref}
        width={W}
        height={H}
        style={{ position: "absolute", left: 100, top: 90 }}
      />
      <div
        style={{
          position: "absolute",
          left: 100,
          top: H + 104,
          fontSize: 24,
          color: COLORS.sub,
        }}
      >
        0秒
      </div>
      <div
        style={{
          position: "absolute",
          right: 60,
          top: H + 104,
          fontSize: 24,
          color: COLORS.sub,
        }}
      >
        {tMax}秒{"\u3000"}時間 →
      </div>
      <div
        style={{
          position: "absolute",
          left: 16,
          top: 90 + H / 2 - 90,
          width: 60,
          fontSize: 24,
          color: COLORS.sub,
          writingMode: "vertical-rl",
        }}
      >
        道路の位置 →
      </div>
    </div>
  );
};

/** 台数と「1時間に通れる台数」 */
export const FlowChart: React.FC<{
  upto: number;
  showIdeal: number;
  highlight: number;
}> = ({ upto, showIdeal, highlight }) => {
  const W = 1300;
  const H = 520;
  const d = results.density;
  const x0 = 10;
  const x1 = 30;
  const yMax = 2800;
  const xOf = (n: number) => ((n - x0) / (x1 - x0)) * W;
  const yOf = (f: number) => H - (f / yMax) * H;
  const shown = d.filter((p) => p.cars <= upto);
  return (
    <div
      style={{ ...panel, top: 190, left: 230, width: W + 220, height: H + 200 }}
    >
      <div
        style={{
          position: "absolute",
          top: 22,
          left: 40,
          fontSize: 38,
          fontWeight: 900,
        }}
      >
        台数と、1時間に通れる車の数
        <span style={{ fontSize: 26, color: COLORS.sub, fontWeight: 700 }}>
          {"\u3000"}（5回の平均）
        </span>
      </div>
      <svg
        width={W + 160}
        height={H + 80}
        style={{
          position: "absolute",
          left: 30,
          top: 100,
          overflow: "visible",
        }}
      >
        <g transform="translate(110, 0)">
          {/* 渋滞する範囲 */}
          <rect
            x={xOf(19.5)}
            y={0}
            width={W - xOf(19.5)}
            height={H}
            fill={COLORS.red}
            opacity={0.08 + 0.12 * highlight}
          />
          <text
            x={xOf(25)}
            y={40}
            fill={COLORS.red}
            fontSize={30}
            fontWeight={900}
            textAnchor="middle"
            fontFamily={fontFamily}
            opacity={highlight}
          >
            渋滞が起きる
          </text>
          {[0, 1000, 2000].map((f) => (
            <g key={f}>
              <line
                x1={0}
                x2={W}
                y1={yOf(f)}
                y2={yOf(f)}
                stroke="rgba(255,255,255,0.12)"
                strokeWidth={2}
              />
              <text
                x={-12}
                y={yOf(f) + 8}
                fill={COLORS.sub}
                fontSize={22}
                textAnchor="end"
                fontFamily={fontFamily}
              >
                {f}台
              </text>
            </g>
          ))}
          {[10, 14, 19, 22, 26, 30].map((n) => (
            <text
              key={n}
              x={xOf(n)}
              y={H + 38}
              fill={COLORS.sub}
              fontSize={24}
              textAnchor="middle"
              fontFamily={fontFamily}
            >
              {n}台
            </text>
          ))}
          {/* もし全員そろって走れたら */}
          <polyline
            points={d
              .map((p) => `${xOf(p.cars)},${yOf(p.flowIdeal)}`)
              .join(" ")}
            fill="none"
            stroke={COLORS.sub}
            strokeWidth={4}
            strokeDasharray="12 10"
            opacity={showIdeal}
          />
          <polyline
            points={shown.map((p) => `${xOf(p.cars)},${yOf(p.flow)}`).join(" ")}
            fill="none"
            stroke={COLORS.text}
            strokeWidth={6}
          />
          {shown.map((p) => (
            <circle
              key={p.cars}
              cx={xOf(p.cars)}
              cy={yOf(p.flow)}
              r={12}
              fill={p.jam ? COLORS.red : COLORS.green}
              stroke="#0B1026"
              strokeWidth={3}
            />
          ))}
        </g>
      </svg>
      <div
        style={{
          position: "absolute",
          right: 50,
          bottom: 20,
          fontSize: 26,
          color: COLORS.sub,
          opacity: showIdeal,
        }}
      >
        点線：全員がそろって走れた場合
      </div>
    </div>
  );
};
