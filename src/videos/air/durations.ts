// 各シーンの長さ [フレーム]。ナレーションなし・文字だけなので、読み切れる長さにする
// （目安：1秒に4文字。見出し＋補足を読んで、映像を見る余裕を足す）
export const DUR = [180, 180, 150, 180, 180, 180, 210];
export const START = DUR.map((_, i) => DUR.slice(0, i).reduce((s, x) => s + x, 0));
export const TOTAL = DUR.reduce((s, x) => s + x, 0);
