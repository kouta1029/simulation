// 3Dモデル（GLB）から作った人形。scripts/rig_glb.py で、1つのメッシュを頭・胴・腕・脚に切り分け、
// 部位ごとに関節（つけ根）を原点にして色をつけたもの（*-rig.glb）を読み込む。
// 部位は関節で回るだけの「かたい人形」なので、まるっこい人形・ブロック人形と同じポーズ（Pose）で動く。
import React from "react";
import { continueRender, delayRender, staticFile } from "remotion";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { AnimeFace, EMOTION_OF } from "./AnimeFace";
import { EmotionIcon } from "./EmotionIcon";
import { REST, Vec3 } from "./actions";
import type { PersonProps } from "./Person";
import { Held } from "./Props";
import { SEAT_H } from "./bodies";

export type Part =
  | "head"
  | "torso"
  | "pelvis"
  | "armL"
  | "armR"
  | "legL"
  | "legR";
export type Rig = Record<Part, { geo: THREE.BufferGeometry; pivot: Vec3 }>;

const cache = new Map<string, Promise<Rig>>();
const loadRig = (path: string) => {
  let p = cache.get(path);
  if (!p) {
    p = new Promise<Rig>((resolve, reject) => {
      new GLTFLoader().load(
        staticFile(path),
        (g) => {
          const rig = {} as Rig;
          g.scene.traverse((o) => {
            const m = o as THREE.Mesh;
            if (m.isMesh) {
              const t = m.parent && m.parent !== g.scene ? m.parent : m;
              rig[(t.name || m.name) as Part] = {
                geo: m.geometry,
                pivot: [t.position.x, t.position.y, t.position.z],
              };
            }
          });
          resolve(rig);
        },
        undefined,
        reject,
      );
    });
    cache.set(path, p);
  }
  return p;
};

export const useRig = (path: string) => {
  const [rig, setRig] = React.useState<Rig | null>(null);
  const [handle] = React.useState(() => delayRender(`rig ${path}`));
  React.useEffect(() => {
    loadRig(path).then((r) => {
      setRig(r);
      continueRender(handle);
    });
  }, [handle, path]);
  return rig;
};

/** モデルごとの設定：ファイル・背の高さ（メートル）・顔を貼る位置 */
export type GlbModel = {
  src: string;
  height: number; // 立ったときの背の高さ
  modelH: number; // モデルの元の高さ（GLB の単位）
  footY: number; // モデルの足の裏の y（GLB の単位）
  face?: { y: number; z: number; w: number; h: number }; // 顔の面（頭の関節からの位置、GLB の単位）
};

export const BLUE_HOODIE: GlbModel = {
  src: "models/characters/blue-hoodie-rig.glb",
  height: 1.38,
  modelH: 1.89,
  footY: -0.952,
  face: { y: 0.18, z: 0.137, w: 0.44, h: 0.4 }, // 顔の面は z≈0.205、横は |x|≈0.22（頭の関節は z≈0.068）
};

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

const Mat: React.FC = () => (
  <meshStandardMaterial
    vertexColors
    roughness={0.6}
    metalness={0}
    side={THREE.DoubleSide} // 関節の切り口から中が見えても、穴に見えないように
  />
);

/** rig は 3D の舞台（ThreeCanvas）の外で useRig(model.src) で読み込んで渡す（舞台の中では読み込みを待てない） */
export const GlbPerson: React.FC<
  PersonProps & { rig: Rig; model?: GlbModel; showFace?: boolean }
> = ({
  rig,
  model = BLUE_HOODIE,
  pose = REST,
  expression = "normal",
  position = [0, 0, 0],
  facing = 0,
  frame = 0,
  seed = 0,
  shadow = true,
  hold = "none",
  faceAge,
  showFace = true,
}) => {
  const k = model.height / model.modelH; // GLB の単位 → メートル
  const P = (n: Part) => rig[n].pivot;
  const torso = P("torso");
  const legTop = (P("legL")[1] - model.footY) * k; // 股関節の高さ（メートル）
  const sitK = pose.sit;
  const hipY = legTop * (1 - sitK) + SEAT_H * sitK;
  const blink = (frame + seed * 41) % 110 < 4;
  const legRot = (r: Vec3, side: number): Vec3 => [
    r[0] - (Math.PI / 2) * sitK,
    r[1] * side,
    r[2] * side,
  ];
  const armRot = (r: Vec3, side: number): Vec3 => [
    r[0],
    r[1] * side,
    r[2] * side,
  ];
  const face = model.face;
  const emotion = EMOTION_OF[expression];

  return (
    <group position={position} rotation={[0, facing, 0]}>
      {shadow ? (
        <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.3, 24]} />
          <meshBasicMaterial color="#000" transparent opacity={0.22} />
        </mesh>
      ) : null}
      <group position={[0, pose.lift, 0]} rotation={[pose.lean, 0, 0]}>
        {/* GLB の単位のまま組み、全体を k 倍する。原点は股関節の高さ */}
        <group position={[0, hipY, 0]} scale={k}>
          {(["legL", "legR"] as const).map((n) => {
            const side = n === "legL" ? 1 : -1;
            return (
              <group
                key={n}
                position={[P(n)[0], 0, P(n)[2]]}
                rotation={legRot(side === 1 ? pose.legL : pose.legR, side)}
              >
                <mesh geometry={rig[n].geo}>
                  <Mat />
                </mesh>
              </group>
            );
          })}
          {/* 腰（パンツの上の部分）は脚の付け根といっしょに動かない */}
          {rig.pelvis ? (
            <mesh
              geometry={rig.pelvis.geo}
              position={[0, P("pelvis")[1] - P("legL")[1], 0]}
            >
              <Mat />
            </mesh>
          ) : null}
          {/* 胴（すその中心を軸に曲がる） */}
          <group
            position={[torso[0], torso[1] - P("legL")[1], torso[2]]}
            rotation={pose.torso}
          >
            <mesh geometry={rig.torso.geo}>
              <Mat />
            </mesh>
            {(["armL", "armR"] as const).map((n) => {
              const side = n === "armL" ? 1 : -1;
              return (
                <group
                  key={n}
                  position={sub(P(n), torso)}
                  rotation={armRot(side === 1 ? pose.armL : pose.armR, side)}
                >
                  <mesh geometry={rig[n].geo}>
                    <Mat />
                  </mesh>
                  {side === -1 && hold !== "none" ? (
                    <group position={[0, -0.62, 0.06]} scale={1 / k}>
                      <Held item={hold} reach={Math.max(0.2, hipY + 0.4)} />
                    </group>
                  ) : null}
                </group>
              );
            })}
            <group position={sub(P("head"), torso)} rotation={pose.head}>
              <mesh geometry={rig.head.geo}>
                <Mat />
              </mesh>
              {showFace && face ? (
                <group position={[0, face.y, face.z - face.w * 0.46]}>
                  <AnimeFace
                    w={face.w}
                    h={face.h}
                    d={face.w * 0.92}
                    expression={expression}
                    mouth={pose.mouth}
                    blink={blink}
                    blush={false}
                    eyeColor="#6B4530"
                    lashes={false}
                  />
                </group>
              ) : null}
              {emotion ? (
                <EmotionIcon
                  kind={emotion}
                  p={
                    emotion === "sweat" || emotion === "sparkle"
                      ? [-0.36, 0.16, 0.3]
                      : [-0.42, 0.52, 0.05]
                  }
                  size={(emotion === "sweat" ? 0.12 : 0.18) / k}
                  age={faceAge}
                />
              ) : null}
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};
