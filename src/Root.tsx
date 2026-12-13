import { Composition, Folder } from "remotion";
import { CHECKOUT_DURATION, CheckoutVideo, SCENES } from "./videos/checkout/CheckoutVideo";
import { FPS, H, W } from "./videos/checkout/theme";
import { COIN_DURATION, COIN_SCENES, CoinVideo } from "./videos/coin/CoinVideo";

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
    </>
  );
};
