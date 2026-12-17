// 顔：頭の球の表面に小さな立体（平たい球・細いカプセル）を貼って描く。画像は使わない。
import React from "react";
import { Ball, INK, Pill, Ring } from "./Shape";

export type Expression =
  | "normal"
  | "happy"
  | "angry"
  | "sad"
  | "surprised"
  | "sly"
  | "worried"
  | "smile"
  | "sleepy"
  | "cry";

export const EXPRESSIONS: { id: Expression; label: string }[] = [
  { id: "normal", label: "ふつう" },
  { id: "happy", label: "笑う" },
  { id: "angry", label: "怒る" },
  { id: "sad", label: "悲しい" },
  { id: "surprised", label: "驚く" },
  { id: "sly", label: "ずるい" },
  { id: "worried", label: "困る" },
  { id: "smile", label: "作り笑い" },
  { id: "sleepy", label: "眠い" },
  { id: "cry", label: "泣く" },
];

const EYE = INK;
const MOUTH = "#8E2F3A";
const TONGUE = "#F0838E";
const BLUSH = "#FF9FA8";

/**
 * 顔の部品を球の表面に置く。x, y は顔の正面から見た位置（頭の半径 R に対する割合）。
 * 表面の向きに合わせて回転させ、lift だけ外へ浮かせる。
 */
/** 平らな顔（ブロック人形の頭の前面）に貼るとき true */
const FlatFace = React.createContext(false);

const At: React.FC<{
  R: number;
  x: number;
  y: number;
  lift?: number;
  tilt?: number;
  children: React.ReactNode;
}> = ({ R, x, y, lift = 0, tilt = 0, children }) => {
  const flat = React.useContext(FlatFace);
  const px = x * R;
  const py = y * R;
  // 球の顔は表面の向きに合わせて回す。平らな顔は前面（z = R）にそのまま貼る
  const pz = flat
    ? R + 0.004 + lift
    : Math.sqrt(Math.max(0, R * R - px * px - py * py)) + lift;
  return (
    <group
      position={[px, py, pz]}
      rotation={flat ? [0, 0, tilt] : [-Math.asin(y), Math.asin(x), tilt]}
    >
      {children}
    </group>
  );
};

/** 細い線（まゆ・閉じた目・閉じた口） */
const Stroke: React.FC<{ R: number; len: number; w?: number; c?: string }> = ({
  R,
  len,
  w = 0.022,
  c = EYE,
}) => (
  <Pill
    rad={w * R}
    len={len * R}
    r={[0, 0, Math.PI / 2]}
    c={c}
    line={false}
    flat
  />
);

/**
 * アニメ風の大きな目（ブロック人形用）。黒いふち → 白目 → 色つきの瞳 → 瞳孔 → ハイライト2つ、太い上まぶた。
 * 表情ごとに、上まぶたの傾き・半目・瞳の大きさを変える。
 */
