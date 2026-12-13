import { Composition, Folder } from "remotion";
import { CHECKOUT_DURATION, CheckoutVideo, SCENES } from "./videos/checkout/CheckoutVideo";
import { FPS, H, W } from "./videos/checkout/theme";
import { COIN_DURATION, COIN_SCENES, CoinVideo } from "./videos/coin/CoinVideo";
import { AIR_DURATION, AIR_SCENES, AirVideo } from "./videos/air/AirVideo";
import { EARTH_DURATION, EARTH_SCENES, EarthVideo } from "./videos/earth/EarthVideo";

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
      <Folder name="Coin-Scenes">
        {COIN_SCENES.map((s, i) => (
          <Composition
            key={s.name}
            id={`Coin-${i + 1}`}
            component={s.component}
            durationInFrames={s.durationInFrames}
            fps={FPS}
            width={W}
            height={H}
          />
        ))}
      </Folder>
      <Composition
        id="CoinShort"
        component={CoinVideo}
        durationInFrames={COIN_DURATION}
        fps={FPS}
        width={W}
        height={H}
      />
      <Folder name="Air-Scenes">
        {AIR_SCENES.map((s, i) => (
          <Composition
            key={s.name}
            id={`Air-${i + 1}`}
            component={s.component}
            durationInFrames={s.durationInFrames}
            fps={FPS}
            width={W}
            height={H}
          />
        ))}
      </Folder>
      <Composition
        id="AirShort"
        component={AirVideo}
        durationInFrames={AIR_DURATION}
        fps={FPS}
        width={W}
        height={H}
      />
      <Folder name="Earth-Scenes">
        {EARTH_SCENES.map((s, i) => (
          <Composition
            key={s.name}
            id={`Earth-${i + 1}`}
            component={s.component}
            durationInFrames={s.durationInFrames}
            fps={FPS}
            width={W}
            height={H}
          />
        ))}
      </Folder>
      <Composition
        id="EarthShort"
        component={EarthVideo}
        durationInFrames={EARTH_DURATION}
        fps={FPS}
        width={W}
        height={H}
      />
    </>
  );
};
