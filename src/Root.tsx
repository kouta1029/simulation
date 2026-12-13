import { Composition, Folder } from "remotion";
import { GpuCheck } from "./GpuCheck";
import { EXP001_DURATION, EXP001_SCENES, Exp001Video } from "./videos/exp001/Exp001Video";
import { EXP001_TEST_SECONDS, Exp001Test } from "./videos/exp001/Exp001Test";
import { SIMULOG_TEST_SECONDS, SimulogTest } from "./videos/simulog/SimulogTest";
import { FPS as SPACE_FPS, MOON_ORBIT_SECONDS, MoonOrbit } from "./videos/space/MoonOrbit";
import {
  CHECKOUT_DURATION,
  CheckoutVideo,
  SCENES,
} from "./videos/checkout/CheckoutVideo";
import { FPS, H, W } from "./videos/checkout/theme";
import { TrafficTest3D } from "./videos/traffic/TrafficTest3D";
import {
  SCENES as TRAFFIC_SCENES,
  TRAFFIC_DURATION,
  TrafficVideo,
} from "./videos/traffic/TrafficVideo";
import * as Traffic from "./videos/traffic/theme";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="GpuCheck"
        component={GpuCheck}
        durationInFrames={1}
        fps={30}
        width={1600}
        height={400}
      />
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
      <Folder name="Traffic-Scenes">
        {TRAFFIC_SCENES.map((s, i) => (
          <Composition
            key={s.name}
            id={`Traffic-${String(i + 1).padStart(2, "0")}-${s.name}`}
            component={s.C}
            durationInFrames={s.durationInFrames}
            fps={Traffic.FPS}
            width={Traffic.W}
            height={Traffic.H}
          />
        ))}
      </Folder>
      <Composition
        id="TrafficLong"
        component={TrafficVideo}
        durationInFrames={TRAFFIC_DURATION}
        fps={Traffic.FPS}
        width={Traffic.W}
        height={Traffic.H}
      />
      <Composition
        id="TrafficTest3D"
        component={TrafficTest3D}
        durationInFrames={10 * Traffic.FPS}
        fps={Traffic.FPS}
        width={Traffic.W}
        height={Traffic.H}
      />
      <Folder name="Exp001-Scenes">
        {EXP001_SCENES.map((s, i) => (
          <Composition
            key={s.name}
            id={`Exp001-${String(i + 1).padStart(2, "0")}-${s.name}`}
            component={s.C}
            durationInFrames={s.durationInFrames}
            fps={30}
            width={1920}
            height={1080}
          />
        ))}
      </Folder>
      <Composition
        id="Exp001Long"
        component={Exp001Video}
        durationInFrames={EXP001_DURATION}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="Exp001Test"
        component={Exp001Test}
        durationInFrames={EXP001_TEST_SECONDS * 30}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="SimulogTest"
        component={SimulogTest}
        durationInFrames={SIMULOG_TEST_SECONDS * 30}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="MoonOrbit"
        component={MoonOrbit}
        durationInFrames={MOON_ORBIT_SECONDS * SPACE_FPS}
        fps={SPACE_FPS}
        width={1920}
        height={1080}
      />
    </>
  );
};
