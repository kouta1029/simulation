// 台本の形と、台本から「いつ・誰が・どこで・何をしているか」を計算する部分。
// 1本の動画＝1つの Story。データだけを書けば、MoshimoVideo が動画にする。
import {
  Action,
  actionPose,
  ARMS_WHILE_WALKING,
  blendPose,
  ease,
  Pose,
  walkWith,
} from "../people/actions";
import { HoldItem } from "../people/Person";
import { bodyOf, headHOf, heightOf, SEAT_H } from "../people/bodies";
import { Expression } from "../people/Face";
import { Look } from "../people/looks";
import { Era, SetName } from "../sets";
import { Shot, Spot } from "./camera";
import { FPS } from "./theme";

export type Actor = {
  look: Look;
  name: string; // 吹き出しに出す名前（「あなた」「同僚」など）
  at: [number, number]; // 最初の立ち位置 [x, z]
  facing?: number; // 最初の向き [rad]（0=カメラ側）
  spoon?: boolean; // 最初からスプーンを持っている
};

/** 1つの beat での、1人ぶんの指示（書かなかった項目は前の beat のまま） */
export type Act = {
  do?: Action; // 動作（書かなければ「立つ」。話している人は自動で「話す」）
  face?: Expression;
  to?: [number, number]; // ここへ歩いて移動する
  facing?: number; // 向き
  lookAt?: string; // この人の方を向く
  hide?: boolean; // 画面から消す
  spoon?: "hand" | "none"; // スプーンを持たせる／なくす
  pick?: string; // この人の落としたスプーンを拾って返す（do: "pickup" と一緒に使う）
  hold?: HoldItem; // 右手に持つ物（phone・cup・pencil・cane。none で手放す）。書かなければ前の場面のまま
  speed?: number; // 歩く速さの倍率（1＝ふつう、0.35＝とてもゆっくり）
  at?: [number, number]; // 歩かずに、この位置へ瞬間移動（場面が飛んだとき）
};

export type Beat = {
  kind?: "open" | "choice" | "story" | "stamp" | "ask" | "message";
  message?: string; // kind: "message" のカードの文（手書き風。ナレーションが読む）
  tint?: "sepia" | "none"; // 画面の色味（思い出はセピア）。書かなければ前の beat のまま
  era?: Era; // 部屋の家具の時代（past＝40年前、now＝今）。書かなければ前の beat のまま
  cut?: boolean; // 前の場面から、色味とカメラをなめらかに変えずにパッと切り替える
  narration?: string; // ナレーション（字幕）
  line?: { who: string; text: string; voice?: VoiceTune }; // セリフ（吹き出し）
  thought?: { who: string; text: string; voice?: VoiceTune }; // 心の声（雲形の吹き出し。口は動かない）
  push?: number; // この場面のあいだにカメラが寄る量（0.3＝3割寄る。書かなければほんの少し）
  delay?: number; // 声・字幕・吹き出しを出すまでの待ち時間 [秒]（効果音を先に聞かせたいときなど）
  bgm?: "off" | "on"; // BGM を止める（すっと消えて無音の間）／再び流す（ゆっくり戻す）。書かなければ前のまま
  sfx?: ("ring" | "clock")[]; // 効果音：ring＝電話のコール音（場面の頭）、clock＝時計の秒針（場面のあいだずっと）
  time?: string; // 「1週間後」など。beat の最初に大きく出す
  clock?: string; // 壁の時計の時刻「7:30」（書かなければ前の beat のまま）
  shot?: Shot; // カメラ（書かなければ前の beat のまま。最初は全体）
  acts?: Record<string, Act>;
  seconds?: number; // 長さを手で決める（書かなければ文字数から見積もる）
};

/** セリフごとの声の演技（scripts/moshimo_voice.py が使う）。speed＝話速、pitch＝高さ、intonation＝抑揚、tailDown＝語尾を下げる */
export type VoiceTune = {
  speed?: number;
  pitch?: number;
  intonation?: number;
  tailDown?: boolean;
};

