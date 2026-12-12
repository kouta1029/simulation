import { EffectComposer, Bloom, ToneMapping, Vignette } from "@react-three/postprocessing";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { ToneMappingMode } from "postprocessing";
import React, { useEffect, useMemo, useState } from "react";
import {
  AbsoluteFill,
  continueRender,
  delayRender,
  getInputProps,
  interpolate,
  Easing,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import * as THREE from "three";
import { fontFamily } from "../../fonts";
import { rng } from "../traffic/sim";
import { PostWarmUp } from "../traffic/hq";
import { moonTextures } from "./moonTexture";

/**
 * 月が地球のまわりを公転する様子（36秒）。
 * - 地球と月の大きさの比は実際どおり（月の半径＝地球の0.273倍）
 * - 距離だけ約1/4に縮めて表示（実際は地球の半径の60.3倍）
 * - 月はいつも同じ面を地球に向ける（自転周期＝公転周期）
 * - 地球の自転軸は23.4°、月の軌道面は黄道に対し5.1°傾ける
 * - 太陽の向きも1日に約0.99°ずつ回す（だから満ち欠けの周期は公転周期より長い）
 * すべて「経過日数 d」から決めるので、どのフレームも単独で再現できる。
 */

export const FPS = 30;
export const MOON_ORBIT_SECONDS = 36;

const EARTH_R = 1;
const MOON_R = 0.2727;
const MOON_D = 15; // 実際は 60.3
const SIDEREAL_MONTH = 27.32; // [日]
const TILT = THREE.MathUtils.degToRad(23.44);
const ORBIT_INC = THREE.MathUtils.degToRad(5.14);

// ---------------------------------------------------------------- 時間の進み方（ゆっくり → 1秒で約1日）
const T_DONE = 32; // この秒で1周が終わる
const speedShape = (t: number) => 0.012 + THREE.MathUtils.smoothstep(t, 2.5, 9.5);
const DAYS: number[] = (() => {
  // 形だけ積分しておき、T_DONE でちょうど 27.32 日になるよう倍率を決める
  const n = MOON_ORBIT_SECONDS * FPS + 1;
  const raw = [0];
  for (let f = 1; f < n; f++) raw.push(raw[f - 1] + speedShape((f - 0.5) / FPS) / FPS);
  const k = SIDEREAL_MONTH / raw[T_DONE * FPS];
  return raw.map((v) => v * k);
})();
const daysAt = (frame: number) => DAYS[Math.max(0, Math.min(DAYS.length - 1, frame))];

// ---------------------------------------------------------------- 天体の位置（世界座標：黄道面が XZ、上が +Y）
const MOON_A0 = THREE.MathUtils.degToRad(-20); // 月の公転角の初期値
// 太陽の方向の初期値（黄道上）：最初のカメラの向きから少し左前に置く（下で決める）
const SUN_OFFSET = THREE.MathUtils.degToRad(38);
const moonAngle = (d: number) => MOON_A0 + (2 * Math.PI * d) / SIDEREAL_MONTH;
const sunDir = (d: number) => {
  const a = heroAz() + SUN_OFFSET + (2 * Math.PI * d) / 365.25;
  return new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
};
const orbitTilt = new THREE.Matrix4().makeRotationX(ORBIT_INC);
const moonPos = (d: number) => {
  const a = moonAngle(d);
  return new THREE.Vector3(Math.cos(a) * MOON_D, 0, -Math.sin(a) * MOON_D).applyMatrix4(
    orbitTilt,
  );
};

// ---------------------------------------------------------------- テクスチャ読み込み（書き出しを待たせる）
// 3Dの描画ツリーの中で delayRender すると間に合わないことがあるので、外側（通常のReact）で待つ
type EarthTex = { day: THREE.Texture; night: THREE.Texture; brc: THREE.Texture };
let earthTexPromise: Promise<EarthTex> | null = null;
const loadEarthTex = () =>
  (earthTexPromise ??= (async () => {
    const loader = new THREE.TextureLoader();
    const get = async (file: string, srgb: boolean) => {
      const t = await loader.loadAsync(staticFile(`textures/earth/${file}`));
      t.anisotropy = 8;
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      return t;
    };
    const [day, night, brc] = await Promise.all([
      get("earth_day_4096.jpg", true),
      get("earth_night_4096.jpg", true),
      get("earth_bump_roughness_clouds_4096.jpg", false),
    ]);
    return { day, night, brc };
  })());

const useEarthTex = () => {
  const [tex, setTex] = useState<EarthTex | null>(null);
  const [handle] = useState(() => delayRender("地球のテクスチャ"));
  useEffect(() => {
    loadEarthTex()
      .then(setTex)
      .catch((e) => {
        throw e;
      });
  }, []);
  // 3Dの中で実際に描かれてから（2フレーム後）書き出しを再開する
  useEffect(() => {
    if (!tex) return;
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(() => continueRender(handle));
    });
    return () => cancelAnimationFrame(id);
  }, [tex, handle]);
  return tex;
};

