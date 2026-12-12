# Blender（とHoudini比較）：YouTube 3Dシミュレーション動画での使いどころ（2026年12月時点）

> Method note: Research ran on 2026-12-12 using web search. Direct page fetches of www.mlit.go.jp and www.sidefx.com failed because those hosts are not allowed in this session's network, so the SideFX and PLATEAU claims below come from search-result snippets of those official pages, not full reads. Older or forum-sourced items are marked [older] or [community].

## 1. Blender versions and built-in simulation capabilities (late 2026)

### Takeaway
As of Dec 2026, the current stable release is Blender 5.3 (released 2026-11-10). The LTS is 5.2 (released 2026-07-14, supported to July 2028). For YouTube-quality output, the mature tools are rigid body, Geometry Nodes Simulation Zones and Mantaflow smoke/fire. The new node-based XPBD cloth/hair physics in 5.2 is still experimental. Large-scale liquids (oceans, tsunami) are Blender's weakest area: most artists use the paid FLIP Fluids add-on or fake the water procedurally.

### Cited Findings
- Blender 5.2 LTS: initial release July 14, 2026, supported until July 2028 — [blender.org 5.2](https://www.blender.org/releases/5-2/); [Phoronix](https://phoronix.com/news/Blender-5.2-Released)
- LTS builds receive bug fixes only, with no new features or API changes. That makes 5.2 LTS a stable pin for automated `blender -b` pipelines — [Superhive Market](https://superhivemarket.com/posts/blender-5-2-lts-is-here)
- Blender 5.3 released Nov 10, 2026. Headline features: native 3D Gaussian splat import (PLY/SPZ), NVIDIA DLSS 4.5 Ray Reconstruction denoiser, Vulkan as default backend on Windows and Linux, compositor effects stack, ripple editing in the Video Sequencer, and initial OpenTimelineIO support. It is not an LTS release — [Phoronix](https://phoronix.com/news/Blender-5.3-Released); [alternativeto](https://alternativeto.net/news/2026/11/blender-5-3-adds-3d-gaussian-splats-vulkan-by-default-on-windows-linux-and-a-dlss-denoiser/); [maverickframe](https://maverickframe.com/blog/blender-latest-version/); [Digital Production](https://digitalproduction.com/2026/11/11/blender-5-3-splat-happens-and-everything-else-gets-better/)
- Blender 5.0 (Nov 2025) added:
  - HDR and wide-gamut support, ACES 1.3/2.0 workflows, and an AgX HDR view
  - Geometry Nodes-based modifiers (Array, Scatter on Surface, Curve to Tube) and 27 volume-grid nodes
  - Compositor integrated into the Video Sequencer
  - Python API changes that break many add-ons
  - Files saved in 5.x may not open in versions before 4.5
  — [CG Cookie](https://cgcookie.com/posts/everything-new-in-blender-5-0); [itsfoss](https://itsfoss.com/news/blender-5-0-release/); [Renderosity](https://www.renderosity.com/article/30463/blender-releases-50-with-new-features-and-bug-fixes); [heise](https://heise.de/-11084290)
- Blender 5.2 adds experimental node-based physics: a unified XPBD solver framework for hair, cloth and particles, with Cloth Dynamics and Hair Dynamics nodes/assets — [Blender dev docs: XPBD](https://developer.blender.org/docs/features/nodes/xpbd_simulation/); [Manual 5.2 Cloth Dynamics](https://docs.blender.org/manual/zh-hans/5.2/modeling/geometry_nodes/simulation/cloth_dynamics.html); [Manual 5.2 Hair Dynamics](https://docs.blender.org/manual/nl/5.2/modeling/geometry_nodes/simulation/hair_dynamics.html)
  - The manual says node cloth is experimental and "may change significantly"; self-collision is missing — [Manual 5.2](https://docs.blender.org/manual/zh-hans/5.2/modeling/geometry_nodes/simulation/cloth_dynamics.html)
  - CG Channel notes it lacks advanced cloth self-collision and ready-made wind, turbulence or drag forces — [CG Channel](https://www.cgchannel.com/2026/07/blender-5-2-lts-is-here-discover-its-5-key-features/)
  - An alpha tester reported errors in Pin Positions setups [community] — [BlenderArtists](https://blenderartists.org/t/dynamic-cloth-geometry-nodes-on-foliage-testing-in-blender-5-2-alpha/1641780)
  - The classic (non-node) Cloth physics remains documented in 5.2 — [Manual 5.2 Cloth](https://docs.blender.org/manual/en/5.2/physics/cloth/index.html)
- Mantaflow became Blender's fluid/smoke system in 2.82 [older] — [FLIP Fluids wiki comparison](https://github.com/rlguy/Blender-FLIP-Fluids/wiki/FLIP-Fluids-Addon-vs-Blender-Mantaflow/fe8c38ea2397923a78beed1ae464ab277d7e94b1)
  - A bug report documents Mantaflow instability in a viscosity test, where FLIP Fluids stayed stable [older, single test] — [developer.blender.org T85212](https://developer.blender.org/T85212)
- FLIP Fluids (paid add-on on Superhive, formerly Blender Market) has been in development since 2016 by a small independent team — [GitHub](https://redirect.github.com/rlguy/Blender-FLIP-Fluids); [Superhive](https://superhivemarket.com/products/flipfluids?search_id=51202328)
  - The developer acknowledges that blending FLIP sims with the Ocean modifier for large ocean scenes is "tedious or complicated" [older, ~2019] — [BlenderArtists thread](https://blenderartists.org/t/flip-fluids-addon-a-liquid-fluid-simulation-tool-for-blender/702503?page=6)
  - Wave simulation breakdown using FLIP Fluids — [80.lv](https://80.lv/articles/creating-wave-simulations-with-blenders-flip-fluids/?amp=1)

### Inferences
- Production viability for this channel's genres:
  - **Rigid body** (collisions, "what if gravity changed", objects falling): viable and simple. Use the Bullet rigid body world, or GN Simulation Zones for custom gravity fields.
  - **GN Simulation Zones**: the best tool for stylised custom physics, such as N-body gravity or a modified gravity constant. The physics is written as node math per frame and cached.
  - **Mantaflow smoke/fire**: usable for explosions and impacts at YouTube quality. Fine resolutions bake slowly.
  - **Liquids**: tsunami or sea-level scenes at city scale are impractical as true FLIP simulations in Blender. Better options:
    - Animate a water plane's height (sea-level rise)
    - Drive a displaced or ocean-modifier surface procedurally
    - Run the simulation elsewhere and import VDB or mesh caches
    - For close-up splashes only, use FLIP Fluids (paid)
  - **Node cloth/hair (5.2)**: experimental. Prefer the classic cloth modifier for anything that ships.
- Pin automated pipelines to 5.2 LTS. Moving to 5.3 brings DLSS denoising and splats, but the API surface keeps changing.

### Gaps
- No authoritative bake-time numbers for Mantaflow or rigid body at typical resolutions. Bake time depends heavily on scene and resolution; I found no reliable benchmark.
- I found no 2026 statement on Mantaflow maintenance status. It is not confirmed whether it receives active development or only bug fixes.
- No confirmation of whether FLIP Fluids now ships an ocean-blending toolkit.

## 2. Scripting and data-driven animation (bpy, CSV/JSON, Alembic, VDB, headless)

### Takeaway
Blender is well suited as the "renderer" for agent or physics data computed elsewhere, for example in Python or NumPy. Since 4.5, Geometry Nodes has native **Import CSV** (CSV → point cloud with numeric attributes) and **Import VDB** nodes. Combined with Instance on Points, these can drive tens of thousands of agents without creating Python objects per agent. Use bpy and `blender -b` for automation.

### Cited Findings
- **Import CSV node** (Geometry Nodes, since 4.5; also documented in the 5.2 manual):
  - Creates a point cloud from a CSV file, one point per row
  - Numeric (int/float) columns become point attributes; strings are ignored
  - The header row needs unique column names
  - Delimiter can be comma, semicolon or tab
  — [Manual 4.5 Import CSV](https://docs.blender.org/manual/en/4.5/modeling/geometry_nodes/input/import/csv.html); [Manual 5.2 Import CSV](https://docs.blender.org/manual/en/5.2/modeling/geometry_nodes/input/import/csv.html)
- **Import VDB node**: reads all grids in a .vdb file into a Volume geometry — [Manual 4.5 Import VDB](https://docs.blender.org/manual/ja/4.5/modeling/geometry_nodes/input/import/vdb.html)
- 5.0 added 27 volume-grid nodes to Geometry Nodes, enabling procedural processing of imported volumes — [CG Cookie](https://cgcookie.com/posts/everything-new-in-blender-5-0)
- 5.2: Geometry Nodes modifiers can be applied to empties, and Get/Set Geometry Bundle nodes carry data across modifier and object boundaries — [CG Channel 5.2](https://www.cgchannel.com/2026/07/blender-5-2-lts-is-here-discover-its-5-key-features/)

### Inferences
- **Recommended agent-simulation workflow** (social/economic what-ifs):
  1. Run the simulation in Python, writing one CSV per frame (`frame_0001.csv` with columns `id, x, y, z, state, wealth…`), or a single long CSV.
  2. In Geometry Nodes, build the file path from the scene frame number: Import CSV → Instance on Points (a person/coin mesh) → colour by attribute.
  3. Render headless:
     ```
     blender -b scene.blend -o //out/frame_#### -F PNG -s 1 -e 900 -a
     ```
     Or pass a Python script with `-P script.py` that sets paths and parameters from the command line.
  - This avoids keyframing thousands of objects through bpy, which is slow. Instancing scales to very large counts.
  - Caveats to check:
    - How the file path is driven per frame (string nodes in 5.x)
    - Whether there is a cache or reload penalty
- **Other import formats:**
  - Alembic (.abc): mesh or point caches from Houdini or other DCCs
  - OpenVDB: smoke, water volumes
  - bpy keyframes or drivers: for small object counts (fewer than about 1,000)
- **Automation fit with the existing Remotion repo:** a Node script can call `blender -b` per shot, write a PNG or EXR sequence, then have Remotion `<Img>`/`<OffthreadVideo>` composite narration, captions and graphs on top.

### Gaps
- The `blender -b` flags above come from long-standing CLI knowledge; I did not fetch the 5.3 command-line manual page in this session. Verify there.
- No benchmark found for Import CSV performance with roughly 100k rows per frame.

## 3. Render engines: EEVEE vs Cycles, GPUs, denoising, farms and cost

### Takeaway
EEVEE (the "Next" rewrite since 4.2) renders frames in seconds and suits stylised or infographic 3D, size comparisons and most shorts. Cycles takes roughly 10–100× longer per frame and suits photoreal glass, water, volumes and anatomy close-ups. 5.3 adds DLSS Ray Reconstruction, which further cuts Cycles sample needs on NVIDIA GPUs. Free distributed rendering exists (SheepIt). I found no reliable 2026 per-hour prices for paid cloud farms.

### Cited Findings
- Anecdotal comparisons [community]:
  - One scene went from 20 min/frame in Cycles to 18 s in EEVEE, about 1 min with smoke — [BlenderArtists](https://blenderartists.org/t/between-eevee-rendering-with-rendering-cycles/1155513)
  - A Blender 4.x comparison: Cycles 1:26 vs EEVEE 0:06 per shot — [BlenderArtists Cycles vs EEVEE Next](https://blenderartists.org/t/cycles-vs-eevee-next-comparison/1540799)
- Blender Studio's production test of EEVEE on "Snow Parkour":
  - With medium to large scenes, Cycles "isn't much slower"
  - EEVEE needed about 3 min/frame in heavy shots
  So the gap narrows in complex scenes — [Blender Studio blog](https://studio.blender.org/blog/rendering-snow-parkour-animation-with-eevee)
- Render-farm vendor table (unsourced, treat as rough): 1080p typical 5–60 s/frame for EEVEE and 2–30 min for Cycles. Example: 120 frames at 1080p on 4× RTX 5090 took 72 s/frame in Cycles — [Super Renders Farm](https://superrendersfarm.com/it/article/eevee-vs-cycles-cloud-render-farm-comparison-2026)
- 5.2 overhauled Screen Space Raytracing in EEVEE — [Phoronix 5.2](https://phoronix.com/news/Blender-5.2-Released)
- 5.3 adds a DLSS denoiser and Ray Reconstruction (NVIDIA RTX), and makes Vulkan the default backend — [alternativeto 5.3](https://alternativeto.net/news/2026/11/blender-5-3-adds-3d-gaussian-splats-vulkan-by-default-on-windows-linux-and-a-dlss-denoiser/); [Phoronix 5.3](https://phoronix.com/news/Blender-5.3-Released)
- Puget Systems maintains GPU rendering benchmarks for Blender — [Puget](https://pugetsystems.com/rendering-benchmarks)
- **SheepIt** is a free community render farm:
  - Your machine earns points by rendering others' frames (+38 × render minutes) and spends points on your own frames (−10 × render minutes)
  - No payment required
  - Per-user project limits apply
  — [SheepIt FAQ](https://www.sheepit-renderfarm.com/faq); [Slashdot listing](https://slashdot.org/software/p/SheepIt-Render-Farm/)
- Paid farms (Fox Renderfarm, Super Renders Farm, iRender) bill per GPU- or CPU-hour and offer sign-up credits — [Fox](https://www.foxrenderfarm.com/share/free-online-render-farm-recommended); [iRendering](https://irendering.net/cycles-vs-eevee-render-time-when-slow-quality-beats-fast-preview/)

### Inferences
- **Time budgets for a 10-minute long-form video** (30 fps = 18,000 frames):
  - EEVEE at about 5 s/frame: about 25 h on one GPU. Feasible overnight across a few days, or reduce frames by reusing shots or holding stills.
  - Cycles at 1 min/frame: about 300 h, which needs a farm.
  - In practice, render 3D only for the shots that need it and composite the rest (graphs, maps, captions) in Remotion.
- **Shorts (1080×1920)**: about the same pixel count as 1080p landscape, so per-frame costs are similar.
- **SheepIt confidentiality**: other users' machines render your .blend. Fine for public YouTube content. Unsuitable for unreleased sponsor work.
- **Hardware**: an NVIDIA RTX GPU (OptiX + DLSS denoise from 5.3) is the most practical choice. Apple Silicon (Metal) and AMD (HIP) work but lack DLSS.

### Gaps
- No controlled same-hardware EEVEE vs Cycles 1080p/4K benchmark for Blender 5.x.
- No verified 2026 per-GPU-hour prices for cloud farms. Vendor pages were not fetched; check current pricing directly.

## 4. Geospatial: PLATEAU, DEM terrain, BlenderGIS, water-level animation

### Takeaway
There is no official PLATEAU SDK for Blender. Official SDKs target Unity and Unreal. The practical Blender route is to:
- Use PLATEAU's ready-made **OBJ/FBX** for supported cities, or convert CityGML with PLATEAU GIS Converter or FME
- Reproject to a planar CRS (e.g. JGD2011 plane rectangular, EPSG:6677 for Tokyo)
- Add terrain from DEM via BlenderGIS
- Animate a water plane's Z for sea-level or tsunami-height visualisation

Blosm (paid/free tiers) can import 3D Tiles.

### Cited Findings
- MLIT's PLATEAU learning page explains that Blender can import OBJ and FBX; some cities (e.g. Tokyo 23 wards, Sapporo) offer OBJ/FBX alongside CityGML on G空間情報センター — [MLIT PLATEAU tpc08-1](https://www.mlit.go.jp/plateau/learning/tpc08-1/) (search snippet only; fetch blocked)
- MLIT's Blender guide notes that BlenderGIS reads Shapefile, raster, GeoTIFF DEM and OSM. Because reference systems differ, positions can shift, and the guide recommends converting to EPSG:6677 for Tokyo — [MLIT PLATEAU tpc08-2](https://www.mlit.go.jp/plateau/learning/tpc08-2/) (search snippet)
- Official conversion tooling: PLATEAU SDK for Unity/Unreal, PLATEAU GIS Converter and FME Desktop are covered in the data conversion manual — [PLATEAU doc 0007](https://www.mlit.go.jp/plateau/file/libraries/doc/plateau_doc_0007_ver04.pdf); [support tools](https://www.mlit.go.jp/plateau/learning/supporttool/)
- A 2026 ISPRS paper states that PLATEAU has official SDKs for Unity and Unreal but no documented workflow for open-source interactive environments. It proposes a Blender + Godot pipeline — [ISPRS Archives 2026](https://isprs-archives.copernicus.org/articles/L-4-W1-2026/143/2026/); related FOSS4G 2026 talk — [talks.osgeo.org](https://talks.osgeo.org/foss4g-2026/talk/RP9FQJ/)
- BlenderGIS imports DEM grids (GeoTIFF), can clip to a working extent, and works without GDAL (optional). Listed minimum Blender is 2.83 — [BlenderGIS wiki DEM](https://github.com/domlysz/BlenderGIS/wiki/Import-DEM-grid); [GitHub](https://GITHUB.COM/domlysz/BlenderGIS)
- Blosm add-on supports importing 3D Tiles (needs the tileset root URL), Google 3D cities, OSM and terrain — [Blosm wiki: 3D Tiles](https://github.com/vvoovv/blosm/wiki/Import-of-3D-Tiles); [BlenderArtists Blosm](https://blenderartists.org/t/blosm-import-of-google-3d-cities-openstreetmap-terrain/608089?page=28)
- An open-source WIP "Cesium for Blender" streams terrain, imagery and 3D Tiles [community, WIP] — [Cesium community](https://community.cesium.com/t/cesium-for-blender-streaming-world-terrain-imagery-3d-tiles-incl-google-photorealistic-into-blender-open-source-wip/46938)
- An SRTM terrain importer exists on the official Extensions platform — [extensions.blender.org](https://extensions.blender.org/add-ons/srtm-terrain-importer/versions)

### Inferences
- **Sea-level or tsunami-height videos**:
  - Import PLATEAU FBX/OBJ (LOD1/LOD2 buildings) plus DEM terrain in the same CRS.
  - Add a large water plane (Principled BSDF or an ocean-modifier material) and keyframe its Z, e.g. 0 → 10 m.
  - Overlay a height label in Remotion.
  - This is credible and cheap. A true tsunami propagation simulation should come from scientific models (e.g. inundation depth data published by government sources), with the water surface driven from a heightfield or VDB rather than simulated in Mantaflow.
- PLATEAU also publishes 3D Tiles (used in web viewers). Blosm's 3D Tiles import may work against PLATEAU tilesets, but I did not verify this.
- **Coordinate magnitudes**: plane-rectangular coordinates are large numbers. Offset to a local origin to avoid float precision jitter in Blender.

### Gaps
- Whether BlenderGIS is maintained and works on Blender 5.x is not confirmed by any source found. Check its GitHub issues and releases.
- PLATEAU 3D Tiles to Blender via Blosm is untested and unverified.
- Full MLIT pages could not be fetched; step-by-step details are from snippets.

## 5. Exporting to other stacks and compositing with Remotion/DaVinci/AE

### Takeaway
For this user's Remotion-based repo, the most robust handoff renders **PNG (RGBA) or EXR image sequences** from Blender and composites them in Remotion, or in DaVinci/AE for colour work. Use glTF only when the 3D must live inside the React/three.js scene (@remotion/three), which suits simple, low-poly, data-driven scenes rather than heavy simulations.

### Cited Findings
- 5.0 added HDR, wide-gamut and ACES workflows and integrated the compositor into the VSE, so Blender itself can do basic compositing and editing — [itsfoss](https://itsfoss.com/news/blender-5-0-release/); [heise](https://heise.de/-11084290)
- 5.3 adds initial OpenTimelineIO support and VSE ripple editing, giving a path to exchange edit timelines with other NLEs — [maverickframe](https://maverickframe.com/blog/blender-latest-version/)

### Inferences
- **Recommended handoffs:**
  - **Blender → Remotion**:
    - Film Transparent ON, render PNG RGBA sequences per shot
    - Load them in Remotion via `<Img src={staticFile(\`shot1/${frame}.png\`)}>` or a ProRes 4444/WebM-alpha video
    - Keep Blender and Remotion at the same fps
  - **Blender → DaVinci/AE**: multilayer OpenEXR (passes such as depth and cryptomatte) for grading and VFX compositing.
  - **Blender → three.js/Remotion**: glTF/GLB (official exporter). Supports meshes, PBR materials, skinned and shape-key animation and object transforms. Simulation caches and particles do not export as-is: bake to shape keys or mesh sequences, or re-implement in three.js.
  - **Blender → Unity/Unreal**: FBX (or glTF). Note that PLATEAU SDKs already exist for Unity/Unreal, which may be a reason to do city-scale disaster scenes there instead.

### Gaps
- No 2026-specific source fetched on glTF exporter limitations or Remotion's @remotion/three integration. These points come from general knowledge; verify in Remotion docs (the remotion-docs skill is available in the repo).

## 6. When Blender is the right choice, and channel examples

### Takeaway
Blender is the right default for:
- Size comparisons (MetaBallStudios-style)
- Medical and body explainers (Zack D. Films-style)
- Rigid-body or gravity what-ifs
- Data-driven agent visualisation
- City and sea-level scenes

It is weaker for photoreal large-scale destruction and ocean or tsunami FLIP sims (Houdini territory). For pure 2D data or chart storytelling it is overkill (Remotion/D3 is better). Community tutorials consistently describe the Zack D. Films style as a Blender pipeline, but I found no first-party statement from Zack D. Films or MetaBallStudios about their tools.

### Cited Findings
- Zack D. Films-style tutorials use Blender with:
  - Sketchfab and BlenderKit models
  - The Human Generator add-on
  - Mixamo animations (FBX)
  - Sometimes Character Creator 5 / iClone 8 for characters, and ElevenLabs voice
  - A constantly moving camera as the style's key trait
  [community, not first-party] — [recapio: Osasart process](https://recapio.com/digest/animating-a-zack-d-films-style-youtube-short-complete-process-by-osasart-1); [recapio: Gapa Vision](https://recapio.com/digest/how-to-make-a-zack-d-films-video-by-gapa-vision); [Skool 3D Shortcut](https://www.skool.com/the-3d-shortcut-6963)
- Example of a YouTube creator working exclusively in Blender: Kotte Animation — [80.lv interview](https://80.lv/articles/we-spoke-to-kotte-animation-about-blender-art-style-creating-the-squid-game-parody-video/)

### Inferences
- **Genre → tool mapping:**
  - **Agent what-ifs (thousands of people, money flows)**: simulate in Python, then Blender GN instancing + EEVEE for "3D cinematic" shots, or Remotion/three.js for chart-like shots.
  - **Physics what-ifs (gravity, collisions, planets)**: Blender rigid body or GN Simulation Zones, EEVEE or Cycles. Photoreal planetary destruction is a Houdini-level job; stylised destruction is fine in Blender (Cell Fracture + rigid body).
  - **Tsunami/sea level on PLATEAU**: Blender (FBX + DEM + animated water plane). Unity/Unreal with the PLATEAU SDK is an alternative for very large areas.
  - **Size comparisons**: Blender is ideal (camera dolly across scaled assets, EEVEE, Poly Haven/Sketchfab assets). Watch float precision at extreme scale ranges; use scale cheats per shot.
  - **Medical/body**: Blender + licensed anatomy models (Sketchfab, BlenderKit), Cycles or EEVEE with SSS.
- MetaBallStudios is widely assumed to use Blender, but this is unverified (see Gaps).

### Gaps
- No verifiable source on MetaBallStudios' software (searches returned nothing).
- No first-party Zack D. Films tool statement.

## 7. Houdini as the high-end alternative (licensing and when it is worth it)

### Takeaway
Houdini 21 (Aug 2025) leads in large-scale FX: FLIP oceans, MPM multi-material destruction (snow, mud, debris), sparse GPU Pyro in Copernicus, and the OTiS muscle/soft-tissue solver.

- **Apprentice** is free but non-commercial and watermarked. Its resolution cap is 1920×1080 since H21 per SideFX's Japanese FAQ (1280×720 earlier). It is unsuitable for a monetised channel.
- **Indie** (about US$269–299/yr) allows commercial use under US$100K annual gross revenue and is the realistic tier for a solo YouTuber.

Only worth adopting if the channel regularly needs photoreal tsunami, flood or destruction shots Blender cannot fake. The learning curve is steep.

### Cited Findings
- Houdini 21 released late August 2025. New features:
  - MPM solver extensions: debris emission, MPM Surface meshing with surface tension, automatic resimulation
  - Copernicus sparse GPU Pyro solver
  - OTiS GPU muscle/soft-tissue solver
  - ML Pyro upres
  — [CG Channel](https://www.cgchannel.com/2025/08/sidefx-just-released-houdini-21-check-out-its-5-key-features/); [SideFX H21 what's new](https://www.sidefx.com/docs/houdini/news/21/index.html); [SideFX MPM docs (JA)](https://www.sidefx.com/ja/docs/houdini/news/21/mpm.html); [80.lv](https://80.lv/articles/houdini-21-has-been-released-here-s-what-s-new)
- **Apprentice**:
  - Non-commercial only
  - Renders watermarked except .picnc
  - Cannot be used in a pipeline with commercial Houdini
  - 30-day auto-renewing license
  - Resolution limit 1920×1080 since H21 (1280×720 before) per the JA FAQ; the English FAQ snippet still said 1280×720 (conflict, verify)
  — [SideFX FAQ (EN)](https://www.sidefx.com/faq/question/apprentice-restrictions/); [SideFX FAQ (JA)](https://www.sidefx.com/ja/faq/question/apprentice-restrictions/); [Apprentice product page](https://sidefx.com/products/houdini-apprentice/)
- **Indie**:
  - For entities with annual gross revenue up to US$100K
  - Up to 3 Indie licenses per studio
  - Cannot be mixed with commercial Houdini in a pipeline
  - Price cited as $299/yr (and $449 for 2 years) by third-party 2026 guides; $269/yr in older listings (conflict, verify on sidefx.com)
  — [SideFX Indie (JA)](https://www.sidefx.com/ja/products/houdini-indie/); [shade.inc 2026 pricing](https://shade.inc/blog/sidefx-houdini-pricing-2026-fx-core-indie-license-costs); [toolradar](https://toolradar.com/tools/houdini/pricing)
  - Also sold on Steam — [Steam](https://store.steampowered.com/app/502570)
  - A SideFX forum reply says Indie can be used commercially if revenue is under $100K and investment is under $1M. Non-monetised videos are fine even on Apprentice/Education [community/older] — [SideFX forum](https://www.sidefx.com/forum/topic/61662/lofi/)
  - Exceeding the cap reportedly invalidates the license retroactively [third-party] — [toolradar](https://toolradar.com/tools/houdini/pricing)
- Houdini Core and FX commercial pricing is in the thousands of USD per year [third-party] — [shade.inc](https://shade.inc/blog/sidefx-houdini-pricing-2026-fx-core-indie-license-costs)

### Inferences
- A monetised YouTube channel counts as commercial, so Apprentice is out. Indie fits until the channel or its company passes US$100K/yr gross. Budget an upgrade to Core/FX beyond that.
- **Hybrid workflow**: simulate in Houdini Indie (FLIP tsunami, MPM building collapse), export Alembic/VDB, and render or composite in Blender, or render in Karma and composite in Remotion.
- **Worth it when**: recurring photoreal water or destruction is the channel's core identity.
- **Not worth it when**: content is stylised or explanatory; Blender plus faked water covers 90% of the needs listed.

### Gaps
- Exact current Indie price and the precise H21 Apprentice resolution limit could not be verified from sidefx.com directly (fetch blocked).
- No SideFX statement found explicitly addressing YouTube ad revenue under Indie.

## 8. Licensing: Blender GPL and asset licenses

### Takeaway
The GPL covers the Blender application, not your renders or .blend files, which belong to you. Only add-ons using the Blender Python API must be GPL if distributed. For assets:
- **Poly Haven**: CC0, unrestricted
- **BlenderKit**: commercially usable under its royalty-free license, but re-selling models is not allowed and free vs paid (Pro) status matters per asset
- **Sketchfab**: per-model licenses vary; CC-BY requires credit

### Cited Findings
- "What you create with Blender is your sole property. All your artwork – images or movie files – including the .blend files… is free for you to use as you like." The GPL applies only to the application — [blender.org license](https://www.blender.org/?p=658); [Manual: About Free Software and the GPL](https://docs.blender.org/manual/en/4.2/getting_started/about/license.html)
- Add-ons/scripts using the Blender Python API must be shared under the GPL (when distributed). Blender's splash screen and icons are GPL material — [Blender FAQ](https://www.blender.org/support/faq/); [Wikibooks](https://en.wikibooks.org/wiki/Blender_3D:_Noob_to_Pro/Using_proper_copyright_RE:Blender)
- Poly Haven: all assets CC0, any purpose including commercial, no registration — [Poly Haven license](https://polyhaven.com/license); [Poly Haven FAQ](https://polyhaven.com/faq)
- BlenderKit: "everything you download is available for commercial use." Royalty Free license forbids re-selling models even if modified. Free vs paid assets require checking — [BlenderKit licenses](https://www.blenderkit.com/docs/licenses/); [BlenderArtists thread](https://blenderartists.org/t/qestion-about-the-blendkit-asset-library-and-how-free-it-is/1656008)
- 5.2 added remotely hosted (online) asset libraries — [linux.org/Linuxiac](https://www.linux.org/threads/linuxiac-blender-5-2-lts-released-with-node-based-physics-and-online-asset-libraries.68899/)

### Inferences
- Keep an asset-license ledger per video, especially for Sketchfab CC-BY credits in the YouTube description. Avoid "editorial-only" or NC-licensed anatomy models on monetised videos.
- Internal pipeline scripts (bpy) do not need to be GPL unless distributed.

### Gaps
- Sketchfab license terms were not fetched in this session (from general knowledge only: CC licenses per model plus a Standard/Editorial store license). Verify on sketchfab.com.
