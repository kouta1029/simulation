// 高品質モードの部品：質感・光・空・街・ポストエフェクト
// すべてフレーム番号とシード付き乱数で決まる（同じフレームは何度描いても同じ絵）
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { continueRender, delayRender, getInputProps } from "remotion";
import { useThree } from "@react-three/fiber";
import {
  Bloom,
  EffectComposer,
  TiltShift2,
  ToneMapping,
  Vignette,
} from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { CAR_LEN, rng } from "./sim";

export type Quality = "draft" | "high";

/** 書き出し時に --props='{"quality":"draft"}' で軽い表示に切り替えられる（既定は高品質） */
export const getQuality = (): Quality => {
  const q = (getInputProps() as { quality?: string }).quality;
  return q === "draft" ? "draft" : "high";
};

// ---------------------------------------------------------------- 手続き的なテクスチャ（一度だけ作る）

const cache = new Map<string, THREE.Texture>();
const once = (key: string, make: () => THREE.Texture) => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key)!;
};

const canvasTex = (
  size: number,
  draw: (g: CanvasRenderingContext2D, r: () => number) => void,
  seed: number,
) => {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d")!;
  draw(g, rng(seed));
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

/** アスファルト：細かい粒と、ところどころの補修跡 */
export const asphaltTex = () =>
  once("asphalt", () => {
    const t = canvasTex(
      512,
      (g, r) => {
        g.fillStyle = "#3b3f47";
        g.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 26000; i++) {
          const l = 40 + r() * 50;
          g.fillStyle = `rgba(${l},${l + 2},${l + 6},${0.25 + r() * 0.35})`;
          g.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2);
        }
        for (let i = 0; i < 6; i++) {
          g.fillStyle = `rgba(20,22,26,${0.12 + r() * 0.1})`;
          g.beginPath();
          g.ellipse(
            r() * 512,
            r() * 512,
            20 + r() * 60,
            8 + r() * 30,
            r() * 3,
            0,
            Math.PI * 2,
          );
          g.fill();
        }
      },
      11,
    );
    t.repeat.set(8, 8);
    return t;
  });

/** 芝生：緑のまだら */
export const grassTex = () =>
  once("grass", () => {
    const t = canvasTex(
      512,
      (g, r) => {
        g.fillStyle = "#2c5a37";
        g.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 400; i++) {
          g.fillStyle = `rgba(${30 + r() * 30},${80 + r() * 50},${40 + r() * 25},0.18)`;
          g.beginPath();
          g.arc(r() * 512, r() * 512, 10 + r() * 40, 0, Math.PI * 2);
          g.fill();
        }
        for (let i = 0; i < 30000; i++) {
          g.fillStyle = `rgba(${40 + r() * 40},${100 + r() * 70},${45 + r() * 30},0.35)`;
          g.fillRect(r() * 512, r() * 512, 1, 2 + r() * 3);
        }
      },
      12,
    );
    t.repeat.set(6, 6);
    return t;
  });

/** 遠くの地面：暗い土と草 */
export const groundTex = () =>
  once("ground", () => {
    const t = canvasTex(
      512,
      (g, r) => {
        g.fillStyle = "#26382c";
        g.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 600; i++) {
          g.fillStyle = `rgba(${30 + r() * 25},${50 + r() * 30},${35 + r() * 20},0.25)`;
          g.beginPath();
          g.arc(r() * 512, r() * 512, 8 + r() * 50, 0, Math.PI * 2);
          g.fill();
        }
      },
      13,
    );
    t.repeat.set(30, 30);
    return t;
  });

/** 車の下の接地影（中心が濃く、外へぼける） */
export const contactShadowTex = () =>
  once("shadow", () => {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const g = c.getContext("2d")!;
    const grd = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    grd.addColorStop(0, "rgba(0,0,0,0.85)");
    grd.addColorStop(0.55, "rgba(0,0,0,0.45)");
    grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  });

