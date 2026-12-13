import { EffectComposer, Bloom, ToneMapping, Vignette } from "@react-three/postprocessing";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { ToneMappingMode } from "postprocessing";
import React, { useMemo } from "react";
import { getInputProps } from "remotion";
import * as THREE from "three";
import { PostWarmUp } from "../videos/traffic/hq";
import { BRAND } from "./theme";

/**
 * SIMULOG の3D土台（全動画で固定する見た目）
 * - ダークHUD空間：#0F172A の背景とフォグ、遠くへ溶けていく床のグリッド
 * - 建築白模型：テカリのない石膏調（#CBD5E1）、接地部分を暗くする疑似AO、3灯ライティング、柔らかい影
 * - カプセル型実験体：白い本体＋状態を示す発光リング（シアン／赤／アンバー）
 * 動きはすべて呼び出し側がフレーム番号から計算して渡す（useFrame は使わない）。
 */

const lin = (hex: string) => new THREE.Color(hex); // three は hex を sRGB として受け取り線形に変換する

// ---------------------------------------------------------------- カメラ
export type SimCam = { pos: [number, number, number]; target: [number, number, number]; fov?: number };

const CameraRig: React.FC<{ cam: SimCam }> = ({ cam }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.position.set(...cam.pos);
  camera.fov = cam.fov ?? 35;
  camera.near = 0.5;
  camera.far = 4000;
  camera.updateProjectionMatrix();
  camera.lookAt(...cam.target);
  return null;
};

/** 3D座標 → 画面のピクセル座標（HUDのラベルを3Dの物に追従させる） */
export const projectToScreen = (
  cam: SimCam,
  p: [number, number, number],
  width: number,
  height: number,
) => {
  const c = new THREE.PerspectiveCamera(cam.fov ?? 35, width / height, 0.5, 4000);
  c.position.set(...cam.pos);
  c.lookAt(...cam.target);
  c.updateMatrixWorld();
  const v = new THREE.Vector3(...p).project(c);
  return { x: (v.x * 0.5 + 0.5) * width, y: (-v.y * 0.5 + 0.5) * height, visible: v.z < 1 };
};

// ---------------------------------------------------------------- 白模型の素材
let modelMat: THREE.MeshStandardMaterial | null = null;
/** 石膏模型の素材。地面に近いほど暗くして接地感（疑似AO）を出す */
export const modelMaterial = () => {
  if (modelMat) return modelMat;
  const m = new THREE.MeshStandardMaterial({
    color: lin(BRAND.model),
    roughness: 0.93,
    metalness: 0,
  });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vWorldY;")
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vec4 wpAO = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          wpAO = instanceMatrix * wpAO;
        #endif
        vWorldY = (modelMatrix * wpAO).y;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vWorldY;")
      .replace(
        "#include <color_fragment>",
        "#include <color_fragment>\n diffuseColor.rgb *= mix(0.42, 1.0, smoothstep(0.0, 3.0, vWorldY));",
      );
  };
  modelMat = m;
  return m;
};

