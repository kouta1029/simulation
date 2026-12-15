// 家具・小物（すべて箱の組み合わせ）。原点は床の中心、正面は +z。
import React from "react";
import { Box } from "../people/Box";

type P = { p?: [number, number, number]; r?: number };
const G: React.FC<P & { children: React.ReactNode }> = ({ p = [0, 0, 0], r = 0, children }) => (
  <group position={p} rotation={[0, r, 0]}>
    {children}
  </group>
);

const WOOD = "#B8875A";
const WOOD_D = "#8A6240";

export const Chair: React.FC<P & { h?: number; color?: string }> = ({ h = 0.5, color = WOOD, ...g }) => (
  <G {...g}>
    <Box p={[0, h - 0.03, 0]} s={[0.5, 0.06, 0.48]} c={color} />
    <Box p={[0, h + 0.3, -0.22]} s={[0.5, 0.56, 0.05]} c={color} />
    {[-0.2, 0.2].flatMap((x) => [-0.19, 0.19].map((z) => <Box key={`${x}${z}`} p={[x, (h - 0.06) / 2, z]} s={[0.05, h - 0.06, 0.05]} c={WOOD_D} />))}
  </G>
);

export const Desk: React.FC<P & { w?: number; d?: number; h?: number; color?: string }> = ({ w = 1.2, d = 0.6, h = 0.72, color = WOOD, ...g }) => (
  <G {...g}>
    <Box p={[0, h - 0.03, 0]} s={[w, 0.06, d]} c={color} />
    {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Box key={`${sx}${sz}`} p={[sx * (w / 2 - 0.05), (h - 0.06) / 2, sz * (d / 2 - 0.05)]} s={[0.06, h - 0.06, 0.06]} c={WOOD_D} />))}
  </G>
);

export const Monitor: React.FC<P> = (g) => (
  <G {...g}>
    <Box p={[0, 0.02, 0]} s={[0.22, 0.04, 0.16]} c="#3A3F4A" />
    <Box p={[0, 0.14, 0]} s={[0.05, 0.22, 0.05]} c="#3A3F4A" />
    <Box p={[0, 0.36, 0]} s={[0.62, 0.38, 0.04]} c="#2B2F38" />
    <Box p={[0, 0.36, 0.022]} s={[0.56, 0.32, 0.01]} c="#7FB8E6" />
  </G>
);

export const Sofa: React.FC<P & { w?: number; color?: string; floral?: boolean }> = ({ w = 2.0, color = "#5C7FA3", floral, ...g }) => (
  <G {...g}>
    <Box p={[0, 0.22, 0]} s={[w, 0.44, 0.85]} c={color} />
    <Box p={[0, 0.62, -0.33]} s={[w, 0.5, 0.2]} c={color} />
    <Box p={[-w / 2 + 0.1, 0.52, 0]} s={[0.2, 0.3, 0.85]} c={color} />
    <Box p={[w / 2 - 0.1, 0.52, 0]} s={[0.2, 0.3, 0.85]} c={color} />
    {/* 花柄（40年前のソファ） */}
    {floral
      ? Array.from({ length: 14 }).map((_, k) => (
          <Box key={k} p={[-w / 2 + 0.2 + (k % 7) * ((w - 0.4) / 6), 0.5 + Math.floor(k / 7) * 0.2, -0.22]} s={[0.07, 0.07, 0.01]} c={k % 2 ? "#F2C14E" : "#F28E8E"} />
        ))
      : null}
  </G>
);

export const LowTable: React.FC<P> = (g) => (
  <G {...g}>
    <Box p={[0, 0.36, 0]} s={[1.1, 0.06, 0.6]} c={WOOD} />
    {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Box key={`${sx}${sz}`} p={[sx * 0.48, 0.17, sz * 0.24]} s={[0.06, 0.34, 0.06]} c={WOOD_D} />))}
  </G>
);

export const TV: React.FC<P> = (g) => (
  <G {...g}>
    <Box p={[0, 0.22, 0]} s={[1.4, 0.44, 0.42]} c={WOOD_D} />
    <Box p={[0, 0.5, 0]} s={[0.3, 0.12, 0.2]} c="#2B2F38" />
    <Box p={[0, 0.95, 0]} s={[1.3, 0.76, 0.06]} c="#1E2128" />
    <Box p={[0, 0.95, 0.032]} s={[1.2, 0.66, 0.01]} c="#33414F" />
  </G>
);

export const Shelf: React.FC<P & { w?: number; h?: number }> = ({ w = 1.0, h = 1.6, ...g }) => {
  const books = ["#C0392B", "#2E86C1", "#F1C40F", "#27AE60", "#8E44AD", "#E67E22", "#34495E"];
  return (
    <G {...g}>
      <Box p={[0, h / 2, 0]} s={[w, h, 0.36]} c={WOOD} />
      <Box p={[0, h / 2, 0.02]} s={[w - 0.08, h - 0.08, 0.34]} c={WOOD_D} />
      {[0.25, 0.5, 0.75].map((k, i) => (
        <group key={k}>
          <Box p={[0, h * k - 0.02, 0.03]} s={[w - 0.08, 0.04, 0.33]} c={WOOD} />
          {Array.from({ length: 6 }).map((_, j) => (
            <Box key={j} p={[-w / 2 + 0.12 + j * 0.13, h * k + 0.13, 0.04]} s={[0.1, 0.26 - ((i + j) % 3) * 0.03, 0.24]} c={books[(i * 3 + j) % books.length]} />
          ))}
        </group>
      ))}
    </G>
  );
};

