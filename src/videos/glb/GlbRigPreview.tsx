// GLB から作った人形の確認シート：向き4つ＋動き（歩く・手を振る・喜ぶ・座る）と表情。
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { actionPose, REST } from "../../lib/people/actions";
import type { Action } from "../../lib/people/actions";
import { BLUE_HOODIE, GlbPerson, useRig } from "../../lib/people/GlbPerson";
import type { Expression } from "../../lib/people/Face";

const cells: { facing: number; action?: Action; face?: Expression }[] = [
  { facing: 0 },
  { facing: Math.PI / 4 },
  { facing: Math.PI / 2 },
  { facing: Math.PI },
  { facing: Math.PI / 5, action: "walk" },
  { facing: 0, action: "wave", face: "happy" },
  { facing: 0, action: "cheer", face: "laugh" },
  { facing: 0, action: "surprised", face: "surprised" },
  { facing: Math.PI / 5, action: "sit", face: "sad" },
];

export const GlbRigPreview: React.FC<{ debug?: boolean }> = () => {
  const frame = useCurrentFrame();
  const rig = useRig(BLUE_HOODIE.src);
  const zoom = 210;
  return (
    <AbsoluteFill style={{ background: "#DDE3EA" }}>
      <ThreeCanvas
        width={1080}
        height={1920}
        orthographic
        camera={{ zoom, position: [0, 0, 50] }}
      >
        <ambientLight intensity={0.7} />
        <hemisphereLight args={["#ffffff", "#B8C2CE", 0.5]} />
        <directionalLight position={[2, 3, 4]} intensity={1.5} />
        {rig &&
          cells.map((c, i) => {
            const col = i % 3;
            const row = Math.floor(i / 3);
            const x = (col - 1) * 1.65;
            const y = 2.75 - row * 2.75 - 0.9;
            return (
              <GlbPerson
                key={i}
                rig={rig}
                look={undefined as never}
                pose={c.action ? actionPose(c.action, frame) : REST}
                expression={c.face ?? "normal"}
                facing={c.facing}
                frame={frame}
                seed={i}
                position={[x, y, 0]}
              />
            );
          })}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
