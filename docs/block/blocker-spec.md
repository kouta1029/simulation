# BLOCKER 3Dキャラクター統一規格書（Three.js実装仕様）

出典：依頼者が Gemini で作った規格書（https://share.gemini.google/pbvk4wFcjI63）の本文。ブロック人形（src/lib/people/BlockPerson.tsx ほか）はこの規格に合わせている。

## このリポジトリでの対応

- 体型：男の子・女の子＝児童、男性・女性＝成人、おじいさん・おばあさん＝シニア。女性の体型はスリム補正（`src/lib/people/bodies.ts` の `BLOCK_BODIES`）。ティーンの体型はまだない。
- 表情：規格の10表情を、既存の表情IDに当てている（neutral→normal、smile→happy、smug→sly）。laugh・confused・deadpan・anxious は新しく足した。sad の「潤み目＋涙粒」は sad、もとからある worried・smile（作り笑い）・sleepy・cry はそのまま残した（`src/lib/people/AnimeFace.tsx`）。
- 顔は画像（アトラス・CanvasTexture）ではなく、形を切り抜いた板を規格の位置に重ねて描く。感情マークは Canvas に描いた Sprite（`src/lib/people/EmotionIcon.tsx`）。
- 前髪は眉（V0.71）の上で止める。髪の土台は頭の前面で眉より上だけをおおう。

## 規格書の本文

