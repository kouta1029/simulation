// 背景セット。床は x: -4.5〜4.5, z: -3.5〜3.5。奥の壁は z=-3.5、左の壁は x=-4.5（カメラは右手前から見る）。
// 人物は床の中央あたり（x: -2〜2, z: -1〜2）に立たせると見やすい。
import React from "react";
import { Box } from "../people/Box";
import { Board, Calendar, Chair, CrtTV, Desk, Door, Genkan, LowTable, Monitor, Plant, Rug, Shelf, Sofa, TV, WallClock, Window } from "./furniture";

/** 時代（部屋の家具が変わる）。past＝40年前、now＝今 */
export type Era = "past" | "now";

export type SetName = "room" | "office" | "classroom";
export const SET_LABELS: Record<SetName, string> = { room: "部屋", office: "オフィス", classroom: "教室" };

const X0 = -4.5;
const Z0 = -3.5;
const WALL_H = 6.0;
const BACK = Z0 + 0.06; // 奥の壁の表面
const LEFT = X0 + 0.06; // 左の壁の表面

const Shell: React.FC<{ floor: string; wall: string; wall2?: string; line?: string }> = ({ floor, wall, wall2, line }) => (
  <group>
    <Box p={[5.5, -0.05, 6.5]} s={[21, 0.1, 20]} c={floor} />
    {line
      ? Array.from({ length: 9 }).map((_, i) => <Box key={i} p={[X0 + 0.5 + i * 1.0, 0.002, 0]} s={[0.02, 0.004, 7.0]} c={line} />)
      : null}
    <Box p={[5.5, WALL_H / 2, Z0]} s={[21, WALL_H, 0.12]} c={wall} />
    <Box p={[X0, WALL_H / 2, 6.5]} s={[0.12, WALL_H, 20.2]} c={wall2 ?? wall} />
    {/* 幅木 */}
    <Box p={[0, 0.06, BACK + 0.01]} s={[9.4, 0.12, 0.03]} c="#FFFFFF" />
    <Box p={[LEFT + 0.01, 0.06, 0]} s={[0.03, 0.12, 7.0]} c="#FFFFFF" />
  </group>
);

const R_LEFT = Math.PI / 2; // 左の壁に付けるものの向き

const Room: React.FC<{ clock: number; era: Era }> = ({ clock, era }) => (
  <group>
    <Shell floor="#C79A6B" wall="#F1E6D2" wall2="#E8DAC2" line="#B98D60" />
    <Window p={[-1.2, 1.65, BACK + 0.03]} w={1.8} h={1.3} minutes={clock} />
    <Window p={[LEFT + 0.03, 1.65, -0.6]} r={R_LEFT} w={1.4} h={1.3} minutes={clock} />
    <Shelf p={[2.6, 0, BACK + 0.2]} w={1.2} h={1.8} />
    {/* 時代で変わる家具（時計・食卓・窓は同じ物） */}
    {era === "past" ? <Sofa p={[-1.0, 0, -2.55]} w={2.2} color="#B07A55" floral /> : <Sofa p={[-1.0, 0, -2.55]} w={2.2} />}
    <Rug p={[-0.6, 0, -0.9]} w={3.2} d={2.2} color={era === "past" ? "#C9A27A" : "#D9C6A5"} />
    <LowTable p={[-0.9, 0, -1.3]} />
    {era === "past" ? <CrtTV p={[LEFT + 0.4, 0, 1.4]} r={R_LEFT} /> : <TV p={[LEFT + 0.35, 0, 1.4]} r={R_LEFT} />}
    <Calendar p={[1.9, 1.55, BACK + 0.04]} />
    <Genkan p={[LEFT + 0.02, 0, -2.4]} r={R_LEFT} />
    <Plant p={[0.8, 0, BACK + 0.35]} />
    <WallClock p={[1.0, 2.3, BACK + 0.04]} minutes={clock} />
    <Door p={[LEFT + 0.04, 0, -2.4]} r={R_LEFT} />
  </group>
);