const AnimeEye: React.FC<{
  R: number;
  side: number;
  x: number;
  y: number;
  ex: Expression;
  blink: boolean;
  color: string;
  lashes: boolean;
  skin: string;
}> = ({ R, side, x, y, ex, blink, color, lashes, skin }) => {
  const z = (k: number) => k * 0.006 * R; // 重ねる順の前後
  // 笑う・作り笑い：太い「∩」、眠い・まばたき：太い横線（まつげつき）
  if (ex === "happy" || ex === "smile") {
    return (
      <At R={R} x={x} y={y} lift={0.004}>
        <Pill
          rad={0.032 * R}
          len={0.2 * R}
          p={[-0.06 * R, 0, 0]}
          r={[0, 0, Math.PI / 2 + 0.7]}
          c={EYE}
          line={false}
          flat
        />
        <Pill
          rad={0.032 * R}
          len={0.2 * R}
          p={[0.06 * R, 0, 0]}
          r={[0, 0, Math.PI / 2 - 0.7]}
          c={EYE}
          line={false}
          flat
        />
      </At>
    );
  }
  if (ex === "sleepy" || (blink && ex !== "surprised")) {
    return (
      <At R={R} x={x} y={y - 0.05} lift={0.004}>
        <Pill
          rad={0.03 * R}
          len={0.26 * R}
          r={[0, 0, Math.PI / 2 - side * 0.12]}
          c={EYE}
          line={false}
          flat
        />
        {lashes ? (
          <Pill
            rad={0.018 * R}
            len={0.08 * R}
            p={[side * 0.13 * R, 0.02 * R, 0]}
            r={[0, 0, -side * 0.9]}
            c={EYE}
            line={false}
            flat
          />
        ) : null}
      </At>
    );
  }
  const big = ex === "surprised";
  const w = big ? 0.29 : 0.26; // 白目の幅
  const h = big ? 0.4 : 0.36; // 白目の高さ
  const irisK = big ? 0.5 : 0.74; // 瞳の大きさ（驚くと小さく）
  const sadLid = ex === "sad" || ex === "worried" || ex === "cry";
  // 上まぶたの傾き（+ で内側が下がる＝怒り、- で外側が下がる＝悲しい）
  const lidTilt =
    ex === "angry" ? 0.42 : sadLid ? -0.3 : ex === "sly" ? 0 : 0.08;
  const lidY = ex === "sly" ? 0.02 : h * 0.5; // 半目はまぶたを下げる
  const wet = ex === "cry"; // うるんだ目はハイライトを大きく
  return (
    <At R={R} x={x} y={y}>
      {/* 黒いふち・白目 */}
      <Ball
        rad={R}
        s={[w / 2 + 0.018, h / 2 + 0.018, 0.03]}
        c={EYE}
        line={false}
        flat
        seg={20}
      />
      <Ball
        rad={R}
        s={[w / 2, h / 2, 0.03]}
        p={[0, 0, z(1)]}
        c="#FFFFFF"
        line={false}
        flat
        seg={20}
      />
      {/* 瞳・瞳孔（少し下寄り。悲しいときはさらに下） */}
      <Ball
        rad={R}
        s={[(w / 2) * irisK, (h / 2) * irisK, 0.03]}
        p={[0, -h * (sadLid ? 0.14 : 0.08) * R, z(2)]}
        c={color}
        line={false}
        flat
        seg={20}
      />
      <Ball
        rad={R}
        s={[(w / 2) * irisK * 0.48, (h / 2) * irisK * 0.55, 0.03]}
        p={[0, -h * (sadLid ? 0.14 : 0.08) * R, z(3)]}
        c={EYE}
        line={false}
        flat
        seg={16}
      />
      {/* ハイライト（大・小） */}
      <Ball
        rad={R * (wet ? 0.065 : 0.048)}
        p={[-side * 0.0 * R - w * 0.18 * R, h * 0.12 * R, z(4)]}
        c="#FFFFFF"
        line={false}
        flat
        seg={12}
      />
      <Ball
        rad={R * (wet ? 0.035 : 0.024)}
        p={[w * 0.16 * R, -h * 0.25 * R, z(4)]}
        c="#FFFFFF"
        line={false}
        flat
        seg={10}
      />
      {/* まぶたを下ろす部分（肌の色で白目の上を隠す。怒り・半目・悲しい） */}
      {ex === "angry" || ex === "sly" || sadLid ? (
        <group position={[0, lidY * R, z(5)]} rotation={[0, 0, side * lidTilt]}>
          <Ball
            rad={R}
            s={[w * 0.75, h * 0.42, 0.03]}
            p={[0, h * 0.42 * R, 0]}
            c={skin}
            line={false}
            seg={16}
          />
        </group>
      ) : null}
      {/* 太い上まぶた（外側を少しはね上げる） */}
      <group position={[0, lidY * R, z(6)]} rotation={[0, 0, side * lidTilt]}>
        <Pill
          rad={0.026 * R}
          len={(w + 0.04) * R}
          r={[0, 0, Math.PI / 2]}
          c={EYE}
          line={false}
          flat
        />
        <Pill
          rad={0.02 * R}
          len={0.07 * R}
          p={[side * (w / 2 + 0.02) * R, 0.015 * R, 0]}
          r={[0, 0, -side * 1.0]}
          c={EYE}
          line={false}
          flat
        />
        {lashes ? (
          <>
            <Pill
              rad={0.014 * R}
              len={0.07 * R}
              p={[side * (w / 2 - 0.01) * R, 0.04 * R, 0]}
              r={[0, 0, -side * 0.6]}
              c={EYE}
              line={false}
              flat
            />
            <Pill
              rad={0.014 * R}
              len={0.06 * R}
              p={[side * (w / 2 - 0.05) * R, 0.045 * R, 0]}
              r={[0, 0, -side * 0.35]}
              c={EYE}
              line={false}
              flat
            />
          </>
        ) : null}
      </group>
    </At>
  );
};

