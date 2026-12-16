import React from "react";
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  interpolate,
  OffthreadVideo,
  Sequence,
  Series,
  staticFile,
} from "remotion";
import {
  LetterCardOverlay,
  NoteCounterBadge,
  StoryboardFallbackBg,
  WhiteFlashOverlay,
} from "./StoryCards";
import { SubtitleOverlay } from "./SubtitleOverlay";
import { Town3DScene } from "./render3d/Town3DScene";
import { FPS } from "./theme";
import { AspectMode, BgmMood, EpisodeConfig } from "./types";

const BGM_FILE: Record<Exclude<BgmMood, "silence">, string> = {
  melancholy: "audio/town/bgm_melancholy.wav",
  tension: "audio/town/bgm_tension.wav",
  warm: "audio/town/bgm_warm.wav",
};

type BgmSegment = {
  mood: BgmMood;
  from: number;
  duration: number;
};

/** 連続する同一ムードのカットを1本のBGMセグメントへ統合し、切れ目をなくす */
function buildBgmSegments(
  episode: EpisodeConfig,
  lines: EpisodeConfig["manifest"]["lines"],
): BgmSegment[] {
  const segs: BgmSegment[] = [];
  let cursor = 0;
  for (const line of lines) {
    const mood = episode.cuts[line.cutId]?.bgmMood ?? "melancholy";
    const last = segs[segs.length - 1];
    if (last && last.mood === mood) {
      last.duration += line.frames;
    } else {
      segs.push({ mood, from: cursor, duration: line.frames });
    }
    cursor += line.frames;
  }
  return segs;
}

export type EpisodeComposerProps = {
  episode: EpisodeConfig;
  aspect: AspectMode;
  trimOutroCut?: boolean;
};

export const EpisodeComposer: React.FC<EpisodeComposerProps> = ({
  episode,
  aspect,
  trimOutroCut = false,
}) => {
  const allLines = episode.manifest.lines;
  const lines = trimOutroCut && allLines.length > 1 ? allLines.slice(0, -1) : allLines;
  const bgmSegments = buildBgmSegments(episode, lines);

  // 2パス収録（short / wide）優先、未設定時は wide 素材を自動流用
  const footageRel =
    aspect === "short"
      ? (episode.footageFiles?.short ?? episode.footageFiles?.wide)
      : (episode.footageFiles?.wide ?? episode.footageFiles?.short);

  return (
    <AbsoluteFill style={{ backgroundColor: "#090D1C" }}>
      {/* 1. 背景映像レイヤー（Roblox Studio録画素材がある場合は全編通し再生） */}
      {footageRel ? (
        <OffthreadVideo
          src={staticFile(footageRel)}
          muted
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
        />
      ) : null}

      {/* 2. BGM レイヤー（ムード別に自動ループ＋クロスフェード・声より約16dB下） */}
      {bgmSegments.map((seg, idx) => {
        if (seg.mood === "silence") {
          return null;
        }
        return (
          <Sequence
            key={`${seg.mood}-${idx}`}
            from={seg.from}
            durationInFrames={seg.duration}
            layout="none"
          >
            <Audio
              src={staticFile(BGM_FILE[seg.mood])}
              loop
              volume={(f) =>
                0.22 *
                interpolate(
                  f,
                  [0, 14, Math.max(15, seg.duration - 18), seg.duration],
                  [0, 1, 1, 0],
                  { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
                )
              }
            />
          </Sequence>
        );
      })}

      {/* 3. カット単位の音声・SE・字幕・カード演出レイヤー */}
      <Series>
        {lines.map((line, i) => {
          const cutCfg = episode.cuts[line.cutId] ?? { bgmMood: "melancholy" as BgmMood };
          const isLastCut = i === lines.length - 1;
          return (
            <Series.Sequence
              key={line.cutId}
              name={`${line.cutId} (${line.beat})`}
              durationInFrames={line.frames}
            >
              {/* 録画素材未配置時は内蔵3D Roblox風レンダラー（未定義時のみストーリーボード）を表示 */}
              {!footageRel ? (
                episode.scenes3d?.[line.cutId] ? (
                  <Town3DScene
                    spec={episode.scenes3d[line.cutId]}
                    durationFrames={line.frames}
                    aspect={aspect}
                  />
                ) : (
                  <StoryboardFallbackBg
                    cutId={line.cutId}
                    beat={line.beat}
                    stageHint={cutCfg.stageHint}
                    bgmMood={cutCfg.bgmMood}
                  />
                )
              ) : null}

              {/* VOICEVOX ナレーション音声（実WAVがある場合のみ再生） */}
              {line.file ? (
                <Audio src={staticFile(`voice/${episode.id}/${line.file}`)} />
              ) : null}

              {/* 専用効果音キュー */}
              {(cutCfg.sfx ?? []).map((cue, sIdx) => (
                <Sequence
                  key={`${cue.name}-${sIdx}`}
                  from={Math.max(0, Math.round(cue.atSec * FPS))}
                  layout="none"
                >
                  <Audio
                    src={staticFile(`audio/town/${cue.name}.wav`)}
                    volume={cue.volume ?? 0.55}
                  />
                </Sequence>
              ))}

              {/* 折り紙メモ通数カウンター */}
              {cutCfg.noteCounter ? (
                <NoteCounterBadge
                  aspect={aspect}
                  from={cutCfg.noteCounter.from}
                  to={cutCfg.noteCounter.to}
                  unit={cutCfg.noteCounter.unit}
                  durationFrames={line.frames}
                />
              ) : null}

              {/* 101通目のメモ拡大カード */}
              {cutCfg.letterCard ? (
                <LetterCardOverlay
                  aspect={aspect}
                  title={cutCfg.letterCard.title}
                  body={cutCfg.letterCard.body}
                  startFrame={Math.round(cutCfg.letterCard.atSec * FPS)}
                  durationFrames={Math.round(cutCfg.letterCard.durationSec * FPS)}
                />
              ) : null}

              {/* 深夜0時・白い閃光 */}
              {cutCfg.whiteFlashAtSec !== undefined ? (
                <WhiteFlashOverlay triggerFrame={Math.round(cutCfg.whiteFlashAtSec * FPS)} />
              ) : null}

              {/* 字幕・ルール見出し・クレジット */}
              <SubtitleOverlay
                aspect={aspect}
                subtitle={line.subtitle}
                role={line.role}
                ruleHook={episode.ruleHook}
                showHookBanner={cutCfg.showHookBanner}
                locationLabel={cutCfg.locationLabel}
                credits={episode.manifest.credits}
                showCredits={isLastCut && !trimOutroCut}
              />
            </Series.Sequence>
          );
        })}
      </Series>
    </AbsoluteFill>
  );
};
