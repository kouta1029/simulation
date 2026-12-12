# シミュレーション計算層 と データ/地理空間3D層（YouTube 3Dシミュ動画向け）

調査日: 2026-12-12。注意: このセッションでは mlit.go.jp / gsi.go.jp / developers.google.com への直接 fetch がネットワーク制限でできず（DNS不可）、これらの一次資料は検索スニペット経由で確認した。利用前に原文を再確認すべき箇所は Gaps に明記。印 **[背景知識・未検証]** は今回のWeb検証を経ていない一般知識（ソースURLなし）で、報告書ではこの区別を残すこと。

---

## 1. Agent-based / 離散事象シミュレーション（社会・経済what-if、渋滞、進化/ゲーム理論、モンテカルロ金融）

### Takeaway
100〜10,000エージェント規模なら、既存のTypeScript（Remotion）資産上で自作するか、Pythonで自作（NumPy）／Mesa で計算し、「シード固定 → 全フレーム状態を事前ベイク → レンダラは再生するだけ」にするのが動画用途では最も確実。交通は SUMO の FCD 出力（車両ごと毎ステップの x,y,angle,speed）がそのままレンダラ入力になる。

### Cited Findings
- Mesa 3.0 は安定版で、スケジューラを AgentSet 操作に置換、旧可視化を SolaraViz に置換、Agent ID は自動付与 — [Zenodo: Mesa 3.0.0](https://zenodo.org/records/14059185) / [JOSS 論文](https://theoj.org/joss-papers/joss.07668/10.21105.joss.07668.pdf)
- Mesa 3.4.0（2025年12月）で Python 3.12 以上必須。PyPI の最新は 3.5.x 系（検索結果では 3.5.4、2026年11月） — [PyPI mesa](https://pypi.org/project/mesa)
- SUMO の FCD 出力: `--fcd-output <FILE>` で各 timestep に各車両の id, x, y, angle, type, speed を出力。ネットワークに標高があれば z も。人・コンテナも出力可（`--person-fcd-output` で分離） — [SUMO Docs: FCDOutput](https://sumo.dlr.de/docs/Simulation/Output/FCDOutput.html)
- 座標はデフォルトでメートル（1cm精度、`--precision`で変更）、`--fcd-output.geo` で lon/lat（小数6桁）、`--fcd-output.utm` も可 — [SUMO Docs: FCDOutput](https://sumo.dlr.de/docs/Simulation/Output/FCDOutput.html)
- 出力間引き: `--device.fcd.period`（サンプリング周期）、`--device.fcd.begin`、`--device.fcd.probability`（車両サブセット）、`--fcd-output.filter-shapes`（範囲限定）、加速度・信号・距離などの追加属性オプションあり — [SUMO Docs: FCDOutput](https://sumo.dlr.de/docs/Simulation/Output/FCDOutput.html)
- `traceExporter.py` で FCD を各種形式へ変換、`xml2csv.py` で XML→CSV — [SUMO Docs: TraceExporter](https://sumo.dlr.de/docs/Tools/TraceExporter.html)
- [背景知識・未検証] SUMO の車追従モデルは既定で Krauss、IDM（Intelligent Driver Model）も選択可能。IDMは数式が短く（加速度 = a[1-(v/v0)^δ-(s*/s)^2]）、TS/Pythonで1,000台の自作も容易。
- [背景知識・未検証] SimPy は Python のプロセスベース離散事象シミュレーション（待ち行列向け、MIT）。NetLogo（GPL系、独自言語・GUI）、GAMA（GIS統合ABM、GPL）、AnyLogic（商用、PLE無料版は商用利用不可とされる）。

### Inferences
- 動画用途での優先順位: ①既存の TS 自作（待ち行列動画と同じ構成、Remotion内で `random(seed)` 決定論的に計算可能）→ ②Python自作/Mesa（統計・グラフ作成もしやすい）→ ③SUMO（実道路網・信号・車線変更のリアリティが必要な「東京の渋滞」系）。NetLogo/GAMA/AnyLogic は GUI 可視化中心で、フレーム単位の状態エクスポートやカメラ制御が動画パイプラインと噛み合いにくい。
- Remotion はフレームを並列・順不同にレンダリングするため、「フレームtの状態をシミュレーションを最初から回して得る」設計は遅く、状態がレンダラ内で累積する設計は壊れやすい。→ 事前に全ステップを計算して JSON/バイナリに保存し、`frame → step` を補間で引く方式が安全。
- 再現性: 乱数シードを明記（概要欄に載せると「ちゃんと計算した」信頼性にもなる）、複数シードの統計（平均±分散）を別途出すとPrimer的な説得力が出る。
- 渋滞（phantom jam）を見せるなら円形道路＋IDM自作の方がSUMOより演出制御が容易。実地図の渋滞ならSUMO＋OSM取り込み（netconvert）。

### Gaps
- SUMO の現行バージョン番号・IDM既定パラメータは今回未確認。
- AnyLogic PLE の商用（収益化YouTube）利用可否の最新条件は未確認。
- GAMA / NetLogo の 2026 年時点バージョン未確認。

---

## 2. 物理・科学計算エンジン（剛体、流体、津波/洪水、N体）

### Takeaway
「重力が2倍になったら」系は MuJoCo / Genesis / PyBullet / Box2D 等で剛体を実計算し軌跡を書き出す。津波・浸水は浅水方程式ソルバ（GeoClaw: BSD、JAGURS: JAMSTEC/MIT型、ANUGA: GPL）で計算すると「本物の計算」と言える。海面±60〜130m のような静的水位変化は流体計算不要（DEM＋閾値で十分）。N体は REBOUND が定番。

### Cited Findings
- Genesis World 1.0 は 2026年5月に Genesis AI がオープンソース公開 — [MarkTechPost 2026-05-30](https://www.marktechpost.com/2026/05/30/genesis-ai-releases-nyx-quadrants-and-genesis-world-1-0-physics-platform-for-scalable-robotics-foundation-model-evaluation/) / [GitHub genesis-world](https://github.com/Genesis-Embodied-AI/genesis-world)
- Genesis は Rigid、FEM、MPM、Particle（PBD/SPH）などを1シーンで統合するマルチフィジックス。「既存GPUロボシミュ比 10〜80倍高速」は自己申告で独立検証なし、コミュニティベンチでは Newton（CUDA graphs）が一部で同等 — [Genesis README v0.4.7](https://raw.githubusercontent.com/Genesis-Embodied-AI/genesis-world/v0.4.7/README.md) / [比較ページ](https://jslee02.github.io/awesome-robotics-libraries/COMPARISONS.html)
- Newton は Linux Foundation プロジェクト（Disney Research・Google DeepMind・NVIDIA）、MuJoCo Warp、XPBD、VBD、Implicit MPM など複数ソルババックエンド。Brax は physics 利用者を MJX / MuJoCo Warp へ誘導 — [awesome-robotics-libraries COMPARISONS](https://jslee02.github.io/awesome-robotics-libraries/COMPARISONS.html)
- NVIDIA Warp は Apache 2.0 で、Windows/Linux/macOS（x86-64/ARMv8）対応 — [NVIDIA/warp README](https://raw.githubusercontent.com/NVIDIA/warp/main/README.md) / [heise](https://heise.de/-10381872)
- GeoClaw: Clawpack の地球物理流体版（浅水方程式＋AMR）、Fortran+OpenMP、Python UI、ライセンス BSD — [GeoClaw公式](https://depts.washington.edu/clawpack/geoclaw) / [CSDMS](https://csdms.colorado.edu/wiki/Model:GeoClaw) / [論文 arXiv:1008.0455](https://arxiv.org/pdf/1008.0455)
- GeoClaw では分散項（dispersive terms）は旧ドキュメント時点で未実装と記載（※v5.4.0alpha 時点の古い情報） — [Clawpack geohints](https://depts.washington.edu/clawpack/v5.4.0alpha/geohints.html)
- JAGURS（JAMSTEC）: 線形/非線形長波・Boussinesq方程式、OpenMP+MPI。MIT型ライセンス表記、開発者は「販売以外の商用利用も禁止しないが事前連絡歓迎」 — [GitHub jagurs](https://github.com/jagurs-admin/jagurs) / [開発者ブログ](https://blog.goo.ne.jp/sdpaninf/d/20161013)
- ANUGA Hydro: ANU と Geoscience Australia、仮想津波/洪水の浸水図作成用、GPLv2+（Wikipedia記載、一次未確認） — [Wikipedia ANUGA](https://www.wikipedia.org/wiki/ANUGA_Hydro)
- REBOUND: `pip install rebound`、C コア。IAS15（適応 Gauss-Radau、機械精度）、WHFast（シンプレクティック）。SimulationArchive はバージョン間で形式変更あり旧ファイル非互換 — [REBOUND changelog](https://rebound.hanno-rein.de/changelog/) / [PyPI](https://pypi.org/project/rebound/2.0.1) / [arXiv:1701.07423](https://arxiv.org/pdf/1701.07423)
- [背景知識・未検証] MuJoCo は Apache 2.0（DeepMind）。PyBullet は zlib、ただし開発は事実上停滞。Box2D（MIT、2D、v3系）、Taichi Lang（Apache 2.0、SPH/MPM/FLIP の教育的実装例が豊富だが開発ペース鈍化との指摘あり）。Blender 内蔵の Mantaflow（FLIP流体）は「見た目」用途に十分。

### Inferences
- 「本当の計算」が信頼性に効くのは: 結果そのものが主張になる場合（津波の到達時間・浸水深、軌道が安定か崩壊か、重力変化での跳躍高さ）。演出だけ（水しぶき、建物崩壊の破片）なら Blender の FLIP/剛体で可視化近似で良い。動画内で「計算: GeoClaw / 地形: GEBCO」等と明示すると線引きが伝わる。
- 津波動画の現実的パイプライン: 内閣府の断層モデル or 公開浸水想定（次節）を「正解」として表示し、自前計算（GeoClaw/JAGURS）は再現・可視化用途に留める。自前計算結果を公式想定と誤認させない表示が重要。
- 海面±60〜130m: 流体計算不要。DEM/GEBCO の標高 < 水位 のマスクを作り、水面平面を上下させるだけ。ただし「バスタブモデル」（堤防・連結性・地盤変動無視）である旨の注記が必要。
- Taichi の検索は無関係結果のみで現状確認できず。新規なら Warp か Genesis、あるいは NumPy/JAX で十分。

### Gaps
- MuJoCo の最新バージョン（3.x）、Genesis World 1.0 の可視化・エクスポート機能の詳細は未確認。
- Taichi Lang の 2026 年時点の保守状況は確認できず（検索失敗）。
- ANUGA のライセンスは一次ソース（GitHub LICENSE）未確認。
- GeoClaw の現行版での Boussinesq 対応状況（新しいバージョンで導入済みの可能性あり）未確認。

---

## 3. 強化学習（「AIが歩き方/脱出を学ぶ」動画）

### Takeaway
Python 完結なら Gymnasium + Stable-Baselines3 + MuJoCo が最短。学習の途中経過は `RecordVideo` で一定エピソードごとに mp4 を残すか、チェックポイントを保存して後から決定論的に再生・状態書き出しする。Unity ML-Agents は 2026年4月にも 4.0.3 がリリースされているが Unity 6000.1 で Package Manager 上 deprecated 表示があり先行き不透明。

### Cited Findings
- Gymnasium の `RecordVideo` ラッパーは `episode_trigger` で録画エピソードを制御、`render_mode="rgb_array"` が必要、`RecordEpisodeStatistics` と併用例あり — [Gymnasium docs: Recording Agents](https://gymnasium.farama.org/v1.0.0/introduction/record_agent/)
- Isaac Lab でも同ラッパーで SB3 と組み合わせた学習中動画記録が可能（ffmpeg 必要） — [Isaac Lab: Recording video clips during training](https://isaac-sim.github.io/IsaacLab/develop/source/how-to/record_video.html) / [Wrapping environments](https://isaac-sim.github.io/IsaacLab/main/source/how-to/wrap_rl_env.html)
- ML-Agents: changelog に 4.0.3（2026-04-17）。Unity 6000.1 で Package Manager に deprecated 表示 → Unity スタッフは「理由不明、チームに報告」と回答。公式の廃止告知は見つからず。Python パッケージは Beta 扱い — [ML-Agents CHANGELOG](https://docs.unity3d.com/Packages/com.unity.ml-agents@4.0/changelog/CHANGELOG.html) / [Unity Discussions](https://discussions.unity.com/t/is-ml-agents-being-deprecated/1643681)

### Inferences
- 動画的には「1世代目/100世代目/最終」を並べる構図が定番。そのために学習中に N ステップ毎のチェックポイント保存 → 後で各チェックポイントを同一シードで評価実行し、関節角や重心軌跡を JSON/CSV に書き出す（`RecordVideo` の mp4 は簡易プレビュー用、本番は Blender/three.js で再レンダリング）ことで画作りを自由にできる。
- 大量並列学習が必要（人型歩行など）なら MJX / MuJoCo Warp / Isaac Lab / Genesis の GPU 並列。簡単な2D（迷路脱出、Box2D系）ならCPU+SB3で十分。
- Unity で最終レンダリングしたい場合でも、ML-Agents の不透明さを考えると Python 側で学習→ 軌跡を Unity に読み込む構成のほうがリスクが低い。
- 進化/遺伝的アルゴリズム（Primer 型）は RL ライブラリ不要で自作が普通。

### Gaps
- Stable-Baselines3 の 2026 年時点の最新版・Gymnasium 最新版（1.x）の確認はできていない。

---

## 4. レンダラへの受け渡し（データ交換形式とパターン）

### Takeaway
基本は「計算側で全フレームの状態をベイク → レンダラで読み込み補間」。エージェント位置程度なら JSON/CSV（小規模）か Float32 バイナリ/Parquet（大規模）。Blender/Unreal/Unity にジオメトリ変形ごと渡すなら Alembic、ボリューム（煙・水の密度場）は OpenVDB、シーン全体は USD、静的3Dモデルは glTF、都市スケールのストリーミングは 3D Tiles。

### Cited Findings
- SUMO FCD は「timestep × 車両」の構造でそのまま per-frame トラジェクトリとして使え、`--device.fcd.period` で間引き（キーフレーム間引き）可能 — [SUMO FCDOutput](https://sumo.dlr.de/docs/Simulation/Output/FCDOutput.html)
- REBOUND の SimulationArchive はバージョン間互換がない → 長期保存には自前の汎用形式への書き出しが安全 — [REBOUND changelog](https://rebound.hanno-rein.de/changelog/)
- PLATEAU SDK は OBJ/FBX/GLB/glTF へ変換出力、PLATEAU GIS Converter は OBJ/3D Tiles を出力 — [PLATEAU 学習ページ](https://www.mlit.go.jp/plateau/learning/tpc17-1/) / [PLATEAU doc 0012](https://www.mlit.go.jp/plateau/file/libraries/doc/plateau_doc_0012_2025.pdf)
- [背景知識・未検証] Alembic（.abc）は頂点キャッシュ、Blender/Houdini/Maya/UE/Unity 対応。OpenVDB はスパースボリューム（Blender で直接読込可）。OpenUSD は Pixar 発、2023 年に AOUSD 設立で標準化進行。3D Tiles は OGC Community Standard。

### Inferences
- 推奨パターン:
  1. **シミュ計算**（Python/TS）→ `step, id, x, y, z, state...` を固定 dt で記録。シードとパラメータを同じ JSON の metadata に格納。
  2. **データ量**: 10,000エージェント × 30fps × 60秒 × (x,y,state) ≈ 5,400万値 → JSONでは数百MB。Float32 の `.bin`（形状 [frames, agents, channels]）か Parquet にし、シミュステップを 5〜10fps に落として描画側で線形補間（角度はslerp/最短角補間）。
  3. **Remotion/three.js**: `staticFile()` でバイナリを fetch → `Float32Array`。`useCurrentFrame()` から step を求め補間。InstancedMesh で 1万体描画。
  4. **Blender**: Python スクリプトで CSV/バイナリを読み、Geometry Nodes の点群属性へ流し込む（オブジェクト1万個のキーフレームは重い）。剛体/布の結果は Alembic で持ち込み。
  5. **Unity/Unreal**: CSV/JSON を読む C#/Blueprint、もしくは Alembic / USD。都市背景は PLATEAU SDK または Cesium for Unreal/Unity の 3D Tiles。
- 決定論: レンダラ側で乱数を使わない（揺らぎ演出も seed 付き noise で）。並列レンダリングでも同じ映像になる。

### Gaps
- three.js/Remotion で 1万インスタンス＋大容量バイナリ読込時の実測パフォーマンスは未調査（別担当の可能性）。
- OpenUSD/Alembic の最新バージョン・Remotion側での直接読込可否は未検証。

---

## 5. 地理空間3D（PLATEAU、DEM、海底地形、Cesium/Google 3D Tiles、Earth Studio 等）とライセンス

### Takeaway
商用YouTubeで安心して使えるのは **PLATEAU（CC BY 4.0 互換・クレジット表記で商用可）**、**国土地理院（出典明示で原則可、測量成果の複製・使用は条件次第で承認申請）**、**ETOPO 2022（CC0）**、**GEBCO（出典表記）**。**Google Photorealistic 3D Tiles は動画化がグレー〜厳しい**（オフライン/キャッシュ/抽出禁止、プロモ動画は30秒以内などの条件、ロゴ必須）。**Google Earth Studio は帰属表示が常時画面に見える状態で YouTube 等のエンタメ利用可**。

### Cited Findings
**PLATEAU**
- 国交省: クレジット表記を行えば複製・再配布・加工・商用利用が可能 — [国交省プレスリリース](https://www.mlit.go.jp/report/press/toshi03_hh_000078.html)
- 利用ルールは CC BY 4.0 互換、ODC-BY/ODbL での利用も妨げない。資料により「公共データ利用規約(第1.0版)」表記と「政府標準利用規約(第2.0版)/CC BY 4.0」表記が混在 — [PLATEAU Site Policy](https://www.mlit.go.jp/plateau/site-policy/) / [Start Guide](https://www.mlit.go.jp/plateau/start-guide/)
- 一部コンテンツは個別法令（測量法など）による制約の可能性 — [PLATEAU Site Policy](https://www.mlit.go.jp/plateau/site-policy/)
- OSM への取り込みでは OSMFJ が国交省に確認した帰属表示方法あり — [OSM Wiki JA:MLIT PLATEAU](https://wiki.openstreetmap.org/wiki/JA:MLIT_PLATEAU)
- PLATEAU SDK for Unity/Unreal（OSS）は OBJ/FBX/GLB/glTF へ変換。Unity SDK に動的タイルによる CityGML インポート機能（2025年度追加、2026年3月マニュアル第4.0版）。GIS Converter は OBJ/3D Tiles 出力で FBX 非対応 — [PLATEAU learning tpc17-1](https://www.mlit.go.jp/plateau/learning/tpc17-1/) / [doc 0012 2025](https://www.mlit.go.jp/plateau/file/libraries/doc/plateau_doc_0012_2025.pdf) / [サポートツール](https://www.mlit.go.jp/plateau/learning/supporttool/)

**国土地理院（DEM・地図）**
- 国土地理院コンテンツは特段の記載がない限り公共データ利用規約(PDL1.0)を適用。出典記載が必要、加工時は加工した旨を明記し国土地理院作成のように公表してはならない（例: 「標高タイル（基盤地図情報数値標高モデル）を加工して作成」） — [国土地理院コンテンツ利用規約](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html)
- 基盤地図情報・地理院タイルの一部（標準地図、淡色地図等）は測量成果で、測量法29条（複製）/30条（使用）による承認申請が必要な場合と出典明示のみで足りる場合がある。テレビ番組・書籍挿入図などは申請不要例とされる（出典は必要） — [測量成果の利用手続](https://www.gsi.go.jp/LAW/2930-index.html) / [29・30条 明示](https://www.gsi.go.jp/LAW/2930-meizi.html)
- 公共データ利用規約(PDL1.0)は商用利用可、出典記載例「出典:〇〇ウェブサイト(URL)、PDL1.0(URL)」 — [デジタル庁 PDL1.0](https://www.digital.go.jp/resources/open_data/public_data_license_v1.0)

**海底地形（海面±60〜130m用）**
- GEBCO Grid は海陸連続 15秒角グリッド。プレゼン・出版で出典（GEBCO Compilation Group (年) + DOI）表記を求める。ライセンス表記は記録により CC0（2020版の data.gov 記録）/ CC BY 4.0（EMODnet の2022記録）と不一致 — [GEBCO 2022](https://www.gebco.net/data-products/gridded-bathymetry-data/gebco-2022) / [data.gov GEBCO_2020](https://catalog.data.gov/dataset/the-gebco_2020-grid-a-continuous-terrain-model-for-oceans-and-land-at-15-arc-second-interv) / [EMODnet](https://emodnet.ec.europa.eu/geonetwork/srv/api/records/324e3435-315f-4c68-b0e2-5bf222404769) / [GEBCO_2025](https://scholars.unh.edu/ccom/1753)
- ETOPO 2022（NOAA NCEI）は 15秒角の陸海統合全球地形、CC0-1.0、引用 DOI 10.25921/fd45-gt74 — [ETOPO 2022](https://doi.org/10.25921/Fd45-Gt74)
- ETOPO 2022 の 15秒角グリッドは GEBCO と機能的に同一格子だが元データ・処理が異なる — [ESSD 2025](https://essd.copernicus.org/articles/17/1835/2025/)

**Google Photorealistic 3D Tiles / Cesium**
- Map Tiles API ポリシー: 無許可のキャッシュ、データ抽出、オフライン利用を禁止。プロモーション動画は Street View 不可、30秒以内、アプリ機能紹介、"for promotional purposes only" 表記と Google Maps 帰属が条件 — [Map Tiles API Policies](https://developers.google.com/maps/documentation/tile/policies) （検索スニペット経由、原文未取得）
- Google FAQ: 3D 画像から計測値をプログラムで読み取り記録することは派生物として禁止 — [Google Cloud Blog FAQ](https://cloud.google.com/blog/products/maps-platform/commonly-asked-questions-about-our-recently-launched-photorealistic-3d-tiles)
- Photorealistic 3D Tiles のダウンロード・オフライン利用は規約違反 — [Cesium Community](https://community.cesium.com/t/how-can-i-download-photorealistic-3d-tiles-for-cesium-js-react-offline-self-hosted/26293)
- Cesium for Unreal で動画化すると Cesium ion と Google の2つのクレジットが出る。Cesium スタッフは「法的助言はできないが、動画でもロゴは必要と理解」 — [Cesium Community: Data attribution - Video rendering](https://community.cesium.com/t/data-attribution-video-rendering/42978)
- シネマティック用途では Google の規約がキャッシュをほぼ禁じるため選択肢が限られ、Google への直接相談が勧められた — [Cesium Community](https://community.cesium.com/t/google-photorealistic-3d-tiles-changed-over-time-is-there-any-way-to-lock-or-preserve-previous-data/44682)
- Photorealistic 3D Tiles は CesiumJS / Cesium for Unreal / Cesium for Unity / deck.gl で API キーにより表示可 — [Google: Photorealistic 3D Tiles](https://developers.google.com/maps/documentation/tile/3d-tiles)

**Google Earth Studio**
- 全ての利用で「Google Earth」と第三者画像提供者への帰属が必要、表示中は常に見えること。レンダ時に各フレームへクレジットを自動付与 — [Earth Studio Attribution](https://earth.google.com/studio/docs/attribution/)
- 帰属をクロップ・隠す、エンドクレジットへ移す、数秒でフェードアウトさせるのは不可 — [Google Brand Resource Center: Entertainment](https://about.google/brand-resource-center/guidance/entertainment)
- YouTube 等の個人・教育・エンタメ利用は許可申請不要（ガイドライン遵守と帰属が条件）。帰属なし利用のライセンスは提供していない — [Google Geo Guidelines](https://about.google/brand-resource-center/products-and-services/geo-guidelines/)
- 画像を大きく改変する場合は「シミュレーション/予測/フィクション」である明確な文脈が必要 — [Earth Studio Attribution](https://earth.google.com/studio/docs/attribution/) / [Google News Initiative](https://newsinitiative.withgoogle.com/resources/trainings/multimedia-storytelling/permissions-source-google-data)

**その他**
- [背景知識・未検証] 国土地理院 基盤地図情報 数値標高モデル: 5mメッシュ（航空レーザ等、都市部中心）と10mメッシュ（全国）、XML(JPGIS GML)配布、無料ユーザ登録でDL。地理院の「標高タイル」（PNG/TXT）は Web で直接取得可。
- [背景知識・未検証] OpenStreetMap は ODbL（「© OpenStreetMap contributors」表記）。Mapbox はスタイル・タイル利用で Mapbox ロゴ＋帰属表示が必要で、動画化は Mapbox 規約（静止画/動画の条件）要確認。deck.gl（MIT）は描画ライブラリでありデータライセンスは別。QGIS（GPL）・BlenderGIS（GPL アドオン）はツール自体のライセンスは出力映像に影響しない。

### Inferences
- **推奨構成（日本の地形・都市）**: 地形＝国土地理院 DEM（陸）＋ GEBCO/ETOPO（海）→ QGIS で切り出し・統合 → GeoTIFF をハイトマップに変換 → Blender（BlenderGIS か displacement）または three.js（PlaneGeometry の頂点変位）。建物＝PLATEAU（FBX/OBJ/glTF を SDK/Converter で出力 → Blender/Unity/Unreal、Web なら 3D Tiles を CesiumJS/three.js の 3D Tiles ローダ）。
- **Google 3D Tiles は避ける**のが無難: 動画は規約上「プロモ動画30秒」以外の扱いが不明確で、キャッシュ不可＝レンダリングの決定論性（同一映像の再生成）も保証されない。どうしても実写的な景観が必要なら Google Earth Studio（帰属常時表示が条件・改変時は「シミュレーション」明示）。
- 海面上昇シーン: ETOPO 2022（CC0）が最も条件が軽い。日本沿岸の精細さが必要なら陸は地理院 DEM。「出典: 国土地理院 基盤地図情報数値標高モデルを加工して作成 / NOAA ETOPO 2022」等を動画内と概要欄に。
- 渋谷の音響シミュ（PLATEAU）: LOD2 建物形状を簡略メッシュにして、Python の音線法/イメージソース法（例: pyroomacoustics は室内向けなので屋外はレイトレース自作）で計算 → 音圧マップを3D Tilesまたはテクスチャとして重畳。※屋外音響ライブラリは今回未調査。
- 測量法: YouTube 動画の挿入図として地理院地図・DEM を使う場合は「テレビ番組・書籍の挿入図」と同類として申請不要＋出典明示の扱いになると推測されるが、要原文確認。

### Gaps
- PLATEAU サイトポリシー原文（指定のクレジット文例、例「出典：国土交通省 PLATEAU（URL）」の正確な書式）は fetch 不可で未取得。
- Google Map Tiles API ポリシーの「video creation」節の全文は未取得（プロモ動画以外の動画、YouTube収益化動画の可否は不明）。
- GEBCO の正式ライセンス（パブリックドメインか CC BY 4.0 か）は記録間で矛盾。gebco.net の Terms of Use 原文確認が必要。
- 国土地理院の測量法承認が YouTube 収益化動画で必要になるかの明確な記述は見つからず。
- Mapbox・Cesium ion（Cesium World Terrain 等）の動画利用規約は今回未調査。
- PLATEAU の MVT 配信、G空間情報センターでの形式別配信状況は未確認。

---

## 6. 日本の公式ハザードデータ（南海トラフ/首都直下、J-SHIS、ハザードマップポータル）

### Takeaway
政府系サイトは多くが公共データ利用規約(PDL1.0)/政府標準利用規約（CC BY 4.0 互換）で「出典明示で商用可」だが、J-SHIS と内閣府の浸水想定データについて個別規約は今回確認できなかった。動画化前に各サイトの利用規約ページの確認が必須。

### Cited Findings
- PDL1.0: 別ルールのコンテンツを除き誰でも自由に利用でき商用可、出典記載必須（例: 「出典：D庁ウェブサイト(URL)、PDL1.0(URL)」） — [デジタル庁 公共データ利用規約 第1.0版](https://www.digital.go.jp/resources/open_data/public_data_license_v1.0)
- 加工時は加工した旨を記載し、政府が作成したかのように公表してはならない（総務省ビッグデータポータル規約の例） — [e-Stat ビッグデータ・ポータル 利用規約](https://www.e-stat.go.jp/bigdataportal/terms)
- 国土地理院コンテンツも PDL1.0 ベース（ハザードマップポータルは国土地理院運営） — [国土地理院コンテンツ利用規約](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html)

### Inferences
- [背景知識・未検証] 内閣府「南海トラフの巨大地震モデル検討会」は断層モデル・津波高・浸水域（10m/50mメッシュ等）を公開しており、2025年3月に被害想定が更新された。J-SHIS（防災科研）は確率論的地震動予測地図・表層地盤データを配信し API もある。ハザードマップポータル「重ねるハザードマップ」は洪水・津波・土砂のタイルを配信（一部は各自治体データで別規約の可能性）。
- 災害シミュ動画では「公式想定を可視化」と「自作シミュ（簡略）」を明確に区別し、公式データには出典＋「加工して作成」を表示。恐怖を煽る誤認を避ける注記（想定は最大クラス等）が信頼性にも効く。

### Gaps
- J-SHIS 利用規約、内閣府防災の南海トラフ/首都直下データ配布条件、重ねるハザードマップのタイル利用条件は検索でヒットせず未確認（bousai.go.jp / j-shis.bosai.go.jp を直接確認要）。
- 2025年の南海トラフ被害想定更新の詳細（公開データ形式）未確認。

---

## 7. 数学・解説系3D（Manim、Motion Canvas、matplotlib/Plotly）

### Takeaway
今回は検索予算の都合で未調査。以下は背景知識のみ。

### Cited Findings
- （今回ソース付きで確認できた情報なし）

### Inferences
- [背景知識・未検証] Manim Community（MIT）は ThreeDScene で3D曲面・ベクトル場・カメラ回転が可能、数式アニメに最適だが大量エージェントや大規模メッシュには不向き（Cairo/OpenGLレンダラ）。Motion Canvas（MIT、TypeScript）は2D中心でRemotionと競合関係。matplotlib/Plotly 3D はデータ確認・静的グラフ用途で、動画本編には Remotion/three.js で描き直す方が質が高い。
- 既に Remotion を使っているなら、数式は KaTeX/MathJax を Remotion 内で、3Dは @remotion/three（react-three-fiber）で統一し、Manim は数式変形アニメが主役の回だけ別素材として使うのが効率的。

### Gaps
- Manim Community / Motion Canvas の 2026 年時点の版・保守状況は未確認。
