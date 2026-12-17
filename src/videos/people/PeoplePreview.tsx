// 登場人物の確認用シート（動画には使わない）：体型と向き／動作／見た目の作り分け／表情
import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/google-fonts/NotoSansJP";
import { ACTIONS, actionPose, REST } from "../../lib/people/actions";
import {
  BODIES,
  BODY_TYPES,
  bodyOf,
  headHOf,
  heightOf,
  SEAT_H,
} from "../../lib/people/bodies";
import { EXPRESSIONS } from "../../lib/people/Face";
import { BASE_LOOKS, makeLook, randomLook } from "../../lib/people/looks";
import { Person } from "../../lib/people/Person";
import { Box } from "../../lib/people/Box";

const { fontFamily } = loadFont("normal", { weights: ["700", "900"] });

export const W = 1080;
export const H = 1920;
const BG = "#DCE3EA";
const TILT = 0.2; // 少し上から見下ろす

const Lights: React.FC = () => (
  <>
    <ambientLight intensity={1.6} />
    <directionalLight position={[3, 6, 5]} intensity={2.2} />
    <directionalLight position={[-4, 2, -3]} intensity={0.6} />
  </>
);

/** 正投影の舞台。zoom = 1単位あたりのピクセル */
const Stage: React.FC<{ zoom: number; children: React.ReactNode }> = ({
  zoom,
  children,
}) => (
  <ThreeCanvas
    width={W}
    height={H}
    orthographic
    camera={{ zoom, position: [0, 0, 50], near: 0.1, far: 200 }}
    style={{ position: "absolute" }}
  >
    <Lights />
    <group rotation={[TILT, 0, 0]}>{children}</group>
  </ThreeCanvas>
);

/** 画面座標(px) → 舞台の座標（z=0の面） */
const toWorld = (
  px: number,
  py: number,
  zoom: number,
): [number, number, number] => [
  (px - W / 2) / zoom,
  (H / 2 - py) / zoom / Math.cos(TILT),
  0,
];

const Label: React.FC<{
  x: number;
  y: number;
  children: React.ReactNode;
  size?: number;
  color?: string;
}> = ({ x, y, children, size = 30, color = "#1F2A3A" }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      transform: "translateX(-50%)",
      fontFamily,
      fontWeight: 900,
      fontSize: size,
      color,
      whiteSpace: "nowrap",
    }}
  >
    {children}
  </div>
);

const Title: React.FC<{ text: string; sub?: string }> = ({ text, sub }) => (
  <div
    style={{
      position: "absolute",
      top: 40,
      width: W,
      textAlign: "center",
      fontFamily,
    }}
  >
    <div style={{ fontWeight: 900, fontSize: 56, color: "#1F2A3A" }}>
      {text}
    </div>
    {sub ? (
      <div
        style={{
          fontWeight: 700,
          fontSize: 28,
          color: "#5A6A80",
          marginTop: 6,
        }}
      >
        {sub}
      </div>
    ) : null}
  </div>
);

// ---------- 1. 6体型 × 正面・ななめ・横・後ろ ----------
const VIEWS = [
  { label: "正面", facing: 0 },
  { label: "ななめ", facing: -Math.PI / 4 },
  { label: "横", facing: -Math.PI / 2 },
  { label: "後ろ", facing: Math.PI },
];

export const Lineup: React.FC<{ style?: "round" | "block" }> = ({
  style = "round",
}) => {
  const frame = useCurrentFrame();
  const zoom = style === "block" ? 140 : 170;
  const rowH = 285;
  const top0 = 200;
  const colW = 230;
  const left0 = 225;
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Stage zoom={zoom}>
        {BODY_TYPES.map((bt, r) =>
          VIEWS.map((v, c) => (
            <Person
              key={`${bt}${c}`}
              look={{ ...BASE_LOOKS[bt], style }}
              pose={actionPose("idle", frame)}
              facing={v.facing}
              frame={frame}
              seed={r * 4 + c}
              position={toWorld(
                left0 + c * colW,
                top0 + (r + 1) * rowH - 20,
                zoom,
              )}
            />
          )),
        )}
      </Stage>
      <Title text="基本の6体型" />
      {VIEWS.map((v, c) => (
        <Label
          key={v.label}
          x={left0 + c * colW}
          y={130}
          size={30}
          color="#5A6A80"
        >
          {v.label}
        </Label>
      ))}
      {BODY_TYPES.map((bt, r) => (
        <div
          key={bt}
          style={{
            position: "absolute",
            left: 20,
            top: top0 + r * rowH + rowH / 2 - 30,
            fontFamily,
            fontWeight: 900,
            fontSize: 28,
            color: "#1F2A3A",
            writingMode: "vertical-rl",
          }}
        >
          {BODIES[bt].label}
        </div>
      ))}
    </AbsoluteFill>
  );
};