/** ビルの窓：ランダムに明かりがつく */
export const windowTex = () =>
  once("windows", () => {
    const t = canvasTex(
      256,
      (g, r) => {
        g.fillStyle = "#000000";
        g.fillRect(0, 0, 256, 256);
        for (let y = 6; y < 256; y += 16) {
          for (let x = 6; x < 256; x += 14) {
            if (r() < 0.42) {
              const w = 200 + r() * 55;
              g.fillStyle = `rgb(${w},${w * (0.78 + r() * 0.15)},${w * 0.55})`;
              g.fillRect(x, y, 8, 9);
            }
          }
        }
      },
      14,
    );
    return t;
  });

// ---------------------------------------------------------------- 形と材質（使い回す）

const geo = {
  body: new RoundedBoxGeometry(1.9, 0.7, CAR_LEN, 3, 0.22),
  cabin: new RoundedBoxGeometry(1.62, 0.62, 2.3, 3, 0.2),
  wheel: new THREE.CylinderGeometry(0.36, 0.36, 0.28, 20),
  rim: new THREE.CylinderGeometry(0.2, 0.2, 0.3, 10),
  lamp: new THREE.BoxGeometry(0.42, 0.16, 0.06),
  shadow: new THREE.PlaneGeometry(2.8, CAR_LEN + 1.4),
};

const mat = {
  glass: new THREE.MeshPhysicalMaterial({
    color: "#0c1220",
    roughness: 0.05,
    metalness: 0.2,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
  }),
  tire: new THREE.MeshStandardMaterial({ color: "#151515", roughness: 0.85 }),
  rim: new THREE.MeshStandardMaterial({
    color: "#b8bec8",
    roughness: 0.25,
    metalness: 0.9,
  }),
  head: new THREE.MeshStandardMaterial({
    color: "#fff6e0",
    emissive: "#fff2d0",
    emissiveIntensity: 4,
  }),
  tailOff: new THREE.MeshStandardMaterial({
    color: "#5a0c0c",
    emissive: "#ff1a1a",
    emissiveIntensity: 0.6,
  }),
  tailOn: new THREE.MeshStandardMaterial({
    color: "#ff2a2a",
    emissive: "#ff1010",
    emissiveIntensity: 9,
  }),
};

/** 高品質な車：塗装の光沢、ガラス、ライト、回るタイヤ、加減速での車体の傾き */
export const HQCar: React.FC<{
  angle: number;
  radius: number;
  color: THREE.Color | string;
  braking: boolean;
  accel: number; // [m/s^2]
  distance: number; // 走った距離 [m]（タイヤの回転）
  highlight?: boolean;
  // まっすぐな道路などで使う：位置と向きを直接指定（yaw：向き、slope：坂の傾き[rad]）
  place?: { x: number; y: number; z: number; yaw: number; slope: number };
}> = ({ angle, radius, color, braking, accel, distance, highlight, place }) => {
  const x = place ? place.x : Math.cos(angle) * radius;
  const z = place ? place.z : -Math.sin(angle) * radius;
  const y = place ? place.y : 0;
  const rot = useMemo(() => new THREE.Euler(0, 0, 0, "YXZ"), []);
  rot.set(place ? place.slope : 0, place ? place.yaw : angle, 0, "YXZ");
  // ブレーキで前が沈み、加速で後ろが沈む
  const pitch = THREE.MathUtils.clamp(accel * 0.018, -0.07, 0.05);
  const wheelRot = -distance / 0.36;
  const paint = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        roughness: 0.38,
        metalness: 0.1,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
      }),
    [],
  );
  paint.color.set(color);
  return (
    <group position={[x, y, z]} rotation={rot}>
      <mesh
        geometry={geo.shadow}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.07, 0]}
      >
        <meshBasicMaterial
          map={contactShadowTex()}
          transparent
          depthWrite={false}
          opacity={0.9}
        />
      </mesh>
      <group position={[0, 0.02, 0]} rotation={[pitch, 0, 0]}>
        <mesh
          geometry={geo.body}
          material={paint}
          position={[0, 0.72, 0]}
          castShadow
        />
        <mesh
          geometry={geo.cabin}
          material={mat.glass}
          position={[0, 1.33, 0.25]}
          castShadow
        />
        {[-0.62, 0.62].map((sx) => (
          <React.Fragment key={sx}>
            <mesh
              geometry={geo.lamp}
              material={mat.head}
              position={[sx, 0.78, -CAR_LEN / 2 - 0.01]}
            />
            <mesh
              geometry={geo.lamp}
              material={braking ? mat.tailOn : mat.tailOff}
              position={[sx, 0.82, CAR_LEN / 2 + 0.01]}
            />
          </React.Fragment>
        ))}
      </group>
      {[-1, 1].map((sx) =>
        [-1.45, 1.45].map((sz) => (
          <group
            key={`${sx}${sz}`}
            position={[sx * 0.9, 0.36, sz]}
            rotation={[wheelRot, 0, 0]}
          >
            <mesh
              geometry={geo.wheel}
              material={mat.tire}
              rotation={[0, 0, Math.PI / 2]}
              castShadow
            />
            <mesh
              geometry={geo.rim}
              material={mat.rim}
              rotation={[0, 0, Math.PI / 2]}
            />
          </group>
        )),
      )}
      {highlight ? (
        <mesh position={[0, 5.8, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[1.3, 2.6, 24]} />
          <meshStandardMaterial
            color="#FFFFFF"
            emissive="#FFFFFF"
            emissiveIntensity={2.5}
          />
        </mesh>
      ) : null}
    </group>
  );
};