export const Plant: React.FC<P> = (g) => (
  <G {...g}>
    <Box p={[0, 0.18, 0]} s={[0.32, 0.36, 0.32]} c="#C8703C" />
    <Box p={[0, 0.55, 0]} s={[0.45, 0.4, 0.45]} c="#4E9A55" />
    <Box p={[0.05, 0.85, -0.03]} s={[0.3, 0.3, 0.3]} c="#5DB365" />
  </G>
);

export const Rug: React.FC<P & { w?: number; d?: number; color?: string }> = ({ w = 2.6, d = 1.8, color = "#D9C6A5", ...g }) => (
  <G {...g}>
    <Box p={[0, 0.006, 0]} s={[w, 0.012, d]} c={color} />
    <Box p={[0, 0.013, 0]} s={[w - 0.3, 0.004, d - 0.3]} c="#C9B28C" />
  </G>
);

/** 壁に付けるもの（窓・ボード類）は、壁の面に平行に置く（r で向きを合わせる） */
/** 時刻（0時からの分）から窓の外の色：朝・昼＝水色、夕方＝オレンジ、夜＝紺 */
export const skyColor = (minutes: number) => {
  const h = ((minutes / 60) % 24 + 24) % 24;
  if (h < 5 || h >= 19.5) return { sky: "#24324F", low: "#33456B" };
  if (h < 6.5) return { sky: "#F2B8A0", low: "#F7D3B8" };
  if (h < 16) return { sky: "#A9D8F5", low: "#C8E8FA" };
  if (h < 18) return { sky: "#F4A261", low: "#F7C08A" };
  return { sky: "#6B5B95", low: "#8C78B0" };
};

export const Window: React.FC<P & { w?: number; h?: number; minutes?: number }> = ({ w = 1.4, h = 1.2, minutes = 600, ...g }) => {
  const c = skyColor(minutes);
  return (
  <G {...g}>
    <Box p={[0, 0, 0]} s={[w + 0.12, h + 0.12, 0.06]} c="#F4F4F4" />
    <Box p={[0, 0, 0.02]} s={[w, h, 0.04]} c={c.sky} />
    <Box p={[0, -h * 0.2, 0.035]} s={[w, h * 0.35, 0.02]} c={c.low} />
    <Box p={[0, 0, 0.05]} s={[0.05, h, 0.03]} c="#F4F4F4" />
  </G>
  );
};

export const Board: React.FC<P & { w?: number; h?: number; color?: string; frame?: string }> = ({ w = 2.6, h = 1.2, color = "#2F5D46", frame = "#8A6240", ...g }) => (
  <G {...g}>
    <Box p={[0, 0, 0]} s={[w + 0.12, h + 0.12, 0.05]} c={frame} />
    <Box p={[0, 0, 0.02]} s={[w, h, 0.04]} c={color} />
    <Box p={[0, -h / 2 - 0.07, 0.07]} s={[w, 0.04, 0.12]} c={frame} />
  </G>
);

export const Door: React.FC<P & { color?: string }> = ({ color = "#A9845E", ...g }) => (
  <G {...g}>
    <Box p={[0, 1.0, 0]} s={[0.95, 2.0, 0.06]} c="#EDE6DA" />
    <Box p={[0, 0.98, 0.02]} s={[0.85, 1.92, 0.05]} c={color} />
    <Box p={[0.3, 0.95, 0.06]} s={[0.1, 0.04, 0.04]} c="#D4AF37" />
  </G>
);

/** 壁掛け時計。minutes は 0時からの分（7:30 なら 450）。針は時刻どおりに回る */
export const WallClock: React.FC<P & { minutes?: number }> = ({ minutes = 600, ...g }) => {
  const hourA = -((minutes / 60) % 12) / 12 * Math.PI * 2;
  const minA = -(minutes % 60) / 60 * Math.PI * 2;
  return (
    <G {...g}>
      <Box p={[0, 0, 0]} s={[0.46, 0.46, 0.05]} c="#3A3F4A" />
      <Box p={[0, 0, 0.02]} s={[0.4, 0.4, 0.04]} c="#FAFAFA" />
      {[0, 1, 2, 3].map((i) => (
        <Box key={i} p={[Math.sin((i * Math.PI) / 2) * 0.16, Math.cos((i * Math.PI) / 2) * 0.16, 0.042]} s={[0.025, 0.025, 0.005]} c="#666" />
      ))}
      <group position={[0, 0, 0.045]} rotation={[0, 0, hourA]}>
        <Box p={[0, 0.05, 0]} s={[0.035, 0.11, 0.008]} c="#222" />
      </group>
      <group position={[0, 0, 0.05]} rotation={[0, 0, minA]}>
        <Box p={[0, 0.075, 0]} s={[0.022, 0.16, 0.008]} c="#222" />
      </group>
      <Box p={[0, 0, 0.056]} s={[0.035, 0.035, 0.006]} c="#C0392B" />
    </G>
  );
};

