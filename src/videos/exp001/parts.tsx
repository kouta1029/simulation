import React, { useMemo } from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { FONT_JP, FONT_MONO } from "../../brand/fonts";
import { BRAND, WEIGHT } from "../../brand/theme";
import { CityRun, DIRS, H, LANE, MOVES } from "./city";
import { CarDraw } from "./CityScene";

const lin = (hex: string) => new THREE.Color(hex);

// ================================================================ 3D 部品

/** 信号機（信号ありの街）：各交差点の4方向、停止線の脇に灯器。sim 時刻 t の表示色 */
export const SignalHeads: React.FC<{ n: number; spacing: number; t: number; cycle?: number }> = ({ n, spacing, t, cycle = 60 }) => {
  const count = n * n * 4;
  const m = useMemo(() => {
    const pole = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, 4.2, 0.25).translate(0, 2.1, 0), new THREE.MeshStandardMaterial({ color: lin("#475569"), roughness: 0.8 }), count);
    const lamp = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.7, 0.7).translate(0, 4.4, 0), new THREE.MeshBasicMaterial({ toneMapped: false }), count);
    const mt = new THREE.Matrix4();
    let k = 0;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        for (let d = 0; d < 4; d++) {
          const [dx, dz] = DIRS[d];
          const lx = dz;
          const lz = -dx;
          mt.makeTranslation(i * spacing - dx * (H + 1) + lx * (LANE * 1.5 + 1.2), 0, j * spacing - dz * (H + 1) + lz * (LANE * 1.5 + 1.2));
          pole.setMatrixAt(k, mt);
          lamp.setMatrixAt(k++, mt);
        }
    pole.castShadow = true;
    return { pole, lamp };
  }, [n, spacing, count]);
  const ph = ((t % cycle) + cycle) % cycle;
  const half = cycle / 2;
  const green = lin("#22C55E").multiplyScalar(3);
  const amber = lin(BRAND.focus).multiplyScalar(3);
  const red = lin(BRAND.failure).multiplyScalar(3);
  for (let k = 0; k < count; k++) {
    const d = k % 4;
    const ns = d === 1 || d === 3;
    const p = ns ? ph : (ph + half) % cycle;
    m.lamp.setColorAt(k, p < half - 3 ? green : p < half ? amber : red);
  }
  if (m.lamp.instanceColor) m.lamp.instanceColor.needsUpdate = true;
  return (
    <>
      <primitive object={m.pole} />
      <primitive object={m.lamp} />
    </>
  );
};

/** 交差点の床の光：state 0＝流れている（シアン）〜1＝止まっている（赤） */
export const NodePads: React.FC<{ n: number; spacing: number; state: number[]; opacity?: number }> = ({ n, spacing, state, opacity = 1 }) => {
  const count = n * n;
  const mesh = useMemo(() => {
    const g = new THREE.PlaneGeometry(2 * H + 4, 2 * H + 4).rotateX(-Math.PI / 2).translate(0, 0.05, 0);
    const mat = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const im = new THREE.InstancedMesh(g, mat, count);
    const mt = new THREE.Matrix4();
    for (let k = 0; k < count; k++) {
      mt.makeTranslation((k % n) * spacing, 0, Math.floor(k / n) * spacing);
      im.setMatrixAt(k, mt);
    }
    return im;
  }, [n, spacing, count]);
  const cyan = lin(BRAND.normal);
  const red = lin(BRAND.failure);
  const c = new THREE.Color();
  for (let k = 0; k < count; k++) {
    const s = state[k] ?? 0;
    mesh.setColorAt(k, c.copy(cyan).lerp(red, s).multiplyScalar((0.18 + 0.55 * s) * opacity));
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return <primitive object={mesh} />;
};

/** 予約のマス目：交差点 node の 4×4 タイルと、予約済みの車が使うタイル */
export const TileOverlay: React.FC<{ cx: number; cz: number; cars: CarDraw[]; node: number; opacity: number }> = ({ cx, cz, cars, node, opacity }) => {
  const GRID = 4;
  const T = (2 * H) / GRID;
  const lines = useMemo(() => {
    const pts: number[] = [];
    for (let i = 0; i <= GRID; i++) {
      const a = -H + i * T;
      pts.push(a, 0.12, -H, a, 0.12, H, -H, 0.12, a, H, 0.12, a);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: lin(BRAND.hudText), transparent: true, toneMapped: false }));
  }, [T]);
  (lines.material as THREE.LineBasicMaterial).opacity = 0.55 * opacity;
  const cells = useMemo(() => {
    const g = new THREE.PlaneGeometry(T * 0.92, T * 0.92).rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    return new THREE.InstancedMesh(g, mat, GRID * GRID);
  }, [T]);
  const heat = new Array(GRID * GRID).fill(0);
  const focusTile = new Array(GRID * GRID).fill(false);
  for (const c of cars) {
    if (c.node !== node || c.res < 2) continue;
    for (const tl of MOVES[c.din][c.turn].tiles) {
      heat[tl.tile] = Math.min(1, heat[tl.tile] + 0.5);
      if (c.focus) focusTile[tl.tile] = true;
    }
  }
  const mt = new THREE.Matrix4();
  const col = new THREE.Color();
  for (let k = 0; k < GRID * GRID; k++) {
    const tx = k % GRID;
    const ty = Math.floor(k / GRID);
    mt.makeTranslation(cx - H + (tx + 0.5) * T, 0.1, cz - H + (ty + 0.5) * T);
    cells.setMatrixAt(k, mt);
    col.set(focusTile[k] ? BRAND.focus : BRAND.normal).multiplyScalar((0.08 + heat[k] * 0.9) * opacity * 1.6);
    cells.setColorAt(k, col);
  }
  cells.instanceMatrix.needsUpdate = true;
  if (cells.instanceColor) cells.instanceColor.needsUpdate = true;
  return (
    <group>
      <primitive object={cells} />
      <primitive object={lines} position={[cx, 0, cz]} />
    </group>
  );
};

