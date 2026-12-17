import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { BlockyAvatar, Expression, Pose } from "./BlockyAvatar";
import { fontFamily } from "../theme";

const StudioCamera: React.FC = () => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.position.set(0, 1.35, 5.6);
  camera.fov = 34;
  camera.lookAt(0, 0.95, 0);
  camera.updateProjectionMatrix();
  return null;
};

const SHOWCASE_SLOTS: Array<{
  label: string;
  x: number;
  rotY: number;
  pose: Pose;
  expr: Expression;
}> = [
  { label: "正面（笑顔）", x: -2.05, rotY: 0.12, pose: "idle", expr: "happy" },
  { label: "斜め（通常）", x: -0.7, rotY: -0.45, pose: "walk", expr: "neutral" },
  { label: "側面（驚き）", x: 0.7, rotY: Math.PI / 2, pose: "shock", expr: "shock" },
  { label: "背面（リュック）", x: 2.05, rotY: Math.PI - 0.15, pose: "idle", expr: "neutral" },
];

export const CharacterShowcase: React.FC<{ preset?: string; title?: string; subtitle?: string }> = ({
  preset = "Minato",
  title = "ミナト（ストリート・音楽少年）",
  subtitle = "BLOCKER 統一規格｜インディゴ束髪・山吹色パーカー・シアン発光ヘッドホン・ブロックリュック",
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(180deg, #EDF2FA 0%, #F7F9FC 65%, #E3EAF4 100%)",
        fontFamily,
      }}
    >
      {/* ヘッダーバナー（BLOCKER シート風） */}
      <div
        style={{
          position: "absolute",
          top: 38,
          left: 60,
          right: 60,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          zIndex: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              background: "#1F64C8",
              color: "#FFFFFF",
              fontSize: 30,
              fontWeight: 900,
              padding: "10px 28px",
              borderRadius: 16,
              boxShadow: "0 6px 18px rgba(31,100,200,0.25)",
            }}
          >
            {title}
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: "#3A4458" }}>{subtitle}</div>
        </div>
        <div
          style={{
            background: "#1B4F9E",
            color: "#FFFFFF",
            fontSize: 26,
            fontWeight: 900,
            padding: "8px 26px",
            borderRadius: 999,
            letterSpacing: "0.08em",
          }}
        >
          BLOCKER
        </div>
      </div>

      {/* 3D スタジオ描画 */}
      <ThreeCanvas
        width={width}
        height={height}
        dpr={1}
        gl={{ alpha: true, antialias: true }}
        style={{ position: "absolute", inset: 0, backgroundColor: "transparent" }}
      >
        <StudioCamera />
        <ambientLight color="#FFFFFF" intensity={0.95} />
        <hemisphereLight args={["#FFFFFF", "#C8D4E6", 0.75]} />
        <directionalLight position={[5, 9, 7]} color="#FFF9F0" intensity={1.35} />
        <directionalLight position={[-5, 6, -4]} color="#CFE4FF" intensity={0.65} />

        {/* スタジオ床 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 0]}>
          <planeGeometry args={[24, 14]} />
          <meshStandardMaterial color="#E6ECF5" roughness={0.85} />
        </mesh>

        {SHOWCASE_SLOTS.map((s) => (
          <BlockyAvatar
            key={s.label}
            preset={preset}
            position={[s.x, 0, 0]}
            rotationY={s.rotY}
            pose={s.pose}
            expression={s.expr}
            frame={frame}
          />
        ))}
      </ThreeCanvas>

      {/* 下部ラベル */}
      <div
        style={{
          position: "absolute",
          bottom: 44,
          left: 110,
          right: 110,
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 24,
          zIndex: 10,
        }}
      >
        {SHOWCASE_SLOTS.map((s) => (
          <div
            key={s.label}
            style={{
              textAlign: "center",
              background: "rgba(31, 100, 200, 0.92)",
              color: "#FFFFFF",
              fontSize: 24,
              fontWeight: 700,
              padding: "10px 16px",
              borderRadius: 999,
              boxShadow: "0 6px 14px rgba(31,100,200,0.2)",
            }}
          >
            {s.label}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