BLOCKER 3Dキャラクター統一規格書（Three.js実装仕様）
角丸ブロック素体＋立体スカルプト髪＋2Dアニメ調フェイスの「BLOCKER」スタイルを、Three.js（および React Three Fiber）上でプロシージャル生成・glTFパーツ換装・アニメーション運用するための共通規格。
1. 基本設計ルール（座標系・造形・マテリアル）
1.1 座標系とスケール
単位系: 1 unit = 1.0 m（建築・街並み・物理演算と1:1で整合するワールドスケール）
軸定義: 右手座標系 / Y-up / キャラクター正面 = +Z / 右手側 = -X / 左手側 = +X
原点（Root Pivot）: 両足の接地中心 (0, 0, 0)。どの年齢・体格でも mesh.position.y = 0 で地面に正確に接地する。
頭部スケーリング統一ポリシー: 年齢が変わっても頭部サイズは 0.90x 〜 1.02x の狭い範囲に留め、主に胴体長・脚長・肩幅で頭身差を作る。これにより世界観の統一感を保ちつつ、髪・帽子・メガネ・表情テクスチャを全年齢で共通利用できる。
1.2 ブロック造形ルール（角丸・クリアランス）
完全な鋭角ボックス（BoxGeometry）は使用せず、おもちゃ感のある角丸直方体（RoundedBoxGeometry または ExtrudeGeometry のベベル）を使用する。
対象部位
角丸半径 (radius)
分割数 (segments)
設計意図
頭部キューブ
0.035 m
4
顔の平面エリアを広く確保しつつ縁にハイライトを作る
胴体・腰ブロック
0.025 m
3
パーカーや衣服の厚み・柔らかさを表現
腕・脚ブロック
0.020 m
3
可動フィギュア風のエッジ感を維持
耳パーツ
0.015 m
2
頭側面に沿う角丸カプセル／小ブロック
関節クリアランス（肩・股）
0.015 〜 0.020 m
—
意図的な隙間を設け、回転時のめり込み防止とトイ感を両立
1.3 マテリアル質感規格（MeshStandardMaterial）
画像特有の「セミマットなABS樹脂・ソフトビニールトイ質感」を再現するための基準値。
パーツ種別
roughness
metalness
補足設定
肌（顔・首・耳・手）
0.58
0.00
色味例 #FFDBC5〜#F5C7A9。環境光（HemisphereLight）で影が暗くなりすぎないよう調整
髪の毛
0.48
0.02
肌よりわずかに艶を出し、房の立体エッジにリムライトを拾わせる
衣服（布・パーカー）
0.68
0.00
プラスチック感を残しつつマット寄り。ファスナー・紐など小物だけ 0.35 に落とすと映える
小物（メガネ枠・ヘッドホン）
0.28
0.10
樹脂光沢。レンズは MeshPhysicalMaterial（transmission: 0.7, roughness: 0.05）
顔面パーツ（目・眉・口）
0.40
0.00
transparent: true, polygonOffset 有効。影を受けにくくする場合は emissiveIntensity: 0.08 程度
2. 基準寸法とシーングラフ構成（ティーン / 3.0頭身基準）
すべてのパーツおよびソケット設計は、ティーン（標準3.0頭身・全高 1.38 m）を 1.0 の基準とする。
2.1 基準パーツ寸法表（単位: m）
部位
幅 (W / X)
高さ (H / Y)
奥行 (D / Z)
ローカルPivot原点位置
備考
頭部（Head Base）
0.500
0.460
0.460
頭部底面中心 (0, 0, 0)
縦横比 1.00 : 0.92 : 0.92。髪ボリュームは外寸に +0.06〜0.12 m
耳（Ear L/R）
0.045
0.095
0.050
頭部左右側面中央やや下
頭底面から Y = 0.19 m、X = ±0.25 m、Z = -0.02 m
首（Neck）
0.150
0.080
0.150
胴体上面中心
円柱または角丸柱。上下にめり込み、露出高は 0.030 m
胴体（Torso）
0.380
0.450
0.260
胴体底面中心（腰中心）
素体 W0.34×D0.22 に衣服厚 +0.02 m を加えた外寸基準
腕（Arm L/R）
0.140
0.420
0.140
肩ジョイント中心（上端から -0.05 m）
胴体側面から隙間 0.015 m。両腕外端幅 0.690 m（頭幅の1.38倍）
脚（Leg L/R）
0.180
0.420
0.200
股関節中心（上端）
左右脚の隙間 0.020 m。下部 0.100 m を靴パーツ領域として分割可
2.2 シーングラフ階層とソケット（マウントポイント）
歩行・うなずき・アイテム保持・感情アイコン表示を統一コードで制御するための THREE.Group 構成。
characterRoot (Y = 0: 接地原点)
 └─ pelvisPivot (Y = legH + hipGap: 腰・重心移動/ジャンプ/しゃがみ制御)
     ├─ torsoGroup (胴体メッシュ / パーカー・ジャケット・襟・紐)
     │   ├─ backpackSocket (背中中央: 0, torsoH * 0.55, -torsoD * 0.5)
     │   ├─ neckPivot (Y = torsoH + neckGap: 首の傾き・うなずき)
     │   │   └─ headGroup (scale = headScale)
     │   │       ├─ headBaseMesh (角丸キューブ + 耳メッシュ L/R)
     │   │       ├─ facePlane (Z = +headD * 0.5 + 0.002: 表情レンダリング面)
     │   │       ├─ hairSocket (Y = 0: 髪型メッシュ原点)
     │   │       ├─ hatSocket (Y = headH: 帽子・カチューシャ原点)
     │   │       ├─ eyewearSocket (Y = headH * 0.48, Z = +headD * 0.5 + 0.012: メガネ)
     │   │       ├─ headphoneSocket (Y = headH * 0.45, Z = -0.02: ヘッドホン)
     │   │       └─ emotionSocket (X = -headW * 0.68, Y = headH * 0.92, Z = +0.05: 感情アイコン)
     │   ├─ shoulderPivotL (+X = torsoW * 0.5 + shoulderGap + armW * 0.5, Y = torsoH - 0.06)
     │   │   └─ armGroupL (左腕メッシュ)
     │   │       └─ handSocketL (Y = -armH + 0.05, Z = +0.04: 左手持ちアイテム)
     │   └─ shoulderPivotR (-X = -(torsoW * 0.5 + shoulderGap + armW * 0.5), Y = torsoH - 0.06)
     │       └─ armGroupR (右腕メッシュ)
     │           └─ handSocketR (Y = -armH + 0.05, Z = +0.04: 右手持ちアイテム)
     ├─ hipPivotL (+X = legW * 0.5 + legGap * 0.5, Y = -hipGap: 左股関節)
     │   └─ legGroupL (左脚 + 左靴メッシュ)
     └─ hipPivotR (-X = -(legW * 0.5 + legGap * 0.5), Y = -hipGap: 右股関節)
         └─ legGroupR (右脚 + 右靴メッシュ)