// ---------- 2. 基本動作（20種）を同時に再生 ----------
export const ACTIONS_DURATION = 180;

export const Actions: React.FC<{ style?: "round" | "block" }> = ({
  style = "round",
}) => {
  const frame = useCurrentFrame();
  const zoom = style === "block" ? 112 : 145;
  const cols = 5;
  const colW = W / cols;
  const rowH = 250;
  const top0 = 150;
  const who = ["man", "woman", "boy", "girl", "grandpa", "grandma"] as const;
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Stage zoom={zoom}>
        {ACTIONS.map((a, i) => {
          const r = Math.floor(i / cols);
          const c = i % cols;
          const bt = who[i % who.length];
          const pos = toWorld(
            colW * (c + 0.5),
            top0 + (r + 1) * rowH - 25,
            zoom,
          );
          const b = bodyOf({ body: bt, style });
          const expression =
            a.id === "cheer" || a.id === "wave"
              ? "happy"
              : a.id === "angry"
                ? "angry"
                : a.id === "sad"
                  ? "sad"
                  : a.id === "surprised"
                    ? "surprised"
                    : a.id === "think" || a.id === "shrug"
                      ? "worried"
                      : "normal";
          return (
            <group key={a.id}>
              {a.id === "sit" ? (
                // いす（座面の高さ＝脚の長さ）
                <group position={pos} rotation={[0, -0.5, 0]}>
                  <Box
                    p={[0, SEAT_H - 0.03, 0.02]}
                    s={[b.torsoW + 0.1, 0.06, b.torsoD + 0.25]}
                    c="#9B6A3C"
                  />
                  <Box
                    p={[0, SEAT_H / 2, 0.02]}
                    s={[0.08, SEAT_H, 0.08]}
                    c="#7A5230"
                  />
                  <Box
                    p={[0, SEAT_H + 0.3, -b.torsoD / 2 - 0.06]}
                    s={[b.torsoW + 0.1, 0.6, 0.06]}
                    c="#9B6A3C"
                  />
                </group>
              ) : null}
              <Person
                look={{ ...BASE_LOOKS[bt], style }}
                pose={actionPose(a.id, frame)}
                expression={expression}
                facing={-0.5}
                frame={frame}
                seed={i}
                position={pos}
                hold={
                  a.id === "carry"
                    ? "cup"
                    : a.id === "write"
                      ? "pencil"
                      : "none"
                }
                spoon={
                  ["eat", "shakyeat"].includes(a.id)
                    ? { state: "hand", k: 0 }
                    : undefined
                }
              />
            </group>
          );
        })}
      </Stage>
      <Title text={`基本動作 ${ACTIONS.length}種`} />
      {ACTIONS.map((a, i) => (
        <Label
          key={a.id}
          x={colW * ((i % cols) + 0.5)}
          y={top0 + Math.floor(i / cols) * rowH + 18}
          size={28}
        >
          {a.label}
        </Label>
      ))}
    </AbsoluteFill>
  );
};

// ---------- 3. 髪型・服装の作り分け ----------
export const Wardrobe: React.FC<{ style?: "round" | "block" }> = ({
  style = "round",
}) => {
  const frame = useCurrentFrame();
  const zoom = 150;
  const cols = 5;
  const colW = W / cols;
  const rowH = 285;
  const top0 = 170;
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Stage zoom={zoom}>
        {BODY_TYPES.map((bt, r) =>
          Array.from({ length: cols }).map((_, c) => (
            <Person
              key={`${bt}${c}`}
              look={{ ...randomLook(bt, r * 10 + c + 3), style }}
              pose={REST}
              facing={-0.35}
              frame={frame}
              seed={r * 5 + c}
              position={toWorld(
                colW * (c + 0.5),
                top0 + (r + 1) * rowH - 15,
                zoom,
              )}
            />
          )),
        )}
      </Stage>
      <Title
        text="髪型・服装で作り分け"
        sub="同じ体型から、髪型・服・色・小物を変えて自動で作る"
      />
    </AbsoluteFill>
  );
};