export const Face: React.FC<{
  s: number; // 頭の直径
  expression: Expression;
  mouth: number; // 0〜1（話すときの口の開き）
  blink: boolean;
  blush: boolean;
  glasses?: boolean;
  mustache?: string; // ひげの色
  old?: boolean;
  mole?: boolean; // 左目の下のほくろ（親子の手がかりなどに）
  flat?: boolean; // 平らな面に貼る（ブロック人形）
  eyeStyle?: "dot" | "anime"; // 目の描き方：dot＝点の目（まるっこい人形）、anime＝白目と色つきの瞳の大きな目（ブロック人形）
  eyeColor?: string; // 瞳の色（anime のとき）
  lashes?: boolean; // まつげ（anime のとき）
  skin?: string; // 肌の色（anime の目でまぶたを下ろすときに使う）
}> = ({
  s,
  expression: ex,
  mouth,
  blink,
  blush,
  glasses,
  mustache,
  old,
  mole,
  flat = false,
  eyeStyle = "dot",
  eyeColor = "#6B4A2E",
  lashes = false,
  skin = "#FFDDBF",
}) => {
  const R = s / 2;
  const ex2 = 0.34; // 目の左右の位置
  const ey = 0.02; // 目の高さ
  const talk = mouth;

  // ---- 目 ----
  const anime = eyeStyle === "anime";
  const eyes = [-1, 1].map((side) => {
    const x = side * ex2;
    if (anime)
      return (
        <AnimeEye
          key={side}
          R={R}
          side={side}
          x={side * 0.37}
          y={ey - 0.02}
          ex={ex}
          blink={blink}
          color={eyeColor}
          lashes={lashes}
          skin={skin}
        />
      );
    if (ex === "happy" || ex === "smile") {
      // 「∩」の形（笑った目）
      return (
        <At key={side} R={R} x={x} y={ey} lift={0.004}>
          <Pill
            rad={0.022 * R}
            len={0.17 * R}
            p={[-0.05 * R, 0, 0]}
            r={[0, 0, Math.PI / 2 + 0.7]}
            c={EYE}
            line={false}
            flat
          />
          <Pill
            rad={0.022 * R}
            len={0.17 * R}
            p={[0.05 * R, 0, 0]}
            r={[0, 0, Math.PI / 2 - 0.7]}
            c={EYE}
            line={false}
            flat
          />
        </At>
      );
    }
    if (ex === "sleepy" || (blink && ex !== "surprised")) {
      return (
        <At key={side} R={R} x={x} y={ey - 0.04} lift={0.004}>
          <Stroke R={R} len={0.2} />
        </At>
      );
    }
    const big = ex === "surprised";
    const h = big
      ? 0.2
      : ex === "sly"
        ? 0.09
        : ex === "sad" || ex === "cry"
          ? 0.13
          : 0.16; // 縦の大きさ
    const w = big ? 0.12 : 0.1;
    return (
      <At key={side} R={R} x={x} y={ey + (ex === "sly" ? -0.03 : 0)}>
        <Ball rad={R} s={[w, h, 0.05]} c={EYE} line={false} flat seg={16} />
        <Ball
          rad={R * 0.035}
          p={[-w * R * 0.3, h * R * 0.35, 0.03 * R]}
          c="#FFFFFF"
          line={false}
          flat
          seg={10}
        />
      </At>
    );
  });

  // ---- まゆ（+ で内側が下がる） ----
  const tilt = {
    normal: 0,
    happy: -0.12,
    angry: 0.45,
    sad: -0.35,
    surprised: -0.05,
    sly: 0.2,
    worried: -0.4,
    smile: -0.32,
    sleepy: -0.1,
    cry: -0.45,
  }[ex];
  const browY =
    (ex === "surprised" ? 0.33 : ex === "sleepy" ? 0.22 : 0.27) +
    (anime ? 0.08 : 0); // 大きな目の分だけまゆを上げる
  const brows = [-1, 1].map((side) => {
    const raise = ex === "sly" && side === 1 ? 0.05 : 0;
    const t = ex === "sly" ? (side === 1 ? -0.25 : 0.3) * side : tilt;
    return (
      <At
        key={side}
        R={R}
        x={side * ex2}
        y={browY + raise}
        tilt={side * t}
        lift={0.004}
      >
        <Stroke
          R={R}
          len={anime ? 0.24 : 0.2}
          w={anime ? 0.05 : 0.034}
          c={old ? "#9A9A9A" : EYE}
        />
      </At>
    );
  });

  // ---- 口 ----
  const my = -0.3;
  let m: React.ReactNode;
  const open = (w: number, h: number) => (
    <>
      <Ball rad={R} s={[w, h, 0.04]} c={MOUTH} line={false} flat seg={16} />
      <Ball
        rad={R}
        s={[w * 0.6, h * 0.4, 0.04]}
        p={[0, -h * R * 0.45, 0.01 * R]}
        c={TONGUE}
        line={false}
        flat
        seg={12}
      />
      {/* アニメ風の目のときは上の歯を見せる */}
      {anime && h > 0.05 ? (
        <Ball
          rad={R}
          s={[w * 0.78, h * 0.22, 0.04]}
          p={[0, h * R * 0.62, 0.012 * R]}
          c="#FFFFFF"
          line={false}
          flat
          seg={12}
        />
      ) : null}
    </>
  );
  if (talk > 0.15 && ex !== "happy" && ex !== "surprised") {
    m = (
      <At R={R} x={0} y={my}>
        {open(0.1, 0.03 + 0.09 * talk)}
      </At>
    );
  } else if (ex === "happy") {
    m = (
      <At R={R} x={0} y={my - 0.02}>
        {open(0.14, 0.1 + 0.03 * talk)}
      </At>
    );
  } else if (ex === "surprised") {
    m = (
      <At R={R} x={0} y={my - 0.02}>
        {open(0.08, 0.11 + 0.03 * talk)}
      </At>
    );
  } else if (ex === "smile") {
    // 口角だけ上がった口（ニッ）
    m = (
      <At R={R} x={0} y={my} lift={0.004}>
        <Pill
          rad={0.02 * R}
          len={0.13 * R}
          p={[-0.05 * R, 0, 0]}
          r={[0, 0, Math.PI / 2 - 0.35]}
          c={EYE}
          line={false}
          flat
        />
        <Pill
          rad={0.02 * R}
          len={0.13 * R}
          p={[0.05 * R, 0, 0]}
          r={[0, 0, Math.PI / 2 + 0.35]}
          c={EYE}
          line={false}
          flat
        />
      </At>
    );
  } else if (
    ex === "sad" ||
    ex === "worried" ||
    ex === "angry" ||
    ex === "cry"
  ) {
    // への字
    const k = ex === "angry" ? 0.4 : 0.3;
    m = (
      <At R={R} x={0} y={my} lift={0.004}>
        <Pill
          rad={0.02 * R}
          len={0.12 * R}
          p={[-0.045 * R, 0, 0]}
          r={[0, 0, Math.PI / 2 + k]}
          c={EYE}
          line={false}
          flat
        />
        <Pill
          rad={0.02 * R}
          len={0.12 * R}
          p={[0.045 * R, 0, 0]}
          r={[0, 0, Math.PI / 2 - k]}
          c={EYE}
          line={false}
          flat
        />
      </At>
    );
  } else if (ex === "sly") {
    m = (
      <At R={R} x={0.06} y={my + 0.02} tilt={0.3} lift={0.004}>
        <Stroke R={R} len={0.16} w={0.02} />
      </At>
    );
  } else if (ex === "sleepy") {
    m = (
      <At R={R} x={0} y={my - 0.02}>
        {open(0.05, 0.05)}
      </At>
    );
  } else {
    m = (
      <At R={R} x={0} y={my} lift={0.004}>
        <Stroke R={R} len={0.12} w={0.02} />
      </At>
    );
  }

  return (
    <FlatFace.Provider value={flat}>
      {/* 平らな顔は四角い頭の前面が広いので、部品を2割大きくする（前後方向はそのまま） */}
      <group scale={flat ? [1.2, 1.2, 1] : [1, 1, 1]}>
        {eyes}
        {brows}
        {m}
        {/* 涙（目の下からほおを伝う） */}
        {ex === "cry"
          ? [-1, 1].map((side) => (
              <At
                key={`tear${side}`}
                R={R}
                x={side * (ex2 + 0.04)}
                y={-0.2}
                lift={0.008 * R}
              >
                <Pill
                  rad={0.035 * R}
                  len={0.26 * R}
                  c="#8FD3FF"
                  line={false}
                  flat
                />
                <Ball
                  rad={0.055 * R}
                  p={[0, -0.15 * R, 0]}
                  s={[1, 1.25, 0.6]}
                  c="#8FD3FF"
                  line={false}
                  flat
                  seg={12}
                />
              </At>
            ))
          : null}
        {mole ? (
          <At R={R} x={0.27} y={-0.15} lift={0.003 * R}>
            <Ball
              rad={0.045 * R}
              s={[1, 1, 0.5]}
              c="#3A2A24"
              line={false}
              flat
              seg={10}
            />
          </At>
        ) : null}
        {blush || ex === "happy" || ex === "smile"
          ? [-1, 1].map((side) => (
              <At key={side} R={R} x={side * 0.5} y={-0.16}>
                <Ball
                  rad={R}
                  s={[0.1, 0.055, 0.03]}
                  c={BLUSH}
                  line={false}
                  flat
                  seg={12}
                />
              </At>
            ))
          : null}
        {mustache
          ? [-1, 1].map((side) => (
              <At
                key={side}
                R={R}
                x={side * 0.09}
                y={-0.2}
                tilt={side * 0.25}
                lift={0.01 * R}
              >
                <Ball
                  rad={R}
                  s={[0.11, 0.05, 0.05]}
                  c={mustache}
                  line={false}
                  seg={12}
                />
              </At>
            ))
          : null}
        {glasses ? (
          <>
            {[-1, 1].map((side) => (
              <At key={side} R={R} x={side * ex2} y={ey} lift={0.05 * R}>
                <Ring rad={0.15 * R} tube={0.018 * R} c="#3A3340" />
              </At>
            ))}
            <At R={R} x={0} y={ey + 0.05} lift={0.05 * R}>
              <Stroke R={R} len={0.16} w={0.016} c="#3A3340" />
            </At>
          </>
        ) : null}
      </group>
    </FlatFace.Provider>
  );
};
