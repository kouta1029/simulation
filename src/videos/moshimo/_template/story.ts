// テンプレート確認用のサンプル台本（中身はダミー）。新しい動画はこのファイルをコピーして書き換える。
import { makeLook, randomLook } from "../../../lib/people/looks";
import { Story } from "../../../lib/moshimo/story";

export const story: Story = {
  id: "template",
  title: "もしも【〇〇】が\n△△したら？",
  situation: "平日の朝、あなたは会社にいる",
  choices: { A: "選択肢A", B: "選択肢B" },
  stamp: "オチ",
  ask: "あなたならどうする？",
  set: "office",
  cast: {
    you: { name: "あなた", look: makeLook("man"), at: [-0.8, 0.8], facing: 0.5 },
    mate: { name: "同僚", look: makeLook("woman", { hair: "bob", top: "suit", topColor: "#4A5568", bottom: "pants", bottomColor: "#4A5568" }), at: [0.8, 0.8], facing: -0.5 },
    boss: { name: "部長", look: randomLook("grandpa", 4), at: [-3.4, -1.2], facing: 1.2 },
  },
  beats: [
    { kind: "open", acts: { boss: { hide: true } } },
    { line: { who: "mate", text: "ねえ、ちょっと相談が…" }, thought: { who: "mate", text: "本当は言いたくない…" }, shot: { type: "two", a: "you", b: "mate" }, acts: { mate: { face: "worried" } } },
    { narration: "ここにナレーションが入る", shot: { type: "close", who: "you" }, acts: { you: { do: "think", face: "worried" } } },
    { kind: "choice", narration: "あなたなら、どっちを選ぶ？", shot: { type: "two", a: "you", b: "mate" }, acts: { you: { do: "crossarms", face: "normal" } } },
    { time: "1週間後", narration: "時間が飛んだあとの場面", shot: { type: "group", who: ["you", "mate", "boss"] }, acts: { boss: { hide: false, to: [0, -0.4], face: "angry" }, mate: { lookAt: "boss" }, you: { lookAt: "boss" } } },
    { line: { who: "boss", text: "これはどういうことだ！" }, acts: { boss: { do: "point", lookAt: "you" } } },
    { line: { who: "you", text: "す、すみません…" }, shot: { type: "over", from: "boss", to: "you" }, acts: { you: { do: "bow", face: "sad", lookAt: "boss" } } },
    { kind: "stamp", shot: { type: "group", who: ["you", "mate", "boss"] }, acts: { you: { do: "sad", face: "sad" }, mate: { do: "sad", face: "sad" }, boss: { do: "crossarms" } } },
    { kind: "ask", shot: { type: "wide" } },
  ],
};
