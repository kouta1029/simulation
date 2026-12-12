# Web-based 3D (three.js / R3F / drei / @remotion/three + browser physics) for YouTube simulation videos

Research date: 2026-12-12. Scope: using three.js / React Three Fiber inside the user's existing Remotion 4 pipeline (repo currently pins `remotion`/`@remotion/*` 4.0.549, React 19.3.1; no `@remotion/three` installed yet — see `/home/user/simulation/package.json`).

Method note: this session's network blocked `www.remotion.dev`, `rapier.rs` and GitHub API access, so Remotion facts come from (a) reading the published npm source of `@remotion/three@4.0.549` and `@remotion/renderer@4.0.549` directly (primary source, most reliable), (b) the official Remotion agent skill shipped with the user's Claude plugins, and (c) search-engine snippets of remotion.dev / rapier.rs pages (marked "via search snippet"). Version numbers were taken from the npm registry on 2026-12-12.

### Current versions (npm registry, 2026-12-12)
| package | latest | note |
|---|---|---|
| `@remotion/three` | 4.0.549 (published 2026-12-07) | peer deps: `three >=0.137`, `@react-three/fiber >=8`, `remotion` exact same version — [npm](https://www.npmjs.com/package/@remotion/three) |
| `three` | 0.187.0 (r187, 2026-10-30) | r186 2026-09-08/24, r185 2026-07-01 — [npm](https://www.npmjs.com/package/three), [releases](https://github.com/mrdoob/three.js/releases) |
| `@react-three/fiber` | 9.8.2 | [npm](https://www.npmjs.com/package/@react-three/fiber) |
| `@react-three/drei` | 10.7.9 | [npm](https://www.npmjs.com/package/@react-three/drei) |
| `@react-three/rapier` | 2.2.0 (2026-08) | peer: react ^19, fiber ^9.0.4 — [npm](https://www.npmjs.com/package/@react-three/rapier) |
| `@dimforge/rapier3d-compat` / `@dimforge/rapier3d-deterministic-compat` | 0.21.0 | [npm](https://www.npmjs.com/package/@dimforge/rapier3d-deterministic-compat) |
| `cannon-es` | 0.20.0 — last published **2022-08-12** (unmaintained for 4+ years) | [npm](https://www.npmjs.com/package/cannon-es) |
| `jolt-physics` (Jolt WASM) | 1.1.2 (2026-11-21) | [npm](https://www.npmjs.com/package/jolt-physics) |
| `postprocessing` / `@react-three/postprocessing` | 6.39.6 / 3.2.2 | [npm](https://www.npmjs.com/package/postprocessing) |
| `three-gpu-pathtracer` | 0.0.31 (2026-12-09), peer `three >=0.187`, `three-mesh-bvh >=0.10.1` | [npm](https://www.npmjs.com/package/three-gpu-pathtracer) |

---

## 1. How @remotion/three (ThreeCanvas) works in late 2026; frame-driven animation vs real-time clock; why useFrame/rAF must be avoided

### Takeaway
`<ThreeCanvas>` is a thin wrapper around R3F's `<Canvas>` that, during rendering, forces `frameloop="never"`, calls `advance()` exactly once per Remotion frame and holds a `delayRender` until that draw is done; therefore every visual state must be a pure function of `useCurrentFrame()` (plus static data). Anything driven by `useFrame` deltas, `clock.elapsedTime`, `performance.now()` or `Math.random()` will flicker or differ between parallel render tabs.

### Cited Findings
- Source of `ThreeCanvas` (v4.0.549): when `isRendering`, it passes `frameloop: isRendering ? 'never' : (frameloop ?? 'always')` to R3F `<Canvas>`; in Studio preview it keeps the normal `'always'` loop. — [@remotion/three dist/cjs/ThreeCanvas.js](https://unpkg.com/@remotion/three@4.0.549/dist/cjs/ThreeCanvas.js)
- A `ManualFrameRenderer` child calls `advance(performance.now())` inside a `useEffect` keyed on `useCurrentFrame()`, then calls `continueRender` on a per-frame handle created with `delayRender("Waiting for R3F to render frame N")` in a `useLayoutEffect`. So R3F does render exactly one frame per Remotion frame, and `useFrame` callbacks *do* run once per frame — but with a wall-clock timestamp, so their `delta`/`clock` values are meaningless for video timing. — [ThreeCanvas.js](https://unpkg.com/@remotion/three@4.0.549/dist/cjs/ThreeCanvas.js)
- ThreeCanvas also holds a `delayRender('Waiting for <ThreeCanvas/> to be created')` until R3F's `onCreated`, and wraps children in a `<Suspense>` whose fallback holds `delayRender('Waiting for <Suspense /> of <ThreeCanvas /> to resolve')` — so `useGLTF`/`useTexture` (which suspend) automatically block frame capture until loaded; no manual delayRender needed for suspense-based loaders. — [SuspenseLoader.js](https://unpkg.com/@remotion/three@4.0.549/dist/cjs/SuspenseLoader.js)
- Remotion contexts (useCurrentFrame, useVideoConfig, Sequence) are re-provided inside the R3F reconciler (`Internals.RemotionContextProvider`), which is why Remotion hooks work inside the canvas. ThreeCanvas itself is now a `<Sequence layout="none">` and supports `from`, `durationInFrames`, `premountFor`, `postmountFor`, `freeze`, `trimBefore`, `loop`, etc. — [ThreeCanvas.js](https://unpkg.com/@remotion/three@4.0.549/dist/cjs/ThreeCanvas.js)
- Width/height props are mandatory (validated). Size is locked via `setSize` override so the canvas doesn't resize with the DOM. — [ThreeCanvas.js](https://unpkg.com/@remotion/three@4.0.549/dist/cjs/ThreeCanvas.js); official skill rule: "`<ThreeCanvas>` MUST have a `width` and `height` prop" — Remotion agent skill `remotion-markup/3d.md` (local plugin copy, mirrors [remotion.dev/docs/three](https://www.remotion.dev/docs/three))
- Official rules: "Shaders, models etc MUST NOT animate by themselves. No animations are allowed unless they are driven by `useCurrentFrame()`. Otherwise, it will cause flickering during rendering. Using `useFrame()` from `@react-three/fiber` is forbidden." `<Sequence>` inside ThreeCanvas must use `layout="none"` (a `<div>` can't live in the R3F tree). — Remotion skill `3d.md`; same rule echoed in [docs.creem.io copy of remotion-best-practices](https://docs.creem.io/.cursor/skills/remotion-best-practices/rules/3d.md)
- Remotion docs (via search snippet): ThreeCanvas "will allow you to use useCurrentFrame() and other Remotion hooks within a R3F Canvas … during rendering, ThreeCanvas overrides the frameloop prop to 'never' regardless of what you pass." — [remotion.dev/docs/three-canvas](https://www.remotion.dev/docs/three-canvas)
- Remotion flicker docs (via snippet): Remotion renders frames out of order and in parallel tabs; code must be "concurrency-safe"; `--concurrency=1` is a stopgap, and "does not fully fix the problem". — [remotion.dev/docs/flickering](https://www.remotion.dev/docs/flickering)
- WebGPU: `ThreeWebGPUCanvas` exported from `@remotion/three/webgpu`; it creates a `three/webgpu` `WebGPURenderer`, runs `compileAsync` + a warm-up `renderAsync`, then per frame `advance()` and awaits `device.queue.onSubmittedWorkDone()` before releasing delayRender. — [dist/cjs/webgpu.js](https://unpkg.com/@remotion/three@4.0.549/dist/cjs/webgpu.js); docs page [remotion.dev/docs/three-webgpu-canvas](https://www.remotion.dev/docs/three-webgpu-canvas) (via snippet: falls back to WebGL 2 when WebGPU is unavailable).
- Video textures: `useVideoTexture` is deprecated (docs, via snippet) in favour of mounting a headless `<Video>` and updating a texture via `onVideoFrame`; package still exports `useOffthreadVideoTexture({src, playbackRate, transparent, toneMapped, delayRenderRetries, delayRenderTimeoutInMilliseconds})`. — [remotion.dev/docs/videos/as-threejs-texture](https://www.remotion.dev/docs/videos/as-threejs-texture); [use-offthread-video-texture.d.ts](https://unpkg.com/@remotion/three@4.0.549/dist/cjs/use-offthread-video-texture.d.ts)
- Setup: `npx remotion add @remotion/three` (installs version-aligned package). — Remotion skill `3d.md`

### Inferences
- Effect ordering gotcha (from the source): `ManualFrameRenderer` is rendered *before* user children and calls `advance()` in a passive `useEffect`. All `useLayoutEffect`s in the commit run before any `useEffect`, but sibling `useEffect`s run in tree order — so imperative per-frame updates (e.g. writing `instancedMesh.setMatrixAt(...)`, `instanceMatrix.needsUpdate = true`, `mixer.setTime()`) should be done **during render (useMemo) or in `useLayoutEffect`**, not in `useEffect`, or they may be drawn one frame late. Declarative props (`position={...}`) are applied during commit and are safe.
- Recommended pattern: `const frame = useCurrentFrame(); const t = frame / fps;` → look up baked state at `t` → set props. Use `interpolate()`/`spring()` for camera moves. Never read `state.clock`.
- For drei helpers that animate internally (`<Float>`, `<Sparkles>`, `<Cloud>`, `<Stars>` speed, `MeshWobbleMaterial`, `<OrbitControls autoRotate>`, `useAnimations`), assume they use `useFrame`/clock and are unsafe for renders unless they expose a time/frame prop; replace with frame-driven equivalents.
- Shader uniforms: set `uTime = frame / fps` explicitly.

### Gaps
- Could not open remotion.dev to confirm whether the docs list additional caveats (e.g. `ThreeCanvas` + `<Freeze>` behaviours, `linear`/`flat` color management defaults). Inferences about drei helpers using `useFrame` are from general R3F knowledge, not verified per-component in this session.

---

## 2. Deterministic physics for video: bake vs step-on-render, fixed timestep, seeded RNG, replay; Rapier / cannon-es / Jolt determinism

### Takeaway
Because Remotion renders frames out-of-order in parallel tabs (and Studio scrubbing jumps around), **step-on-render is not viable** for anything stateful; the right pattern is: run the simulation once offline (Node script or a Remotion `calculateMetadata`/pre-step), with a fixed timestep and seeded RNG, record per-frame transforms into JSON/binary in `public/`, then replay by indexing `data[frame]`. Rapier is the best-supported choice: its `-deterministic` builds guarantee cross-platform bit-identical results; normal builds are deterministic only on the same machine/build.

### Cited Findings
- Rapier JS docs (via snippet): the WASM/JS version is cross-platform deterministic, with the warning that initial values must come from deterministic operations since `Math.sin`/`Math.cos` etc. can differ across platforms. — [rapier.rs/docs/user_guides/javascript/determinism](https://rapier.rs/docs/user_guides/javascript/determinism)
- npm README (via snippet): `-deterministic` builds are "a less optimized build but with a guarantee of a cross-platform deterministic execution of the physics simulation"; `-compat` embeds the .wasm as base64 for wider bundler support (good for Remotion's webpack bundler). Since 0.17.3 the plain `rapier3d` package is built **without** the enhanced-determinism feature; users relying on it should migrate to `-deterministic`. — [npm @dimforge/rapier3d](https://npmjs.com/package/@dimforge/rapier3d); [unpkg README 0.17.3](https://unpkg.com/@dimforge/rapier3d@0.17.3/README.md)
- `@dimforge/rapier3d-deterministic-compat` 0.21.0 exists (published 2026-09-25). — [npm](https://www.npmjs.com/package/@dimforge/rapier3d-deterministic-compat)
- `@react-three/rapier` 2.2.0: `<Physics>` defaults to a fixed 60 Hz step; `timeStep="vary"` "prevents the physics simulation from being fully deterministic"; supports manual stepping via `useRapier().step(1/60)`; `updateLoop="independent"` runs its own `requestAnimationFrame` loop. — [@react-three/rapier README (npm tarball)](https://www.npmjs.com/package/@react-three/rapier)
- Jolt WASM (`jolt-physics` 1.1.2) ships flavours `wasm`, `wasm-compat`, `*-multithread`, `debug-*`; cross-platform determinism requires building with `-DCROSS_PLATFORM_DETERMINISTIC=ON`. — [jolt-physics README](https://www.npmjs.com/package/jolt-physics); [Jolt deterministic-simulation docs](https://jrouwe.github.io/JoltPhysics/#deterministic-simulation)
- cannon-es last release 0.20.0 on 2022-08-12. — [npm cannon-es](https://www.npmjs.com/package/cannon-es)

### Inferences
- **Do not use `<Physics>` from @react-three/rapier at render time** — it steps inside `useFrame` (wall-clock driven) or its own rAF loop; parallel render tabs would each start from frame 0 or have divergent state. It is fine in Studio as a prototyping/"look-dev" tool.
- **Recommended bake pipeline** (fits existing Node scripts in the repo):
  1. `scripts/bake-xxx.ts` (run with `tsx`/Node): `import RAPIER from '@dimforge/rapier3d-deterministic-compat'; await RAPIER.init();` fixed `dt = 1/fps` (or substeps `1/(fps*k)` and record every k-th), seeded PRNG (e.g. mulberry32/`seedrandom`) for spawn positions and agent decisions — never `Math.random()`.
  2. Record per frame: position (3×f32) + quaternion (4×f32) per body → `Float32Array` of size `frames × bodies × 7`, write as `.bin` in `public/` (JSON is OK for < ~1e5 numbers; binary for thousands of bodies × thousands of frames — e.g. 2,000 bodies × 9,000 frames (5 min @30fps) × 7 floats × 4 B ≈ 504 MB, so quantize/subsample/keyframe-and-interpolate, or only store the agents that move).
  3. In the composition: `fetch(staticFile('sim.bin'))` once with `delayRender`/`continueRender` (or `calculateMetadata` for JSON), then `const i = frame * bodies * 7` → write into InstancedMesh in `useLayoutEffect`.
  4. Same file drives HUD overlays (counters, charts) → perfect sync between 3D and 2D captions.
- For agent-based "what-if" sims (economics, game theory, evolution) the "physics" is usually custom logic, not a rigid-body engine: write the sim in plain TS with a seeded RNG, output trajectories/events, and treat the 3D layer purely as a renderer. Rigid-body engines matter only for physics what-ifs (collapse, collisions, ragdolls).
- Determinism across machines matters only if you re-bake on different machines and expect the same result; if you bake once and replay the file, even non-deterministic engines are fine — **the file is the source of truth**. Commit the seed + engine version alongside the bake.
- Jolt is the strongest engine for large stacked/rigid scenes (multithreaded WASM), but its npm prebuilds' determinism flag is unconfirmed; acceptable under bake-once workflow.

### Gaps
- Could not fetch rapier.rs to quote exact determinism preconditions (insertion order, snapshot restore). Unknown whether the npm `jolt-physics` prebuilt binaries are compiled with `CROSS_PLATFORM_DETERMINISTIC`. No benchmark numbers found for Rapier vs Jolt bake speeds in this session.

---

## 3. Rendering performance & quality: GL backends, cloud GPU / Lambda, InstancedMesh, shadows, post-processing, WebGPU, path tracing

### Takeaway
Render locally on a machine with a GPU using `--gl=angle` (or `angle-egl`/`vulkan` on Linux GPU servers); Lambda/Cloud Run have no GPU and fall back to software `swangle`, which works but is slow for heavy 3D. Thousands of agents are cheap with `InstancedMesh`/`BatchedMesh`; shadows and post-processing are affordable on GPU; WebGPU renderer is usable via `ThreeWebGPUCanvas` but still evolving; path tracing is possible but each frame needs many samples, so it's only for short hero shots.

### Cited Findings
- `@remotion/renderer@4.0.549` valid `--gl` values: `swangle`, `angle`, `egl`, `swiftshader`, `vulkan` (≥ v4.0.41), `angle-egl` (≥ v4.0.51). Default in v4 is `null` ("letting Chrome decide"), **except on Lambda and Cloud Run where the default is `swangle`**; with the future v5 flag the default becomes `angle` with automatic SwiftShader fallback. — [@remotion/renderer dist/options/gl.js](https://unpkg.com/@remotion/renderer@4.0.549/dist/options/gl.js)
- Flags used: `swangle` → `--use-gl=angle --use-angle=swiftshader` (software); `angle-egl` → `--use-angle=gl-egl`; `vulkan` → `--use-angle=vulkan --use-vulkan=native --ignore-gpu-blocklist --enable-gpu …`. Chromium is also launched with `--enable-unsafe-webgpu`. — [dist/open-browser.js](https://unpkg.com/@remotion/renderer@4.0.549/dist/open-browser.js)
- History: v2.4.3–v2.6.6 default `angle` "turns out to have a small memory leak that could crash long Remotion renders"; Lambda default moved swiftshader→swangle in v3.0.8. — [gl.js changelog text](https://unpkg.com/@remotion/renderer@4.0.549/dist/options/gl.js)
- Remotion docs (via snippet): "Three.JS does not render with the default OpenGL renderer — we recommend to set it to angle" (`Config.setChromiumOpenGlRenderer('angle')` / `--gl=angle`); WebGL context failures are fixed by enabling ANGLE. — [remotion.dev/docs/three](https://www.remotion.dev/docs/three); [remotion.dev/docs/troubleshooting/webgl2-context](https://www.remotion.dev/docs/troubleshooting/webgl2-context)
- Remotion GPU docs (via snippet): Lambda has no GPU → WebGL "has to be rendered using software… it will just be slower"; `swangle` recommended without GPU; `angle-egl` recommended for Three.js on a cloud GPU instance; EC2 GPU guide requires Remotion ≥ v4.0.248 (G-instance quota, NVIDIA drivers). A comparison page says most renders don't get faster with GPU — but WebGL is listed as GPU-accelerated content. — [remotion.dev/docs/gpu](https://www.remotion.dev/docs/gpu); [cloud-gpu](https://www.remotion.dev/docs/miscellaneous/cloud-gpu); [performance](https://www.remotion.dev/docs/performance); [compare-ssr](https://www.remotion.dev/docs/compare-ssr)
- Remotion effects backend option: `auto` tries WebGPU → WebGL2 → 2D; "Lambda selects WebGL2 or 2D implementations". — [dist/options/preferred-effect-backend.js](https://unpkg.com/@remotion/renderer@4.0.549/dist/options/preferred-effect-backend.js)
- three.js r184–r187 (Apr–Oct 2026): ongoing BatchedMesh fixes (sort corruption, draw ranges, memory leak in r187), `SunLight` with cascaded shadow maps (r186; cascade count reduced to 2), PCFSoftShadowMap removed (r186 warns if used), WebGPURenderer gained WebXR, render-to-texture-arrays, `DirectRenderPipeline`, `compileComputeAsync`, instanced-mesh shader reuse fix. No WebGLRenderer deprecation announced. — [three.js releases](https://github.com/mrdoob/three.js/releases)
- three.js manual: `WebGPURenderer` uses WebGPU by default and falls back to a WebGL 2 backend; ships TSL (node-based shading). — [threejs.org/manual/en/webgpurenderer](https://threejs.org/manual/en/webgpurenderer). Compute shaders don't work in the WebGL fallback (forum). — [discourse: forceWebGL vs WebGLRenderer](https://discourse.threejs.org/t/webgpurenderer-forcewebgl-true-vs-webglrenderer/87805/2)
- `three-gpu-pathtracer` 0.0.31 (Dec 2026) is now built on three-mesh-bvh + **WebGPU compute**; README warns "The WebGPU path tracer is not yet stable… Lock the three-mesh-bvh version"; has demos for denoising/upscaling and an "Animation Rendering" tool. — [three-gpu-pathtracer README](https://www.npmjs.com/package/three-gpu-pathtracer)

### Inferences
- Practical config for this repo: in `remotion.config.ts` set `Config.setChromiumOpenGlRenderer('angle')` (Mac/Windows/Linux desktop with GPU). On Linux GPU servers try `angle-egl`, then `vulkan`. Verify GPU is used by rendering a test still of `chrome://gpu` or logging `renderer.getContext().getParameter(UNMASKED_RENDERER)` (WEBGL_debug_renderer_info).
- Concurrency: each Remotion tab holds its own WebGL context and its own copy of baked data/models — with heavy scenes, lower `--concurrency` (e.g. 2–4) to avoid GPU OOM / context loss; run `npx remotion benchmark` to pick.
- Agents at scale: 1 `InstancedMesh` per agent type (+ `setColorAt` for state colours) → 10k–100k low-poly agents is one draw call; use `BatchedMesh` when agents have different geometries. Avoid one React `<mesh>` per agent above a few hundred (React reconciliation per frame becomes the bottleneck, not the GPU).
- Shadows: one directional light shadow map (2048–4096) is fine; use `SunLight` (r186+) for large maps; for many agents consider baked contact shadows / fake blob shadows. Remember soft-shadow type changes in r186.
- Post-processing (`@react-three/postprocessing`: bloom, SMAA, vignette, DOF, N8AO/SSAO) is deterministic as long as effects that accumulate over time (TAA, motion blur based on previous frame, film grain with time seed) are disabled or seeded by frame. Out-of-order rendering breaks any temporal accumulation.
- Path tracing: needs N progressive samples per frame (each sample is one full render), so per-video-frame cost is ×N; feasible only for short (few-second) beauty shots on a real GPU, probably by rendering stills in a loop rather than via ThreeCanvas. For "realistic" long-form footage, Blender Cycles/EEVEE is a better tool.
- For 1080×1920 shorts the pixel count equals 1080p landscape; render speed is dominated by Chromium screenshot + encoding plus scene complexity. `--scale` can trade resolution for speed in drafts.

### Gaps
- No concrete published benchmark (fps-per-frame) of Remotion + three.js on GPU vs swangle was found; user should benchmark their own scene. Remotion Lambda's exact WebGL memory/timeout limits for heavy 3D weren't retrievable (site blocked).

---

## 4. Loading assets: glTF/GLB from Blender, Draco/meshopt, Mixamo animated characters, textures, useGLTF with delayRender

### Takeaway
`useGLTF`/`useTexture` from drei suspend, and `ThreeCanvas` already converts suspension into `delayRender`, so loading is automatic; put files in `public/` and reference with `staticFile()`. Animated characters work, but clips must be driven with `mixer.setTime(frame/fps)` (or `action.time = ...`) rather than `useAnimations`' internal clock.

### Cited Findings
- ThreeCanvas wraps children in `<Suspense>` with a fallback that holds `delayRender` until resolved. — [SuspenseLoader.js](https://unpkg.com/@remotion/three@4.0.549/dist/cjs/SuspenseLoader.js)
- Official example repo for animating a `.glb` in Remotion + R3F: [remotion-dev/glb-example](https://github.com/remotion-dev/glb-example)
- Official starter template: [remotion-dev/template-three](https://github.com/remotion-dev/template-three) ("lightweight boilerplate for Remotion with React Three Fiber and @remotion/three preinstalled"); listing at [remotion.dev/templates/three](https://www.remotion.dev/templates/three)
- Rule: models must not animate by themselves; only `useCurrentFrame()`-driven animation. — Remotion skill `3d.md` / [remotion.dev/docs/three](https://www.remotion.dev/docs/three)

### Inferences
- Pattern for Mixamo/Blender clips: `const {scene, animations} = useGLTF(staticFile('agent.glb'))`; `const mixer = useMemo(() => new AnimationMixer(scene), [scene])`; `useMemo(() => mixer.clipAction(animations[0]).play(), ...)`; in `useLayoutEffect(() => mixer.setTime(frame / fps), [frame])`.
- For crowds of animated characters, skinned meshes don't instance trivially; options: (a) low-poly rigid "capsule/pawn" agents in InstancedMesh (best for this channel's style), (b) vertex-animation textures (bake animation into a texture, sample in shader with frame uniform), (c) a few dozen individual SkinnedMeshes clone via `SkeletonUtils.clone`.
- Compression: Draco or meshopt (`gltf-transform optimize`/`gltfpack`) reduce file size; drei's `useGLTF(url, true)` uses a Draco decoder fetched from a CDN by default — for offline/deterministic renders, self-host the decoder files in `public/` to avoid network dependency during render. KTX2 textures likewise need a transcoder path.
- Blender → glTF export: apply transforms, use Principled BSDF (maps to MeshStandardMaterial), bake procedural materials to textures (Blender procedural nodes don't export).
- Mixamo FBX → convert to GLB in Blender (or `fbx2gltf`) before use.

### Gaps
- Could not verify drei 10.x's current default Draco decoder URL or whether `useGLTF.preload` interacts with Remotion premounting; recommend testing.

---

## 5. What visuals this stack is best and worst at

### Takeaway
Best: stylized/low-poly, data-driven scenes with many simple agents, maps/terrain, abstract diagrams, camera moves, and tight integration with 2D HUD, charts, Japanese captions and VOICEVOX timing — all in one React timeline. Worst: photoreal fluids, smoke/fire, destruction, cloth, high-quality GI/caustics, film-grade characters — those belong in Blender (or a game engine) and can be composited back as video.

### Cited Findings
- Remotion composes 3D with normal React/HTML/SVG layers and Sequences; `<Sequence layout="none">` inside ThreeCanvas; ThreeCanvas itself is a Sequence. — [ThreeCanvas.js](https://unpkg.com/@remotion/three@4.0.549/dist/cjs/ThreeCanvas.js); Remotion skill `3d.md`
- Video can be used as a texture inside 3D (e.g., Blender-rendered fluid on a screen/plane) via headless `<Video>` + `onVideoFrame`, or `useOffthreadVideoTexture`. — [remotion.dev/docs/videos/as-threejs-texture](https://www.remotion.dev/docs/videos/as-threejs-texture); [use-offthread-video-texture.d.ts](https://unpkg.com/@remotion/three@4.0.549/dist/cjs/use-offthread-video-texture.d.ts)
- Path tracing in-browser is still marked unstable. — [three-gpu-pathtracer README](https://www.npmjs.com/package/three-gpu-pathtracer)

### Inferences
- Genre fit for this creator:
  - Social/economic multi-agent what-ifs (queues, markets, traffic, evacuation): **excellent** — InstancedMesh pawns on a stylized diorama + 2D overlays; same sim code can drive both a 2D and 3D version.
  - Evolution / game theory à la Primer: **excellent** — Primer's look (blob creatures, soft lighting, pastel) is achievable with MeshStandardMaterial + soft shadows + AO; Primer itself uses Blender + Python ([Helpsypoo/primerpython](https://github.com/Helpsypoo/primerpython), README notes structure borrowed from manim).
  - AI agents learning (RL): good — bake episodes from a Python/JS trainer to JSON, replay best/worst runs side-by-side with charts.
  - Disaster/geography: good for terrain from heightmaps, flood levels as animated water planes, map overlays; weak for realistic tsunami/fire visuals (use Blender/Houdini footage or stylized abstraction).
  - Physics what-ifs: good for rigid bodies (Rapier bake: falling objects, dominoes, crowds as rigid capsules); weak for fluids/soft bodies (no production-grade browser SPH/FLIP for video; would need custom compute).
- Japanese text: keep captions/HUD in HTML layer (crisp fonts via `@remotion/google-fonts`), not in 3D text; use drei `<Html>` sparingly (DOM-in-canvas positioning is fine since it's frame-driven, but test).

### Gaps
- No found catalogue of browser fluid/destruction libraries mature enough for video in 2026.

---

## 6. Example creators/projects/templates using three.js/R3F + Remotion

### Takeaway
The official assets are `template-three`, `glb-example`, and the `@remotion/three` docs; community examples exist but are small. No well-known simulation-genre YouTube channel was found that publicly documents a Remotion + three.js pipeline.

### Cited Findings
- [remotion-dev/template-three](https://github.com/remotion-dev/template-three) — official MIT starter (R3F + @remotion/three).
- [remotion-dev/glb-example](https://github.com/remotion-dev/glb-example) — animating a GLB.
- [eclipss/remotion-3d](https://github.com/eclipss/remotion-3d) — community project: rotating 3D monitor with scrolling code, R3F + SSR.
- Third-party guide (unverified quality): [instagit.com — How to integrate Three.js with Remotion](https://instagit.com/remotion-dev/remotion/remotion-threejs-integration/)
- Comparable code-driven video tooling outside Remotion: Primer's Blender+Python library [Helpsypoo/primerpython](https://github.com/Helpsypoo/primerpython).

### Inferences
- Start from `npx remotion add @remotion/three` in the existing repo rather than a new template, to keep VOICEVOX/caption infrastructure.

### Gaps
- Searches surfaced no case studies with render-time numbers for long-form (8–15 min) three.js videos in Remotion; GitHub Unwrapped-type showcases could not be verified in this session.

---

## 7. Pros/cons vs Blender or game engines for a solo creator already on Remotion

### Takeaway
For this channel's core genres (agent sims, game theory, data what-ifs), staying in Remotion + R3F is the highest-leverage choice: one codebase, one timeline, simulation data directly drives both 3D and narration-synced overlays, and AI-assisted coding works well on TS. Use Blender (scripted via bpy, or by hand) only for hero shots needing realism (fluids, destruction, GI), and import the result as video.

### Cited Findings
- Remotion pipeline constraints: frame-pure rendering, parallel out-of-order tabs, ThreeCanvas forces manual `advance`. — [ThreeCanvas.js](https://unpkg.com/@remotion/three@4.0.549/dist/cjs/ThreeCanvas.js); [remotion.dev/docs/flickering](https://www.remotion.dev/docs/flickering)
- No GPU on Lambda → software WebGL. — [remotion.dev/docs/gpu](https://www.remotion.dev/docs/gpu)
- Blender scripting has a separate bundled Python, a friction point for importing packages. — [Helpsypoo/primerpython README](https://github.com/Helpsypoo/primerpython)

### Inferences
| | Remotion + R3F | Blender (bpy) | Game engine (Unity/Unreal/Godot) |
|---|---|---|---|
| Sync with VOICEVOX/captions/charts | native (same React timeline) | manual (export timings, composite) | manual / recorder plugins |
| Simulation logic | TS, same code as 2D videos; bake to JSON | Python; bake to keyframes (slow for 10k objects) | C#/C++; real-time; deterministic capture needs fixed-dt recorder |
| Rendering quality | rasterized PBR, good stylized; realism limited | Cycles/EEVEE best-in-class realism | very good real-time realism (Lumen etc.) |
| Many agents | instancing trivial | geometry nodes / instancing OK; keyframe import heavy | excellent |
| Fluids/destruction | weak | strong (Mantaflow, cell fracture) | moderate (Chaos etc.) |
| Learning curve for this user | lowest (already on Remotion) | medium-high | high |
| Render infra | local GPU via headless Chrome; Lambda only software | local GPU | local GPU (frame capture) |
| Iteration | hot reload in Studio, scrub timeline | slower | real-time preview |
- Decision rule: *data/agents/abstract → Remotion+R3F*; *realistic matter (water, fire, debris), cinematic lighting → Blender, composite via `<OffthreadVideo>`/video texture*; *game engines only if building interactive demos or massive real-time sims* (unlikely worth it for a solo creator).
- Hybrid trick: author environments (terrain, buildings) in Blender → export GLB → animate agents in R3F.

### Gaps
- No quantitative render-time comparison between Remotion+three.js and Blender EEVEE for equivalent stylized scenes was found.
