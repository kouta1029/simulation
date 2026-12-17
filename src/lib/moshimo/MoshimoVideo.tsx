// 台本（Story）を受け取って動画にする本体。
// 3Dの部屋と人物は1枚のキャンバスに通しで描き、カメラは beat ごとのショットへなめらかに動く。
import React from "react";
import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import {
  AbsoluteFill,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
} from "remotion";
import * as THREE from "three";
import { ease } from "../people/actions";
import { bodyOf, headHOf } from "../people/bodies";
import { Person } from "../people/Person";
import { SET_BG, SetScene } from "../sets";
import { Chair, Desk, Dishes, Notebook } from "../sets/furniture";
import { SEAT_H } from "../people/bodies";
import { Cam, mixCam, project, pushIn, Shot, shotCam } from "./camera";
import {
  actorsAt,
  beatAt,
  bgmLevel,
  clockAt,
  eraAt,
  firstSepia,
  partAt,
  sepiaAt,
  spotsAt,
  Story,
  storyDuration,
  Timed,
  timeBeats,
} from "./story";
import { H, W } from "./theme";
import {
  AskCard,
  Bubble,
  Caption,
  ChoiceCards,
  AskFree,
  Credits,
  MessageCard,
  Vignette,
  Stamp,
  Situation,
  TimeJump,
  TitleBar,
} from "./ui";

const MOVE = 14; // ショットが変わるときのカメラ移動 [フレーム]
const LOOP = 18; // 最後に冒頭の画面へ戻る [フレーム]

const CameraRig: React.FC<{ cam: Cam }> = ({ cam }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.position.set(...cam.pos);
  camera.fov = cam.fov;
  camera.updateProjectionMatrix();
  camera.lookAt(new THREE.Vector3(...cam.target));
  return null;
};

/** beat ごとのカメラ（ショットは書かなければ前の beat のまま） */
/** beat ごとのカメラとショット（ショットは書かなければ前の beat のまま） */
const beatCams = (story: Story, beats: Timed[]) => {
  let shot: Shot = { type: "wide" };
  return beats.map((b) => {
    shot = b.shot ?? shot;
    return { cam: shotCam(shot, spotsAt(story, beats, b.index)), shot };
  });
};
type BeatCam = ReturnType<typeof beatCams>[number];

const TIGHT = ["close", "over"];
/**
 * 前の画からカメラを動かさずに切り替える（カット）か。
 * 寄りの画（1人に寄る・肩ごし）が絡んで、見る相手が変わるときはカット。
 * 寄ったまま横に流すと、間の人物が一瞬で横切ってちらついて見えるため。
 */
const isCut = (prev: BeatCam, cur: BeatCam) => {
  if (!TIGHT.includes(prev.shot.type) && !TIGHT.includes(cur.shot.type))
    return false;
  const [a, b] = [prev.cam.target, cur.cam.target];
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 0.4;
};

const DRIFT = 0.05; // beat の間にゆっくり寄る量
const camAt = (
  beats: Timed[],
  bc: BeatCam[],
  frame: number,
  total: number,
): Cam => {
  const b = beatAt(beats, frame);
  const local = frame - b.start;
  const cams = bc.map((x) => x.cam);
  const start0 = pushIn(cams[0], -0.35);
  const drift = (i: number, l: number) =>
    beats[i].push !== undefined
      ? pushIn(cams[i], beats[i].push! * ease(l / beats[i].dur)) // 場面ごとの寄り（なめらかに）
      : pushIn(cams[i], DRIFT * Math.min(1, l / beats[i].dur));
  let cam: Cam;
  if (b.index === 0) {
    cam = mixCam(start0, cams[0], ease(local / b.dur)); // 冒頭：遠くから寄る
  } else {
    cam = drift(b.index, local);
    const prevEnd =
      b.index === 1 ? cams[0] : drift(b.index - 1, beats[b.index - 1].dur);
    if (b.time) {
      if (local < 8) cam = prevEnd; // 暗転のあいだに切り替える
    } else if (local < MOVE && !b.cut && !isCut(bc[b.index - 1], bc[b.index])) {
      cam = mixCam(prevEnd, cam, ease(local / MOVE));
    }
  }
  // 最後は冒頭と同じ画面へ戻ってループ
  const k = ease((frame - (total - LOOP)) / LOOP);
  return k > 0 ? mixCam(cam, start0, k) : cam;
};

