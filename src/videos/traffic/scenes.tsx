import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  CompareCard,
  Dim,
  Headline,
  Hud,
  InfoCard,
  Legend,
  RingLabel,
  SimLabel,
  clamp,
} from "./components";
import { ChainChart, FlowChart, SpeedLines, TimeSpace } from "./charts";
import {
  ABSORBER_CAR,
  VOICE_CREDIT,
  absorberRun,
  carsRun,
  cleanRun,
  gapRun,
  mainRun,
  results,
} from "./data";
import {
  Cam,
  RingWorld,
  TrafficCanvas,
  orbitCam,
  ringStats,
  sampleAt,
} from "./RingRoad3D";
import { ABSORB_FROM, RingRun } from "./sim";
import { COLORS, fontFamily } from "./theme";

// 各シーン。時刻 t はすべてフレーム番号から決める

const useT = (t0: number, speed: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return { frame, t: t0 + (frame / fps) * speed, fps };
};

/** 指定した車を外側の斜め上から見るカメラ */
const carCam = (
  run: RingRun,
  t: number,
  car: number,
  dist: number,
  height: number,
): Cam => {
  const L = run.config.length;
  const R = L / (2 * Math.PI);
  const a = ((sampleAt(run, t)[car].x % L) / L) * Math.PI * 2;
  const p: [number, number, number] = [Math.cos(a) * R, 0, -Math.sin(a) * R];
  return {
    pos: [p[0] + Math.cos(a) * dist, height, p[2] - Math.sin(a) * dist],
    target: [p[0] * 0.8, 0, p[2] * 0.8],
  };
};

const lerpCam = (a: Cam, b: Cam, w: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * w) as [number, number, number],
  target: a.target.map((v, i) => v + (b.target[i] - v) * w) as [
    number,
    number,
    number,
  ],
});

/** 1つの道路を見せるシーンの共通部分 */
const OneRing: React.FC<{
  run: RingRun;
  t: number;
  cam: Cam;
  hud?: boolean;
  speedLabel?: string;
  highlight?: number;
  absorber?: boolean;
  gap?: number;
  tilt?: number; // 俯瞰のミニチュア風ぼかし（高品質モードのみ）
  children?: React.ReactNode;
}> = ({
  run,
  t,
  cam,
  hud = true,
  speedLabel,
  highlight,
  absorber,
  gap,
  tilt = 0.12,
  children,
}) => {
  const { width, height } = useVideoConfig();
  const s = ringStats(run, t);
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <TrafficCanvas width={width} height={height} cam={cam} tiltShift={tilt}>
        <RingWorld
          run={run}
          t={t}
          highlightCar={highlight}
          absorberCar={absorber ? ABSORBER_CAR : undefined}
          gapCar={gap}
        />
      </TrafficCanvas>
      <SimLabel />
      <Legend absorber={absorber} />
      {hud ? (
        <Hud t={t} mean={s.mean} stopped={s.stopped} speed={speedLabel} />
      ) : null}
      {children}
    </AbsoluteFill>
  );
};

/** 2つの道路を並べる */
const TwoRings: React.FC<{
  a: RingRun;
  b: RingRun;
  t: number;
  titleA: string;
  titleB: string;
  speedLabel: string;
  children?: React.ReactNode;
}> = ({ a, b, t, titleA, titleB, speedLabel, children }) => {
  const { width, height } = useVideoConfig();
  const sa = ringStats(a, t);
  const sb = ringStats(b, t);
  const cam: Cam = { pos: [0, 92, 118], target: [0, 0, 12], fov: 42 };
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <TrafficCanvas width={width} height={height} cam={cam} tiltShift={0.1}>
        <RingWorld run={a} t={t} offset={[-46, 0]} />
        <RingWorld run={b} t={t} offset={[46, 0]} />
      </TrafficCanvas>
      <SimLabel />
      <Legend />
      <div
        style={{
          position: "absolute",
          top: 40,
          right: 60,
          color: COLORS.sub,
          fontFamily,
          fontWeight: 700,
          fontSize: 28,
        }}
      >
        経過 {Math.max(0, Math.floor(t))}秒（{speedLabel}）
      </div>
      <RingLabel x={560} title={titleA} mean={sa.mean} stopped={sa.stopped} />
      <RingLabel x={1360} title={titleB} mean={sb.mean} stopped={sb.stopped} />
      {children}
    </AbsoluteFill>
  );
};