/** 記録から、交差点ごとの「止まり具合」（直近60秒に通過なし＝1） */
export const stalledState = (run: CityRun, t: number, n: number) => {
  const fr = run.frames;
  const hz = run.config.record!.hz;
  const k = Math.max(0, Math.min(fr.length - 1, Math.round((t - fr[0].t) * hz)));
  const st = new Array(n * n).fill(0);
  for (const s of fr[k].stalledNodes) st[s] = 1;
  return st;
};

// ================================================================ 2D 部品

/** ナレーション字幕（SIMULOG 規定：Noto Sans JP Bold） */
export const NarrSubtitle: React.FC<{ text: string; seconds: number }> = ({ text, seconds }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const parts = text.match(/[^。？！]+[。？！]*/g) ?? [text];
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
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 104, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
      <div
        style={{
          maxWidth: 1500,
          fontFamily: FONT_JP,
          fontWeight: WEIGHT.bold,
          fontSize: 40,
          lineHeight: 1.45,
          color: BRAND.hudText,
          padding: "10px 28px",
          background: "rgba(15, 23, 42, 0.74)",
          borderRadius: 6,
          textAlign: "center",
          letterSpacing: "0.02em",
          textShadow: "0 2px 8px rgba(0,0,0,0.6)",
        }}
      >
        {line}
      </div>
    </div>
  );
};

/** フェードイン用 */
export const useAppear = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return { t, ap: (a: number, d = 0.6) => interpolate(t, [a, a + d], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) };
};

/** 見出しの小さなラベル（区切り） */
export const SectionTag: React.FC<{ label: string; sub?: string; appear?: number; color?: string }> = ({ label, sub, appear = 1, color = BRAND.normal }) => (
  <div style={{ position: "absolute", left: 70, top: 190, opacity: appear, transform: `translateX(${(1 - appear) * -16}px)` }}>
    <div style={{ display: "inline-block", fontFamily: FONT_JP, fontWeight: WEIGHT.bold, fontSize: 26, color: BRAND.space, background: color, padding: "4px 14px", borderRadius: 4 }}>{label}</div>
    {sub ? <div style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.medium, fontSize: 20, color: BRAND.hudText, marginTop: 8, opacity: 0.85 }}>{sub}</div> : null}
  </div>
);

/** 中央のパネル（図解の台紙） */
export const Panel: React.FC<{ x: number; y: number; w: number; h: number; appear?: number; children: React.ReactNode }> = ({ x, y, w, h, appear = 1, children }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      width: w,
      height: h,
      background: BRAND.hudPanel,
      border: `1px solid ${BRAND.hudLine}`,
      borderRadius: 8,
      opacity: appear,
      transform: `translateY(${(1 - appear) * 16}px)`,
      backdropFilter: "blur(6px)",
      overflow: "hidden",
    }}
  >
    {children}
  </div>
);