// ---------------------------------------------------------------- 空・光・街

/** 夕暮れの空（上が濃紺、地平線がオレンジ） */
const Sky: React.FC = () => {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          top: { value: new THREE.Color("#0b1640") },
          mid: { value: new THREE.Color("#5a4a7a") },
          bottom: { value: new THREE.Color("#ff9a5a") },
        },
        vertexShader: `varying vec3 vPos; void main(){ vPos = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; varying vec3 vPos;
          void main(){ float h = clamp(vPos.y, -0.2, 1.0);
            vec3 c = h < 0.12 ? mix(bottom, mid, smoothstep(-0.02, 0.12, h)) : mix(mid, top, smoothstep(0.12, 0.6, h));
            gl_FragColor = vec4(c, 1.0); }`,
      }),
    [],
  );
  return (
    <mesh material={material}>
      <sphereGeometry args={[900, 32, 16]} />
    </mesh>
  );
};

/** 映り込み用の環境光（部屋のライティングを使う。ダウンロード不要） */
const EnvMap: React.FC = () => {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.45;
    return () => {
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
};

/** 遠くの街並み（シード固定でビルを並べる） */
const City: React.FC = () => {
  const buildings = useMemo(() => {
    const r = rng(77);
    return Array.from({ length: 90 }, () => {
      const a = r() * Math.PI * 2;
      const d = 260 + r() * 220;
      return {
        x: Math.cos(a) * d,
        z: Math.sin(a) * d,
        w: 10 + r() * 16,
        d: 10 + r() * 16,
        h: 15 + r() * 45,
        rot: r() * Math.PI,
      };
    });
  }, []);
  const winMat = useMemo(() => {
    const t = windowTex().clone();
    t.repeat.set(2, 3);
    t.needsUpdate = true;
    return new THREE.MeshStandardMaterial({
      color: "#1a1f2e",
      roughness: 0.8,
      emissive: "#ffffff",
      emissiveMap: t,
      emissiveIntensity: 2.4,
    });
  }, []);
  return (
    <>
      {buildings.map((b, i) => (
        <mesh
          key={i}
          position={[b.x, b.h / 2, b.z]}
          rotation={[0, b.rot, 0]}
          material={winMat}
        >
          <boxGeometry args={[b.w, b.h, b.d]} />
        </mesh>
      ))}
    </>
  );
};

/** 道路のまわりの街灯 */
export const StreetLights: React.FC<{ radius: number }> = ({ radius }) => (
  <>
    {Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * Math.PI * 2 + 0.1;
      const r = radius + 6.5;
      return (
        <group
          key={i}
          position={[Math.cos(a) * r, 0, -Math.sin(a) * r]}
          rotation={[0, a, 0]}
        >
          <mesh position={[0, 3.2, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.14, 6.4, 8]} />
            <meshStandardMaterial
              color="#5c6370"
              metalness={0.6}
              roughness={0.4}
            />
          </mesh>
          <mesh position={[-1.0, 6.35, 0]}>
            <boxGeometry args={[2.0, 0.12, 0.25]} />
            <meshStandardMaterial
              color="#5c6370"
              metalness={0.6}
              roughness={0.4}
            />
          </mesh>
          <mesh position={[-1.8, 6.22, 0]}>
            <boxGeometry args={[0.6, 0.1, 0.3]} />
            <meshStandardMaterial
              color="#fff0c8"
              emissive="#ffd890"
              emissiveIntensity={6}
            />
          </mesh>
        </group>
      );
    })}
  </>
);