const overview = (frame: number, a0 = 0.9, rate = 0.0012) =>
  orbitCam(a0 + frame * rate, 84, 66);

// ---------------------------------------------------------------- 導入

export const Hook1: React.FC = () => {
  const { frame, t } = useT(150, 1.5);
  return (
    <OneRing
      tilt={0}
      run={mainRun()}
      t={t}
      cam={orbitCam(0.5 + frame * 0.002, 62, 26, [0, 0, -6])}
      speedLabel="1.5倍速"
    />
  );
};

export const Hook2: React.FC = () => {
  const { frame, t } = useT(5, 1);
  return (
    <OneRing
      run={mainRun()}
      t={t}
      cam={overview(frame)}
      highlight={t > 7 && t < 16 ? 0 : undefined}
      speedLabel="等速"
    >
      <Headline top={860} size={60} from={150}>
        <span style={{ color: COLORS.yellow }}>1.5秒</span>のブレーキ
      </Headline>
    </OneRing>
  );
};

export const Title: React.FC = () => {
  const { frame, t } = useT(160, 1);
  return (
    <OneRing
      run={mainRun()}
      t={t}
      cam={orbitCam(2.2 + frame * 0.0015, 90, 60)}
      hud={false}
    >
      <Dim opacity={0.55} />
      <Headline top={330} size={104}>
        なぜ、何もない道で
        <br />
        <span style={{ color: COLORS.red }}>渋滞</span>が起きるのか
      </Headline>
      <Headline top={640} size={44} color={COLORS.sub} from={10}>
        22台の交通シミュレーションで確かめる
      </Headline>
    </OneRing>
  );
};

export const Rules: React.FC = () => {
  const { frame, t } = useT(0, 0.5);
  const rules = [
    "1周230mの丸い道路に22台",
    "前の車と少し間をあけて走る",
    "前が遅くなったら0.3秒おくれてブレーキ",
    "追い越しはなし",
  ];
  return (
    <OneRing run={mainRun()} t={t} cam={overview(frame, 0.2)} hud={false}>
      <Dim opacity={0.35} />
      <div
        style={{
          position: "absolute",
          top: 230,
          left: 110,
          fontFamily,
          color: COLORS.text,
        }}
      >
        <div
          style={{
            fontSize: 44,
            fontWeight: 900,
            marginBottom: 20,
            color: COLORS.yellow,
          }}
        >
          ルール
        </div>
        {rules.map((r, i) => (
          <div
            key={r}
            style={{
              fontSize: 46,
              fontWeight: 800,
              marginBottom: 22,
              padding: "12px 28px",
              borderRadius: 18,
              background: "rgba(14,20,48,0.85)",
              opacity: interpolate(
                frame,
                [20 + i * 70, 30 + i * 70],
                [0, 1],
                clamp,
              ),
              translate: `${interpolate(frame, [20 + i * 70, 30 + i * 70], [-40, 0], clamp)}px 0`,
            }}
          >
            {i + 1}. {r}
          </div>
        ))}
      </div>
    </OneRing>
  );
};

export const RealExp: React.FC = () => {
  const { frame, t } = useT(4, 0.5);
  return (
    <OneRing run={mainRun()} t={t} cam={overview(frame, 1.2)} hud={false}>
      <Dim opacity={0.4} />
      <InfoCard
        lines={[
          "2008年、日本の研究チームが",
          <>
            本物の車<span style={{ color: COLORS.yellow }}>22台</span>で同じ実験
          </>,
        ]}
        sub="Sugiyama ほか（2008）New Journal of Physics 10, 033001"
      />
    </OneRing>
  );
};

// ---------------------------------------------------------------- ブロック1：何が起きたか