// ---------- 4. 表情 ----------
/** まるっこい人形に専用の形がある表情（残りは近い表情で描く） */
const ROUND_FACES = EXPRESSIONS.slice(0, 10);

export const Faces: React.FC<{ style?: "round" | "block" }> = ({
  style = "round",
}) => (style === "block" ? <BlockFaces /> : <RoundFaces />);

const RoundFaces: React.FC = () => {
  const frame = useCurrentFrame();
  const zoom = 190;
  const rowsLooks = [
    makeLook("man", { glasses: false }),
    makeLook("woman"),
    makeLook("boy", { hair: "spiky" }),
    makeLook("grandma"),
  ];
  const colW = W / ROUND_FACES.length;
  return (
    <AbsoluteFill style={{ background: BG }}>
      <ThreeCanvas
        width={W}
        height={H}
        orthographic
        camera={{ zoom, position: [0, 0, 50] }}
        style={{ position: "absolute" }}
      >
        <Lights />
        {rowsLooks.map((look, r) =>
          ROUND_FACES.map((e, c) => {
            const b = bodyOf(look);
            const headY = heightOf(b) - headHOf(b) / 2;
            const px = colW * (c + 0.5);
            const py = 380 + r * 400;
            const talk = e.id === "normal" && r === 0;
            return (
              <Person
                key={`${r}${e.id}`}
                look={look}
                expression={e.id}
                pose={{
                  ...REST,
                  mouth: talk ? Math.max(0, Math.sin(frame * 0.9)) : 0,
                }}
                frame={frame}
                seed={r * 7 + c}
                shadow={false}
                position={[(px - W / 2) / zoom, (H / 2 - py) / zoom - headY, 0]}
              />
            );
          }),
        )}
      </ThreeCanvas>
      <Title text={`表情 ${ROUND_FACES.length}種`} />
      {ROUND_FACES.map((e, c) => (
        <Label key={e.id} x={colW * (c + 0.5)} y={190} size={28}>
          {e.label}
        </Label>
      ))}
    </AbsoluteFill>
  );
};

/** ブロック人形の表情：規格の10表情＋このシリーズの4表情を、胸から上の大きさで 3列×5段に並べる */
const BlockFaces: React.FC = () => {
  const frame = useCurrentFrame();
  const zoom = 300;
  const cols = 3;
  const look = {
    ...makeLook("man", { glasses: false }),
    style: "block" as const,
  };
  const b = bodyOf(look);
  const headY = heightOf(b) - headHOf(b) / 2;
  const colW = W / cols;
  const rowH = 318;
  return (
    <AbsoluteFill style={{ background: BG }}>
      <ThreeCanvas
        width={W}
        height={H}
        orthographic
        camera={{ zoom, position: [0, 0, 50] }}
        style={{ position: "absolute" }}
      >
        <Lights />
        {EXPRESSIONS.map((e, i) => {
          const c = i % cols;
          const r = Math.floor(i / cols);
          const px = colW * (c + 0.5);
          const py = 330 + r * rowH;
          const talk = e.id === "normal";
          return (
            <Person
              key={e.id}
              look={look}
              expression={e.id}
              pose={{
                ...REST,
                mouth: talk ? Math.max(0, Math.sin(frame * 0.9)) : 0,
              }}
              frame={frame}
              seed={i}
              shadow={false}
              faceAge={frame - 10}
              position={[(px - W / 2) / zoom, (H / 2 - py) / zoom - headY, 0]}
            />
          );
        })}
      </ThreeCanvas>
      {/* 表情の名前は頭の上 */}
      {EXPRESSIONS.map((e, i) => {
        const c = i % cols;
        const r = Math.floor(i / cols);
        return (
          <Label
            key={e.id}
            x={colW * (c + 0.5)}
            y={330 + r * rowH - 150}
            size={30}
          >
            <span
              style={{
                background: "#FFFFFF",
                padding: "2px 16px",
                borderRadius: 999,
                boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
              }}
            >
              {e.label}
            </span>
          </Label>
        );
      })}
      <Title text={`表情 ${EXPRESSIONS.length}種`} />
    </AbsoluteFill>
  );
};