// ---------------------------------------------------------------- 床（グリッド）
const gridVS = /* glsl */ `
varying vec3 vW;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const gridFS = /* glsl */ `
uniform vec3 base;
uniform vec3 minorC;
uniform vec3 majorC;
uniform vec3 focus;
uniform float fade;
varying vec3 vW;
float line(vec2 p, float step, float width) {
  vec2 g = abs(fract(p / step - 0.5) - 0.5) * step;
  vec2 w = fwidth(p) * width;
  vec2 l = 1.0 - smoothstep(vec2(0.0), w, g);
  return max(l.x, l.y);
}
void main() {
  vec2 p = vW.xz;
  float minor = line(p, 4.0, 1.0);
  float major = line(p, 40.0, 1.6);
  vec3 c = base;
  c = mix(c, minorC, minor * 0.55);
  c = mix(c, majorC, major * 0.8);
  // 遠くは背景色に溶かす
  float d = length(vW.xz - focus.xz);
  float f = 1.0 - exp(-pow(d / fade, 1.6));
  gl_FragColor = vec4(mix(c, base, f), 1.0);
}`;

const GridFloor: React.FC<{ center?: [number, number]; fade?: number }> = ({
  center = [0, 0],
  fade = 260,
}) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: gridVS,
        fragmentShader: gridFS,
        uniforms: {
          base: { value: lin(BRAND.space) },
          minorC: { value: lin("#1E293B") },
          majorC: { value: lin("#334155") },
          focus: { value: new THREE.Vector3() },
          fade: { value: fade },
        },
        depthWrite: true,
      }),
    [fade],
  );
  mat.uniforms.focus.value.set(center[0], 0, center[1]);
  const shadowMat = useMemo(
    () => new THREE.ShadowMaterial({ color: new THREE.Color("#000000"), opacity: 0.45 }),
    [],
  );
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={mat}>
        <planeGeometry args={[6000, 6000]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} material={shadowMat} receiveShadow>
        <planeGeometry args={[6000, 6000]} />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------- 3灯ライティング
const ThreePointLights: React.FC<{ center: [number, number]; span: number }> = ({ center, span }) => {
  const [cx, cz] = center;
  const key = useMemo(() => {
    const l = new THREE.DirectionalLight(lin("#FFFFFF"), 2.4);
    l.castShadow = true;
    l.shadow.mapSize.set(4096, 4096);
    l.shadow.bias = -0.0004;
    l.shadow.normalBias = 0.03;
    l.shadow.radius = 4;
    return l;
  }, []);
  key.position.set(cx - span * 0.6, span * 1.1, cz + span * 0.8);
  key.target.position.set(cx, 0, cz);
  key.target.updateMatrixWorld();
  const sc = key.shadow.camera;
  sc.left = -span;
  sc.right = span;
  sc.top = span;
  sc.bottom = -span;
  sc.near = 1;
  sc.far = span * 4;
  sc.updateProjectionMatrix();
  return (
    <>
      {/* キー：左前上から、影を落とす */}
      <primitive object={key} />
      <primitive object={key.target} />
      {/* フィル：右から弱く、青みを帯びて影の中を持ち上げる */}
      <directionalLight position={[cx + span, span * 0.5, cz + span * 0.2]} intensity={0.55} color={lin("#BFD7FF")} />
      {/* リム：奥から当てて、模型の輪郭を暗い背景から浮かせる */}
      <directionalLight position={[cx + span * 0.2, span * 0.6, cz - span * 1.2]} intensity={1.1} color={lin("#DCEBFF")} />
      <hemisphereLight args={[lin("#94A3B8"), lin(BRAND.space), 0.35]} />
    </>
  );
};

// ---------------------------------------------------------------- ポストエフェクト
const SimPost: React.FC = () => (
  <>
    <PostWarmUp />
    <EffectComposer multisampling={(getInputProps() as { msaa?: number }).msaa ?? 8}>
      <Bloom mipmapBlur intensity={0.85} luminanceThreshold={0.9} luminanceSmoothing={0.15} radius={0.6} />
      <Vignette darkness={0.55} offset={0.3} />
      {/* 色相を変えにくいトーンマッピング（ブランド色を保つ） */}
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
    </EffectComposer>
  </>
);

/** SIMULOG の3D空間。children に建物・実験体などを置く */
export const SimStage: React.FC<{
  width: number;
  height: number;
  cam: SimCam;
  /** 照明と影がカバーする範囲の中心と半径[m] */
  center?: [number, number];
  span?: number;
  fogDensity?: number;
  children?: React.ReactNode;
}> = ({ width, height, cam, center = [0, 0], span = 120, fogDensity = 0.0045, children }) => (
  <ThreeCanvas
    width={width}
    height={height}
    shadows={{ type: THREE.PCFSoftShadowMap }}
    camera={{ fov: cam.fov ?? 35, near: 0.5, far: 4000 }}
    gl={{ antialias: false, toneMapping: THREE.NoToneMapping }}
  >
    <CameraRig cam={cam} />
    <color attach="background" args={[BRAND.space]} />
    <fogExp2 attach="fog" args={[BRAND.space, fogDensity]} />
    <ThreePointLights center={center} span={span} />
    <GridFloor center={center} />
    {children}
    <SimPost />
  </ThreeCanvas>
);

// ---------------------------------------------------------------- 建物（白模型の箱をまとめて描く）
export type Box = { x: number; z: number; w: number; d: number; h: number };

export const ModelBoxes: React.FC<{ boxes: Box[] }> = ({ boxes }) => {
  const mesh = useMemo(() => {
    const g = new THREE.BoxGeometry(1, 1, 1);
    g.translate(0, 0.5, 0);
    const m = new THREE.InstancedMesh(g, modelMaterial(), boxes.length);
    const mt = new THREE.Matrix4();
    boxes.forEach((b, i) => {
      mt.compose(
        new THREE.Vector3(b.x, 0, b.z),
        new THREE.Quaternion(),
        new THREE.Vector3(b.w, b.h, b.d),
      );
      m.setMatrixAt(i, mt);
    });
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }, [boxes]);
  return <primitive object={mesh} />;
};

// ---------------------------------------------------------------- カプセル型実験体
export type SubjectState = {
  x: number;
  z: number;
  /** 進行方向[rad]（体の傾きに使う） */
  heading?: number;
  /** 0＝正常（シアン）〜1＝破綻（赤） */
  stress: number;
  /** 注目サンプル（アンバー） */
  focus?: boolean;
  /** 発光の強さの揺らぎ（0〜1） */
  pulse?: number;
};

const SUBJECT_H = 1.7; // 実験体の高さ[m]（人の背丈くらい）

let glowTexCache: THREE.Texture | null = null;
const glowTex = () => {
  if (glowTexCache) return glowTexCache;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.35, "rgba(255,255,255,0.35)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  glowTexCache = new THREE.CanvasTexture(c);
  return glowTexCache;
};

const cCyan = lin(BRAND.normal);
const cRed = lin(BRAND.failure);
const cAmber = lin(BRAND.focus);

/** 実験体の状態 → 発光色（線形、明るさ込み） */
export const subjectGlow = (s: SubjectState, out = new THREE.Color()) => {
  if (s.focus) out.copy(cAmber);
  else out.copy(cCyan).lerp(cRed, Math.max(0, Math.min(1, s.stress)));
  return out;
};

/** 多数の実験体をまとめて描く（本体・発光リング・足元の光） */
export const Subjects: React.FC<{ list: SubjectState[]; capacity?: number; scale?: number }> = ({
  list,
  capacity = 2000,
  scale = 1,
}) => {
  const parts = useMemo(() => {
    const r = 0.34;
    const bodyG = new THREE.CapsuleGeometry(r, SUBJECT_H - 2 * r, 6, 16);
    bodyG.translate(0, SUBJECT_H / 2, 0);
    const body = new THREE.InstancedMesh(bodyG, modelMaterial(), capacity);
    body.castShadow = true;
    // 胸の高さの発光リング
    const ringG = new THREE.TorusGeometry(r * 1.03, 0.055, 8, 32);
    ringG.rotateX(Math.PI / 2);
    ringG.translate(0, SUBJECT_H * 0.62, 0);
    const ringM = new THREE.MeshBasicMaterial({ toneMapped: false });
    const ring = new THREE.InstancedMesh(ringG, ringM, capacity);
    // 頭頂のセンサー（小さな発光点）
    const capG = new THREE.SphereGeometry(0.09, 12, 8);
    capG.translate(0, SUBJECT_H + 0.02, 0);
    const cap = new THREE.InstancedMesh(capG, ringM, capacity);
    // 足元の光
    const padG = new THREE.PlaneGeometry(2.6, 2.6);
    padG.rotateX(-Math.PI / 2);
    padG.translate(0, 0.03, 0);
    const padM = new THREE.MeshBasicMaterial({
      map: glowTex(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    const pad = new THREE.InstancedMesh(padG, padM, capacity);
    for (const m of [body, ring, cap, pad]) m.frustumCulled = false;
    return { body, ring, cap, pad };
  }, [capacity]);

  const mt = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const col = new THREE.Color();
  const n = Math.min(list.length, capacity);
  for (let i = 0; i < n; i++) {
    const s = list[i];
    // 進行方向へ少し前傾（止まると直立）
    e.set(0, s.heading ?? 0, 0);
    q.setFromEuler(e);
    const sc = (s.focus ? 1.15 : 1) * scale;
    mt.compose(new THREE.Vector3(s.x, 0, s.z), q, new THREE.Vector3(sc, sc, sc));
    parts.body.setMatrixAt(i, mt);
    parts.ring.setMatrixAt(i, mt);
    parts.cap.setMatrixAt(i, mt);
    parts.pad.setMatrixAt(i, mt);
    subjectGlow(s, col);
    const k = 2.2 + 1.2 * (s.pulse ?? 0) + (s.focus ? 1.5 : 0);
    parts.ring.setColorAt(i, col.clone().multiplyScalar(k));
    parts.cap.setColorAt(i, col.clone().multiplyScalar(k));
    parts.pad.setColorAt(i, col.clone().multiplyScalar(s.focus ? 0.9 : 0.45));
  }
  for (const m of Object.values(parts)) {
    m.count = n;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }
  return (
    <>
      <primitive object={parts.body} />
      <primitive object={parts.ring} />
      <primitive object={parts.cap} />
      <primitive object={parts.pad} />
    </>
  );
};

/** 注目サンプル（アンバー）のマーカー：足元のリングと縦の光の柱 */
export const FocusMarker: React.FC<{ x: number; z: number; t: number; scale?: number }> = ({ x, z, t, scale = 1 }) => {
  const mats = useMemo(
    () => ({
      ring: new THREE.MeshBasicMaterial({
        color: lin(BRAND.focus).multiplyScalar(2.5),
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        side: THREE.DoubleSide,
      }),
      beam: new THREE.MeshBasicMaterial({
        color: lin(BRAND.focus).multiplyScalar(1.4),
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    }),
    [],
  );
  const ph = (t * 0.9) % 1;
  mats.ring.opacity = 0.9 * (1 - ph);
  return (
    <group position={[x, 0, z]} scale={scale}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]} material={mats.ring}>
        <ringGeometry args={[1.1, 1.25, 48]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]} material={mats.ring} scale={1 + ph * 1.8}>
        <ringGeometry args={[1.1, 1.18, 48]} />
      </mesh>
      <mesh position={[0, 14, 0]} material={mats.beam}>
        <cylinderGeometry args={[0.06, 0.06, 28, 8, 1, true]} />
      </mesh>
    </group>
  );
};