export const Start: React.FC = () => {
  const { frame, t } = useT(0, 0.9);
  return (
    <OneRing
      run={mainRun()}
      t={t}
      cam={overview(frame, 0.6)}
      speedLabel="等速"
    />
  );
};

export const Brake: React.FC = () => {
  const { frame, t } = useT(8.6, 0.55);
  const run = mainRun();
  const w = interpolate(frame, [0, 60], [0, 1], {
    ...clamp,
    easing: (x) => x * x * (3 - 2 * x),
  });
  const base = lerpCam(
    overview(0, 0.6 + 0.0012 * 300),
    carCam(run, t, 0, 34, 24),
    w,
  );
  // ブレーキの瞬間だけカメラを小さく揺らす（フレーム番号から決まる揺れ）
  const shake = interpolate(t, [10, 10.3, 11.8], [0, 0.35, 0], clamp);
  const cam: Cam = {
    ...base,
    pos: [
      base.pos[0] + Math.sin(frame * 1.7) * shake,
      base.pos[1] + Math.sin(frame * 2.3 + 1) * shake,
      base.pos[2] + Math.cos(frame * 1.3) * shake,
    ],
  };
  return (
    <OneRing
      tilt={0}
      run={run}
      t={t}
      cam={cam}
      highlight={0}
      speedLabel="スロー"
    >
      <Headline top={250} size={56} from={20}>
        ブレーキ1.5秒 → <span style={{ color: COLORS.yellow }}>時速6km</span>
        まで
      </Headline>
    </OneRing>
  );
};

export const Chain1: React.FC = () => {
  const { frame, fps, t } = useT(11, 0.5);
  return (
    <OneRing
      tilt={0}
      run={mainRun()}
      t={t}
      cam={carCam(mainRun(), t, 21, 40, 30)}
      hud={false}
    >
      <Dim opacity={0.35} />
      <ChainChart upto={interpolate(frame, [10, 8 * fps], [0, 10], clamp)} />
    </OneRing>
  );
};

export const Chain2: React.FC = () => {
  const { frame, fps, t } = useT(15, 0.5);
  return (
    <OneRing run={mainRun()} t={t} cam={overview(frame, 1.8)} hud={false}>
      <Dim opacity={0.35} />
      <ChainChart upto={interpolate(frame, [0, 6 * fps], [10, 22], clamp)} />
    </OneRing>
  );
};

export const Why: React.FC = () => {
  const { frame, fps } = useCurrentFrameFps();
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <SimLabel />
      <SpeedLines
        run={cleanRun()}
        progress={interpolate(frame, [10, 11 * fps], [0, 1], clamp)}
      />
    </AbsoluteFill>
  );
};

const useCurrentFrameFps = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return { frame, fps };
};

export const Grow: React.FC = () => {
  const { frame, t } = useT(14, 4);
  return (
    <OneRing
      run={mainRun()}
      t={t}
      cam={overview(frame, 2.4)}
      speedLabel="4倍速"
    />
  );
};

export const Wave: React.FC = () => {
  const { frame, t } = useT(150, 1);
  return (
    <OneRing
      run={mainRun()}
      t={t}
      cam={{ pos: [0, 112, 26], target: [0, 0, 2], fov: 42 }}
      speedLabel="等速"
    >
      <div
        style={{
          position: "absolute",
          top: 250,
          right: 70,
          width: 420,
          fontFamily,
          fontWeight: 900,
          fontSize: 40,
          lineHeight: 1.5,
          color: COLORS.text,
          textShadow: "0 3px 0 rgba(0,0,0,0.6)",
          opacity: interpolate(frame, [60, 75], [0, 1], clamp),
        }}
      >
        <div>
          <span style={{ color: COLORS.green }}>車</span>：反時計回りに進む ↺
        </div>
        <div style={{ opacity: interpolate(frame, [150, 165], [0, 1], clamp) }}>
          <span style={{ color: COLORS.red }}>渋滞</span>：時計回りに進む ↻
        </div>
      </div>
    </OneRing>
  );
};

