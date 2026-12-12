# Game engines (Unity / Unreal Engine 5 / Godot) for YouTube 3D simulation videos

Research date: 2026-12-12. Network note: docs.unity3d.com, unity.com, docs.godotengine.org, www.unrealengine.com and dev.epicgames.com could **not** be fetched directly from this session (DNS blocked). Findings about them come from search-result snippets of those official pages. GitHub was reachable. Claims based only on background knowledge are in the Inferences or Gaps sections, never listed as cited.

## Unity: physics, ML-Agents, Recorder, licensing, creators using it

### Takeaway
Unity 6 is still the default for "AI learns to X" RL videos, because ML-Agents (package 4.x, Unity 6+) remains maintained, and for PhysX-style physics what-ifs. Unity Personal is free up to US$200k in revenue and funding, and the Runtime Fee was cancelled. Unity Recorder with Accumulation gives frame-accurate offline capture with real sub-frame motion blur (HDRP).

### Cited Findings
- **Physics:** Unity's built-in 3D physics is an integration of NVIDIA PhysX. The DOTS physics packages (Unity Physics, Havok Physics) are the ECS-based alternatives for large-scale simulation — [Unity Manual (ja) Physics overview](https://docs.unity3d.com/ja//Manual/PhysicsOverview.html)
- **ML-Agents, current package:** The package is 4.x and requires Unity 6 (6000.0)+. 4.0.3 is dated 2026-04-17 and adds Sentis 2.6.1 and Fast Enter Play Mode support — [ML-Agents 4.0 changelog](https://docs.unity3d.com/Packages/com.unity.ml-agents@4.0/changelog/CHANGELOG.html), [Unity 6.4 manual ML-Agents page](https://docs.unity3d.com/Manual/com.unity.ml-agents.html)
- **ML-Agents 4.1.0:** A secondary Japanese blog reports 4.1.0, released 2026-07-29, as the current version as of Sept 2026. The blog also says the PyPI `mlagents` trainer stopped at 1.1.0 (Oct 2024) and that Release 23 onward was not published to PyPI, so you install the trainer from the GitHub source — [issoh.co.jp](https://www.issoh.co.jp/md/tech/4905). This is secondary and not verified against PyPI.
- **ML-Agents releases:** The last numbered GitHub release is Release 23 (Aug 2025). The develop branch still had commits in 2026, for example "fast enter play mode" on 2026-02-25 — [GitHub releases](https://github.com/Unity-Technologies/ml-agents/releases?page=1), [release_23](https://newreleases.io/project/github/Unity-Technologies/ml-agents/release/release_23_tag)
- **ML-Agents license and community:** Apache-2.0. Forum threads in March 2026 cover running 4.0.2 on Unity 6.3 LTS — [Unity Discussions ml-agents tag](https://discussions.unity.com/tag/ml-agents/159289)
- **How ML-Agents works:** It turns any Unity scene into a learning environment. Training runs through a Python API (PyTorch-based trainers, PPO/SAC) — [ML-Agents Overview](https://docs.unity3d.com/Packages/com.unity.ml-agents@4.0/manual/ML-Agents-Overview.html)
- **AI Warehouse ("Albert"):** Albert lives in a Unity-built 3D environment. Unity provides the physics and ML-Agents provides the brain. Around 200 copies of Albert and his room train in parallel behind the camera to speed up training — [Hackaday 2023-07-21](https://hackaday.com/2023/07/21/ai-learns-to-walk-in-3d-training-grounds), [thereflex.nl](https://thereflex.nl/posts/ai-warehouse-ai-learns-to-walk-deep-reinforcement-learning). The creator does not share code — [r/AIWarehouse thread](https://red.127.pp.ua/r/AIWarehouse/comments/1kcgfxj/what_is_used_to_make_the_simulations_and_training). This info dates from 2023.
- **Recorder Accumulation (sub-frame capture):** Path tracing without accumulation records only one sample per frame, which is noisy. **Shutter Interval** controls accumulated motion blur (0 = off) and **Samples** sets the number of sub-frames — [Recorder 5.1 Accumulation](https://docs.unity3d.com/Packages/com.unity.recorder@5.1/manual/RecordingAccumulation.html), [motion blur](https://docs.unity3d.com/Packages/com.unity.recorder@5.1/manual/RecordingAccumulationMotionBlur.html), [path tracing](https://docs.unity3d.com/Packages/com.unity.recorder@5.1/manual/RecordingAccumulationPathTracing.html), [sub-frame capture](https://docs.unity3d.com/Packages/com.unity.recorder@5.1/manual/RecorderAccumulationUnderstandSubFrameCapture.html)
- **Recorder Accumulation caveats:** A recorder using Accumulation cannot run alongside other recorders. HDRP's post-process motion blur stacks on top of accumulated blur, so disable it before recording — [Recorder Known Issues](https://docs.unity3d.com/Packages/com.unity.recorder@5.1/manual/KnownIssues.html). The HDRP multi-frame recording API changes `Time.timeScale` internally — [HDRP 17.3 multiframe API](https://docs.unity3d.com/Packages/com.unity.render-pipelines.high-definition@17.3/manual/rendering-multiframe-recording-api.html)
- **Licensing:** The Runtime Fee was cancelled for all versions — [Unity blog](https://unity.com/blog/unity-is-canceling-the-runtime-fee). Unity Personal is free for $0–$200,000 in annual revenue and funding, effective with the Unity 6 release on 2024-10-17. Pro is required above $200k: $2,200/seat/yr in 2025, and +5% from 2026-01-12 to about $2,310/seat/yr — [Unity pricing updates](https://unity.com/products/pricing-updates), [Unity plan pricing blog](https://unity.com/blog/news/plan-pricing-and-packaging-updates)
- **Primer-style evolution sims in Unity:** Open-source example projects exist, e.g. blobs with a speed trait, food count and time-scale controls — [AxelSorensen/Primer-Simulation](https://github.com/AxelSorensen/Primer-Simulation)

### Inferences
- An individual YouTuber under $200k/yr in revenue can use Unity 6 Personal at no cost. Rendered video is not a "runtime" distribution, so the cancelled Runtime Fee would not have applied anyway.
- **RL video recipe (AI Warehouse style):**
  1. Train headless with many duplicated environments, using `mlagents-learn` installed from the GitHub source.
  2. Save checkpoints at intervals.
  3. Replay each checkpoint's .onnx model in a "presentation" scene with nice lighting and camera.
  4. Record with Unity Recorder.

  This gives the "attempt 1 → attempt 10,000" narrative without recording training in real time.
- With Recorder, a slow simulation still produces a smooth 60fps video. Recorder sets a constant capture rate (playback "Constant"), so game time advances exactly 1/60 s per output frame regardless of wall-clock speed. Keep physics deterministic with a fixed `Time.fixedDeltaTime`, ideally an integer divisor of the frame interval (e.g. 1/120 or 1/240 for 60fps). This is from background knowledge of Recorder's "Playback: Constant / Target FPS / Cap" options; I could not fetch the page.
- For thousands of physics bodies, PhysX on GameObjects gets heavy. DOTS (Entities + Unity Physics/Havok) is the scalable route but has a steeper learning curve.

### Gaps
- **物理エンジンくん:** I could not verify which engine they use. Searches found no interview or note article mentioning Unity, so treat "物理エンジンくん uses Unity" as unverified.
- **こーじ:** I found no source on this creator's engine.
- **Early Primer used Unity:** Not confirmed from a primary source in this session (see the Godot section). The Primer-Learning org has a C# repo "RockPaperScissors" last updated May 2024, but its engine was not checked.
- **Recorder frame-rate options:** The exact wording of the "Playback / Target / Cap Frame Rate" options, Recorder 5.x image formats (PNG/EXR with alpha, AOV recorder) and Cinemachine 3.x / Timeline specifics were not fetched because docs.unity3d.com was blocked.
- **ML-Agents 4.1.0:** Not confirmed on an official page.

## Unreal Engine 5.x: MRQ / Movie Render Graph, Chaos, Niagara, Mass, PLATEAU, Cesium, licensing

### Takeaway
UE5 is the choice for photoreal city disasters on real Japanese terrain: the PLATEAU SDK for Unreal plus Cesium for Unreal with the Japan 3D Buildings, Japan terrain and Google Photorealistic 3D Tiles datasets. Rendered linear video is royalty-free under Epic's EULA. The PLATEAU SDK for Unreal lags behind engine versions (it targets UE 5.5.4), so pin your UE version to the SDK.

### Cited Findings
- **UE 5.7 is released:**
  - MegaLights moved from Experimental to Beta.
  - PCG and Substrate are production-ready.

  Sources: [UE 5.7 announcement](https://www.unrealengine.com/news/unreal-engine-5-7-is-now-available), [UE 5.7 release notes](https://dev.epicgames.com/documentation/unreal-engine/unreal-engine-5-7-release-notes)
- **Epic "What's new" page:**
  - Movie Render Graph is described as production-ready.
  - A new "Accumulation Depth of Field" gives path-tracer-like DoF at lower cost.
  - UE 5.8 is "the last planned major Unreal Engine 5 release on our roadmap as we ramp up work on UE6."

  Source: [Unreal "What's new"](https://www.unrealengine.com/en-US/whats-new). It is unclear whether these items belong to 5.7 or 5.8 because the page was not fetched in full.
- **Crowds:** Epic describes a crowd workflow that uses **Mass** for crowd orchestration, rendered with Nanite where available — [Unreal "What's new"](https://www.unrealengine.com/en-US/whats-new). The version was not confirmed.
- **Licensing, Epic Content License:** "You may freely Distribute Licensed Content incorporated into rendered linear media products" (e.g. rendered video files) — [Epic Content License Agreement](https://www.unrealengine.com/eula/content)
- **Licensing, Engine EULA:** No royalty is owed on "Non-Engine Products", i.e. products that contain no Engine Code, need none to run, and include no Starter Content in source form. This covers rendered videos — [Unreal Engine EULA](https://unrealengine.com/eula/unreal). The changelog clarifies the linear-media royalty exclusion — [EULA change log](https://www.unrealengine.com/en-US/eula-change-log/unreal)
- **Licensing, seats:** Royalty-free products may still be subject to seat-subscription requirements. Per Epic's industry page, these apply to commercial users with more than US$1M in revenue over the past 12 months who are not making a runtime game or app — [EULA](https://www.unrealengine.com/en/eula), [Epic film/TV page](https://www.unrealengine.com/industry/film-television)
- **PLATEAU SDK for Unreal (GitHub, MIT):**
  - Latest release is **v3.2.2**, supporting **UE 5.5.4**. It fixed import of underground utilities and malls and FBX axis orientation.
  - v3.2.0 moved support from UE 5.3.2 to 5.5.4.
  - v3.0.0-alpha added terrain height matching, Landscape conversion, attribute-based material changes and material merging.
  - v3.1.0-beta added road-network estimation.
  - GitHub shows dates without years: v3.2.0 on 27 Mar, v3.2.2 on 3 Jun. These are probably 2025.

  Sources: [PLATEAU-SDK-for-Unreal releases](https://github.com/Project-PLATEAU/PLATEAU-SDK-for-Unreal/releases), [manual](https://project-plateau.github.io/PLATEAU-SDK-for-Unreal/manual/Installation.html)
- **PLATEAU SDK for Unity:**
  - Latest release is **v4.3.0**, tested on Unity **6000.3.10f1** with PLATEAU Toolkits 2.3.
  - v4.2.0 requires Unity 6000.3+ and adds road-network generation and dynamic tiles.

  So the Unity SDK is now ahead of the Unreal SDK in engine currency — [PLATEAU-SDK-for-Unity releases](https://github.com/Project-PLATEAU/PLATEAU-SDK-for-Unity/releases). The SDKs were first released in 2023 under the MIT license — [Automaton](https://automaton-media.com/en/news/20230301-18045/). A Qiita post from 2026-04-28 shows both SDKs installed — [Qiita](https://qiita.com/Yuqicohrhr/items/89293af926077514c42d)
- **Cesium datasets for Japan:**
  - Cesium ion offers **Japan 3D Buildings**: about 23M buildings derived from MLIT PLATEAU and aligned to Cesium World Terrain — [Cesium blog 2024-06-03](https://cesium.com/blog/2024/06/03/japan-3d-buildings), [dataset page](https://cesium.com/platform/cesium-ion/content/japan-3d-buildings/)
  - Cesium ion also offers **Japan Regional Terrain**, based on GSI Fundamental Geospatial Data — same source.
- **Cesium for Unreal + Google tiles:** Google Photorealistic 3D Tiles can be added via "Quick Add Cesium ion Assets" — [Cesium tutorial](https://cesium.com/learn/unreal/unreal-photorealistic-3d-tiles/). Cesium advises against combining them with Cesium World Terrain because they use different reference systems — same tutorial. However, Nippon Koei (UE Fest 2024 Tokyo) combined Google tiles with Bing imagery, Cesium World Terrain and Bathymetry — [Cesium blog 2025-06-23](https://cesium.com/blog/2025/06/23/nippon-koei-transforms-infrastructure-with-cesium-for-unreal/)
- **Google tiles limitations:** They are "not survey grade" and are for visualization only. Deriving measurements such as height or distance programmatically is prohibited — [Google Maps Platform FAQ (ja)](https://cloud.google.com/blog/ja/products/maps-platform/commonly-asked-questions-about-our-recently-launched-photorealistic-3d-tiles)

### Inferences
- **Recommended UE disaster-video pipeline:**
  1. **Base layer:** PLATEAU via the SDK (LOD2/3 buildings with attributes such as height, use and year built, plus roads). Alternatively, use Cesium Japan 3D Buildings for streaming wide areas.
  2. **Destruction:** Chaos Destruction on selected hero buildings, using Geometry Collections fractured from PLATEAU meshes.
  3. **Water and smoke:** Niagara Fluids for flood, smoke and fire.
  4. **Crowds:** Mass for evacuating crowds.
  5. **Output:** Render with Movie Render Queue / Movie Render Graph to EXR or PNG sequences. Use temporal sub-samples for motion blur and anti-aliasing, and path tracing for hero shots.

  Chaos, Niagara Fluids and MRQ details come from background knowledge; the official pages could not be fetched.
- **Determinism:** MRQ renders offline at a fixed output frame rate, so wall-clock speed doesn't matter. Chaos destruction is generally not bit-deterministic across runs. For a repeatable hero shot, bake the simulation (Chaos Cache Manager) and then render.
- **Google tiles on YouTube:** Using Google Photorealistic 3D Tiles in YouTube videos requires following Google Maps Platform attribution and terms. On-screen attribution of Google, and of PLATEAU/MLIT where required, should appear in the video.
- **Hardware:** Plan for a high-VRAM RTX GPU (16GB+ is comfortable for Nanite/Lumen city scenes and path tracing). This was not sourced; see Gaps.
- **Watch for UE6:** Since UE 5.8 is the last planned UE5 major, a creator starting in 2026–27 should expect a UE6 migration.

### Gaps
- Official hardware requirements for UE 5.7 (not fetched).
- Exact Movie Render Graph and MRQ feature names per version (fetch blocked).
- Niagara Fluids production status, Chaos Destruction and Mass Entity limits (agent counts).
- Whether PLATEAU SDK for Unreal has a release supporting UE 5.6/5.7 after v3.2.2 (none seen on the releases page).
- Exact Google 3D Tiles attribution rules for video use.

## Godot 4.x: Primer, Movie Maker mode, stylized/programmatic content

### Takeaway
Godot's Movie Maker mode is the simplest deterministic offline capture of the three engines. It renders at a forced fixed FPS regardless of simulation cost and outputs a PNG sequence with alpha plus WAV. Primer's current tooling is a Godot C# addon, which confirms that Primer uses Godot now.

### Cited Findings
- **Primer uses Godot:** The Primer-Learning org's main repo is **PrimerTools**, a C# repo updated 2026-10-02 — [Primer-Learning repositories](https://github.com/orgs/Primer-Learning/repositories). Its `PrimerConfig.cs` has `using Godot;` and the namespace `GladiatorManager.addons.PrimerTools` — it is a **Godot addon** — [PrimerConfig.cs](https://raw.githubusercontent.com/Primer-Learning/PrimerTools/main/PrimerConfig.cs)
- **PrimerTools contents:** Folders include Animation, Camera, Graph, Simulation, Table and LaTeX. The README says the author has "given up on the idea of designing this to be usable by others", and blob models are kept in a private repo — [PrimerTools](https://github.com/Primer-Learning/PrimerTools)
- **Third-party exploration:** A third-party repo explores "the Godot engine and the tools developed by Justin to create simulations for his YouTube channel, Primer" — [danielvartan/primer via ecosyste.ms](https://awesome.ecosyste.ms/projects/github.com%2Fdanielvartan%2Fprimer)
- **Movie Maker basics:** `godot --path <project> --write-movie output.avi`. FPS can be overridden with `--fixed-fps 60`. Movie Maker can be enabled from the CLI. Relative output paths resolve against the project folder — [Godot docs: Creating movies (stable)](https://docs.godotengine.org/en/stable/tutorials/animation/creating_movies.html), [4.4](https://docs.godotengine.org/en/4.4/tutorials/animation/creating_movies.html)
- **Movie Maker output formats:**
  - A `.png` movie-file path gives a **PNG image sequence + WAV audio**. It is lossless and meant to be encoded afterwards with an external tool.
  - AVI is MJPEG, which has **no alpha**.
  - Quit via the window close button, not Ctrl+C, or the AVI is malformed.

  Sources: [Creating movies (4.5)](https://docs.godotengine.org/en/4.5/tutorials/animation/creating_movies.html), [4.7 docs](https://docs.godotengine.org/en/4.7/tutorials/animation/creating_movies.html). The existence of 4.7 docs suggests 4.6/4.7 are the current versions in late 2026.
- **Transparency:** The root viewport needs `transparent_bg = true`. In 4.5+ docs this is the "Rendering > Transparent Background" advanced project setting — [Creating movies 4.5](https://docs.godotengine.org/en/4.5/tutorials/animation/creating_movies.html)
- **Frame-rate advice:** The docs note that most video platforms don't support more than 60 FPS — [Creating movies 4.4](https://docs.godotengine.org/en/4.4/tutorials/animation/creating_movies.html)

### Inferences
- Movie Maker forces the engine to treat each frame as exactly 1/fps of game time and waits for rendering, so heavy simulations still produce smooth 60fps output. It is "offline rendering" without plugins.
- Godot uses the MIT license with no royalties or seats. It is lightweight, code-first (GDScript or C#/.NET) and fast to iterate on, which fits Primer-style stylized explainers: blobs, graphs, tables and LaTeX in 3D, all animated from code.
- Godot's built-in physics was historically weaker than PhysX. Jolt physics became integrated in Godot 4.4+ (background knowledge, not fetched). Godot also lacks an ML-Agents equivalent; community options like Godot RL Agents exist but were not verified here.
- Primer apparently moved from Unity to Godot. The timing and reasons were not found in a primary source.

### Gaps
- Primary-source statement from Primer (Justin Helps) on why and when he switched. Searches returned nothing.
- Godot 4.6/4.7 release status, Jolt default status and Godot RL Agents maturity (docs.godotengine.org was blocked).

## Determinism and capture workflow (cross-engine)

### Takeaway
Never screen-record (OBS) final shots of a heavy simulation. Instead, run fixed-timestep simulation plus engine-side offline capture at a constant output fps:
- **Unity:** Recorder, with Accumulation for motion blur and path tracing.
- **Unreal:** MRQ / Movie Render Graph.
- **Godot:** Movie Maker.

Export PNG (8-bit with alpha) or EXR sequences, then composite in Remotion or DaVinci Resolve.

### Cited Findings
- **Godot:** Movie Maker renders a fixed-FPS PNG sequence with alpha and separate WAV — [Godot docs](https://docs.godotengine.org/en/stable/tutorials/animation/creating_movies.html)
- **Unity:** Recorder Accumulation captures sub-frames inside a shutter interval for real motion blur and converged path tracing. The HDRP multi-frame API manipulates `Time.timeScale` so that game time is decoupled from wall-clock time — [Recorder sub-frame capture](https://docs.unity3d.com/Packages/com.unity.recorder@5.1/manual/RecorderAccumulationUnderstandSubFrameCapture.html), [HDRP multiframe API](https://docs.unity3d.com/Packages/com.unity.render-pipelines.high-definition@17.3/manual/rendering-multiframe-recording-api.html)
- **Unreal:** Epic lists an Accumulation DoF feature for Movie Render Graph — [Unreal What's new](https://www.unrealengine.com/en-US/whats-new)

### Inferences
- **Recipe:**
  1. Fix the physics step (e.g. 120–240 Hz).
  2. Seed all RNG for reproducibility.
  3. Optionally log simulation state (positions per tick) to disk. You can then replay it and re-render with different cameras, or export the data as JSON/CSV for Remotion overlays such as charts, counters and population graphs.
  4. Render the engine's image sequence at the target fps: 60 for shorts/long-form, or 30 for long-form to halve render time.
  5. Render separate passes with alpha (subject, UI, background) for compositing.
- **Shorts at 1080x1920:** Set the engine output resolution to portrait directly, rather than cropping 16:9. Otherwise compose a separate camera rig for each aspect ratio.
- **Remotion:** Image sequences can be loaded frame-by-frame, or pre-encoded to ProRes 4444 or WebM VP9 with alpha and used as `<OffthreadVideo>` layers. VOICEVOX timing can drive Remotion while the engine footage is cut to fit. Alternatively, export narration timestamps into the engine's Timeline/Sequencer for frame-exact sync.
- **When OBS is acceptable:** Live screen capture is fine for interactive or "let's-play" style footage, existing games, and quick drafts, but frame drops make it unsuitable for heavy simulations.

### Gaps
- Exact alpha-output settings for Unity Recorder 5.x and UE MRQ (e.g. "Accumulate Alpha"/PNG alpha in MRQ) were not verified because of blocked docs.

## Scenario fit: which engine for which video

### Takeaway
- **(a) Thousands of agents:** Unity DOTS or UE Mass for 3D. For stylized agent sims, Godot or even pure code (Remotion/three.js) is often enough.
- **(b) Destruction and vehicles:** UE Chaos for spectacle, Unity PhysX for "physics toy" what-ifs, or BeamNG for soft-body cars.
- **(c) Photoreal city disasters:** UE5 with PLATEAU/Cesium.
- **(d) RL training videos:** Unity ML-Agents.
- **(e) Stylized explainer sims:** Godot (Primer's path).

### Cited Findings
- (d) AI Warehouse uses Unity + ML-Agents with about 200 parallel environments — [Hackaday](https://hackaday.com/2023/07/21/ai-learns-to-walk-in-3d-training-grounds)
- (e) Primer's current toolkit is a Godot C# addon with Graph, Table and LaTeX modules — [PrimerTools](https://github.com/Primer-Learning/PrimerTools)
- (c) PLATEAU is available in both engines. The Unity SDK is newer (Unity 6.3), while the Unreal SDK targets UE 5.5.4. Cesium ion streams PLATEAU-derived buildings for all of Japan — [Unity SDK releases](https://github.com/Project-PLATEAU/PLATEAU-SDK-for-Unity/releases), [Unreal SDK releases](https://github.com/Project-PLATEAU/PLATEAU-SDK-for-Unreal/releases), [Cesium Japan 3D Buildings](https://cesium.com/platform/cesium-ion/content/japan-3d-buildings/)
- (a) Epic describes Mass-based crowd orchestration with Nanite rendering — [Unreal What's new](https://www.unrealengine.com/en-US/whats-new). Unity offers DOTS physics (Unity Physics / Havok) — [Unity Manual](https://docs.unity3d.com/ja//Manual/PhysicsOverview.html)

### Inferences
- **Social/economic "what-if" sims with many AI residents:** The interesting part is the agent logic. LLM- or rule-driven agents are best simulated in Python or TypeScript, which is headless, fast and testable. The results can then be visualized in Remotion (2.5D/three.js) or replayed in Godot/Unity for 3D. Hundreds of LLM agents don't need a game engine's physics.
- **A practical split for this creator:**
  - **Unity:** RL and physics what-ifs. It also has the newer PLATEAU SDK if photoreal quality isn't critical.
  - **UE5:** Photoreal PLATEAU disasters.
  - **Godot:** Primer-style stylized explainers.
  - **Remotion:** Composition, narration and graphs throughout.

  Learning all three is costly; starting with Unity covers (b), (d) and the basics of (c).
- **Japanese-language community:** Unity has the largest Japanese community and the most Japanese tutorials (Qiita/Zenn/Unity Learn JP), which reduces friction.

### Gaps
- No benchmark numbers for agent counts in Mass vs DOTS vs Godot were found.

## Existing games as simulators (BeamNG.drive, Cities: Skylines II, WorldBox, Universe Sandbox)

### Takeaway
Existing games give spectacular results with almost no development effort. The trade-offs are licensing ambiguity, limited control or determinism, and YouTube's "reused content" and gameplay monetization risk. Use them when the game already simulates what you need (soft-body crashes, city traffic, god-sim) and add real narrative or analysis.

### Cited Findings
- **BeamNG.drive:** A creator's channel cites BeamNG's wiki FAQ as allowing owners to create, upload and monetize gameplay videos — [BeamNG FUN channel stats page](https://vidiq.com/youtube-stats/channel/UCcsRn02AIvbN0TMb2s7wDmg). I could not verify the FAQ directly. BeamNG has run official cinematic clip contests — [BeamNG forum](https://www.beamng.com/threads/beamng-inaugural-cinematic-clip-contest.71920)
- **YouTube policy:** Videos that simply show gameplay for extended periods may not be monetizable. "Reused/repetitive content with low educational value… or minimal variation" is not monetizable, and this is assessed at the channel level — [YouTube video game content](https://support.google.com/youtube/answer/138161), [YPP policies](https://support.google.com/youtube/answer/1311392)

### Inferences
- **Capture methods:**
  - OBS / NVIDIA ShadowPlay for real-time capture.
  - BeamNG has a replay system and free camera, so you can re-render a replay at higher quality and lower speed.
  - Cities: Skylines II and WorldBox are typically captured in real time with OBS. Universe Sandbox has time controls.

  These are background knowledge, not verified.
- **When to use a game:** It is better than building your own when the core simulation (soft-body vehicle damage, traffic AI, planetary physics) would take months to build. Build your own when you need exact control of rules, data export for graphs, determinism, or real PLATEAU data (Cities: Skylines II can't import PLATEAU natively; there are community map efforts, unverified).
- **Licensing:** Always check each publisher's video policy (Paradox/Colossal Order, Maxim for WorldBox, Giant Army for Universe Sandbox). Do not redistribute game assets outside the video.

### Gaps
- Official video/monetization policies for Cities: Skylines II (Paradox), WorldBox and Universe Sandbox were not retrieved.
- BeamNG's own FAQ text was not retrieved.
- BeamNG.tech (the research/automation API) licensing for commercial video was not researched.
