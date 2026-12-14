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

export const Sofa: React.FC<P & { w?: number; color?: string }> = ({ w = 2.0, color = "#5C7FA3", ...g }) => (
  <G {...g}>
    <Box p={[0, 0.22, 0]} s={[w, 0.44, 0.85]} c={color} />
    <Box p={[0, 0.62, -0.33]} s={[w, 0.5, 0.2]} c={color} />
    <Box p={[-w / 2 + 0.1, 0.52, 0]} s={[0.2, 0.3, 0.85]} c={color} />
    <Box p={[w / 2 - 0.1, 0.52, 0]} s={[0.2, 0.3, 0.85]} c={color} />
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
export const Window: React.FC<P & { w?: number; h?: number }> = ({ w = 1.4, h = 1.2, ...g }) => (
  <G {...g}>
    <Box p={[0, 0, 0]} s={[w + 0.12, h + 0.12, 0.06]} c="#F4F4F4" />
    <Box p={[0, 0, 0.02]} s={[w, h, 0.04]} c="#A9D8F5" />
    <Box p={[0, -h * 0.2, 0.035]} s={[w, h * 0.35, 0.02]} c="#C8E8FA" />
    <Box p={[0, 0, 0.05]} s={[0.05, h, 0.03]} c="#F4F4F4" />
  </G>
);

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