export const TimeSpaceScene: React.FC = () => {
  const { frame, fps } = useCurrentFrameFps();
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <SimLabel />
      <TimeSpace
        run={mainRun()}
        tMax={70}
        progress={interpolate(frame, [0, 9 * fps], [0.05, 1], clamp)}
      />
    </AbsoluteFill>
  );
};

export const Result1: React.FC = () => {
  const { frame, t } = useT(200, 1);
  const b = results.base;
  return (
    <OneRing run={mainRun()} t={t} cam={overview(frame, 3)} hud={false}>
      <Dim opacity={0.55} />
      <CompareCard
        title="1.5秒のブレーキのあと（22台）"
        beforeLabel="ブレーキ前"
        afterLabel="渋滞したあと"
        rows={[
          {
            label: "平均の速さ",
            before: `${b.speedIdeal}km/h`,
            after: `${b.speed}km/h`,
          },
          {
            label: "止まっている時間",
            before: "0%",
            after: `${(b.stoppedShare * 100).toFixed(0)}%`,
          },
          {
            label: "1時間に通れる車",
            before: `${b.flowIdeal}台`,
            after: `${b.flow}台`,
            note: `${Math.round((1 - b.flow / b.flowIdeal) * 100)}%減`,
          },
        ]}
      />
    </OneRing>
  );
};

/** 問いかけ（暗くした道路の上に大きな文字） */
const Question: React.FC<{
  run: RingRun;
  t0: number;
  children: React.ReactNode;
}> = ({ run, t0, children }) => {
  const { frame, t } = useT(t0, 1);
  return (
    <OneRing run={run} t={t} cam={overview(frame, 4)} hud={false}>
      <Dim opacity={0.6} />
      <Headline top={420} size={92}>
        {children}
      </Headline>
    </OneRing>
  );
};

// ---------------------------------------------------------------- ブロック2：台数

export const Q2: React.FC = () => (
  <Question run={mainRun()} t0={230}>
    車が<span style={{ color: COLORS.green }}>少なかったら</span>？
  </Question>
);

export const Cars1: React.FC = () => {
  const { t } = useT(0, 1.2);
  return (
    <TwoRings
      a={carsRun(19)}
      b={carsRun(21)}
      t={t}
      titleA="19台"
      titleB="21台"
      speedLabel="1.2倍速"
    />
  );
};

export const Cars2: React.FC = () => {
  const { frame, fps, t } = useT(9, 4);
  const jc = results.jamCount;
  const show = interpolate(frame, [7 * fps, 7.5 * fps], [0, 1], clamp);
  return (
    <TwoRings
      a={carsRun(19)}
      b={carsRun(21)}
      t={t}
      titleA="19台"
      titleB="21台"
      speedLabel="4倍速"
    >
      <div
        style={{
          position: "absolute",
          top: 720,
          left: 640,
          right: 640,
          padding: "18px 30px",
          borderRadius: 24,
          background: "rgba(14,20,48,0.92)",
          border: "2px solid rgba(255,255,255,0.15)",
          fontFamily,
          color: COLORS.text,
          textAlign: "center",
          opacity: show,
        }}
      >
        <div style={{ fontSize: 30, color: COLORS.sub, fontWeight: 700 }}>
          10回ずつ試して、渋滞した回数
        </div>
        {jc
          .filter((j) => j.cars >= 19 && j.cars <= 21)
          .map((j, i) => (
            <div
              key={j.cars}
              style={{
                fontSize: 46,
                fontWeight: 900,
                opacity: interpolate(
                  frame,
                  [7.5 * fps + i * 25, 8 * fps + i * 25],
                  [0, 1],
                  clamp,
                ),
              }}
            >
              {j.cars}台：
              <span style={{ color: j.jams === 0 ? COLORS.green : COLORS.red }}>
                {j.jams}回
              </span>
              <span style={{ fontSize: 28, color: COLORS.sub }}>
                {" "}
                / {j.of}回
              </span>
            </div>
          ))}
      </div>
    </TwoRings>
  );
};