/** 箱型のテレビ（40年前） */
export const CrtTV: React.FC<P> = (g) => (
  <G {...g}>
    <Box p={[0, 0.22, 0]} s={[1.0, 0.44, 0.5]} c={WOOD_D} />
    <Box p={[0, 0.78, -0.05]} s={[0.8, 0.66, 0.6]} c="#6E6A63" />
    <Box p={[-0.08, 0.8, 0.26]} s={[0.52, 0.44, 0.02]} c="#3E4A44" />
    <Box p={[0.3, 0.88, 0.26]} s={[0.08, 0.08, 0.03]} c="#C9B28C" />
    <Box p={[0.3, 0.72, 0.26]} s={[0.08, 0.08, 0.03]} c="#C9B28C" />
    <Box p={[-0.1, 1.15, -0.05]} s={[0.02, 0.3, 0.02]} r={[0, 0, 0.5]} c="#999" />
    <Box p={[0.1, 1.15, -0.05]} s={[0.02, 0.3, 0.02]} r={[0, 0, -0.5]} c="#999" />
  </G>
);

/** 壁のカレンダー（今日の日に赤い丸） */
export const Calendar: React.FC<P> = (g) => (
  <G {...g}>
    <Box p={[0, 0, 0]} s={[0.5, 0.62, 0.02]} c="#FAFAFA" />
    <Box p={[0, 0.25, 0.012]} s={[0.5, 0.12, 0.01]} c="#C0392B" />
    {Array.from({ length: 28 }).map((_, k) => (
      <Box key={k} p={[-0.18 + (k % 7) * 0.06, 0.12 - Math.floor(k / 7) * 0.09, 0.012]} s={[0.035, 0.035, 0.006]} c={k === 17 ? "#C0392B" : "#9AA0A8"} />
    ))}
  </G>
);

/** 玄関：たたき・靴箱・マット・靴（ドアの前に置く。r でドアの向きに合わせる） */
export const Genkan: React.FC<P> = (g) => (
  <G {...g}>
    <Box p={[0, 0.005, 0.55]} s={[1.3, 0.03, 1.1]} c="#8E8A84" />
    <Box p={[0, 0.006, 1.25]} s={[0.9, 0.02, 0.3]} c="#7C9A6B" />
    <Box p={[0.85, 0.45, 0.4]} s={[0.4, 0.9, 0.8]} c={WOOD} />
    <Box p={[0.65, 0.45, 0.4]} s={[0.01, 0.8, 0.7]} c={WOOD_D} />
    {[-0.25, 0.1].map((x) => (
      <group key={x}>
        <Box p={[x, 0.04, 0.55]} s={[0.12, 0.07, 0.26]} c="#3A2A1E" />
        <Box p={[x + 0.14, 0.04, 0.55]} s={[0.12, 0.07, 0.26]} c="#3A2A1E" />
      </group>
    ))}
  </G>
);

/** 食卓の上の茶わん・お皿・はし（h＝食卓の高さ） */
export const Dishes: React.FC<P & { h?: number; n?: number }> = ({ h = 0.58, n = 2, ...g }) => (
  <G {...g}>
    {Array.from({ length: n }).map((_, k) => {
      const x = (k - (n - 1) / 2) * 0.42;
      return (
        <group key={k} position={[x, h, -0.1]}>
          <Box p={[0, 0.012, 0.05]} s={[0.24, 0.02, 0.24]} c="#F4F1EA" />
          <Box p={[-0.1, 0.045, -0.12]} s={[0.12, 0.07, 0.12]} c="#C0392B" />
          <Box p={[0.12, 0.03, -0.12]} s={[0.11, 0.05, 0.11]} c="#F4F1EA" />
          <Box p={[0.16, 0.01, 0.06]} s={[0.012, 0.012, 0.2]} c="#7A5230" />
        </group>
      );
    })}
  </G>
);

/** 食卓の上のノート（開いたまま） */
export const Notebook: React.FC<P & { h?: number }> = ({ h = 0.58, ...g }) => (
  <G {...g}>
    <Box p={[-0.11, h + 0.008, 0]} s={[0.21, 0.012, 0.28]} c="#FAFAFA" r={[0, 0, 0.04]} />
    <Box p={[0.11, h + 0.008, 0]} s={[0.21, 0.012, 0.28]} c="#FAFAFA" r={[0, 0, -0.04]} />
    {[-0.08, -0.03, 0.02, 0.07].map((z) => (
      <Box key={z} p={[0.11, h + 0.016, z]} s={[0.16, 0.002, 0.006]} c="#9AA0A8" />
    ))}
  </G>
);