3. 年齢別の頭身・体格プリセット規格
3.1 年齢カテゴリ別 寸法テーブル
全高は legH + hipGap + torsoH + neckGap + (0.460 * headScale) で厳密に一致する。
年齢カテゴリ
想定年齢
目標頭身
全高 (m)
目線高 (m)
headScale
頭高 (m)
胴体 W×H×D (m)
腕 W×H×D (m)
脚 W×H×D (m)
首/股ギャップ (m)
幼児 (toddler)
3〜5歳
2.1
0.87
0.65
0.90
0.414
0.30 × 0.24 × 0.22
0.110 × 0.23 × 0.110
0.140 × 0.185 × 0.160
0.016 / 0.015
児童 (child)
6〜12歳
2.5
1.10
0.87
0.95
0.437
0.34 × 0.34 × 0.24
0.125 × 0.32 × 0.125
0.160 × 0.285 × 0.180
0.023 / 0.015
ティーン (teen)
13〜18歳
3.0
1.38
1.14
1.00
0.460
0.38 × 0.45 × 0.26
0.140 × 0.42 × 0.140
0.180 × 0.420 × 0.200
0.030 / 0.020
成人 (adult)
19〜59歳
3.5
1.65
1.41
1.02
0.469
0.44 × 0.54 × 0.28
0.155 × 0.52 × 0.155
0.205 × 0.585 × 0.220
0.036 / 0.020
シニア (senior)
60歳〜
3.3
1.51
1.27
1.00
0.460
0.41 × 0.49 × 0.27
0.145 × 0.47 × 0.145
0.190 × 0.515 × 0.205
0.025 / 0.020
シニアの姿勢補正: デフォルトの静止ポーズで torsoGroup.rotation.x = +0.08 rad（約4.5°の前傾）、neckPivot.rotation.x = -0.06 rad（視線を水平に戻す補正）を適用し、立ち姿だけで年齢差を伝える。
幼児・児童の顔パーツ補正: headScale 縮小に加え、目の配置Y座標を -2%（やや下寄り）、目の縦横比を 1.08x（わずかに大きめ）にすると幼さが際立つ。
3.2 体格バリエーション補正係数（Build Modifiers）
年齢プリセットの基準寸法に対し、以下の乗数を適用して体格差を生成する。頭部の幅・高さは極端に変えず（最大 ±5%）、胴体と四肢の厚みで表現するのが破綻しないコツ。
体格タイプ
torsoW
torsoD
armW / D
legW / D
headW 補正
用途例
スリム (slim)
0.88
0.88
0.85
0.90
0.98
ガール・アイドル・細身キャラ
標準 (standard)
1.00
1.00
1.00
1.00
1.00
ボーイ・一般キャラ基準
スポーティ (athletic)
1.08
1.02
1.08
1.05
1.00
運動系・活動的な成人
がっしり (heavy)
1.22
1.28
1.18
1.18
1.05
大柄・ぽっちゃり・重量級キャラ
4. 顔・表情・感情エフェクト規格
4.1 顔面レンダリング方式（干渉回避設計）
配置: 頭部前面（Z = +headD / 2）から +0.002 m 浮かした PlaneGeometry(headW * 0.86, headH * 0.82) を facePlane として配置する（四隅の角丸エリアを避けるため、頭面より14〜18%小さく収める）。
前髪とのレイヤー分離: 前髪メッシュの背面は必ず Z >= +headD / 2 + 0.015 m のクリアランスを確保する。これにより、facePlane（+0.002 m）およびメガネ（+0.012 m）とのZファイティングや貫通を完全に防ぐ。
顔パーツの基準レイアウト（facePlane 上のUV座標、0.0〜1.0）:
眉中心: V = 0.68 〜 0.74
目中心: V = 0.48、U = 0.29（右目） / 0.71（左目）
口中心: V = 0.22、U = 0.50
チーク・そばかす: V = 0.36、U = 0.18 / 0.82
4.2 表情システム（10基本表情マッピング）
Three.jsで軽量かつ高解像度に切り替えるため、方式A（テクスチャアトラス）または方式B（CanvasTexture動的合成）を採用する。
方式A（アトラス方式）: 2048 × 2048 px（1セル 512 × 512 px の 4×4 グリッド）を用意し、texture.offset.set(col * 0.25, 1 - (row + 1) * 0.25) で瞬時に切り替える。
方式B（パーツ合成方式・推奨）: 512 × 512 px のオフスクリーンCanvasに「目（開/閉/半目/笑い/ウインク）」「眉（通常/怒り/困り）」「口（微笑/大口/驚き/への字）」「追加パーツ（涙・汗・頬紅）」を合成して CanvasTexture に流し込む。キャラごとの目の色・まつ毛差もコードで一括適用できる。
ID
表情名
目
眉
口
併用エフェクト（emotionSocket）
neutral
通常
開（標準）
水平
軽い微笑み曲線
なし
smile
笑顔
弓なり閉じ目
上げ弓なり
開口スマイル
なし
laugh
大笑い
> < 閉じ目
強上げ
大開口スマイル
なし
surprised
驚き
大きく見開き
高上げ
小さな縦楕円
黄色ビックリマーク（右上）
angry
怒り
吊り目＋半目
鋭角ハの字
歯見せ逆台形
赤色怒りマーク（右上）
confused
困惑
標準〜やや寄り
困り眉（八の字）
小さな逆U字
青色 ? マーク（右上）
sad
悲しみ
潤み目＋涙粒
強困り眉
下向き曲線
なし（目下に涙）
deadpan
呆れ
ジト目（上瞼直線）
水平低め
短い横直線
黒ぐるぐる線（右上）
anxious
不安
やや上目遣い
強困り眉
開き逆U字
水色大粒汗（頬右側）
smug
ドヤ顔
半目＋流し目
片側上げ
非対称ニヤリ
黄色キラキラ星（頬横）
4.3 感情エフェクト（Billboard Sprite）
emotionSocket に THREE.Sprite（サイズ 0.18 × 0.18 m 基準）を配置し、常にカメラ正対（ビルボード）させる。
ポップイン演出用に scale を 0 -> 1.15 -> 1.0 で約 0.2s のイージング補間するとアニメ調のキレが出る。
5. 髪・衣服・アクセサリ互換規格（モジュラー設計）
外部ツール（Blender等）でglTFパーツを量産する際の境界ルール。
髪型（hair_*.glb）:
原点 (0, 0, 0) を headGroup の底面中心に合わせる。
頭キューブ（W0.50 × H0.46 × D0.46）を包む「インナーキャップ」の内壁マージンは +0.008 m。
ポニーテール・ツインテール等の揺れものは、付け根に独立したボーンまたはサブグループを分け、移動速度に応じた遅延回転（バネ減衰）を掛ける。
帽子・ヘッドホン（hat_*.glb, headphone_*.glb）:
帽子: hatSocket（Y = headH）基準。ニット帽やキャップ着用時は、髪パーツ側の「頭頂部ボリューム用フラグ（hairTopHidden）」または帽子対応ローボリューム髪メッシュへ切り替えて貫通を防ぐ。
ヘッドホン: headphoneSocket 基準。イヤーカップ内側面は X = ±(headW * 0.5 + 0.045 m)（耳の外側にフィット）。
トップス・アウター:
パーカーのフードは胴体背面上端（Y = torsoH, Z = -torsoD * 0.5）から後方へ +0.08 m 張り出す構造とし、首回転時の後頭部髪との干渉を避けるためフード上端は Y = torsoH + 0.05 m 以下に抑える。
パーカーの紐・ファスナー・ボタンは胴体前面（Z = +torsoD * 0.5）から +0.006 m 前に配置する。
6. Three.js / TypeScript 実装用パラメータ定義
そのままプロジェクトに組み込める型定義・プリセット定数・座標計算ユーティリティ。
// characterSpec.ts
export type AgeGroup = 'toddler' | 'child' | 'teen' | 'adult' | 'senior';
export type BodyBuild = 'slim' | 'standard' | 'athletic' | 'heavy';
export type ExpressionId =
  | 'neutral'
  | 'smile'
  | 'laugh'
  | 'surprised'
  | 'angry'
  | 'confused'
  | 'sad'
  | 'deadpan'
  | 'anxious'
  | 'smug';