const FlowScene: React.FC<{
  upto: [number, number];
  ideal: [number, number];
  hl: [number, number];
}> = ({ upto, ideal, hl }) => {
  const { frame, fps } = useCurrentFrameFps();
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <SimLabel />
      <FlowChart
        upto={interpolate(frame, [0, 6 * fps], upto, clamp)}
        showIdeal={interpolate(frame, [0, 2 * fps], ideal, clamp)}
        highlight={interpolate(frame, [0, 1.5 * fps], hl, clamp)}
      />
    </AbsoluteFill>
  );
};

export const Flow1: React.FC = () => (
  <FlowScene upto={[10, 19]} ideal={[0, 0]} hl={[0, 0]} />
);
export const Flow2: React.FC = () => (
  <FlowScene upto={[19, 30]} ideal={[0, 1]} hl={[0, 1]} />
);
export const Flow3: React.FC = () => (
  <FlowScene upto={[30, 30]} ideal={[1, 1]} hl={[1, 1]} />
);

// ---------------------------------------------------------------- ブロック3：車間

export const Q3: React.FC = () => (
  <Question run={carsRun(19)} t0={120}>
    <span style={{ color: COLORS.yellow }}>運転の仕方</span>を変えたら？
  </Question>
);

export const Gap1: React.FC = () => {
  const { t } = useT(0, 1.5);
  return (
    <TwoRings
      a={gapRun(0.5)}
      b={gapRun(0.9)}
      t={t}
      titleA="車間0.5秒（詰める）"
      titleB="車間0.9秒（あける）"
      speedLabel="1.5倍速"
    />
  );
};

export const Gap2: React.FC = () => {
  const { t } = useT(18, 8);
  return (
    <TwoRings
      a={gapRun(0.5)}
      b={gapRun(0.9)}
      t={t}
      titleA="車間0.5秒（詰める）"
      titleB="車間0.9秒（あける）"
      speedLabel="8倍速"
    />
  );
};

export const Gap3: React.FC = () => {
  const { frame, t } = useT(250, 1);
  const g = results.gaps;
  const a = g.find((x) => x.T === 0.5)!;
  const b = g.find((x) => x.T === 0.9)!;
  return (
    <OneRing run={gapRun(0.9)} t={t} cam={overview(frame, 5)} hud={false}>
      <Dim opacity={0.55} />
      <CompareCard
        title="全員の車間を変えると（22台・5回の平均）"
        beforeLabel="0.5秒に詰める"
        afterLabel="0.9秒にあける"
        rows={[
          {
            label: "平均の速さ",
            before: `${a.speed}km/h`,
            after: `${b.speed}km/h`,
            good: true,
            note: "ほぼ同じ",
          },
          {
            label: "止まっている時間",
            before: `${(a.stoppedShare * 100).toFixed(0)}%`,
            after: `${(b.stoppedShare * 100).toFixed(0)}%`,
            good: true,
          },
        ]}
      />
    </OneRing>
  );
};

// ---------------------------------------------------------------- ブロック4：1台で消す

export const Q4: React.FC = () => (
  <Question run={mainRun()} t0={120}>
    <span style={{ color: COLORS.blue }}>たった1台</span>だけなら？
  </Question>
);

export const Abs1: React.FC = () => {
  const { frame, t } = useT(136, 0.9);
  const run = absorberRun();
  return (
    <OneRing
      tilt={0}
      run={run}
      t={t}
      cam={lerpCam(
        overview(frame, 1),
        carCam(run, t, ABSORBER_CAR, 40, 30),
        interpolate(frame, [0, 90], [0, 1], clamp),
      )}
      absorber
    >
      <Headline top={240} size={58} from={300}>
        前との間 0.8秒 → <span style={{ color: COLORS.blue }}>2.5秒</span>
      </Headline>
    </OneRing>
  );
};

export const Abs2: React.FC = () => {
  const { t } = useT(ABSORB_FROM, 1.5);
  const run = absorberRun();
  return (
    <OneRing
      tilt={0}
      run={run}
      t={t}
      cam={carCam(run, t, ABSORBER_CAR, 44, 34)}
      absorber
      gap={ABSORBER_CAR}
      speedLabel="1.5倍速"
    />
  );
};

