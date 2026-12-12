import React, { useLayoutEffect, useState } from "react";
import { AbsoluteFill } from "remotion";
import { fontFamily } from "./fonts";

// 書き出し環境の WebGL が GPU を使っているかを確かめる画面（Colab などで使う）
// 書き出しログにも「[GPU] ...」として出す
export const GpuCheck: React.FC = () => {
  const [info, setInfo] = useState("確認中");
  useLayoutEffect(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) {
      setInfo("WebGL2 が使えません");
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
      {info}
    </AbsoluteFill>
  );
};