export interface Vec3 {
  x: number;
  y: number;
  z: number;
}
export interface AgePreset {
  label: string;
  targetHeadRatio: number;
  headScale: number;
  neckGap: number;
  hipGap: number;
  shoulderGap: number;
  legGap: number;
  torso: { w: number; h: number; d: number };
  arm: { w: number; h: number; d: number };
  leg: { w: number; h: number; d: number };
  posture: { torsoPitchRad: number; headPitchRad: number };
}
export interface BuildModifier {
  torsoW: number;
  torsoD: number;
  armWD: number;
  legWD: number;
  headW: number;
}
/** 基準定数（単位: m） */
export const BLOCKER_BASE = {
  head: { w: 0.50, h: 0.46, d: 0.46, bevel: 0.035 },
  ear: { w: 0.045, h: 0.095, d: 0.05, yRatio: 0.41, zOffset: -0.02 },
  neck: { radius: 0.075, height: 0.08 },
  bevel: { torso: 0.025, limb: 0.02 },
  facePlane: {
    wRatio: 0.86,
    hRatio: 0.82,
    zOffset: 0.002,
    eyeLevelRatioFromBottom: 0.48,
  },
  hairFrontMinZOffset: 0.015,
  eyewearZOffset: 0.012,
  emotionSpriteSize: 0.18,
} as const;
/** 年齢別プリセット */
export const AGE_PRESETS: Record<AgeGroup, AgePreset> = {
  toddler: {
    label: '幼児 (3-5歳)',
    targetHeadRatio: 2.1,
    headScale: 0.90,
    neckGap: 0.016,
    hipGap: 0.015,
    shoulderGap: 0.012,
    legGap: 0.016,
    torso: { w: 0.30, h: 0.24, d: 0.22 },
    arm: { w: 0.11, h: 0.23, d: 0.11 },
    leg: { w: 0.14, h: 0.185, d: 0.16 },
    posture: { torsoPitchRad: 0, headPitchRad: 0 },
  },
  child: {
    label: '児童 (6-12歳)',
    targetHeadRatio: 2.5,
    headScale: 0.95,
    neckGap: 0.023,
    hipGap: 0.015,
    shoulderGap: 0.014,
    legGap: 0.018,
    torso: { w: 0.34, h: 0.34, d: 0.24 },
    arm: { w: 0.125, h: 0.32, d: 0.125 },
    leg: { w: 0.16, h: 0.285, d: 0.18 },
    posture: { torsoPitchRad: 0, headPitchRad: 0 },
  },
  teen: {
    label: 'ティーン基準 (13-18歳)',
    targetHeadRatio: 3.0,
    headScale: 1.00,
    neckGap: 0.030,
    hipGap: 0.020,
    shoulderGap: 0.015,
    legGap: 0.020,
    torso: { w: 0.38, h: 0.45, d: 0.26 },
    arm: { w: 0.14, h: 0.42, d: 0.14 },
    leg: { w: 0.18, h: 0.42, d: 0.20 },
    posture: { torsoPitchRad: 0, headPitchRad: 0 },
  },
  adult: {
    label: '成人 (19-59歳)',
    targetHeadRatio: 3.5,
    headScale: 1.02,
    neckGap: 0.036,
    hipGap: 0.020,
    shoulderGap: 0.018,
    legGap: 0.022,
    torso: { w: 0.44, h: 0.54, d: 0.28 },
    arm: { w: 0.155, h: 0.52, d: 0.155 },
    leg: { w: 0.205, h: 0.585, d: 0.22 },
    posture: { torsoPitchRad: 0, headPitchRad: 0 },
  },
  senior: {
    label: 'シニア (60歳〜)',
    targetHeadRatio: 3.3,
    headScale: 1.00,
    neckGap: 0.025,
    hipGap: 0.020,
    shoulderGap: 0.016,
    legGap: 0.020,
    torso: { w: 0.41, h: 0.49, d: 0.27 },
    arm: { w: 0.145, h: 0.47, d: 0.145 },
    leg: { w: 0.19, h: 0.515, d: 0.205 },
    posture: { torsoPitchRad: 0.08, headPitchRad: -0.06 },
  },
};
/** 体格補正係数 */
export const BUILD_MODIFIERS: Record<BodyBuild, BuildModifier> = {
  slim:     { torsoW: 0.88, torsoD: 0.88, armWD: 0.85, legWD: 0.90, headW: 0.98 },
  standard: { torsoW: 1.00, torsoD: 1.00, armWD: 1.00, legWD: 1.00, headW: 1.00 },
  athletic: { torsoW: 1.08, torsoD: 1.02, armWD: 1.08, legWD: 1.05, headW: 1.00 },
  heavy:    { torsoW: 1.22, torsoD: 1.28, armWD: 1.18, legWD: 1.18, headW: 1.05 },
};
/**
 * 年齢と体格から最終寸法と各ジョイントのローカル座標を算出する
 */