export const Abs3: React.FC = () => {
  const { frame, t } = useT(ABSORB_FROM + 12, 6);
  const run = absorberRun();
  return (
    <OneRing
      run={run}
      t={t}
      cam={overview(frame, 2)}
      absorber
      gap={ABSORBER_CAR}
      speedLabel="6倍速"
    >
      <Headline top={760} size={80} from={150} color={COLORS.green}>
        渋滞が消えた
      </Headline>
    </OneRing>
  );
};

export const Abs4: React.FC = () => {
  const { frame, t } = useT(300, 1);
  const b = results.base;
  const o = results.oneAbsorber;
  return (
    <OneRing
      run={absorberRun()}
      t={t}
      cam={overview(frame, 2.6)}
      absorber
      hud={false}
    >
      <Dim opacity={0.55} />
      <CompareCard
        title="1台だけ車間を2.5秒にすると（22台・5回の平均）"
        beforeLabel="全員0.8秒"
        afterLabel="1台だけ2.5秒"
        rows={[
          {
            label: "平均の速さ",
            before: `${b.speed}km/h`,
            after: `${o.speed}km/h`,
            good: true,
          },
          {
            label: "止まっている時間",
            before: `${(b.stoppedShare * 100).toFixed(0)}%`,
            after: `${(o.stoppedShare * 100).toFixed(0)}%`,
            good: true,
          },
          {
            label: "1時間に通れる車",
            before: `${b.flow}台`,
            after: `${o.flow}台`,
            good: true,
          },
        ]}
      />
    </OneRing>
  );
};

export const Real: React.FC = () => {
  const { frame, t } = useT(240, 1);
  return (
    <OneRing
      run={absorberRun()}
      t={t}
      cam={overview(frame, 3.4)}
      absorber
      hud={false}
    >
      <Dim opacity={0.45} />
      <InfoCard
        lines={[
          "アメリカの実験でも",
          <>
            自動運転車<span style={{ color: COLORS.blue }}>1台</span>
            で渋滞の波が小さくなった
          </>,
        ]}
        sub="Stern ほか（2018）Transportation Research Part C 89, 205-221"
      />
    </OneRing>
  );
};

export const Advice: React.FC = () => {
  const { frame, t } = useT(250, 1);
  return (
    <OneRing
      tilt={0}
      run={absorberRun()}
      t={t}
      cam={orbitCam(4 + frame * 0.002, 60, 24, [0, 0, -4])}
      absorber
      hud={false}
    >
      <Headline top={250} size={64} from={30}>
        前にくっつかず、<span style={{ color: COLORS.blue }}>車間をあけて</span>
        ゆっくり
      </Headline>
    </OneRing>
  );
};

export const Next: React.FC = () => {
  const { frame, t } = useT(280, 1);
  return (
    <OneRing
      run={absorberRun()}
      t={t}
      cam={overview(frame, 4.5)}
      hud={false}
      absorber
    >
      <Dim opacity={0.6} />
      <Headline top={300} size={52} color={COLORS.sub}>
        次回
      </Headline>
      <Headline top={380} size={84}>
        高速道路の<span style={{ color: COLORS.yellow }}>ゆるい上り坂</span>で
        <br />
        なぜ渋滞が起きる？
      </Headline>
      <div
        style={{
          position: "absolute",
          top: 680,
          left: 0,
          right: 0,
          textAlign: "center",
          fontFamily,
          fontSize: 26,
          color: COLORS.sub,
          lineHeight: 1.6,
          opacity: interpolate(frame, [20, 30], [0, 1], clamp),
        }}
      >
        音声：{VOICE_CREDIT}
        {"\u3000"}／{"\u3000"}フォント：Noto Sans JP（SIL OFL）
        <br />
        運転モデル：IDM（Treiber ほか
        2000）に反応の遅れを加えた計算。現実の交通を正確に予測するものではありません。
      </div>
    </OneRing>
  );
};