// ---------------------------------------------------------------- 地球のシェーダー
const earthVS = /* glsl */ `
varying vec2 vUv;
varying vec3 vN;
varying vec3 vW;
void main() {
  vUv = uv;
  vN = normalize(mat3(modelMatrix) * normal);
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const earthFS = /* glsl */ `
uniform sampler2D dayMap;
uniform sampler2D nightMap;
uniform sampler2D brcMap;
uniform vec3 sunDir;
uniform float cloudShift;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vW;
void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(cameraPosition - vW);
  vec3 L = normalize(sunDir);
  float ndl = dot(N, L);
  vec3 day = texture2D(dayMap, vUv).rgb;
  vec3 night = texture2D(nightMap, vUv).rgb;
  vec4 brc = texture2D(brcMap, vUv);
  float rough = brc.g;
  // 雲の影（雲の層と同じずれで読む）
  float cloudSh = smoothstep(0.25, 1.0, texture2D(brcMap, vUv + vec2(cloudShift - 0.0015, 0.0015)).b);
  float lit = max(ndl, 0.0);
  vec3 col = day * lit * 1.75 * (1.0 - 0.45 * cloudSh);
  // 海の太陽のてかり
  vec3 Hh = normalize(L + V);
  float gloss = 1.0 - smoothstep(0.25, 0.7, rough);
  float spec = pow(max(dot(N, Hh), 0.0), mix(18.0, 160.0, gloss)) * gloss * smoothstep(0.0, 0.25, ndl);
  col += vec3(1.0, 0.92, 0.8) * spec * 0.9 * (1.0 - cloudSh);
  // 夜側の街の明かり（昼夜の境目の少し内側から）
  float nightW = 1.0 - smoothstep(-0.12, 0.08, ndl);
  col += night * vec3(1.0, 0.78, 0.45) * nightW * 2.2 * (1.0 - 0.7 * cloudSh);
  // 縁の大気のかすみ（昼側）
  float fres = pow(1.0 - max(dot(N, V), 0.0), 2.5);
  vec3 atm = vec3(0.32, 0.58, 1.0);
  col = mix(col, atm * (0.15 + lit * 1.6), fres * 0.65 * smoothstep(-0.25, 0.35, ndl));
  gl_FragColor = vec4(col, 1.0);
}`;

const cloudFS = /* glsl */ `
uniform sampler2D brcMap;
uniform vec3 sunDir;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vW;
void main() {
  vec3 N = normalize(vN);
  float ndl = dot(N, normalize(sunDir));
  float a = smoothstep(0.2, 1.0, texture2D(brcMap, vUv).b);
  vec3 V = normalize(cameraPosition - vW);
  float edge = smoothstep(0.0, 0.25, dot(N, V)); // 縁では薄く
  vec3 c = vec3(1.0) * (max(ndl, 0.0) * 1.8 + 0.004);
  gl_FragColor = vec4(c, a * edge * 0.95);
}`;

// 大気の光の輪（裏面だけ描く少し大きな球）
const ATM_R = 1.07;
const atmFS = /* glsl */ `
uniform vec3 sunDir;
varying vec3 vN;
varying vec3 vW;
void main() {
  vec3 V = normalize(cameraPosition - vW);
  vec3 N = normalize(vN);
  float k = max(-dot(N, V), 0.0);          // 外側の縁で0、地球の縁に近いほど大きい
  float kEdge = sqrt(1.0 - pow(1.0 / ${ATM_R.toFixed(3)}, 2.0));
  float g = pow(clamp(k / kEdge, 0.0, 1.0), 3.5);
  float sun = smoothstep(-0.35, 0.4, dot(N, normalize(sunDir)));
  gl_FragColor = vec4(vec3(0.3, 0.6, 1.0) * g * sun * 1.8, 1.0);
}`;

const Earth: React.FC<{ d: number; sun: THREE.Vector3; tex: EarthTex | null }> = ({
  d,
  sun,
  tex,
}) => {
  const geo = useMemo(() => new THREE.SphereGeometry(EARTH_R, 192, 96), []);
  const mats = useMemo(() => {
    if (!tex) return null;
    const u = { sunDir: { value: new THREE.Vector3() } };
    return {
      surface: new THREE.ShaderMaterial({
        vertexShader: earthVS,
        fragmentShader: earthFS,
        uniforms: {
          ...THREE.UniformsUtils.clone(u),
          dayMap: { value: tex.day },
          nightMap: { value: tex.night },
          brcMap: { value: tex.brc },
          cloudShift: { value: 0 },
        },
      }),
      cloud: new THREE.ShaderMaterial({
        vertexShader: earthVS,
        fragmentShader: cloudFS,
        transparent: true,
        depthWrite: false,
        uniforms: { ...THREE.UniformsUtils.clone(u), brcMap: { value: tex.brc } },
      }),
      atm: new THREE.ShaderMaterial({
        vertexShader: earthVS,
        fragmentShader: atmFS,
        side: THREE.BackSide,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        uniforms: THREE.UniformsUtils.clone(u),
      }),
    };
  }, [tex]);
  if (!mats) return null;
  mats.surface.uniforms.sunDir.value.copy(sun);
  mats.cloud.uniforms.sunDir.value.copy(sun);
  mats.atm.uniforms.sunDir.value.copy(sun);
  // 自転（恒星日）：経過日数×(366.25/365.25) 回転
  const spin = 2 * Math.PI * d * (366.25 / 365.25) + EARTH_SPIN0_GET();
  const cloudDrift = d * 0.035; // 雲はわずかに地表とずれて流れる
  mats.surface.uniforms.cloudShift.value = -cloudDrift / (2 * Math.PI);
  return (
    <group rotation={[0, 0, TILT]}>
      <mesh geometry={geo} material={mats.surface} rotation={[0, spin, 0]} />
      <mesh
        geometry={geo}
        material={mats.cloud}
        rotation={[0, spin + cloudDrift, 0]}
        scale={1.006}
      />
      <mesh geometry={geo} material={mats.atm} scale={ATM_R} />
    </group>
  );
};

// 最初のカメラに西経30°（大西洋）が向くように。経度λの方向は (cosλ, 0, -sinλ)
const FACE_LON = THREE.MathUtils.degToRad(-30);
let spin0: number | null = null;
const EARTH_SPIN0_GET = () => (spin0 ??= heroAz() - FACE_LON);

const Moon: React.FC<{ d: number }> = ({ d }) => {
  const { map, bump } = useMemo(() => moonTextures(), []);
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map,
        bumpMap: bump,
        bumpScale: 2.2,
        roughness: 1,
        metalness: 0,
      }),
    [map, bump],
  );
  const geo = useMemo(() => new THREE.SphereGeometry(MOON_R, 128, 64), []);
  const a = moonAngle(d);
  return (
    <group rotation={[ORBIT_INC, 0, 0]}>
      {/* 公転角＋180°だけ自転：いつも表側（テクスチャ中央）が地球を向く */}
      <mesh
        geometry={geo}
        material={mat}
        position={[Math.cos(a) * MOON_D, 0, -Math.sin(a) * MOON_D]}
        rotation={[0, a + Math.PI, 0]}
      />
    </group>
  );
};

const OrbitLine: React.FC<{ opacity: number }> = ({ opacity }) => {
  const line = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 256; i++) {
      const a = (i / 256) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * MOON_D, 0, -Math.sin(a) * MOON_D));
    }
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    const m = new THREE.LineBasicMaterial({
      color: new THREE.Color(0.55, 0.7, 1.0),
      transparent: true,
      depthWrite: false,
    });
    return new THREE.Line(g, m);
  }, []);
  (line.material as THREE.LineBasicMaterial).opacity = opacity;
  return (
    <group rotation={[ORBIT_INC, 0, 0]}>
      <primitive object={line} />
    </group>
  );
};

// 星空：明るさがばらばらの点＋天の川っぽい帯
const Stars: React.FC = () => {
  const pts = useMemo(() => {
    const r = rng(42);
    const N = 9000;
    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    const size = new Float32Array(N);
    const band = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(1.05, 0.4, 0.3));
    for (let i = 0; i < N; i++) {
      let v: THREE.Vector3;
      if (i < 5500) {
        const z = 2 * r() - 1;
        const t = r() * Math.PI * 2;
        const s = Math.sqrt(1 - z * z);
        v = new THREE.Vector3(s * Math.cos(t), z, s * Math.sin(t));
      } else {
        // 帯に集まる星（ガウス分布）
        const t = r() * Math.PI * 2;
        const g = (r() + r() + r() - 1.5) * 0.18;
        v = new THREE.Vector3(Math.cos(t), g, Math.sin(t)).normalize().applyMatrix4(band);
      }
      v.multiplyScalar(900);
      pos.set([v.x, v.y, v.z], i * 3);
      const m = Math.pow(r(), 6); // 明るい星はまれ
      const b = 0.25 + 2.2 * m;
      const temp = r();
      const c =
        temp < 0.2
          ? [0.75, 0.85, 1.0]
          : temp > 0.85
            ? [1.0, 0.85, 0.7]
            : [1.0, 0.97, 0.94];
      col.set([c[0] * b, c[1] * b, c[2] * b], i * 3);
      size[i] = 1.4 + 3.2 * m;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.setAttribute("size", new THREE.BufferAttribute(size, 1));
    const m = new THREE.ShaderMaterial({
      vertexShader: /* glsl */ `
        attribute float size;
        attribute vec3 color;
        varying vec3 vC;
        void main() {
          vC = color;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vC;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float a = smoothstep(1.0, 0.0, d);
          gl_FragColor = vec4(vC * a * a, 1.0);
        }`,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    return new THREE.Points(g, m);
  }, []);
  return <primitive object={pts} />;
};

// ---------------------------------------------------------------- カメラ
/** 最初のカメラの、地球から見た方位角 */
const heroAz = () => {
  const p = camAt(0).pos;
  return Math.atan2(-p.z, p.x);
};

type CamState = { pos: THREE.Vector3; target: THREE.Vector3; fov: number };

const camAt = (frame: number): CamState => {
  const t = frame / FPS;
  const m0 = moonPos(0);
  const mHat = m0.clone().normalize();
  const side = new THREE.Vector3(0, 1, 0).cross(mHat).normalize();
  // 寄り：地球を画面の左（全体が入る距離）、月を右奥に
  const heroPos = mHat
    .clone()
    .multiplyScalar(-3.3)
    .add(side.clone().multiplyScalar(-2.6))
    .add(new THREE.Vector3(0, 0.45, 0));
  const toE = heroPos.clone().negate().normalize();
  const toM = m0.clone().sub(heroPos).normalize();
  // 地球と月の間の、地球寄り41%の方向を画面中央にする
  const heroTarget = heroPos.clone().add(toE.lerp(toM, 0.41).normalize().multiplyScalar(6));
  // 引き：軌道全体を斜め上から。ゆっくり回り込む
  const az = THREE.MathUtils.degToRad(interpolate(t, [6, 36], [-70, -40]));
  const el = THREE.MathUtils.degToRad(interpolate(t, [6, 36], [24, 30], { extrapolateLeft: "clamp" }));
  const dist = interpolate(t, [6, 22, 36], [36, 33, 31], { extrapolateLeft: "clamp" });
  const widePos = new THREE.Vector3(
    Math.cos(az) * Math.cos(el) * dist,
    Math.sin(el) * dist,
    -Math.sin(az) * Math.cos(el) * dist,
  );
  const k = interpolate(t, [3.5, 11], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  // 地球からの距離を対数的に補間すると、離れていく動きが自然になる
  const hr = heroPos.length();
  const wr = widePos.length();
  const dirH = heroPos.clone().normalize();
  const dirW = widePos.clone().normalize();
  const dir = dirH.clone().lerp(dirW, k).normalize();
  const pos = dir.multiplyScalar(hr * Math.pow(wr / hr, k));
  const target = heroTarget.clone().lerp(new THREE.Vector3(0, -1.5, 0), k);
  return { pos, target, fov: interpolate(k, [0, 1], [34, 38]) };
};

const CameraRig: React.FC<{ cam: CamState }> = ({ cam }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.position.copy(cam.pos);
  camera.fov = cam.fov;
  camera.near = 0.05;
  camera.far = 3000;
  camera.updateProjectionMatrix();
  camera.lookAt(cam.target);
  return null;
};

// ---------------------------------------------------------------- 画面
export const MoonOrbit: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const d = daysAt(frame);
  const sun = sunDir(d);
  const t = frame / FPS;
  const cam = camAt(frame);
  const orbitOpacity = interpolate(t, [6, 10], [0, 0.32], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const msaa = (getInputProps() as { msaa?: number }).msaa ?? 8;
  const earthTex = useEarthTex();

  const fade = (a: number, b: number) =>
    interpolate(t, [a, a + 0.8, b - 0.8, b], [0, 1, 1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  const done = interpolate(t, [T_DONE, T_DONE + 0.8], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ fov: 34, near: 0.05, far: 3000 }}
        gl={{ antialias: false, toneMapping: THREE.NoToneMapping }}
      >
        <CameraRig cam={cam} />
        <color attach="background" args={["#000000"]} />
        <Stars />
        <ambientLight intensity={0.015} />
        <directionalLight position={sun.clone().multiplyScalar(100)} intensity={3.2} />
        <Earth d={d} sun={sun} tex={earthTex} />
        <Moon d={d} />
        <OrbitLine opacity={orbitOpacity} />
        <PostWarmUp />
        <EffectComposer multisampling={msaa}>
          <Bloom mipmapBlur intensity={0.55} luminanceThreshold={0.85} luminanceSmoothing={0.3} radius={0.65} />
          <Vignette darkness={0.5} offset={0.35} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      </ThreeCanvas>

      {/* 文字 */}
      <AbsoluteFill style={{ fontFamily, color: "white", pointerEvents: "none" }}>
        <div
          style={{
            position: "absolute",
            left: 90,
            top: 80,
            opacity: fade(0.6, 6.5),
            textShadow: "0 2px 18px rgba(0,0,0,0.8)",
          }}
        >
          <div style={{ fontSize: 76, fontWeight: 800, letterSpacing: 4 }}>月の公転</div>
          <div style={{ fontSize: 30, fontWeight: 500, opacity: 0.8, marginTop: 6 }}>
            月はいつも同じ面を地球に向けて回っている
          </div>
        </div>

        <div
          style={{
            position: "absolute",
            right: 90,
            top: 80,
            textAlign: "right",
            opacity: interpolate(t, [7, 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
            textShadow: "0 2px 18px rgba(0,0,0,0.8)",
          }}
        >
          <div style={{ fontSize: 26, opacity: 0.7 }}>経過</div>
          <div style={{ fontSize: 72, fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>
            {d.toFixed(1)}
            <span style={{ fontSize: 34, fontWeight: 600, marginLeft: 8 }}>日</span>
          </div>
        </div>

        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 150,
            textAlign: "center",
            opacity: done,
            textShadow: "0 2px 18px rgba(0,0,0,0.9)",
          }}
        >
          <div style={{ fontSize: 56, fontWeight: 800 }}>1周 ＝ 約27.3日</div>
        </div>

        <div
          style={{
            position: "absolute",
            left: 90,
            bottom: 60,
            fontSize: 22,
            opacity: 0.6 * interpolate(t, [8, 9], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
            lineHeight: 1.6,
          }}
        >
          大きさの比は実際どおり／距離は約1/4に縮めて表示（実際は地球約30個分）
        </div>
        <div
          style={{
            position: "absolute",
            right: 40,
            bottom: 24,
            fontSize: 16,
            opacity: 0.45,
          }}
        >
          Earth textures: Solar System Scope (CC BY 4.0)
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