export function resolveCharacterRig(age: AgeGroup, build: BodyBuild = 'standard') {
  const p = AGE_PRESETS[age];
  const m = BUILD_MODIFIERS[build];
  const head = {
    w: BLOCKER_BASE.head.w * p.headScale * m.headW,
    h: BLOCKER_BASE.head.h * p.headScale,
    d: BLOCKER_BASE.head.d * p.headScale,
  };
  const torso = {
    w: p.torso.w * m.torsoW,
    h: p.torso.h,
    d: p.torso.d * m.torsoD,
  };
  const arm = {
    w: p.arm.w * m.armWD,
    h: p.arm.h,
    d: p.arm.d * m.armWD,
  };
  const leg = {
    w: p.leg.w * m.legWD,
    h: p.leg.h,
    d: p.leg.d * m.legWD,
  };
  const totalHeight = leg.h + p.hipGap + torso.h + p.neckGap + head.h;
  const eyeLevelY =
    leg.h + p.hipGap + torso.h + p.neckGap + head.h * BLOCKER_BASE.facePlane.eyeLevelRatioFromBottom;
  const shoulderOffsetX = torso.w * 0.5 + p.shoulderGap + arm.w * 0.5;
  const hipOffsetX = leg.w * 0.5 + p.legGap * 0.5;
  return {
    dimensions: { head, torso, arm, leg, totalHeight, eyeLevelY },
    pivots: {
      pelvis:    { x: 0, y: leg.h + p.hipGap, z: 0 } as Vec3,
      neck:      { x: 0, y: torso.h + p.neckGap, z: 0 } as Vec3,
      shoulderL: { x: +shoulderOffsetX, y: torso.h - arm.w * 0.42, z: 0 } as Vec3,
      shoulderR: { x: -shoulderOffsetX, y: torso.h - arm.w * 0.42, z: 0 } as Vec3,
      hipL:      { x: +hipOffsetX, y: -p.hipGap, z: 0 } as Vec3,
      hipR:      { x: -hipOffsetX, y: -p.hipGap, z: 0 } as Vec3,
    },
    sockets: {
      facePlane:  { x: 0, y: head.h * 0.47, z: head.d * 0.5 + BLOCKER_BASE.facePlane.zOffset } as Vec3,
      hat:        { x: 0, y: head.h, z: 0 } as Vec3,
      eyewear:    { x: 0, y: head.h * 0.48, z: head.d * 0.5 + BLOCKER_BASE.eyewearZOffset } as Vec3,
      headphone:  { x: 0, y: head.h * 0.45, z: -0.02 * p.headScale } as Vec3,
      emotion:    { x: -head.w * 0.68, y: head.h * 0.92, z: 0.05 } as Vec3,
      handL:      { x: 0, y: -arm.h + 0.05, z: 0.04 } as Vec3,
      handR:      { x: 0, y: -arm.h + 0.05, z: 0.04 } as Vec3,
    },
    posture: p.posture,
    headScale: p.headScale,
  };
}