/** 声（scripts/moshimo_voice.py が作る manifest.json） */
export type VoicePart = {
  part: "title" | "n" | "l" | "t" | "stamp" | "ask" | "m";
  file: string;
  sec: number;
  who: string | null;
};
export type VoiceManifest = {
  voices: Record<string, string>;
  narrator: string;
  credits: string[];
  beats: VoicePart[][];
};

/** シリーズ：moshimo＝「もしも〜」（皮肉なオチ・A/B）、kandou＝感動ストーリー（メッセージカード・自由な問いかけ） */
export type Series = "moshimo" | "kandou";

/** セットに置く小物（家具） */
export type Prop = {
  type: "table" | "chair" | "dishes" | "notebook";
  at: [number, number];
  facing?: number;
  era?: Era;
};

export type Story = {
  series?: Series;
  props?: Prop[];
  id: string;
  title: string; // 【】で囲んだ部分がキーワードの色になる
  situation: string; // タイトルの下の1行（あなた視点）
  choices: { A: string; B: string };
  stamp: string; // オチのハンコの文字
  ask: string; // 締めの問いかけ
  set: SetName;
  cast: Record<string, Actor>;
  beats: Beat[];
  voice?: VoiceManifest; // 声（なければ字幕と吹き出しだけ）
};

// ---------- 長さ ----------

const CHARS_PER_SEC = 7; // 読み上げの速さの目安（声ができたら音声の長さに置きかえる）
const MIN_SEC: Record<NonNullable<Beat["kind"]>, number> = {
  open: 3.0,
  choice: 3.0,
  story: 1.6,
  stamp: 2.4,
  ask: 3.6,
  message: 4.0,
};
const TIME_JUMP_SEC = 1.0;

const textOf = (b: Beat) =>
  (b.narration ?? "") +
  (b.line?.text ?? "") +
  (b.thought?.text ?? "") +
  (b.message ?? "");

const GAP = 6; // 声と声のあいだ [フレーム]
const TAIL = 0.6; // 最後の声のあとの余白 [秒]

/** beat の中で、声（と字幕・吹き出し）が始まるフレーム */
const textStartOf = (b: Beat) =>
  Math.round((b.delay ?? 0) * FPS) +
  (b.time ? 30 : 0) +
  (b.kind === "stamp"
    ? 5
    : b.kind === "open"
      ? 6
      : b.kind === "ask"
        ? 4
        : b.kind === "message"
          ? 10
          : 0);

export type TimedPart = VoicePart & { at: number; frames: number };

const placeParts = (b: Beat, parts: VoicePart[]): TimedPart[] => {
  let at = textStartOf(b);
  return parts.map((p) => {
    const frames = Math.ceil(p.sec * FPS);
    const r = { ...p, at, frames };
    at += frames + GAP;
    return r;
  });
};

export const beatFrames = (b: Beat, parts?: TimedPart[]) => {
  const kind = b.kind ?? "story";
  if (b.seconds) return Math.ceil(b.seconds * FPS);
  if (parts && parts.length > 0) {
    const last = parts[parts.length - 1];
    const end = last.at + last.frames + TAIL * FPS;
    return Math.ceil(Math.max(MIN_SEC[kind] * FPS + textStartOf(b), end));
  }
  const read =
    textOf(b).replace(/[、。！？!?「」…\s]/g, "").length / CHARS_PER_SEC + 0.6;
  const sec = Math.max(MIN_SEC[kind], read) + (b.time ? TIME_JUMP_SEC : 0);
  return Math.ceil(sec * FPS);
};

export type Timed = Beat & {
  start: number;
  dur: number;
  index: number;
  parts: TimedPart[];
};

export const timeBeats = (s: Story): Timed[] => {
  if (s.voice && s.voice.beats.length !== s.beats.length)
    throw new Error(
      `声の数（${s.voice.beats.length}）と場面の数（${s.beats.length}）が違います。声を作り直してください`,
    );
  let t = 0;
  return s.beats.map((b, index) => {
    const parts = s.voice ? placeParts(b, s.voice.beats[index]) : [];
    const dur = beatFrames(b, parts);
    const r = { ...b, start: t, dur, index, parts };
    t += dur;
    return r;
  });
};

