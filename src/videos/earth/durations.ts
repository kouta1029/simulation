// 各シーンの長さ [フレーム]。文字だけで伝えるので、読み切れる長さにする
export const DUR = [180, 180, 150, 150, 180, 150, 210];
export const START = DUR.map((_, i) => DUR.slice(0, i).reduce((s, x) => s + x, 0));
export const TOTAL = DUR.reduce((s, x) => s + x, 0);
