import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, interpolate, Series, staticFile, useCurrentFrame } from "remotion";
import { EpisodeComposer } from "../EpisodeComposer";
import { COLORS, fontFamily, FPS } from "../theme";
import { CompilationConfig } from "../types";

export function getEpisodeFrames(
  entry: CompilationConfig["entries"][number],
): number {
  const lines = entry.episode.manifest.lines;
  const used = entry.trimOutroCut && lines.length > 1 ? lines.slice(0, -1) : lines;
  return used.reduce((sum, l) => sum + l.frames, 0);
}

export function getCompilationDurationFrames(cfg: CompilationConfig): number {
  let total = cfg.introDurationFrames;
  for (const entry of cfg.entries) {
    total += getEpisodeFrames(entry);
    if (entry.interludeText && entry.interludeDurationFrames) {
      total += entry.interludeDurationFrames;
    }
  }
  if (cfg.epilogueTitle && cfg.epilogueDurationFrames) {
    total += cfg.epilogueDurationFrames;
  }
  return total;
}

export function computeChapters(cfg: CompilationConfig): Array<{ time: string; title: string }> {
  const fmt = (frames: number) => {
    const sec = Math.floor(frames / FPS);
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const chapters: Array<{ time: string; title: string }> = [{ time: "00:00", title: "オープニング" }];
  let cursor = cfg.introDurationFrames;

  for (const entry of cfg.entries) {
    chapters.push({ time: fmt(cursor), title: entry.chapterTitle });
    cursor += getEpisodeFrames(entry);
    if (entry.interludeText && entry.interludeDurationFrames) {
      cursor += entry.interludeDurationFrames;
    }
  }
  if (cfg.epilogueTitle && cfg.epilogueDurationFrames) {
    chapters.push({ time: fmt(cursor), title: cfg.epilogueTitle });
  }
  return chapters;
}

const TitleCard: React.FC<{
  kicker: string;
  title: string;
  body?: string;
  durationFrames: number;
}> = ({ kicker, title, body, durationFrames }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(
    frame,
    [0, 18, Math.max(20, durationFrames - 18), durationFrames],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  return (
    <AbsoluteFill
      style={{
        background: "radial-gradient(circle at 50% 35%, #202C52 0%, #090D1C 72%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        fontFamily,
        padding: 120,
        textAlign: "center",
        opacity,
      }}
    >
      <div
        style={{
          fontSize: 28,
          fontWeight: 700,
          color: COLORS.noahAmber,
          letterSpacing: "0.18em",
          marginBottom: 20,
        }}
      >
        {kicker}
      </div>
      <div style={{ fontSize: 64, fontWeight: 900, color: COLORS.ink, lineHeight: 1.3 }}>
        {title}
      </div>
      {body ? (
        <div
          style={{
            marginTop: 28,
            fontSize: 32,
            fontWeight: 500,
            color: COLORS.subInk,
            maxWidth: 1280,
            lineHeight: 1.6,
            whiteSpace: "pre-line",
          }}
        >
          {body}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

export const CompilationComposer: React.FC<{ config: CompilationConfig }> = ({ config }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#090D1C" }}>
      <Series>
        {/* 特番オープニング（案内人ノア） */}
        <Series.Sequence name="Compilation-Intro" durationInFrames={config.introDurationFrames}>
          <Audio src={staticFile("audio/town/lantern_bell.wav")} volume={0.55} />
          <Audio src={staticFile("audio/town/bgm_melancholy.wav")} volume={0.22} loop />
          <TitleCard
            kicker="町の記録係・ノア 特番セレクション"
            title={config.title}
            body={config.subtitle}
            durationFrames={config.introDurationFrames}
          />
        </Series.Sequence>

        {/* 各話本編（16:9 ネイティブ）＋ 幕間トーク */}
        {config.entries.map((entry, idx) => (
          <React.Fragment key={`${entry.episode.id}-${idx}`}>
            <Series.Sequence
              name={`Ep-${idx + 1}: ${entry.episode.id}`}
              durationInFrames={getEpisodeFrames(entry)}
            >
              <EpisodeComposer
                episode={entry.episode}
                aspect="wide"
                trimOutroCut={entry.trimOutroCut}
              />
            </Series.Sequence>

            {entry.interludeText && entry.interludeDurationFrames ? (
              <Series.Sequence
                name={`Interlude-${idx + 1}`}
                durationInFrames={entry.interludeDurationFrames}
              >
                <Audio src={staticFile("audio/town/lantern_bell.wav")} volume={0.45} />
                <TitleCard
                  kicker="ノアの記録メモ"
                  title={`第${idx + 1}話 完`}
                  body={entry.interludeText}
                  durationFrames={entry.interludeDurationFrames}
                />
              </Series.Sequence>
            ) : null}
          </React.Fragment>
        ))}

        {/* 総集編限定エピローグ（非真正コンテンツ対策・独自性担保） */}
        {config.epilogueTitle && config.epilogueDurationFrames ? (
          <Series.Sequence
            name="Compilation-Exclusive-Epilogue"
            durationInFrames={config.epilogueDurationFrames}
          >
            <Audio src={staticFile("audio/town/bgm_warm.wav")} volume={0.24} loop />
            <TitleCard
              kicker="総集編限定エピローグ"
              title={config.epilogueTitle}
              body={config.epilogueBody}
              durationFrames={config.epilogueDurationFrames}
            />
          </Series.Sequence>
        ) : null}
      </Series>
    </AbsoluteFill>
  );
};