const OfficeDesk: React.FC<{ p: [number, number, number]; r?: number }> = ({ p, r = 0 }) => (
  <group position={p} rotation={[0, r, 0]}>
    <Desk w={1.3} d={0.7} color="#E4E7EC" />
    <Monitor p={[0, 0.72, -0.12]} />
    <Box p={[0.35, 0.74, 0.12]} s={[0.3, 0.02, 0.12]} c="#3A3F4A" />
    <Chair p={[0, 0, 0.6]} r={Math.PI} h={0.48} color="#3A3F4A" />
  </group>
);

const Office: React.FC<{ clock: number }> = ({ clock }) => (
  <group>
    <Shell floor="#8E98A8" wall="#EEF1F5" wall2="#E3E8EF" />
    {[-2.8, -0.6, 1.6, 3.6].map((x) => (
      <Window key={x} p={[x, 1.7, BACK + 0.03]} w={1.6} h={1.5} minutes={clock} />
    ))}
    <Board p={[LEFT + 0.03, 1.5, -0.2]} r={R_LEFT} w={2.2} h={1.1} color="#FAFAFA" frame="#B8BEC8" />
    <OfficeDesk p={[-3.0, 0, -2.4]} />
    <OfficeDesk p={[-1.6, 0, -2.4]} />
    <OfficeDesk p={[2.2, 0, -2.4]} />
    <OfficeDesk p={[3.6, 0, -2.4]} />
    <Plant p={[0.3, 0, BACK + 0.35]} />
    <Shelf p={[LEFT + 0.25, 0, 2.2]} r={R_LEFT} w={1.2} h={1.4} />
    <WallClock p={[0.3, 2.55, BACK + 0.04]} minutes={clock} />
  </group>
);

const StudentDesk: React.FC<{ p: [number, number, number] }> = ({ p }) => (
  <group position={p}>
    <Desk w={0.7} d={0.5} h={0.66} color="#D9B88F" />
    <Chair p={[0, 0, 0.45]} r={Math.PI} h={0.42} color="#C99E6C" />
  </group>
);

const Classroom: React.FC<{ clock: number }> = ({ clock }) => (
  <group>
    <Shell floor="#B88F64" wall="#F3EEDF" wall2="#E9E2CE" line="#A57E57" />
    <Board p={[0.2, 1.55, BACK + 0.03]} w={3.8} h={1.3} />
    <Box p={[0.2, 0.15, BACK + 0.9]} s={[4.6, 0.3, 1.2]} c="#A57E57" />
    <Desk p={[0.2, 0.3, BACK + 0.9]} w={1.2} d={0.6} h={0.75} color="#9A7550" />
    {[-1.6, -0.2, 1.2].map((z) => (
      <Window key={z} p={[LEFT + 0.03, 1.7, z]} r={R_LEFT} w={1.2} h={1.4} minutes={clock} />
    ))}
    {[-3.4, -2.4, 2.6, 3.6].flatMap((x) => [-1.4, -0.3, 0.8].map((z) => <StudentDesk key={`${x}${z}`} p={[x, 0, z]} />))}
    <WallClock p={[3.2, 2.4, BACK + 0.04]} minutes={clock} />
    <Door p={[3.6, 0, BACK + 0.04]} />
  </group>
);

/** clock：壁の時計の時刻（0時からの分） */
export const SetScene: React.FC<{ name: SetName; clock?: number; era?: Era }> = ({ name, clock = 600, era = "now" }) => {
  switch (name) {
    case "room":
      return <Room clock={clock} era={era} />;
    case "office":
      return <Office clock={clock} />;
    case "classroom":
      return <Classroom clock={clock} />;
  }
};

export const SET_NAMES = Object.keys(SET_LABELS) as SetName[];

/** セットごとの背景（窓の外・画面の外）の色 */
export const SET_BG: Record<SetName, string> = { room: "#2B2F3A", office: "#2A3140", classroom: "#2E2A26" };
