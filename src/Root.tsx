import React from "react";
import { Composition, Folder } from "remotion";
import {
  CompilationComposer,
  getCompilationDurationFrames,
} from "./town/compilations/CompilationComposer";
import { VOL01_NAME_ROMANCE } from "./town/compilations/vol01-name-romance";
import { EpisodeComposer } from "./town/EpisodeComposer";
import { EP01_CONFIG, EP01_DURATION_FRAMES } from "./town/episodes/ep01-shared-letter/config";
import { CharacterShowcase } from "./town/render3d/CharacterShowcase";
import { DIMENSIONS, FPS } from "./town/theme";

const Ep01Short: React.FC = () => <EpisodeComposer episode={EP01_CONFIG} aspect="short" />;
const Ep01Wide: React.FC = () => <EpisodeComposer episode={EP01_CONFIG} aspect="wide" />;
const CompilationVol01: React.FC = () => <CompilationComposer config={VOL01_NAME_ROMANCE} />;
const CharacterMinato: React.FC = () => <CharacterShowcase preset="Minato" />;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Folder name="Episodes-Short-9x16">
        <Composition
          id="Ep01-Short"
          component={Ep01Short}
          durationInFrames={EP01_DURATION_FRAMES}
          fps={FPS}
          width={DIMENSIONS.short.width}
          height={DIMENSIONS.short.height}
        />
      </Folder>
      <Folder name="Episodes-Wide-16x9">
        <Composition
          id="Ep01-Wide"
          component={Ep01Wide}
          durationInFrames={EP01_DURATION_FRAMES}
          fps={FPS}
          width={DIMENSIONS.wide.width}
          height={DIMENSIONS.wide.height}
        />
      </Folder>
      <Folder name="Compilations-16x9">
        <Composition
          id="Compilation-Vol01"
          component={CompilationVol01}
          durationInFrames={getCompilationDurationFrames(VOL01_NAME_ROMANCE)}
          fps={FPS}
          width={DIMENSIONS.wide.width}
          height={DIMENSIONS.wide.height}
        />
      </Folder>
      <Folder name="Characters">
        <Composition
          id="Character-Minato"
          component={CharacterMinato}
          durationInFrames={120}
          fps={FPS}
          width={DIMENSIONS.wide.width}
          height={DIMENSIONS.wide.height}
        />
      </Folder>
    </>
  );
};