/** beat の中で、その種類の声が始まるフレーム（声がなければ fallback） */
export const partAt = (b: Timed, part: VoicePart["part"], fallback: number) =>
  b.parts.find((p) => p.part === part)?.at ?? fallback;

/** "7:30" → 450（0時からの分） */
export const parseClock = (c: string) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(c.trim());
  if (!m) throw new Error(`clock: "${c}" は「7:30」の形で書いてください`);
  return Number(m[1]) * 60 + Number(m[2]);
};

/** その beat での時計の時刻（前の beat から引き継ぐ） */
export const clockAt = (beats: Timed[], index: number) => {
  for (let i = index; i >= 0; i--)
    if (beats[i].clock) return parseClock(beats[i].clock!);
  return 600;
};

/** その beat での色味（前の beat から引き継ぐ） */
const tintOf = (beats: Beat[], index: number): number => {
  for (let i = index; i >= 0; i--)
    if (beats[i].tint) return beats[i].tint === "sepia" ? 1 : 0;
  return 0;
};
/** フレームでのセピアの強さ 0〜1（切り替わりは12フレームでふわっと） */
export const sepiaAt = (beats: Timed[], frame: number) => {
  const b = beatAt(beats, frame);
  const cur = tintOf(beats, b.index);
  const prev = b.index > 0 ? tintOf(beats, b.index - 1) : cur;
  // パッと切り替える場面と、時間が飛ぶ場面（暗転の陰で切り替わる）は一気に
  const k = b.cut || b.time ? 1 : ease((frame - b.start) / 12);
  return prev + (cur - prev) * k;
};

/** その beat での部屋の時代（前の beat から引き継ぐ） */
export const eraAt = (beats: Beat[], index: number): Era => {
  for (let i = index; i >= 0; i--) if (beats[i].era) return beats[i].era!;
  return "now";
};
export const firstSepia = (beats: Beat[]) => tintOf(beats, 0);

/** フレームでのBGMの大きさの倍率 0〜1（bgm: "off" で場面の長さ〔最大2秒〕かけて消え、"on" で約1.5秒かけて戻る） */
export const bgmLevel = (beats: Timed[], frame: number) => {
  let level = 1;
  for (const b of beats) {
    if (b.start > frame) break;
    if (!b.bgm) continue;
    // off：その場面の長さいっぱい（最大2秒）をかけて、なめらかに消す。on：約1.5秒かけて戻す
    const span = b.bgm === "off" ? Math.min(b.dur, 60) : 45;
    const k = ease((frame - b.start) / span);
    level = b.bgm === "off" ? level * (1 - k) : level + (1 - level) * k;
  }
  return level;
};

export const storyDuration = (s: Story) =>
  timeBeats(s).reduce((sum, b) => sum + b.dur, 0);

/** そのフレームが何番目の beat か */
export const beatAt = (beats: Timed[], frame: number) => {
  let i = 0;
  while (i + 1 < beats.length && beats[i + 1].start <= frame) i++;
  return beats[i];
};

// ---------- 人物の状態 ----------

type State = {
  x: number;
  z: number;
  facing: number;
  action: Action;
  face: Expression;
  hide: boolean;
  spoon: "hand" | "floor" | "none";
  hold: HoldItem;
};

/** 座ったままの動作（次の場面でも座ったままにする） */
const SEATED: Action[] = [
  "sit",
  "eat",
  "shakyeat",
  "drop",
  "pickup",
  "write",
  "sitsad",
];
const restOf = (a: Action): Action => (SEATED.includes(a) ? "sit" : "idle");

export type SpoonView = {
  state: "hand" | "fall" | "floor" | "none";
  k: number;
};

