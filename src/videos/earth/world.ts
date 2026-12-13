// 「もし地球の自転が1秒だけ止まったら？」の計算。t は地面が止まってからの秒（止まる前は負）
// 東を +z（通りの奥から手前へ）にとる

// 地球の自転による地面の速さ：赤道で 2π×6378km ÷ 23時間56分4秒（恒星日） = 約465m/s
export const EARTH_R = 6378137;
export const SIDEREAL_DAY = 86164.1;
export const V_EQUATOR = (2 * Math.PI * EARTH_R) / SIDEREAL_DAY; // 465.1 m/s
export const LAT_TOKYO = 35.68;
export const groundSpeed = (latDeg: number) => V_EQUATOR * Math.cos((latDeg * Math.PI) / 180);
export const V_TOKYO = groundSpeed(LAT_TOKYO); // 約378m/s
export const kmh = (v: number) => v * 3.6;

export const STOP = 1; // 地面が止まっている時間 [秒]

// 地面に固定されていないもの（車・屋台・風船・水・空気）は、地面が止まっても東へ同じ速さで進み続ける。
// 1秒後に地面がまた回り出すと、地面とほぼ同じ速さになって止まる（摩擦などは小さいので無視）
export const looseShift = (t: number) => (t <= 0 ? 0 : Math.min(t, STOP) * V_TOKYO);

export const fmtClock = (t: number) => {
  const a = Math.abs(t);
  const m = Math.floor(a / 60);
  const s = a - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, "0")}`;
};
