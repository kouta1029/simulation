import { Composition, Folder } from "remotion";
import { CHECKOUT_DURATION, CheckoutVideo, SCENES } from "./videos/checkout/CheckoutVideo";
import { FPS, H, W } from "./videos/checkout/theme";
import { TrafficTest3D } from "./videos/traffic/TrafficTest3D";
import * as Traffic from "./videos/traffic/theme";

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
      <Composition
        id="CheckoutShort"
        component={CheckoutVideo}
        durationInFrames={CHECKOUT_DURATION}
        fps={FPS}
        width={W}
        height={H}
      />
      <Composition
        id="TrafficTest3D"
        component={TrafficTest3D}
        durationInFrames={10 * Traffic.FPS}
        fps={Traffic.FPS}
        width={Traffic.W}
        height={Traffic.H}
      />
    </>
  );
};
