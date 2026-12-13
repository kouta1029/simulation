// 「空気が1分だけ消えたら」の出来事と時刻。t は空気が消えてからの秒（消える前は負）
export const GONE = 60; // 空気が消えている長さ [秒]

export const airGone = (t: number) => t >= 0 && t < GONE;

// 車：時速36kmで走っていて、空気が消えるとエンジンが止まり、転がり抵抗などで 1m/s² で減速して止まる
// （空気がないので空気抵抗はない）
export const CAR_V = 10;
export const CAR_DECEL = 1;
export const carTravel = (t: number) => {
  if (t < 0) return CAR_V * t;
  const ts = Math.min(t, CAR_V / CAR_DECEL);
  return CAR_V * ts - 0.5 * CAR_DECEL * ts * ts;
};

// 火：燃えるための酸素がなくなり、すぐ消える（0〜0.3秒で小さくなる。時間は演出）
export const flameSize = (t: number) => (t < 0 || t >= GONE ? 1 : Math.max(0, 1 - t / 0.3));

// 風船：中の空気（約1気圧）が外へ押し広げ、ふくらんで破裂する（破裂までの時間は演出）
export const BALLOON_BURST = [0.32, 0.4, 0.46, 0.55, 0.62];
export const balloonScale = (t: number, i: number) => {
  if (t < 0) return 1;
  const tb = BALLOON_BURST[i];
  if (t >= tb) return 0;
  return 1 + 1.6 * (t / tb) ** 2;
};

// 水たまり：20℃の水の蒸気圧（約2.3kPa）より外の圧力が低いので、すぐ沸騰する。
// 蒸発で熱をうばわれて冷え、表面から凍りはじめる（凍る時刻は目安）
export const boilAmount = (t: number) => (t < 0 || t >= GONE ? 0 : Math.max(0, 1 - Math.max(0, t - 12) / 30));
export const iceAmount = (t: number) => (t < 0 ? 0 : Math.min(1, Math.max(0, (t - 15) / 25)));

// 人が意識を保てる時間（NASA の資料などで約9〜12秒）
export const CONSCIOUS = 10;

/** 時刻の表示 0:05.300 */
export const fmtClock = (t: number) => {
  const a = Math.abs(t);
  const m = Math.floor(a / 60);
  const s = a - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, "0")}`;
};
