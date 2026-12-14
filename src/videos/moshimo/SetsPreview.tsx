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