export type Series = { name: string; color: string; pts: { x: number; y: number; sd?: number }[]; dashed?: boolean };

/** 折れ線グラフ（progress 0→1 で左から描かれる） */
export const LineChart: React.FC<{
  w: number;
  h: number;
  series: Series[];
  xMax: number;
  yMax: number;
  xTicks: number[];
  yTicks: number[];
  xLabel: string;
  yLabel: string;
  progress?: number;
  xMin?: number;
  hline?: { y: number; label: string; color: string };
  marks?: { x: number; y: number; label: string; color: string }[];
  fmtX?: (x: number) => string;
}> = ({ w, h, series, xMax, yMax, xTicks, yTicks, xLabel, yLabel, progress = 1, xMin = 0, hline, marks = [], fmtX = (x) => String(x) }) => {
  const L = 100;
  const R = 30;
  const T = 30;
  const B = 80;
  const X = (x: number) => L + ((x - xMin) / (xMax - xMin)) * (w - L - R);
  const Y = (y: number) => h - B - (y / yMax) * (h - T - B);
  const clipW = L + progress * (w - L - R) + 6;
  return (
    <svg width={w} height={h} style={{ display: "block" }}>
      <defs>
        <clipPath id={`clip-${w}-${h}`}>
          <rect x={0} y={0} width={clipW} height={h} />
        </clipPath>
      </defs>
      {yTicks.map((y) => (
        <g key={`y${y}`}>
          <line x1={L} x2={w - R} y1={Y(y)} y2={Y(y)} stroke={BRAND.hudLine} />
          <text x={L - 12} y={Y(y) + 6} fill={BRAND.hudDim} fontSize={20} textAnchor="end" fontFamily={FONT_MONO}>
            {y}
          </text>
        </g>
      ))}
      {xTicks.map((x) => (
        <text key={`x${x}`} x={X(x)} y={h - B + 30} fill={BRAND.hudDim} fontSize={20} textAnchor="middle" fontFamily={FONT_MONO}>
          {fmtX(x)}
        </text>
      ))}
      <text x={(L + w - R) / 2} y={h - 14} fill={BRAND.hudDim} fontSize={22} textAnchor="middle" fontFamily={FONT_JP}>
        {xLabel}
      </text>
      <text x={22} y={(T + h - B) / 2} fill={BRAND.hudDim} fontSize={22} textAnchor="middle" fontFamily={FONT_JP} transform={`rotate(-90 22 ${(T + h - B) / 2})`}>
        {yLabel}
      </text>
      {hline ? (
        <g>
          <line x1={L} x2={w - R} y1={Y(hline.y)} y2={Y(hline.y)} stroke={hline.color} strokeDasharray="8 8" strokeWidth={2} />
          <text x={w - R - 6} y={Y(hline.y) - 10} fill={hline.color} fontSize={20} textAnchor="end" fontFamily={FONT_JP}>
            {hline.label}
          </text>
        </g>
      ) : null}
      <g clipPath={`url(#clip-${w}-${h})`}>
        {series.map((s) => (
          <g key={s.name}>
            {s.pts.map((p) =>
              p.sd ? <line key={`e${p.x}`} x1={X(p.x)} x2={X(p.x)} y1={Y(Math.max(0, p.y - p.sd))} y2={Y(p.y + p.sd)} stroke={s.color} strokeOpacity={0.45} strokeWidth={2} /> : null,
            )}
            <polyline
              points={s.pts.map((p) => `${X(p.x)},${Y(p.y)}`).join(" ")}
              fill="none"
              stroke={s.color}
              strokeWidth={4}
              strokeDasharray={s.dashed ? "10 8" : undefined}
              strokeLinejoin="round"
            />
            {s.pts.map((p) => (
              <circle key={p.x} cx={X(p.x)} cy={Y(p.y)} r={6} fill={s.color} />
            ))}
          </g>
        ))}
        {marks.map((m) => (
          <g key={m.label}>
            <circle cx={X(m.x)} cy={Y(m.y)} r={14} fill="none" stroke={m.color} strokeWidth={3} />
            <text x={X(m.x) + 20} y={Y(m.y) - 18} fill={m.color} fontSize={22} fontFamily={FONT_JP} fontWeight={700}>
              {m.label}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
};

export const Legend: React.FC<{ items: { name: string; color: string; dashed?: boolean }[] }> = ({ items }) => (
  <div style={{ display: "flex", gap: 28, flexWrap: "wrap" }}>
    {items.map((it) => (
      <div key={it.name} style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ width: 28, height: 0, borderTop: `4px ${it.dashed ? "dashed" : "solid"} ${it.color}` }} />
        <div style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.medium, fontSize: 22, color: BRAND.hudText }}>{it.name}</div>
      </div>
    ))}
  </div>
);

