import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { BadgeState, BlockyAvatar, Expression, Pose } from "./BlockyAvatar";
import { StageName, TIME_PRESETS, TimeOfDay, TownStage3D } from "./Stages3D";
import { AspectMode } from "../types";

export type Vec3 = [number, number, number];

export type CamSpec = {
  pos: Vec3;
  lookAt: Vec3;
  fov?: number;
};

export type Actor3DSpec = {
  preset: string;
  fromPos: Vec3;
  toPos?: Vec3;
  lookAt: Vec3;
  pose: Pose;
  expression?: Expression;
  badge?: {
    label: string;
    state: BadgeState;
    highlight?: string[];
  };
};

export type Cut3DSpec = {
  stage: StageName;
  timeOfDay: TimeOfDay;
  camera: {
    from: CamSpec;
    to?: CamSpec;
  };
  actors: Actor3DSpec[];
  showDangerLine?: boolean;
  slideNote?: boolean;
  showNotePile?: boolean;
  monitorText?: string;
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const CameraRig3D: React.FC<{
  from: CamSpec;
  to?: CamSpec;
  progress: number;
  aspect: AspectMode;
}> = ({ from, to, progress, aspect }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const end = to ?? from;
  const px = lerp(from.pos[0], end.pos[0], progress);
  const py = lerp(from.pos[1], end.pos[1], progress);
  const pz = lerp(from.pos[2], end.pos[2], progress);
  const lx = lerp(from.lookAt[0], end.lookAt[0], progress);
  const ly = lerp(from.lookAt[1], end.lookAt[1], progress);
  const lz = lerp(from.lookAt[2], end.lookAt[2], progress);

  const baseFov = lerp(from.fov ?? 46, end.fov ?? from.fov ?? 46, progress);
  // 9:16縦画角では左右のキャラが切れないようFOVを自動補正
  const fov = aspect === "short" ? Math.min(72, baseFov + 14) : baseFov;

  camera.position.set(px, py, pz);
  camera.fov = fov;
  camera.lookAt(lx, ly, lz);
  camera.updateProjectionMatrix();
  return null;
};

export const Town3DScene: React.FC<{
  spec: Cut3DSpec;
  durationFrames: number;
  aspect: AspectMode;
}> = ({ spec, durationFrames, aspect }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const progress = interpolate(frame, [0, Math.max(1, durationFrames - 1)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.sin),
  });

  const linearProgress = interpolate(frame, [0, Math.max(1, durationFrames - 1)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const sky = TIME_PRESETS[spec.timeOfDay];

  const slidingNoteProgress = spec.slideNote
    ? interpolate(frame, [Math.round(durationFrames * 0.45), Math.round(durationFrames * 0.78)], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.out(Easing.cubic),
      })
    : undefined;

  // ソフトウェアWebGL（swangle）での描画を約4倍高速化するため、3Dキャンバスのみ65%解像度で描画し
  // 2Dの字幕・手紙カード・カウンターは1080x1920フル解像度のままシャープに重ねる
  const canvasW = Math.round(width * 0.65);
  const canvasH = Math.round(height * 0.65);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: `linear-gradient(180deg, ${sky.skyTop} 0%, ${sky.skyBottom} 68%, ${sky.fogColor} 100%)`,
      }}
    >
      <ThreeCanvas
        width={canvasW}
        height={canvasH}
        gl={{ alpha: true, antialias: false, powerPreference: "high-performance" }}
        style={{
          width: "100%",
          height: "100%",
          backgroundColor: "transparent",
        }}
      >
        <CameraRig3D
          from={spec.camera.from}
          to={spec.camera.to}
          progress={progress}
          aspect={aspect}
        />
        <TownStage3D
          stage={spec.stage}
          timeOfDay={spec.timeOfDay}
          frame={frame}
          showDangerLine={spec.showDangerLine}
          slidingNoteProgress={slidingNoteProgress}
          showNotePile={spec.showNotePile}
          monitorText={spec.monitorText}
        />
        {spec.actors.map((a, idx) => {
          const endPos = a.toPos ?? a.fromPos;
          const pos: Vec3 = [
            lerp(a.fromPos[0], endPos[0], linearProgress),
            lerp(a.fromPos[1], endPos[1], linearProgress),
            lerp(a.fromPos[2], endPos[2], linearProgress),
          ];
          const rotY = Math.atan2(a.lookAt[0] - pos[0], a.lookAt[2] - pos[2]);
          return (
            <BlockyAvatar
              key={`${a.preset}-${idx}`}
              preset={a.preset}
              position={pos}
              rotationY={rotY}
              pose={a.pose}
              expression={a.expression}
              frame={frame}
              badge={a.badge}
            />
          );
        })}
      </ThreeCanvas>
    </div>
  );
};
