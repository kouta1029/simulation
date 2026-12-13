// 空気抵抗つきの落下（速さの2乗に比例する抵抗）。解析解で計算する
// v(t) = vt·tanh(g t / vt),  落ちた距離 y(t) = (vt²/g)·ln cosh(g t / vt)
export const G = 9.8; // 重力加速度 [m/s²]
export const RHO = 1.2; // 空気の密度 [kg/m³]（20℃・1気圧）
export const HEIGHT = 300; // ビルの高さ [m]
export const CD_FLAT = 1.17; // 薄い円板を面に垂直に流れが当たるときの抗力係数
export const CD_EDGE = 0.8; // 横向き（ふちから）落ちる場合の目安

// 造幣局の公表値：1円玉 1.0g・直径20mm・厚さ1.5mm、10円玉 4.5g・直径23.5mm・厚さ1.5mm
export const COINS = {
  yen1: { mass: 1.0e-3, diameter: 0.02, thickness: 0.0015 },
  yen10: { mass: 4.5e-3, diameter: 0.0235, thickness: 0.0015 },
};
export type Coin = (typeof COINS)["yen1"];

const faceArea = (c: Coin) => Math.PI * (c.diameter / 2) ** 2;
const edgeArea = (c: Coin) => c.diameter * c.thickness;

/** 終端速度 [m/s]（抵抗＝重さ になる速さ） */
export const terminal = (c: Coin, cd = CD_FLAT, area = faceArea(c)) =>
  Math.sqrt((2 * c.mass * G) / (RHO * cd * area));

export const VT = terminal(COINS.yen1); // 約6.67m/s
export const VT_EDGE = terminal(COINS.yen1, CD_EDGE, edgeArea(COINS.yen1));
export const VT_10 = terminal(COINS.yen10);

export const air = {
  speed: (t: number, vt = VT) => vt * Math.tanh((G * t) / vt),
  fallen: (t: number, vt = VT) => ((vt * vt) / G) * Math.log(Math.cosh((G * t) / vt)),
  landTime: (vt = VT) => (vt / G) * Math.acosh(Math.exp((HEIGHT * G) / (vt * vt))),
};
export const vacuum = {
  speed: (t: number) => G * t,
  fallen: (t: number) => 0.5 * G * t * t,
  landTime: () => Math.sqrt((2 * HEIGHT) / G),
};

export const T_VAC = vacuum.landTime(); // 7.82秒
export const T_AIR = air.landTime(); // 45.4秒
export const V_VAC = vacuum.speed(T_VAC); // 76.7m/s
export const KE_VAC = 0.5 * COINS.yen1.mass * V_VAC ** 2; // 2.94J
export const KE_AIR = 0.5 * COINS.yen1.mass * VT ** 2; // 0.022J
export const ENERGY_RATIO = KE_VAC / KE_AIR; // 約132
export const EQUIV_DROP = (VT * VT) / (2 * G); // 同じ速さになる落下の高さ 2.27m

export const kmh = (v: number) => v * 3.6;

/** 高さ（地面から）。着地後は0 */
export const heightAt = (kind: "vac" | "air", t: number) =>
  Math.max(0, HEIGHT - (kind === "vac" ? vacuum.fallen(t) : air.fallen(t)));
export const speedAt = (kind: "vac" | "air", t: number) => {
  const landed = t >= (kind === "vac" ? T_VAC : T_AIR);
  if (landed) return kind === "vac" ? V_VAC : air.speed(T_AIR);
  return kind === "vac" ? vacuum.speed(t) : air.speed(t);
};

// 発泡スチロール（ビーズ法EPS・密度20kg/m³程度）の圧縮強さ。約100kPaとして、
// 面を下にした硬貨が一定の抵抗（強さ×面積）を受けながら止まるまでの深さを目安として出す
export const FOAM_STRENGTH = 100e3; // [Pa]
export const FOAM_FORCE = FOAM_STRENGTH * Math.PI * (COINS.yen1.diameter / 2) ** 2; // 約31N
export const DENT_VAC = KE_VAC / FOAM_FORCE; // 約0.094m
export const DENT_AIR = KE_AIR / FOAM_FORCE; // 約0.0007m
