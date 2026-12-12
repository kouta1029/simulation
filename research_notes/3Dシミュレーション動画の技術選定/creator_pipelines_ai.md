# 参考クリエイターの制作パイプライン・AI支援3Dツール・ソロ制作者向けエンドツーエンド設計

調査日: 2026-12-12。凡例: **[検証済]** は一次ソースかそれに近い情報源で確認したもの。**[二次]** は第三者の記事やまとめ。**[未検証]** はソースURLを確認できなかった背景知識（Gapsセクションにも記載）。
環境上の制約: `support.google.com`（YouTubeヘルプ）と `www.remotion.dev` はこのセッションのネットワーク許可外で直接取得できませんでした。これらの内容は検索結果のスニペット経由です。

## Q1. 参考チャンネルの実際のツールスタック

### Takeaway
「実計算でシミュレーションする」系の成功チャンネルは、自作コードとゲームエンジン（Unity/Godot、Python製のManim）で**クリップを生成し**、編集・合成は別のNLEで行う。この2層構造が共通している。「AI生成で作ったように見えるチャンネル」（Zack D. Films風）とは制作実態が大きく違う。ただしMetaBallStudios、Code Bullet、日本のチャンネルについては一次ソースを確認できなかった。

### Cited Findings
**Primer（Justin Helps）**
- 初期はBlender 2.79のPython API（`primerpython`）で制作していた。READMEに「2.8+でAPIが変わった」とあり、さらに「過去動画のファイル構造はバラバラで、安定したワークフローに落ち着いていない」と本人が書いている [検証済] — [GitHub Helpsypoo/primerpython](https://github.com/Helpsypoo/primerpython)
- 現在の組織 `Primer-Learning` の公開リポジトリは3つ。`PrimerTools`（C#、129 stars、2026-10-02更新）、`RockPaperScissors`（C#、2024-05更新）、`translate`（TypeScript、2023-08更新） [検証済] — [GitHub Primer-Learning](https://github.com/Primer-Learning)
- PrimerToolsのREADMEでは本人が「他人が使えるように設計することは諦めた」と書いている。3Dモデルと"blob"モデルは別の非公開リポジトリにある。フォルダ構成は Animation / StateChangeAnimationSystem / Camera / Graph / Table / LaTeX / Simulation / Gestures / Environment / 2D / Photoshoot [検証済] — [GitHub PrimerTools](https://github.com/Primer-Learning/PrimerTools)
- 第三者のリポジトリが「Godotエンジンと、JustinがPrimer用シミュレーションのために作ったツール（PrimerTools）を探るリポジトリ」と説明している。PrimerToolsがGodot（C#）向けであることを示唆する [二次] — [GitHub danielvartan/primer](https://github.com/danielvartan/primer)
- 変遷はBlender → Unity → Godot(C#)と考えられる。Unity期の存在は背景知識のみで、今回ソースは確認できなかった [未検証]
- 要点: シミュレーション、グラフ、表、LaTeX、カメラ、アニメーションの状態遷移を**同一エンジン内で**コード駆動している。HUDやグラフもエンジン内で描く設計。

**AI Warehouse（Albert）**
- 3D環境と物理はUnity、「脳」はUnityのML-Agentsパッケージ。深層強化学習で、ボタンに到達するタスクからまず「ワーム歩き」を学び、直立歩行にはさらに長い訓練が必要だった [二次] — [Hackaday 2023-07-21](https://hackaday.com/2023/07/21/ai-learns-to-walk-in-3d-training-grounds)
- 作者のメモを転載したとされる記事によると、ネットワークは5層で、入力は四肢の位置と速度など。報酬は「胸が一定の高さにないと報酬なし」から「どちらかの足が接地していれば報酬」に変更。カメラの裏で約200体のAlbertを並列訓練していた [二次] — [thereflex.nl](https://thereflex.nl/posts/ai-warehouse-ai-learns-to-walk-deep-reinforcement-learning) / [multiplatform.ai](https://multiplatform.ai/?p=13066)
- ML-Agentsの公式ドキュメント（v4.0）は存在し、現行パッケージとして維持されている — [Unity Docs ML-Agents Overview](https://docs.unity3d.com/Packages/com.unity.ml-agents@4.0/manual/ML-Agents-Overview.html)

**Sebastian Lague（Coding Adventures）**
- 流体シミュレーション動画のリポジトリ `SebLague/Fluid-Sim` は Unity 2022.3製。SPHはMüller et al. 2003、Clavet et al. 2005を参照 [検証済] — [GitHub SebLague/Fluid-Sim](https://github.com/SebLague/Fluid-Sim)
- 動画は粒子ベースで、重力と衝突から段階的に作っていく構成 [二次] — [rosetta.to要約](https://rosetta.to/u/sebastianlague/coding-adventure-simulating-fluids)
- コンピュートシェーダーの使用はコードで直接確認していない [未検証]。最適化回の解説記事はある — [80.lv](https://80.lv/articles/coding-optimizing-a-real-time-fluid-simulation-in-unity)

**3Blue1Brown（Grant Sanderson）**
- 本人の公式レッスンによると、Manimは自作のPythonライブラリで、編集で使う各シーンはPythonのクラスとして書かれる。コードの一部だけを再実行して試せるワークフロー [検証済] — [3blue1brown.com Manim demo](https://www.3blue1brown.com/lessons/manim-demo/)
- 公式FAQ: 「Manimは個々のクリップを吐き出すツールにすぎず、後で編集でつなぐ。できることはなるべく従来の動画編集ソフトでやるべき」 [検証済] — [3blue1brown.com FAQ](https://3blue1brown.com/faq)
- 普段使っている編集ソフトの銘柄は確認できなかった [Gap]

**Kurzgesagt（2D、対比用）**
- Illustratorで描き、After Effectsでアニメーションし、最近はCinema 4Dも併用。1本あたり約200パネルを描き、パーツは数百から数千。AEでの作業はアニメーター2〜3人で8〜12週間。約9分の動画で最大1200時間 [二次] — [GIGAZINE（公式動画"How to Make a Kurzgesagt Video in 1200 Hours"の紹介）](https://gigazine.net/gsc_news/en/20200217-science-animation-making) / [rosetta.to](https://rosetta.to/u/kurzgesagt/how-to-make-a-kurzgesagt-video-in-1200-hours) / [Skillshare公式講座](https://www.skillshare.com/en/classes/Motion-Graphics-with-Kurzgesagt-%E2%80%93-Part-1/631970755)

**Zack D. Films**
- 本人による制作工程の一次情報は見つからなかった。出回っているのは「AIでZack D風を再現する」第三者のガイドばかり（文字起こし → GPTで画像プロンプト化 → 画像・動画生成AI） [二次] — [recapio要約](https://recapio.com/digest/how-to-make-zackdfilms-videos-with-ai-by-gentvid) / [cholyai](https://cholyai.beehiiv.com/p/how-to-recreate-zack-d-s-viral-youtube-videos-using-ai)
- 「アニメーター30人を含む50人超のチーム」という主張は二次要約にしかない。月収の推定も$300k〜$12Mと矛盾していて信頼できない [二次・矛盾あり] — [dicloak要約](https://dicloak.com/video-insights-detail/i-copied-a-youtube-channel-with-ai-3d-animation-tools)
- 注意: 「Zack D = AI制作」という認識は一次ソースで裏付けられていない。

**Google Earth Studio（RealLifeLore系の地図演出）**
- ブラウザ（デスクトップChrome）で動くキーフレームアニメーションツール。高解像度のJPEG連番を書き出す。プレビュー版のため利用申請が必要 [検証済] — [Google Earth Studio](https://www.google.com/earth/studio/) / [Best Practices](https://earth.google.com/studio/docs/best-practices/)
- 一般的な実務フローは「GES → After Effectsで合成」 — [Skillshareのワークフロー講座](https://www.skillshare.com/en/classes/how-to-create-a-cinematic-map-animation-with-google-earth-studio-and-adobe-after-effects/281783239)
- 商用ライセンスについては二次ブログに「Google Earth画像の商用ライセンスは提供されていない」とある。公式の帰属表示（attribution）ルールは未確認 [二次] — [martech.zone](https://martech.zone/google-earth/amp/)

**未確認（ソースを取得できず）**: MetaBallStudiosのツール（Blenderと推測されるが未確認。「(3D without AI)」というタイトル表記はユーザーの戦略ドキュメント由来）、Code Bullet（Processing/Java、後にUnityなどと言われるが未確認）、Real Civil Engineer（Cities: Skylinesのゲームプレイ動画。チャンネルの性質上ほぼ自明だが出典は取得できず）、RealLifeLoreのGEOlayers利用、物理エンジンくん、もしもの町の社会実験。

### Inferences
- 成功しているシミュレーション系チャンネルに共通するのは「**シミュレーション本体はコードで書き、可視化も同じ実行環境から決定論的に出力する**」こと。Primer（エンジン内でグラフやLaTeXまで描く）と3b1b（Pythonクラス＝シーン）はRemotionの「Reactコンポーネント＝シーン、frame→状態の純関数」と思想がほぼ同じ。ユーザーの既存スタックは方向性として正しい。
- PrimerがBlender Python → Godot C#へ移った経緯からは、汎用DCC（Blender）よりも**シミュレーション＋アニメーションの状態管理を自前で持てる実行環境**が長期的に効く、と読める（推論）。
- 3D演出が必要になったら、まず「Remotion＋React Three Fiber（three.js）」で同じTypeScriptのまま3D化する。本格的な流体や剛体破壊が必要なシーンだけBlender（またはGodot/Unity）から連番を書き出してRemotionで合成する。このハイブリッドが一人で回すには妥当。

### Gaps
- MetaBallStudios、Code Bullet、物理エンジンくん、もしもの町の社会実験、Real Civil Engineer、RealLifeLoreの一次ソース（インタビュー、FAQ、GitHub）は今回取得できなかった。
- PrimerのUnity期の時期と、Godotへ移った時期・理由（本人発言）は未確認。
- 3b1bが最終編集に使うNLEの銘柄は未確認。

## Q2. 合成・編集レイヤー（Remotion / AE / Resolve、中間フォーマット、fps、9:16）

### Takeaway
「生成エンジンでクリップや連番を出力 → NLEかコード合成で、HUD・グラフ・字幕・ナレーションを重ねる」が標準。ユーザーの場合は**Remotionを合成とマスタリングの中心**に置き、3D素材はアルファ付きの連番（PNG、または高品質ならEXR→PNGに変換）かProRes 4444で持ち込むのが一貫性・再現性ともに最適（推論。一部は未検証の背景知識）。

### Cited Findings
- 3b1bは「Manimはクリップ生成器で、編集はNLEで」と明言している（上記FAQ） — [3blue1brown.com FAQ](https://3blue1brown.com/faq)
- Kurzgesagtは素材をIllustratorで分割してAEに読み込み、リグを組んでアニメーションする（上記） — [GIGAZINE](https://gigazine.net/gsc_news/en/20200217-science-animation-making)
- Google Earth StudioはJPEG連番を出力する。つまり連番で合成ソフトに持ち込むのが前提の設計 — [Google Earth Studio](https://www.google.com/earth/studio/)
- Manimユーザーの事例: ナレーションを先に録音してKdenliveに取り込み、映像を合わせる [二次] — [dabnciencias blog](https://dabnciencias.github.io/posts/2023/8/blog-post-2)

### Inferences（背景知識に基づく。Remotion公式ドキュメントは取得できなかったので [未検証]）
- **Remotion内3D**: `@remotion/three`（React Three Fiber）を使い、`useFrame` ではなく `useCurrentFrame()` から状態を計算すれば決定論的にレンダリングできる。ヘッドレスChromeでのGL描画はCPU（SwiftShader）になりがちなので、`--gl=angle` などのGLバックエンド指定が要る場合がある [未検証]。
- **外部3Dの持ち込み**: Blenderからは「PNG 16bit RGBA連番」か「OpenEXR」で出力し、Remotion側は `<Img>`＋`staticFile()` で連番を読むか、ffmpegでProRes 4444（アルファ付き）/ WebM VP9（アルファ付き）にまとめて `<OffthreadVideo>` で読み込む。連番は途中で失敗しても再開でき、フレーム単位で差し替えられるので、長時間レンダリングに強い [未検証の一般的慣行]。
- **fps**: ナレーション主体の解説は30fpsで十分。60fpsはレンダリング時間が2倍になる。剛体破壊や高速な粒子運動など、動きが速く滑らかさが価値になるシーンだけ60fpsを検討する。シミュレーションのタイムステップは出力fpsと切り離し（サブステップ化）、出力fpsで間引く [推論]。
- **9:16**: 3Dでは縦長カメラ（センサーを縦に設定、例 1080x1920）で**別カメラ**として撮る。横長素材の中央クロップでは情報が失われる。HUDはショートでは上下のUI被り領域（上部のタイトル、下部のキャプションやボタン）を避け、中央付近に配置する [推論]。
- **DaVinci Resolve（Fusion）/ AE**: 手作業のエフェクトやカラーグレーディングでは強いが、ユーザーのようにデータ駆動のHUDやグラフを大量に作る場合は、Remotionの方が再生成・修正のコストが圧倒的に低い。Resolveは最終的な音声ミックスとグレーディング用の補助と位置づけるのが妥当 [推論]。

### Gaps
- Remotion公式の `@remotion/three` の制約（GLフラグ、透過動画の扱い）は、ネットワーク制限のため一次確認できていない。リポジトリに同梱の `remotion:remotion-docs` スキルで確認することを推奨。
- 参考チャンネルが実際にどの中間フォーマットを使っているかの一次情報はなし。

## Q3. AI支援3D・動画ツールの役割とYouTubeの開示ルール

### Takeaway
YouTubeの開示義務は**「リアルに見える、意味のある改変・合成コンテンツ」**に限られる。アニメーションのように明らかに非現実的なもの、軽微な編集、台本・サムネイル・字幕などの制作補助は対象外。ただし、実写と誤認しうる文脈（例: リアルな災害映像風）にAI生成映像を置くと開示が必要になる。収益化面では2025年7月に、YPPの「繰り返しコンテンツ」が「inauthentic content（量産・テンプレート型）」として明確化された。AIの使用そのものより量産性が問題とされている。

### Cited Findings
- 開示が必要なのは「リアルに見える、意味のある改変または合成コンテンツ」。軽微な編集は不要 — [YouTube Help: Disclosing use of altered or synthetic content](https://support.google.com/youtube/answer/14328491)（検索スニペット経由） / [YouTube公式ブログ 2024-03](https://blog.youtube/news-and-events/disclosing-ai-generated-content)
- 開示不要の例: アニメーションのように明らかに非現実的なもの（「ユニコーンに乗って幻想世界を駆ける」）、背景ぼかしやビンテージ風などの特殊効果フィルタ、生成AIによる構成案・台本・サムネイル・タイトル・インフォグラフィック・字幕作成など制作補助 — [YouTube Help](https://support.google.com/youtube/answer/14328491) / [YouTube Blog](https://blog.youtube/news-and-events/disclosing-ai-generated-content)
- ヘルプのミサイルの例: 完全なアニメーション動画の中のAI生成ミサイル描写は「非現実的」だが、実写と誤認されうる動画に置けば扱いが変わる — [YouTube Help](https://support.google.com/youtube/answer/14328491)（検索スニペット経由、原文未取得）
- 開示しても収益化停止やリーチ制限にはならない。誤認のおそれがあればYouTube側でラベルを付けることもある — [Android Central](https://androidcentral.com/apps-software/youtube-ai-synthetic-content-disclosure) / [9to5Google](https://9to5google.com/2024/03/18/youtube-altered-content-disclosure/)
- 2025年7月15日のYPP更新は新しいルールではなく既存ルールの明確化で、"repetitious content" が "inauthentic content" に統合された。例として「表面的な違いしかないナレーション付きストーリーを量産するチャンネル」「同じナレーションのスライドショー」が挙がっている — [TechCrunch 2025-07-09](https://techcrunch.com/2025/07/09/youtube-prepares-crackdown-on-mass-produced-and-repetitive-videos-as-concern-over-ai-slop-grows) / [Social Media Today](https://www.socialmediatoday.com/news/youtube-clarifies-monetization-update-inauthentic-repeated-content/752892/) / [Search Engine Journal](https://www.searchenginejournal.com/youtube-targets-mass-produced-content-in-monetization-update/550337/)
- 報道の解釈は割れている。プラットフォームからの禁止ではないとする記事と、YPPから外される可能性を強調する記事がある — [ghacks](https://www.ghacks.net/2025/07/15/youtube-wont-allow-inauthentic-videos-to-be-monetized-no-more-ai-trash/) / [Digiday](https://digiday.com/media/youtubes-ai-slop-crackdown-has-creators-concerned-marketers-cheering)

**AI 3D生成ツール（2026年時点）**
- 品質の評価は記事によって割れる。ある2026年の業界レポートは、テクスチャとPBR品質はHunyuan3D、速度はTripo、映画品質のヒーローアセットはRodin、と位置づけている。別のテストではRodinやTripoが1位 [二次・矛盾あり] — [3D AI Studio State of AI 3D 2026](https://3daistudio.com/state-of-ai-3d-generation-2026) / [3daistudio比較](https://www.3daistudio.com/blog/rodin-2-5-vs-tripo-vs-hunyuan-3d-comparison) / [Medium比較](https://medium.com/ideas-with-wings/best-ai-3d-model-generators-in-2026-tripo-ai-vs-meshy-rodin-kaedim-and-more-7eea7b05eb11)
- ライセンス:
  - Hunyuan3D 2.1はTencent独自のコミュニティライセンス。EU・英国・韓国では利用不可で、MAU 100万超は別途商用ライセンスが必要。1.0は非商用のみ [二次] — [cmarix](https://www.cmarix.com/blog/top-open-source-ai-models-for-3d-image-generation/)
  - Microsoft TRELLIS.2はMIT [二次]
  - Meshy無料枠の出力は個人・学術用途のみ [二次]
  - Rodin無料枠は透かし入りで非商用 [二次]
  - Tripoの無料枠がCC BY 4.0という主張は単一ソースのみ [二次・要確認]
  - 出典: [cmarix](https://www.cmarix.com/blog/top-open-source-ai-models-for-3d-image-generation/) / [sorceress.games](https://sorceress.games/blog/best-free-ai-3d-model-generator-honest-2026-picks) / [miralab（日本語、商用利用の違い）](https://miralab.co.jp/media/?p=126846)
- 本環境にはMeshyのスキル（生成、リギング、アニメーション）がすでに用意されている（セッションの利用可能スキル一覧より）。

### Inferences
- **AIが効く場面**（オーセンティシティを損なわない）:
  1. 小道具や背景アセット（車、建物、人型のモブ）の作成。シミュレーションの「計算」には関与しない
  2. 人型エージェントのリギングとモーション（Mixamo、Meshyのリギングやアニメーション）
  3. 台本の構成案、サムネイル案、字幕（YouTubeも開示不要と明記）
  4. コンセプト用の絵コンテ
- **AIが害になる場面**:
  1. 「津波が街を飲み込む」ようなリアルな災害映像を動画生成AI（Veo/Sora/Kling/Runway）で作る。開示が必要になり、誤情報リスクがあり、「実計算」というブランドとも矛盾する
  2. シミュレーション結果そのものをAI動画で代用する。チャンネルの差別化要因（実計算）が消える
  3. 同じテンプレートにナレーションを差し替えるだけの量産。inauthentic content判定のリスクがある
- 実務ルール案:
  - 概要欄に「シミュレーションは自作コードによる実計算。3Dモデルの一部はAI生成アセットを使用（動き・結果は計算）」のような**透明性の注記**を入れる。YouTubeの義務ではないが、ブランド上の防御になる
  - 様式化された（非フォトリアルな）見た目を保てば、YouTube上の開示義務も原則として発生しにくい
  - 「(3D without AI)」を名乗る場合は、AI生成アセットも使わない運用にするか、表記を「AIなし計算」に限定するなど、整合性を取る必要がある
- **ライセンス**は必ず有料プランの公式規約で確認する（収益化チャンネル＝商用利用）。日本在住であればHunyuan3Dの地域制限には直接該当しないが、規約は要確認。

### Gaps
- YouTubeヘルプの現行全文（2026年12月版）は直接取得できなかった。2025〜2026年に開示ルールが改訂されたかも未確認。
- Meshy/Tripo/Rodinの有料プランの商用条項、Veo/Sora/Kling/Runwayの最新の出力ライセンスとSynthID透かしの扱いは未調査。
- Mixamoの現状（2026年のサービス継続）は未確認。

## Q4〜Q6. ハードウェア・コスト、シーン別意思決定マトリクス、学習パス

### Takeaway
週1本（ロング1本＋ショート数本）のペースなら、**Remotion（2D/three.js）を主軸**にし、重い物理（流体、破壊）はBlenderとローカルGPU、または必要時だけクラウドGPUで済ませる構成が、コストと再現性のバランスで最適（推論）。このセクションの数値の多くは一次ソースで検証していない。

### Cited Findings
- Sebastian LagueのSPH流体はUnity上のリアルタイム実装で、論文ベースの自作 — [GitHub SebLague/Fluid-Sim](https://github.com/SebLague/Fluid-Sim)
- AI Warehouseは強化学習にUnity＋ML-Agentsを使い、同一環境を約200体並列で訓練していた [二次] — [thereflex.nl](https://thereflex.nl/posts/ai-warehouse-ai-learns-to-walk-deep-reinforcement-learning)
- Kurzgesagt級の手作業2Dは約9分で最大1200時間かかる。一人では不可能な規模 [二次] — [GIGAZINE](https://gigazine.net/gsc_news/en/20200217-science-animation-making)
- Google Earth Studioはブラウザ上で描画・書き出しをするため、専用GPU投資は不要 — [Google Earth Studio](https://www.google.com/earth/studio/)

### Inferences（推奨パイプラインと意思決定マトリクス。推論と背景知識）

**推奨パイプライン（compute → render → composite → narrate → export）**
1. **Compute（計算）**:
   - シミュレーションはTypeScriptかPythonで**オフライン実行**し、結果をフレームごとの状態としてJSON/Parquet/バイナリに保存する（seed固定、決定論的）
   - 重い計算（数万エージェント、SPH）はPython（NumPy/Numba/Taichi）かGodot/Unityで行う
   - 「計算ログ」を保存しておけば、「実計算」の証拠（GitHub公開も可）になる
2. **Render（描画）**:
   - (a) 2Dや軽量3DはRemotion内（Canvas/SVG/three.js）で、保存した状態を `useCurrentFrame()` で読んで描く
   - (b) 重い3DはBlender（Cycles/EEVEE）に状態をPythonで流し込み、PNGかEXRの連番で出力。ショート用の縦カメラは別に用意する
3. **Composite（合成）**:
   - Remotionで3D連番、HUD、グラフ、字幕、テロップを重ねる
   - ロングとショートは同じデータから別のComposition（1920x1080 / 1080x1920）として作る
4. **Narrate（ナレーション）**:
   - VOICEVOXで台本の各セグメントを合成し、音声の長さからシーンの尺を決める（ナレーション先行。3b1bユーザーの事例とも一致）
   - クレジット表記はVOICEVOXと各キャラクターの規約に従う
5. **Export（書き出し）**:
   - RemotionでH.264（またはProResで書き出して再エンコード）、30fps
   - アップロード時の確認項目: AI開示の要否、概要欄の計算手法の注記、使用アセットのライセンス

**意思決定マトリクス**

| シーン種別 | 推奨ツール | 理由 | 難易度/コスト |
|---|---|---|---|
| エージェント群（避難、渋滞、待ち行列、生態系） | TS/Pythonで計算 → Remotion 2Dまたはthree.jsのInstancedMesh | 既存スタックを流用でき、数千〜数万体まで対応。Primer型 | 低〜中 / GPU不要 |
| 剛体破壊（ビル倒壊、ドミノ） | Blender（Rigid Body / Cell Fracture）、またはGodot/Unity物理 → 連番 → Remotion | 物理エンジンの実計算で見栄えも良い | 中 / 中級GPU推奨 |
| 流体・津波 | Blender（Mantaflow、FLIP Fluids有料アドオン）、または自作SPH（Lague型） → 連番 | 実計算の流体は「AIなし」の訴求に直結する。ベイク時間が長い | 高 / VRAM・RAM多め、ベイク数時間〜 |
| 都市規模の災害 | 計算は簡略モデル（GIS＋自作）＋描画はBlender、またはthree.js＋OSMデータ（PLATEAUなど） | AI動画で代用すると開示と信頼性の問題が出る | 高 |
| 大きさ比較 | Blender（MetaBallStudios型と推定 [未検証]）またはthree.js | カメラの引きとスケール感が主役。物理計算は不要 | 中 |
| 解剖・生物 | 既存の3Dモデル（ライセンス確認）またはAI生成アセット＋Blender | 正確性が重要。AIアセットは監修が必要 | 中〜高 |
| 強化学習エージェント | Unity ML-Agents（AI Warehouse型）、またはPython（Gymnasium/MuJoCo）＋Blender描画 | 学習そのものが実計算になる | 高 / GPUがあると速い |
| グラフ・地図 | Remotion（D3/SVG、`remotion-maps`スキル）、Google Earth Studio（ライセンス注意） | データ駆動で修正が容易 | 低 |

**ハードウェアと時間の目安**（すべて [未検証] の一般論）
- Remotion 2DはCPUで並列レンダリングでき、GPUは不要。
- Blender Cyclesで1080p・1フレーム数十秒とすると、60秒×30fps＝1800フレームで十数時間になる。週1ペースならEEVEE中心にし、Cyclesはここぞのショットに限る。
- 流体ベイクは解像度次第で数時間〜1日。RTX 4070〜4080クラス（VRAM 12〜16GB）＋RAM 64GBが一人で流体まで扱う場合の現実的なライン。
- クラウドレンダーファーム（Blender対応のSheepIt（無料・共有）、商用ファーム）は、締切前のバースト用として使う。

**学習パス（Remotion/TS起点）**
1. Remotion＋`@remotion/three`（R3F）で、既存の待ち行列シミュレーションの3D版を作る（InstancedMesh、カメラワーク、縦横の2Composition）
2. シミュレーションの状態をJSONに出力し、Remotionと**Blender Python**の両方から読める共通データ形式にする
3. Blender基礎（カメラ、ライティング、EEVEE、連番出力）→ Rigid Body → Geometry Nodes（群衆やインスタンス）→ Mantaflow/FLIP
4. 必要になったらGodot（C#、PrimerToolsを参考）かUnity ML-Agentsで強化学習回を作る
5. AIアセット（Meshy等）は「背景オブジェクトの時短」に限定して導入し、ライセンスを台帳で管理する

### Gaps
- GPUの具体的なベンチマーク（Blender Open Data）、クラウドレンダーの料金、Remotion Lambdaのコストは今回取得していない。
- 参考チャンネルの実際のレンダリング時間や機材の一次情報はなし。
- 日本の地理データ（PLATEAU）を3D都市災害に使う場合のライセンスとワークフローは未調査。
