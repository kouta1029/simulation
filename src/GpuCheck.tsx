import React, { useLayoutEffect, useState } from "react";
import { AbsoluteFill } from "remotion";
import { fontFamily } from "./fonts";

// 書き出し環境の WebGL が GPU を使っているかを確かめる画面（Colab などで使う）
// 左上の四角の色でも判定できる：緑 = GPU、赤 = CPU、青 = WebGL2 なし（ノートブックが自動で読む）
export const GpuCheck: React.FC = () => {
  const [info, setInfo] = useState("確認中");
  const [soft, setSoft] = useState<boolean | null | undefined>(null);
  useLayoutEffect(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) {
      setInfo("WebGL2 が使えません");
      setSoft(undefined);
      console.log("[GPU] WebGL2 unavailable");
      return;
    }
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = ext
      ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
      : gl.getParameter(gl.RENDERER);
    const soft = /swiftshader|llvmpipe|software/i.test(String(renderer));
    const text = `${soft ? "CPU（ソフトウェア）" : "GPU"}: ${renderer}`;
    setInfo(text);
    setSoft(soft);
    console.log(`[GPU] ${text}`);
  }, []);
  return (
    <AbsoluteFill
      style={{
        background: "#0B1026",
        color: "white",
        fontFamily,
        fontSize: 48,
        padding: 80,
        justifyContent: "center",
      }}
    >
      <div style={{ position: "absolute", left: 0, top: 0, width: 40, height: 40, background: soft === null ? "#000000" : soft === undefined ? "#0000FF" : soft ? "#FF0000" : "#00FF00" }} />
      {info}
    </AbsoluteFill>
  );
};