export type ActorFrame = {
  key: string;
  look: Look;
  pos: [number, number, number];
  facing: number;
  pose: Pose;
  face: Expression;
  hide: boolean;
  head: number; // 頭の中心の高さ（吹き出し・カメラ用）
  faceAge: number; // 今の表情になってからのフレーム数（感情マークの出る動き）
  talking: boolean;
  spoon: SpoonView;
  hold: HoldItem;
};

const WALK_SPEED = 1.3; // [単位/秒]

/** beat ごとの開始時の状態を順に作る */
const statesAt = (s: Story, beats: Timed[]) => {
  const first: Record<string, State> = {};
  for (const [k, a] of Object.entries(s.cast))
    first[k] = {
      x: a.at[0],
      z: a.at[1],
      facing: a.facing ?? 0,
      action: "idle",
      face: "normal",
      hide: false,
      spoon: a.spoon ? "hand" : "none",
      hold: "none",
    };
  const starts: Record<string, State>[] = [];
  let cur = first;
  for (const b of beats) {
    starts.push(cur);
    const next: Record<string, State> = {};
    const endPos = (k: string): [number, number] =>
      b.acts?.[k]?.to ?? b.acts?.[k]?.at ?? [cur[k].x, cur[k].z];
    for (const [k, st] of Object.entries(cur)) {
      const act = b.acts?.[k];
      const to = act?.to;
      // 向き：facing ＞ lookAt（相手の方）＞ 歩いた方向 ＞ そのまま
      const facing =
        act?.facing ??
        (act?.lookAt && cur[act.lookAt]
          ? angleTo(endPos(k), endPos(act.lookAt))
          : to
            ? angleTo([st.x, st.z], to)
            : st.facing);
      const place = to ?? act?.at;
      next[k] = {
        x: place ? place[0] : st.x,
        z: place ? place[1] : st.z,
        facing,
        action: act?.do ?? restOf(st.action),
        face: act?.face ?? st.face,
        hide: act?.hide ?? st.hide,
        spoon:
          act?.spoon ??
          (act?.do === "drop" && st.spoon === "hand" ? "floor" : st.spoon),
        hold: act?.hold ?? st.hold,
      };
    }
    // 拾って返す：pick に書かれた人のスプーンは、その人の手に戻る
    for (const a of Object.values(b.acts ?? {}))
      if (a.pick && next[a.pick]?.spoon === "floor")
        next[a.pick].spoon = "hand";
    cur = next;
  }
  starts.push(cur); // 最後の beat の終わり
  return starts;
};

const angleTo = (from: [number, number], to: [number, number]) =>
  Math.atan2(to[0] - from[0], to[1] - from[1]);