/** 横棒（数値つき）。progress で伸びる */
export const BarRow: React.FC<{ label: string; sub?: string; value: number; max: number; text: string; color: string; progress: number; width?: number }> = ({
  label,
  sub,
  value,
  max,
  text,
  color,
  progress,
  width = 760,
}) => (
  <div style={{ display: "flex", alignItems: "center", marginBottom: 26 }}>
    <div style={{ width: 380 }}>
      <div style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.bold, fontSize: 26, color: BRAND.hudText }}>{label}</div>
      {sub ? <div style={{ fontFamily: FONT_JP, fontWeight: WEIGHT.medium, fontSize: 17, color: BRAND.hudDim, marginTop: 4 }}>{sub}</div> : null}
    </div>
    <div style={{ width: (value / max) * width * progress, height: 34, background: color, borderRadius: 4 }} />
    <div style={{ fontFamily: FONT_MONO, fontSize: 30, color: BRAND.hudText, marginLeft: 16, opacity: progress > 0.6 ? 1 : 0 }}>{text}</div>
  </div>
);

/** グリッドロックの仕組み：1つの街区を囲む4本の道路が満杯で、互いに待ち合う */
export const GridlockDiagram: React.FC<{ fill: number; arrows: number; size?: number }> = ({ fill, arrows, size = 620 }) => {
  const S = size;
  const m = 90; // 交差点の位置（内側）
  const nodes = [
    [m, m],
    [S - m, m],
    [S - m, S - m],
    [m, S - m],
  ];
  const roads = [0, 1, 2, 3].map((i) => [nodes[i], nodes[(i + 1) % 4]]);
  const carsPer = 7;
  return (
    <svg width={S} height={S}>
      {roads.map(([a, b], i) => (
        <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#1E293B" strokeWidth={44} />
      ))}
      {nodes.map(([x, y], i) => (
        <rect key={i} x={x - 32} y={y - 32} width={64} height={64} fill="#263449" stroke={BRAND.hudLine} />
      ))}
      {roads.map(([a, b], i) =>
        Array.from({ length: carsPer }, (_, k) => {
          const show = (k + 1) / carsPer <= fill + 1e-6;
          const u = 0.18 + (k / (carsPer - 1)) * 0.64;
          const x = a[0] + (b[0] - a[0]) * (1 - u);
          const y = a[1] + (b[1] - a[1]) * (1 - u);
          const horiz = Math.abs(b[0] - a[0]) > 1;
          return show ? (
            <rect key={`${i}-${k}`} x={x - (horiz ? 22 : 12)} y={y - (horiz ? 12 : 22)} width={horiz ? 44 : 24} height={horiz ? 24 : 44} rx={6} fill={BRAND.failure} opacity={0.92} />
          ) : null;
        }),
      )}
      {nodes.map(([x, y], i) => {
        const [nx, ny] = nodes[(i + 1) % 4];
        const mx = x + (nx - x) * 0.5;
        const my = y + (ny - y) * 0.5;
        return (
          <g key={`a${i}`} opacity={arrows}>
            <path
              d={`M ${x + (nx - x) * 0.1} ${y + (ny - y) * 0.1} Q ${(x + nx) / 2 + (S / 2 - mx) * 0.55} ${(y + ny) / 2 + (S / 2 - my) * 0.55} ${x + (nx - x) * 0.9} ${y + (ny - y) * 0.9}`}
              fill="none"
              stroke={BRAND.focus}
              strokeWidth={4}
              strokeDasharray="10 8"
              markerEnd="url(#arrow)"
            />
          </g>
        );
      })}
      <defs>
        <marker id="arrow" markerWidth="12" markerHeight="12" refX="8" refY="6" orient="auto">
          <path d="M0,0 L12,6 L0,12 z" fill={BRAND.focus} />
        </marker>
      </defs>
      <text x={S / 2} y={S / 2 + 10} fill={BRAND.focus} fontSize={30} textAnchor="middle" fontFamily={FONT_JP} fontWeight={700} opacity={arrows}>
        前が空くのを待ち続ける
      </text>
    </svg>
  );
};
