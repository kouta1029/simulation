import { GlbPreview } from "./videos/glb/GlbPreview";
import { GlbRigPreview } from "./videos/glb/GlbRigPreview";
import { GLB_DEMO_FRAMES, GlbDemo } from "./videos/glb/GlbDemo";
import { Composition, Folder } from "remotion";
import {
  CHECKOUT_DURATION,
  CheckoutVideo,
  SCENES,
} from "./videos/checkout/CheckoutVideo";
import { FPS, H, W } from "./videos/checkout/theme";
import { MoshimoVideo } from "./lib/moshimo/MoshimoVideo";
import { storyDuration } from "./lib/moshimo/story";
import { story as templateStory } from "./videos/moshimo/_template/story";
import { story as asakatsu } from "./videos/moshimo/asakatsu/story";
import { story as yukkuri } from "./videos/kandou/yukkuri/story";
import {
  PropsPreview,
  propsStory,
  SetPreview,
  setStory,
} from "./videos/moshimo/SetsPreview";
import {
  Actions,
  ACTIONS_DURATION,
  Faces,
  Lineup,
  Wardrobe,
} from "./videos/people/PeoplePreview";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Folder name="Checkout-Scenes">
        {SCENES.map((s, i) => (
          <Composition
            key={s.name}
            id={`Checkout-${i + 1}`}
            component={s.component}
            durationInFrames={s.durationInFrames}
            fps={FPS}
            width={W}
            height={H}
          />
        ))}
      </Folder>
      <Folder name="People">
        <Composition
          id="People-Lineup"
          component={Lineup}
          durationInFrames={90}
          fps={FPS}
          width={W}
          height={H}
        />
        <Composition
          id="People-Actions"
          component={Actions}
          durationInFrames={ACTIONS_DURATION}
          fps={FPS}
          width={W}
          height={H}
        />
        <Composition
          id="People-Wardrobe"
          component={Wardrobe}
          durationInFrames={90}
          fps={FPS}
          width={W}
          height={H}
        />
        <Composition
          id="People-Faces"
          component={Faces}
          durationInFrames={90}
          fps={FPS}
          width={W}
          height={H}
        />
        <Composition
          id="Block-Lineup"
          component={Lineup}
          defaultProps={{ style: "block" as const }}
          durationInFrames={90}
          fps={FPS}
          width={W}
          height={H}
        />
        <Composition
          id="Block-Actions"
          component={Actions}
          defaultProps={{ style: "block" as const }}
          durationInFrames={ACTIONS_DURATION}
          fps={FPS}
          width={W}
          height={H}
        />
        <Composition
          id="Block-Wardrobe"
          component={Wardrobe}
          defaultProps={{ style: "block" as const }}
          durationInFrames={90}
          fps={FPS}
          width={W}
          height={H}
        />
        <Composition
          id="Glb-Preview"
          component={GlbPreview}
          defaultProps={{ src: "models/characters/blue-hoodie.glb" }}
          durationInFrames={30}
          fps={FPS}
          width={W}
          height={H}
        />
        <Composition
          id="Glb-Rig"
          component={GlbRigPreview}
          durationInFrames={90}
          fps={FPS}
          width={W}
          height={H}
        />
        <Composition
          id="Glb-Demo"
          component={GlbDemo}
          durationInFrames={GLB_DEMO_FRAMES}
          fps={FPS}
          width={W}
          height={H}
        />
        <Composition
          id="Block-Faces"
          component={Faces}
          defaultProps={{ style: "block" as const }}
          durationInFrames={90}
          fps={FPS}
          width={W}
          height={H}
        />
      </Folder>
      <Folder name="Kandou">
        <Composition
          id="Kandou-Props"
          component={PropsPreview}
          durationInFrames={storyDuration(propsStory)}
          fps={FPS}
          width={W}
          height={H}
        />
        <Composition
          id="Kandou-Yukkuri"
          component={MoshimoVideo}
          defaultProps={{ story: yukkuri }}
          durationInFrames={storyDuration(yukkuri)}
          fps={FPS}
          width={W}
          height={H}
        />
      </Folder>
      <Folder name="Moshimo">
        <Composition
          id="Moshimo-Asakatsu"
          component={MoshimoVideo}
          defaultProps={{ story: asakatsu }}
          durationInFrames={storyDuration(asakatsu)}
          fps={FPS}
          width={W}
          height={H}
        />
        <Composition
          id="Moshimo-Template"
          component={MoshimoVideo}
          defaultProps={{ story: templateStory }}
          durationInFrames={storyDuration(templateStory)}
          fps={FPS}
          width={W}
          height={H}
        />
        {(["room", "office", "classroom"] as const).map((set) => (
          <Composition
            key={set}
            id={`Moshimo-Set-${set}`}
            component={SetPreview}
            defaultProps={{ set }}
            durationInFrames={storyDuration(setStory(set))}
            fps={FPS}
            width={W}
            height={H}
          />
        ))}
      </Folder>
      <Composition
        id="CheckoutShort"
        component={CheckoutVideo}
        durationInFrames={CHECKOUT_DURATION}
        fps={FPS}
        width={W}
        height={H}
      />
    </>
  );
};