/** フレーム frame での全員の状態 */
export const actorsAt = (
  s: Story,
  beats: Timed[],
  frame: number,
): ActorFrame[] => {
  const starts = statesAt(s, beats);
  const b = beatAt(beats, frame);
  const local = frame - b.start;
  const before = starts[b.index];
  return Object.entries(s.cast).map(([key, actor]) => {
    const st = before[key];
    const act = b.acts?.[key] ?? {};
    const talking = b.line?.who === key;
    // 口が動くのは、声があればその人のセリフが鳴っているあいだだけ
    const linePart = b.parts.find((p) => p.part === "l" && p.who === key);
    const mouthOn =
      talking &&
      (!linePart ||
        (local >= linePart.at && local < linePart.at + linePart.frames));
    let x = act.at ? act.at[0] : st.x;
    let z = act.at ? act.at[1] : st.z;
    let facing = starts[b.index + 1][key].facing;
    const seated = SEATED.includes(st.action);
    let action: Action = act.do ?? (seated ? "sit" : talking ? "talk" : "idle");
    // 歩いて移動
    let walking = false;
    const speed = act.speed ?? 1;
    if (act.to) {
      const dist = Math.hypot(act.to[0] - st.x, act.to[1] - st.z);
      const walkF = Math.max(
        1,
        Math.round((dist / (WALK_SPEED * speed)) * FPS),
      );
      const k = Math.min(1, local / walkF);
      x = st.x + (act.to[0] - st.x) * k;
      z = st.z + (act.to[1] - st.z) * k;
      if (k < 1) {
        walking = true;
        facing = angleTo([st.x, st.z], act.to);
        if (!act.do || !ARMS_WHILE_WALKING.includes(act.do)) action = "walk";
      }
    }
    // 前の beat の動作から なめらかに切り替える
    const prevAction =
      b.index > 0
        ? beatAction(beats[b.index - 1], key, starts[b.index - 1][key])
        : action;
    // ゆっくり歩くときは足の運びもゆっくり。手をつなぐ・運ぶは歩きながらその腕に
    let pose = walking
      ? action === "walk"
        ? actionPose("walk", local * speed)
        : walkWith(action, local * speed)
      : actionPose(action, local);
    if (prevAction !== action && local < 8) {
      const prevB = beats[b.index - 1];
      pose = blendPose(
        actionPose(prevAction, local + prevB.dur),
        pose,
        ease(local / 8),
      );
    }
    if (mouthOn) pose = { ...pose, mouth: Math.max(0, Math.sin(local * 0.6)) };
    else if (action === "talk" || talking) pose = { ...pose, mouth: 0 };
    const body = bodyOf(actor.look);
    const face = act.face ?? st.face;
    let j = b.index;
    const faceOf = (i: number) =>
      beats[i].acts?.[key]?.face ?? starts[i][key].face;
    while (j > 0 && faceOf(j - 1) === face) j--;
    return {
      key,
      look: actor.look,
      pos: [x, 0, z],
      facing,
      pose,
      face,
      faceAge: frame - beats[j].start,
      hide: act.hide ?? st.hide,
      head:
        heightOf(body) -
        headHOf(body) / 2 +
        pose.lift +
        pose.sit * (SEAT_H - body.legLen), // 座ると腰が座面の高さになる（脚の短い人は上がり、長い人は下がる）
      talking,
      spoon: spoonView(b, key, st, local),
      // 持つ物：電話・スマホを見る動作のときは自動でスマホ
      hold: action === "phone" ? "phone" : (act.hold ?? st.hold),
    };
  });
};

const beatAction = (b: Timed, key: string, st: State): Action => {
  const act = b.acts?.[key];
  if (act?.to) return "idle";
  return (
    act?.do ??
    (SEATED.includes(st.action) ? "sit" : b.line?.who === key ? "talk" : "idle")
  );
};

/** スプーンの見え方：落とす動作の最中は落下、拾う動作の途中で手に戻る */
const spoonView = (
  b: Timed,
  key: string,
  st: State,
  local: number,
): SpoonView => {
  const act = b.acts?.[key];
  if (act?.spoon) return { state: act.spoon, k: 0 };
  if (act?.do === "drop" && st.spoon === "hand") {
    const k = Math.min(1, Math.max(0, (local - 3) / 12));
    return local < 3
      ? { state: "hand", k: 0 }
      : k < 1
        ? { state: "fall", k }
        : { state: "floor", k: 1 };
  }
  if (
    st.spoon === "floor" &&
    Object.values(b.acts ?? {}).some((a) => a.pick === key)
  ) {
    return local < 20 ? { state: "floor", k: 1 } : { state: "hand", k: 0 };
  }
  return { state: st.spoon, k: 0 };
};

/** カメラ計算用：beat の終わりの位置 */
export const spotsAt = (
  s: Story,
  beats: Timed[],
  index: number,
): Record<string, Spot> => {
  const starts = statesAt(s, beats);
  const b = beats[index];
  const out: Record<string, Spot> = {};
  for (const [k, a] of Object.entries(s.cast)) {
    const st = starts[index][k];
    const to = b.acts?.[k]?.to ?? b.acts?.[k]?.at;
    const body = bodyOf(a.look);
    const hidden = b.acts?.[k]?.hide ?? st.hide;
    out[k] = {
      x: to ? to[0] : st.x,
      z: to ? to[1] : st.z,
      head: heightOf(body) - headHOf(body) / 2,
      hidden,
    };
  }
  return out;
};
