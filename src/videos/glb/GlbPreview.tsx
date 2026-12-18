// 書き出したモデル（GLB）の形を確かめるシート：正面・ななめ・横・後ろ。
import React from "react";
import {
  AbsoluteFill,
  continueRender,
  delayRender,
  staticFile,
} from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export const useGlb = (path: string) => {
  const [geo, setGeo] = React.useState<THREE.BufferGeometry | null>(null);
  const [handle] = React.useState(() => delayRender(`glb ${path}`));
  React.useEffect(() => {
    new GLTFLoader().load(staticFile(path), (g) => {
      let found: THREE.BufferGeometry | null = null;
      g.scene.traverse((o) => {
        if (!found && (o as THREE.Mesh).isMesh)
          found = (o as THREE.Mesh).geometry;
      });
      const gg = (found as unknown as THREE.BufferGeometry).clone();
      gg.computeVertexNormals();
      setGeo(gg);
      continueRender(handle);
    });
  }, [handle, path]);
  return geo;
};

export const GlbPreview: React.FC<{ src: string }> = ({ src }) => {
  const geo = useGlb(src);
  const views = [0, Math.PI / 4, Math.PI / 2, Math.PI];
  return (
    <AbsoluteFill style={{ background: "#DDE3EA" }}>
      <ThreeCanvas
        width={1080}
        height={1920}
        orthographic
        camera={{ zoom: 230, position: [0, 0, 50] }}
      >
        <ambientLight intensity={0.6} />
        <directionalLight position={[2, 3, 4]} intensity={1.6} />
        {geo
          ? views.map((r, i) => (
              <mesh
                key={i}
                geometry={geo}
                position={[((i % 2) - 0.5) * 2.2, i < 2 ? 2 : -2, 0]}
                rotation={[0, r, 0]}
              >
                <meshStandardMaterial color="#C9B8A6" roughness={0.6} />
              </mesh>
            ))
          : null}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
