// GLB の人形（青いパーカー）を部屋で動かすデモ：歩いて入る → 止まって手を振る → 驚く → 大笑い。
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { actionPose, blendPose, REST } from "../../lib/people/actions";
import type { Action } from "../../lib/people/actions";
import type { Expression } from "../../lib/people/Face";
import { BLUE_HOODIE, GlbPerson, useRig } from "../../lib/people/GlbPerson";
import { SET_BG, SetScene } from "../../lib/sets";

/** 区切り：開始フレーム・動作・表情 */
const PLAN: { at: number; act: Action; face: Expression }[] = [
  { at: 0, act: "walk", face: "normal" },
  { at: 75, act: "idle", face: "normal" },
  { at: 90, act: "wave", face: "happy" },
  { at: 150, act: "surprised", face: "surprised" },
  { at: 195, act: "cheer", face: "laugh" },
];
export const GLB_DEMO_FRAMES = 270;

const Cam: React.FC<{
  pos: [number, number, number];
  target: [number, number, number];
}> = ({ pos, target }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.position.set(...pos);
  camera.lookAt(new THREE.Vector3(...target));
  camera.updateProjectionMatrix();
  return null;
};

export const GlbDemo: React.FC = () => {
  const frame = useCurrentFrame();
  const rig = useRig(BLUE_HOODIE.src);
  let i = 0;
  while (i + 1 < PLAN.length && PLAN[i + 1].at <= frame) i++;
  const cur = PLAN[i];
  const local = frame - cur.at;
  let pose = actionPose(cur.act, local);
  if (i > 0 && local < 8) {
    const prev = PLAN[i - 1];
    pose = blendPose(actionPose(prev.act, frame - prev.at), pose, local / 8);
  }
  if (cur.act === "idle" || cur.act === "wave")
    pose = {
      ...pose,
      mouth: cur.act === "wave" ? Math.max(0, Math.sin(local * 0.6)) : 0,
    };
  // 左から歩いて中央へ。歩くあいだは進む向き、止まったらこちらを向く
  const x = interpolate(frame, [0, 75], [-2.2, 0], {
    extrapolateRight: "clamp",
  });
  const facing = interpolate(frame, [60, 85], [Math.PI / 2, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  // カメラ：全身 → 手を振るところから寄る
  const k = interpolate(frame, [85, 130], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const ease = k * k * (3 - 2 * k);
  const camPos: [number, number, number] = [
    x * 0.4,
    1.15 + ease * 0.1,
    4.6 - ease * 2.2,
  ];
  const target: [number, number, number] = [x * 0.6, 0.75 + ease * 0.3, 0];
  return (
    <AbsoluteFill style={{ background: SET_BG.room }}>
      <ThreeCanvas
        width={1080}
        height={1920}
        camera={{ position: camPos, fov: 40, near: 0.1, far: 200 }}
        gl={{ preserveDrawingBuffer: true, antialias: true }}
      >
        <Cam pos={camPos} target={target} />
        <ambientLight intensity={1.3} />
        <hemisphereLight args={["#ffffff", "#C9BFB2", 0.4]} />
        <directionalLight position={[4, 8, 6]} intensity={2.0} />
        <directionalLight position={[-5, 4, -2]} intensity={0.5} />
        <SetScene name="room" />
        {rig ? (
          <GlbPerson
            rig={rig}
            look={undefined as never}
            pose={pose ?? REST}
            expression={cur.face}
            faceAge={local}
            position={[x, 0, 0.6]}
            facing={facing}
            frame={frame}
          />
        ) : null}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
