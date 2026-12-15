// 背景セットの確認用（動画には使わない）：人物が立つ・座る・歩く様子
import React from "react";
import { MoshimoVideo } from "../../lib/moshimo/MoshimoVideo";
import { Story } from "../../lib/moshimo/story";
import { makeLook, randomLook } from "../../lib/people/looks";
import { SET_LABELS, SetName } from "../../lib/sets";

const seats: Record<SetName, [number, number]> = { room: [-1.0, -2.4], office: [-1.6, -1.8], classroom: [2.6, 1.25] };

export const setStory = (set: SetName): Story => ({
  id: `set-${set}`,
  title: `背景セット【${SET_LABELS[set]}】`,
  situation: "確認用",
  choices: { A: "A", B: "B" },
  stamp: "確認",
  ask: "確認",
  set,
  cast: {
    a: { name: "A", look: makeLook("woman"), at: [-0.6, 0.9], facing: 0.4 },
    b: { name: "B", look: randomLook("boy", 2), at: [0.6, 1.0], facing: -0.4 },
    c: { name: "C", look: randomLook("man", 7), at: seats[set], facing: set === "office" ? Math.PI : 0 },
  },
  beats: [
    { seconds: 2.5, acts: { c: { do: "sit" } } },
    { seconds: 2.5, line: { who: "a", text: "セットの確認" }, shot: { type: "two", a: "a", b: "b" }, acts: { b: { to: [1.6, 0.2] } } },
  ],
});

export const SetPreview: React.FC<{ set: SetName }> = ({ set }) => <MoshimoVideo story={setStory(set)} />;

/** 感動ストーリー用の素材の確認（時代の家具・窓の色・持つ物・新しい表情と動作）。動画には使わない */
export const propsStory: Story = {
  series: "kandou",
  id: "props-check",
  title: "素材の確認",
  situation: "確認用",
  choices: { A: "", B: "" },
  stamp: "",
  ask: "確認",
  set: "room",
  props: [
    { type: "table", at: [0.05, 0.62] },
    { type: "chair", at: [-0.35, -0.05] },
    { type: "chair", at: [0.45, -0.05] },
    { type: "dishes", at: [0.05, 0.62] },
    { type: "notebook", at: [-0.35, 0.55] },
  ],
  cast: {
    kid: { name: "男の子", look: makeLook("boy", { cowlick: true, topColor: "#3E8ED0", top: "hoodie" }), at: [-0.35, -0.05] },
    dad: { name: "父", look: makeLook("man", { hair: "sidepart", top: "longsleeve", topColor: "#8C7B5A", scarf: "#D7263D", mole: true }), at: [0.45, -0.05] },
    you: { name: "あなた", look: makeLook("man", { cowlick: true, accentColor: "#3E8ED0" }), at: [1.5, 1.2] },
    old: { name: "おじいさん", look: makeLook("grandpa", { scarf: "#D7263D", mole: true }), at: [-1.6, 1.2] },
  },
  beats: [
    { kind: "open", seconds: 2, era: "past", clock: "7:30", acts: { kid: { do: "write", hold: "pencil", face: "worried" }, dad: { do: "sit", face: "happy" }, you: { do: "phone", face: "worried" }, old: { hold: "cane", face: "cry" } } },
    { seconds: 2, era: "now", clock: "17:30", acts: { kid: { do: "sit", hold: "none", face: "happy" }, you: { do: "crouch", face: "cry" }, old: { do: "holdhand", face: "happy" } } },
    { seconds: 2, clock: "21:00", acts: { you: { do: "carry", hold: "cup", face: "normal" }, old: { to: [-1.0, 1.6], speed: 0.35, do: "holdhand" } } },
    { seconds: 1.5, cut: true, shot: { type: "close", who: "old" }, acts: { old: { face: "cry" } } },
    { seconds: 1.5, cut: true, era: "past", shot: { type: "close", who: "dad" } },
    { seconds: 1.5, cut: true, shot: { type: "close", who: "kid" } },
    { seconds: 2.5, era: "now", clock: "7:50", shot: { type: "close", who: "you" }, acts: { you: { to: [-3.4, -2.0], hold: "phone", do: "phone" } } },
    { seconds: 2, era: "past", shot: { type: "wide" }, acts: { kid: { hide: true }, dad: { hide: true }, you: { to: [-3.2, 1.3] }, old: { to: [-2.6, 1.6] } } },
  ],
};
export const PropsPreview: React.FC = () => <MoshimoVideo story={propsStory} />;
