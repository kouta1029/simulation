// 感情マーク（BLOCKER 規格 4.3）：いつもカメラの方を向く板（Sprite）。絵は Canvas にコードで描く。
// 出るときは 0 → 1.15 → 1 倍に約0.2秒で弾む。
import React from "react";
import * as THREE from "three";
import type { EmotionKind } from "./AnimeFace";

const SZ = 256;
const OUTLINE = "#2A2018";

const draw: Record<EmotionKind, (g: CanvasRenderingContext2D) => void> = {
  // 黄色のビックリマーク
  bang: (g) => {
    g.lineJoin = "round";
    g.lineWidth = 14;
    g.strokeStyle = OUTLINE;
    g.fillStyle = "#FFD23F";
    g.beginPath();
    g.moveTo(98, 30);
    g.lineTo(158, 30);
    g.lineTo(142, 168);
    g.lineTo(114, 168);
    g.closePath();
    g.stroke();
    g.fill();
    g.beginPath();
    g.arc(128, 210, 22, 0, Math.PI * 2);
    g.stroke();
    g.fill();
  },
  // 赤色の怒りマーク（4つの曲線が十字に向かい合う）
  anger: (g) => {
    g.lineCap = "round";
    for (const [w, c] of [
      [34, OUTLINE],
      [20, "#E53935"],
    ] as const) {
      g.lineWidth = w;
      g.strokeStyle = c;
      for (let k = 0; k < 4; k++) {
        const t = Math.PI / 4 + (k * Math.PI) / 2;
        const cx = 128 + Math.cos(t) * 118;
        const cy = 128 + Math.sin(t) * 118;
        g.beginPath();
        g.arc(cx, cy, 78, t + Math.PI - 0.62, t + Math.PI + 0.62);
        g.stroke();
      }
    }
  },
  // 青色のはてなマーク
  question: (g) => {
    g.font = "bold 220px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineJoin = "round";
    g.lineWidth = 16;
    g.strokeStyle = OUTLINE;
    g.strokeText("?", 128, 140);
    g.fillStyle = "#3E8EF0";
    g.fillText("?", 128, 140);
  },
  // 黒のぐるぐる線
  scribble: (g) => {
    g.lineCap = "round";
    g.lineJoin = "round";
    g.lineWidth = 12;
    g.strokeStyle = "#222222";
    g.beginPath();
    for (let i = 0; i <= 220; i++) {
      const t = (i / 220) * Math.PI * 7;
      const r = 70 - i * 0.12;
      const x = 128 + Math.cos(t) * r + (i - 110) * 0.35;
      const y = 128 + Math.sin(t) * r * 0.75;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  },
  // 水色の大粒の汗
  sweat: (g) => {
    g.lineJoin = "round";
    g.lineWidth = 12;
    g.strokeStyle = "#2B6FA8";
    g.fillStyle = "#8FD3FF";
    g.beginPath();
    g.moveTo(128, 20);
    g.bezierCurveTo(150, 80, 200, 130, 200, 172);
    g.arc(128, 172, 72, 0, Math.PI);
    g.bezierCurveTo(56, 130, 106, 80, 128, 20);
    g.closePath();
    g.stroke();
    g.fill();
    g.fillStyle = "#FFFFFF";
    g.beginPath();
    g.ellipse(100, 168, 14, 26, -0.3, 0, Math.PI * 2);
    g.fill();
  },
  // 黄色のキラキラ星（大小2つ）
  sparkle: (g) => {
    const star = (cx: number, cy: number, r: number) => {
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 - Math.PI / 2;
        const rr = i % 2 === 0 ? r : r * 0.3;
        const x = cx + Math.cos(a) * rr;
        const y = cy + Math.sin(a) * rr;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.closePath();
      g.lineJoin = "round";
      g.lineWidth = 10;
      g.strokeStyle = OUTLINE;
      g.stroke();
      g.fillStyle = "#FFD84A";
      g.fill();
    };
    star(108, 140, 90);
    star(200, 60, 44);
  },
};

const cache = new Map<EmotionKind, THREE.Texture>();
const textureOf = (kind: EmotionKind) => {
  const hit = cache.get(kind);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = SZ;
  cv.height = SZ;
  const g = cv.getContext("2d");
  if (g) draw[kind](g);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(kind, tex);
  return tex;
};

/** 0 → 1.15 → 1 倍（約0.2秒）。age はマークが出てからのフレーム数 */
const popScale = (age: number | undefined, fps = 30) => {
  if (age === undefined) return 1;
  const t = age / fps;
  if (t <= 0) return 0;
  if (t < 0.13) {
    const k = t / 0.13;
    return 1.15 * (1 - (1 - k) * (1 - k));
  }
  if (t < 0.2) return 1.15 - 0.15 * ((t - 0.13) / 0.07);
  return 1;
};

export const EmotionIcon: React.FC<{
  kind: EmotionKind;
  p: [number, number, number];
  size: number;
  age?: number;
}> = ({ kind, p, size, age }) => {
  const k = popScale(age) * size;
  if (k <= 0) return null;
  return (
    <sprite position={p} scale={[k, k, 1]} renderOrder={10}>
      <spriteMaterial
        map={textureOf(kind)}
        transparent
        depthWrite={false}
        toneMapped={false}
      />
    </sprite>
  );
};