export const MoshimoVideo: React.FC<{ story: Story }> = ({ story }) => {
  const frame = useCurrentFrame();
  const beats = timeBeats(story);
  const total = storyDuration(story);
  const cams = beatCams(story, beats);
  const cam = camAt(beats, cams, frame, total);
  const b = beatAt(beats, frame);
  const local = frame - b.start;
  const actors = actorsAt(story, beats, frame);
  const titleLines = story.title.split("\n").length;
  const kandou = story.series === "kandou";

  // タイトルの大きさ：冒頭は大きく、本編は小さく、最後にまた大きく（ループ）
  // タイトルを出す場面（ふつうは最初。感動ストーリーは冷たい冒頭のあとに置ける）
  const open = beats.find((x) => x.kind === "open") ?? beats[0];
  const openEnd = open.start + open.dur;
  const shrink = ease((frame - (openEnd - 10)) / 10);
  const regrow = ease((frame - (total - LOOP)) / LOOP);
  const big = Math.max(1 - shrink, regrow);
  const situation = Math.max(
    frame >= open.start ? 1 - ease((frame - (openEnd - 12)) / 8) : 0,
    regrow,
  );
  // 色味（思い出はセピア）。最後は冒頭の色味に戻してループ
  const sepiaNow = sepiaAt(beats, frame);
  const sepia = sepiaNow + (firstSepia(story.beats) - sepiaNow) * regrow;

  // 吹き出し：話している人の頭の上
  let bubble: React.ReactNode = null;
  if (b.line) {
    const a = actors.find((x) => x.key === b.line!.who);
    if (!a) throw new Error(`line: 登場人物 "${b.line.who}" がいません`);
    const top = a.head + headHOf(bodyOf(a.look)) / 2 + 0.12;
    const p = project(cam, [a.pos[0], top, a.pos[2]], W, H);
    // 同じ人の心の声があるときは、心の声を上・セリフをその下に並べる
    const below =
      b.thought?.who === b.line.who ? Math.max(p.y - 70, 288 + 300) + 185 : 0;
    bubble = (
      <Bubble
        x={p.x}
        y={p.y}
        name={story.cast[a.key].name}
        text={b.line.text}
        local={local - partAt(b, "l", b.time ? 30 : 0)}
        you={story.cast[a.key].name === "あなた"}
        minBottom={below}
      />
    );
  }
  // 心の声：同じ人のセリフがあればその上に重ね、少し遅れて出す
  let thought: React.ReactNode = null;
  if (b.thought) {
    const a = actors.find((x) => x.key === b.thought!.who);
    if (!a) throw new Error(`thought: 登場人物 "${b.thought.who}" がいません`);
    const top = a.head + headHOf(bodyOf(a.look)) / 2 + 0.12;
    const p = project(cam, [a.pos[0], top, a.pos[2]], W, H);
    const withLine = Boolean(b.line);
    thought = (
      <Bubble
        x={p.x}
        y={p.y}
        name={story.cast[a.key].name}
        text={b.thought.text}
        local={local - partAt(b, "t", (b.time ? 30 : 0) + (withLine ? 14 : 0))}
        thought
      />
    );
  }
  const textStart = partAt(b, "n", b.time ? 30 : 0); // 時間の見出しのあと、声と同時に字幕を出す

  return (
    <AbsoluteFill style={{ background: SET_BG[story.set] }}>
      {/* 3Dの層（いちばん下） */}
      <AbsoluteFill
        style={{
          zIndex: 0,
          filter:
            sepia > 0.001
              ? `sepia(${0.85 * sepia}) saturate(${1 - 0.25 * sepia}) brightness(${1 + 0.04 * sepia})`
              : undefined,
        }}
      >
        <ThreeCanvas
          width={W}
          height={H}
          camera={{ position: cam.pos, fov: cam.fov, near: 0.1, far: 200 }}
          gl={{ preserveDrawingBuffer: true, antialias: true }}
        >
          <CameraRig cam={cam} />
          {/* 感動ストーリーは少し暖かい光 */}
          <ambientLight
            intensity={1.5}
            color={kandou ? "#FFF1E0" : "#FFFFFF"}
          />
          <directionalLight
            position={[4, 8, 6]}
            intensity={2.0}
            color={kandou ? "#FFE6C7" : "#FFFFFF"}
          />
          <directionalLight position={[-5, 4, -2]} intensity={0.5} />
          <SetScene
            name={story.set}
            clock={clockAt(
              beats,
              b.time && local < 8 ? Math.max(0, b.index - 1) : b.index,
            )}
            era={eraAt(story.beats, b.index)}
          />
          {(story.props ?? [])
            .filter((p) => !p.era || p.era === eraAt(story.beats, b.index))
            .map((p, i) => {
              const at: [number, number, number] = [p.at[0], 0, p.at[1]];
              const r = p.facing ?? 0;
              switch (p.type) {
                case "table":
                  return (
                    <Desk key={i} p={at} r={r} w={1.5} d={0.75} h={0.58} />
                  );
                case "chair":
                  return <Chair key={i} p={at} r={r} h={SEAT_H} />;
                case "dishes":
                  return <Dishes key={i} p={at} r={r} h={0.58} />;
                case "notebook":
                  return <Notebook key={i} p={at} r={r} h={0.58} />;
              }
            })}
          {actors
            .filter((a) => !a.hide)
            .map((a, i) => (
              <Person
                key={a.key}
                look={a.look}
                pose={a.pose}
                expression={a.face}
                faceAge={a.faceAge}
                position={a.pos}
                facing={a.facing}
                frame={frame}
                seed={i * 13 + 5}
                spoon={a.spoon}
                hold={a.hold}
              />
            ))}
        </ThreeCanvas>
        <Vignette amount={sepia} />
      </AbsoluteFill>
      {/* 文字の層（必ず3Dより上。並列で書き出すと3Dが上に重なることがあったため、層を分けて zIndex を付ける） */}
      <AbsoluteFill style={{ zIndex: 10 }}>
        {/* 感動ストーリーはタイトルを冒頭だけ出す（本編中は小さな見出しも出さない） */}
        {kandou ? (
          b.kind === "open" || regrow > 0 ? (
            <TitleBar
              title={story.title}
              big={1}
              opacity={b.kind === "open" ? 1 - shrink : regrow}
            />
          ) : null
        ) : b.kind !== "stamp" && b.kind !== "ask" ? (
          <TitleBar title={story.title} big={big} />
        ) : null}
        {b.kind === "ask" && !kandou ? (
          <TitleBar title={story.title} big={regrow} />
        ) : null}
        <Situation
          text={story.situation}
          opacity={situation}
          titleLines={titleLines}
        />
        {bubble}
        {thought}
        {b.narration && b.kind !== "ask" ? (
          <Caption text={b.narration} local={local - textStart} />
        ) : null}
        {b.kind === "choice" ? (
          <ChoiceCards A={story.choices.A} B={story.choices.B} local={local} />
        ) : null}
        {b.time ? <TimeJump text={b.time} local={local} /> : null}
        {b.kind === "stamp" ? <Stamp text={story.stamp} local={local} /> : null}
        {b.kind === "message" && b.message ? (
          <MessageCard
            text={b.message}
            local={local - partAt(b, "m", 10) + 10}
          />
        ) : null}
        {b.kind === "ask" && kandou ? (
          <AskFree ask={story.ask} local={local} fadeOut={regrow} />
        ) : null}
        {b.kind === "ask" && !kandou ? (
          <AskCard
            ask={story.ask}
            A={story.choices.A}
            B={story.choices.B}
            local={local}
            fadeOut={regrow}
          />
        ) : null}
        {story.voice ? (
          <Credits
            names={story.voice.credits}
            opacity={b.kind === "ask" ? 1 - regrow : 0}
          />
        ) : null}
      </AbsoluteFill>
      {/* 声（ナレーション・セリフ・心の声） */}
      {beats.flatMap((x) =>
        x.parts.map((p) => (
          <Sequence
            key={`${x.index}-${p.file}`}
            from={x.start + p.at}
            durationInFrames={p.frames + 2}
            layout="none"
          >
            <Audio src={staticFile(p.file)} />
          </Sequence>
        )),
      )}
      {/* 音：BGM（ループ）と効果音 */}
      <Audio
        src={staticFile(
          kandou ? "audio/kandou/bgm.wav" : "audio/moshimo/bgm.wav",
        )}
        loop
        volume={(f) =>
          (kandou ? 0.2 : story.voice ? 0.14 : 0.22) *
          bgmLevel(beats, f) *
          interpolate(f, [0, 6, total - 12, total], [0.7, 1, 1, 0.7], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        }
      />
      {beats.map((x) => (
        <React.Fragment key={x.index}>
          {/* スプーンが床に落ちる音（落とす動作の15フレーム目） */}
          {Object.values(x.acts ?? {}).some((a) => a.do === "drop") ? (
            <Sequence from={x.start + 15} durationInFrames={30} layout="none">
              <Audio src={staticFile("audio/kandou/clink.wav")} volume={0.8} />
            </Sequence>
          ) : null}
          {x.sfx?.includes("ring") ? (
            <Sequence from={x.start} durationInFrames={75} layout="none">
              <Audio src={staticFile("audio/kandou/ring.wav")} volume={0.4} />
            </Sequence>
          ) : null}
          {x.sfx?.includes("clock") ? (
            <Sequence from={x.start} durationInFrames={x.dur} layout="none">
              <Audio
                src={staticFile("audio/kandou/clock.wav")}
                loop
                volume={0.5}
              />
            </Sequence>
          ) : null}
          {x.time ? (
            <Sequence from={x.start} durationInFrames={30} layout="none">
              <Audio
                src={staticFile("audio/moshimo/swoosh.wav")}
                volume={0.5}
              />
            </Sequence>
          ) : null}
          {x.line ? (
            <Sequence
              from={x.start + partAt(x, "l", x.time ? 30 : 0)}
              durationInFrames={15}
              layout="none"
            >
              <Audio
                src={staticFile("audio/moshimo/pop.wav")}
                volume={kandou ? 0.12 : 0.35}
              />
            </Sequence>
          ) : null}
          {x.thought ? (
            <Sequence
              from={
                x.start + partAt(x, "t", (x.time ? 30 : 0) + (x.line ? 14 : 0))
              }
              durationInFrames={15}
              layout="none"
            >
              <Audio
                src={staticFile("audio/moshimo/pop.wav")}
                volume={0.2}
                playbackRate={0.8}
              />
            </Sequence>
          ) : null}
          {x.kind === "choice" || (x.kind === "ask" && !kandou)
            ? [4, 14].map((d) => (
                <Sequence
                  key={d}
                  from={x.start + d + (x.kind === "ask" ? 6 : 0)}
                  durationInFrames={10}
                  layout="none"
                >
                  <Audio
                    src={staticFile("audio/moshimo/tick.wav")}
                    volume={0.45}
                  />
                </Sequence>
              ))
            : null}
          {x.kind === "stamp" ? (
            <Sequence from={x.start + 5} durationInFrames={30} layout="none">
              <Audio src={staticFile("audio/moshimo/stamp.wav")} volume={0.7} />
            </Sequence>
          ) : null}
        </React.Fragment>
      ))}
    </AbsoluteFill>
  );
};
