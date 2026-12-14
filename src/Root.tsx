import { Composition, Folder } from "remotion";
import { CHECKOUT_DURATION, CheckoutVideo, SCENES } from "./videos/checkout/CheckoutVideo";
import { FPS, H, W } from "./videos/checkout/theme";
import { Actions, ACTIONS_DURATION, Faces, Lineup, Wardrobe } from "./videos/people/PeoplePreview";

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
        <Composition id="People-Lineup" component={Lineup} durationInFrames={90} fps={FPS} width={W} height={H} />
        <Composition id="People-Actions" component={Actions} durationInFrames={ACTIONS_DURATION} fps={FPS} width={W} height={H} />
        <Composition id="People-Wardrobe" component={Wardrobe} durationInFrames={90} fps={FPS} width={W} height={H} />
        <Composition id="People-Faces" component={Faces} durationInFrames={90} fps={FPS} width={W} height={H} />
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
