import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { COLORS, fontFamily as sans, H, W } from "../checkout/theme";
import { Cam, project, V3 } from "../coin/camera";
import { CameraRig } from "../street/parts";
import { serif } from "../street/ui";
import { groundSpeed, kmh, LAT_TOKYO } from "./world";

export const GLOBE_CAM: Cam = { pos: [0, 1.0, 4.1], target: [0, 0.12, 0], fov: 42 };

const LON_TOKYO = 139.7;
/** 緯度・経度 → 球の上の点（y が北極。spin は自転で回った角度） */
const onGlobe = (lat: number, lon: number, spin: number, r = 1): V3 => {
  const p = (lat * Math.PI) / 180;
  const l = ((lon - 139.7 + 20) * Math.PI) / 180 + spin; // 東京が少し右手前に来る向き
  return [r * Math.cos(p) * Math.sin(l), r * Math.sin(p), r * Math.cos(p) * Math.cos(l)];
};
/** 東向きの向き（自転で地面が動く向き） */
const east = (lon: number, spin: number): V3 => {
  const l = ((lon - 139.7 + 20) * Math.PI) / 180 + spin;
  return [Math.cos(l), 0, -Math.sin(l)];
};

const Ring: React.FC<{ lat: number; color: string; width: number }> = ({ lat, color, width }) => {
  const p = (lat * Math.PI) / 180;
  return (
    <mesh position={[0, Math.sin(p) * 1.002, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[Math.cos(p) * 1.002, width, 6, 96]} />
      <meshBasicMaterial color={color} />
    </mesh>
  );
};

/** 地球と、場所ごとの自転の速さの矢印 */
export const Globe: React.FC<{ frame: number; show?: number }> = ({ frame, show = 1 }) => {
  const spin = frame * 0.004;
  const ocean = useMemo(() => new THREE.MeshStandardMaterial({ color: "#2F6DB5", roughness: 0.7, flatShading: true }), []);
  const spots = [
    { name: "赤道", lat: 0, lon: LON_TOKYO, color: COLORS.yellow },
    { name: "東京", lat: LAT_TOKYO, lon: LON_TOKYO, color: COLORS.a },
    { name: "北極点", lat: 90, lon: LON_TOKYO, color: "#7FE0A0" },
  ];
  return (
    <>
      <ThreeCanvas width={W} height={H} camera={{ position: GLOBE_CAM.pos, fov: GLOBE_CAM.fov }} gl={{ preserveDrawingBuffer: true, antialias: true }} style={{ background: "transparent" }}>
        <CameraRig cam={GLOBE_CAM} />
        <ambientLight intensity={0.6} />
        <directionalLight position={[3, 2, 4]} intensity={2.2} />
        <group rotation={[0, spin, 0]}>
          <mesh material={ocean}>
            <icosahedronGeometry args={[1, 4]} />
          </mesh>
          {[-60, -30, 30, 60].map((lat) => (
            <Ring key={lat} lat={lat} color="#8FB8E8" width={0.003} />
          ))}
        </group>
        <Ring lat={0} color={COLORS.yellow} width={0.008} />
        <Ring lat={LAT_TOKYO} color={COLORS.a} width={0.008} />
        {/* 自転の軸 */}
        <mesh>
          <cylinderGeometry args={[0.006, 0.006, 2.5, 6]} />
          <meshBasicMaterial color="#DDE6F5" />
        </mesh>
      </ThreeCanvas>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, zIndex: 12, opacity: show }}>
        <defs>
          {spots.map((s) => (
            <marker key={s.name} id={`m${s.name}`} markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 z" fill={s.color} />
            </marker>
          ))}
        </defs>
        {spots.map((s) => {
          const p0 = onGlobe(s.lat, s.lon, 0, 1.01);
          const v = groundSpeed(s.lat);
          const e = east(s.lon, 0);
          const len = (v / 465) * 0.55;
          const a = project(GLOBE_CAM, p0);
          const b = project(GLOBE_CAM, [p0[0] + e[0] * len, p0[1], p0[2] + e[2] * len]);
          return (
            <g key={s.name}>
              <circle cx={a.x} cy={a.y} r={12} fill={s.color} stroke="#fff" strokeWidth={4} />
              {len > 0.02 ? <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={s.color} strokeWidth={14} markerEnd={`url(#m${s.name})`} /> : null}
            </g>
          );
        })}
      </svg>
      {spots.map((s) => {
        const a = project(GLOBE_CAM, onGlobe(s.lat, s.lon, 0, 1.01));
        const v = groundSpeed(s.lat);
        return (
          <div
            key={s.name}
            style={{ position: "absolute", left: a.x - 300, width: 260, top: a.y - 40, textAlign: "right", zIndex: 13, opacity: show, textShadow: "0 2px 8px #000" }}
          >
            <div style={{ fontFamily: sans, fontWeight: 900, fontSize: 30, color: s.color }}>{s.name}</div>
            <div style={{ fontFamily: serif, fontWeight: 900, fontSize: 40, color: COLORS.text }}>時速{Math.round(kmh(v) < 1 ? 0 : kmh(v)).toLocaleString()}km</div>
          </div>
        );
      })}
    </>
  );
};