/** 高品質モードの舞台：空・太陽・環境光・街 */
export const HQStage: React.FC<{ ground?: boolean }> = ({ ground = true }) => (
  <>
    <Sky />
    <EnvMap />
    <fog attach="fog" args={["#3b3150", 230, 760]} />
    <hemisphereLight args={["#9fb4ff", "#2a2234", 0.4]} />
    {/* 低い夕日：長い影 */}
    <directionalLight
      position={[-120, 55, -60]}
      color="#ffc08a"
      intensity={2.8}
      castShadow
      shadow-mapSize={[4096, 4096]}
      shadow-bias={-0.0004}
      shadow-normalBias={0.02}
      shadow-radius={3}
      shadow-camera-left={-120}
      shadow-camera-right={120}
      shadow-camera-top={90}
      shadow-camera-bottom={-90}
      shadow-camera-far={400}
    />
    {ground ? (
      <>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[700, 96]} />
          <meshStandardMaterial map={groundTex()} roughness={1} />
        </mesh>
        <City />
      </>
    ) : null}
  </>
);

/**
 * ポストエフェクトは、キャンバスができた直後の1回目の描画に間に合わない（真っ黒になる）。
 * 準備ができるのを待ってからもう一度描き、それまで書き出しを待たせる。
 */
export const PostWarmUp: React.FC = () => {
  const advance = useThree((s) => s.advance);
  const [handle] = useState(() => delayRender("ポストエフェクトの準備"));
  useEffect(() => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      advance(performance.now());
      continueRender(handle);
    };
    const id = requestAnimationFrame(() => requestAnimationFrame(finish));
    const timer = setTimeout(finish, 500);
    return () => {
      cancelAnimationFrame(id);
      clearTimeout(timer);
      if (!done) continueRender(handle);
    };
  }, [advance, handle]);
  return null;
};

/** ポストエフェクト：ライトのにじみ・ミニチュア風ぼかし・周辺減光・トーンマッピング */
export const HQPost: React.FC<{ tiltShift?: number }> = ({ tiltShift = 0 }) => (
  <>
    <PostWarmUp />
    <EffectComposer
      multisampling={(getInputProps() as { msaa?: number }).msaa ?? 8}
    >
      <Bloom
        mipmapBlur
        intensity={0.9}
        luminanceThreshold={1.0}
        luminanceSmoothing={0.2}
        radius={0.7}
      />
      {tiltShift > 0 ? (
        <TiltShift2
          blur={tiltShift}
          taper={0.6}
          start={[0.5, 0.0]}
          end={[0.5, 1.0]}
          samples={12}
        />
      ) : null}
      <Vignette darkness={0.45} offset={0.3} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  </>
);
