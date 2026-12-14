// 台本の形と、台本から「いつ・誰が・どこで・何をしているか」を計算する部分。
// 1本の動画＝1つの Story。データだけを書けば、MoshimoVideo が動画にする。
import { Action, actionPose, blendPose, ease, Pose } from "../people/actions";
import { BODIES, heightOf } from "../people/bodies";
import { Expression } from "../people/Face";
import { Look } from "../people/looks";
import { SetName } from "../sets";
import { Shot, Spot } from "./camera";
import { FPS } from "./theme";

export type Actor = {
  look: Look;
  name: string; // 吹き出しに出す名前（「あなた」「同僚」など）
  at: [number, number]; // 最初の立ち位置 [x, z]
  facing?: number; // 最初の向き [rad]（0=カメラ側）
};

/** 1つの beat での、1人ぶんの指示（書かなかった項目は前の beat のまま） */
export type Act = {
  do?: Action; // 動作（書かなければ「立つ」。話している人は自動で「話す」）
  face?: Expression;
  to?: [number, number]; // ここへ歩いて移動する
  facing?: number; // 向き
  lookAt?: string; // この人の方を向く
  hide?: boolean; // 画面から消す
};

export type Beat = {
  kind?: "open" | "choice" | "story" | "stamp" | "ask";
  narration?: string; // ナレーション（字幕）
  line?: { who: string; text: string }; // セリフ（吹き出し）
  thought?: { who: string; text: string }; // 心の声（雲形の吹き出し。口は動かない）
  time?: string; // 「1週間後」など。beat の最初に大きく出す
  clock?: string; // 壁の時計の時刻「7:30」（書かなければ前の beat のまま）
  shot?: Shot; // カメラ（書かなければ前の beat のまま。最初は全体）
  acts?: Record<string, Act>;
  seconds?: number; // 長さを手で決める（書かなければ文字数から見積もる）
};

export type Story = {
  id: string;
  title: string; // 【】で囲んだ部分がキーワードの色になる
  situation: string; // タイトルの下の1行（あなた視点）
  choices: { A: string; B: string };
  stamp: string; // オチのハンコの文字
  ask: string; // 締めの問いかけ
  set: SetName;
  cast: Record<string, Actor>;
  beats: Beat[];
};

// ---------- 長さ ----------

const CHARS_PER_SEC = 7; // 読み上げの速さの目安（声ができたら音声の長さに置きかえる）
const MIN_SEC: Record<NonNullable<Beat["kind"]>, number> = { open: 3.0, choice: 3.0, story: 1.6, stamp: 2.4, ask: 3.6 };
const TIME_JUMP_SEC = 1.0;

const textOf = (b: Beat) => (b.narration ?? "") + (b.line?.text ?? "") + (b.thought?.text ?? "");

export const beatFrames = (b: Beat) => {
  const kind = b.kind ?? "story";
  const read = textOf(b).replace(/[、。！？!?「」…\s]/g, "").length / CHARS_PER_SEC + 0.6;
  const sec = b.seconds ?? Math.max(MIN_SEC[kind], read) + (b.time ? TIME_JUMP_SEC : 0);
  return Math.ceil(sec * FPS);
};

export type Timed = Beat & { start: number; dur: number; index: number };

export const timeBeats = (s: Story): Timed[] => {
  let t = 0;
  return s.beats.map((b, index) => {
    const dur = beatFrames(b);
    const r = { ...b, start: t, dur, index };
    t += dur;
    return r;
  });
};

/** "7:30" → 450（0時からの分） */
export const parseClock = (c: string) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(c.trim());
  if (!m) throw new Error(`clock: "${c}" は「7:30」の形で書いてください`);
  return Number(m[1]) * 60 + Number(m[2]);
};

/** その beat での時計の時刻（前の beat から引き継ぐ） */
export const clockAt = (beats: Timed[], index: number) => {
  for (let i = index; i >= 0; i--) if (beats[i].clock) return parseClock(beats[i].clock!);
  return 600;
};

export const storyDuration = (s: Story) => timeBeats(s).reduce((sum, b) => sum + b.dur, 0);

/** そのフレームが何番目の beat か */
export const beatAt = (beats: Timed[], frame: number) => {
  let i = 0;
  while (i + 1 < beats.length && beats[i + 1].start <= frame) i++;
  return beats[i];
};

// ---------- 人物の状態 ----------

type State = { x: number; z: number; facing: number; action: Action; face: Expression; hide: boolean };

export type ActorFrame = {
  key: string;
  look: Look;
  pos: [number, number, number];
  facing: number;
  pose: Pose;
  face: Expression;
  hide: boolean;
  head: number; // 頭の中心の高さ（吹き出し・カメラ用）
  talking: boolean;
};

const WALK_SPEED = 1.3; // [単位/秒]

/** beat ごとの開始時の状態を順に作る */
const statesAt = (s: Story, beats: Timed[]) => {
  const first: Record<string, State> = {};
  for (const [k, a] of Object.entries(s.cast)) first[k] = { x: a.at[0], z: a.at[1], facing: a.facing ?? 0, action: "idle", face: "normal", hide: false };
  const starts: Record<string, State>[] = [];
  let cur = first;
  for (const b of beats) {
    starts.push(cur);
    const next: Record<string, State> = {};
    const endPos = (k: string): [number, number] => b.acts?.[k]?.to ?? [cur[k].x, cur[k].z];
    for (const [k, st] of Object.entries(cur)) {
      const act = b.acts?.[k];
      const to = act?.to;
      // 向き：facing ＞ lookAt（相手の方）＞ 歩いた方向 ＞ そのまま
      const facing =
        act?.facing ??
        (act?.lookAt && cur[act.lookAt] ? angleTo(endPos(k), endPos(act.lookAt)) : to ? angleTo([st.x, st.z], to) : st.facing);
      next[k] = {
        x: to ? to[0] : st.x,
        z: to ? to[1] : st.z,
        facing,
        action: act?.do ?? (st.action === "sit" ? "sit" : "idle"),
        face: act?.face ?? st.face,
        hide: act?.hide ?? st.hide,
      };
    }
    cur = next;
  }
  starts.push(cur); // 最後の beat の終わり
  return starts;
};

const angleTo = (from: [number, number], to: [number, number]) => Math.atan2(to[0] - from[0], to[1] - from[1]);

/** フレーム frame での全員の状態 */
export const actorsAt = (s: Story, beats: Timed[], frame: number): ActorFrame[] => {
  const starts = statesAt(s, beats);
  const b = beatAt(beats, frame);
  const local = frame - b.start;
  const before = starts[b.index];
  return Object.entries(s.cast).map(([key, actor]) => {
    const st = before[key];
    const act = b.acts?.[key] ?? {};
    const talking = b.line?.who === key;
    let x = st.x;
    let z = st.z;
    let facing = starts[b.index + 1][key].facing;
    let action: Action = act.do ?? (st.action === "sit" ? "sit" : talking ? "talk" : "idle");
    // 歩いて移動
    if (act.to) {
      const dist = Math.hypot(act.to[0] - st.x, act.to[1] - st.z);
      const walkF = Math.max(1, Math.round((dist / WALK_SPEED) * FPS));
      const k = Math.min(1, local / walkF);
      x = st.x + (act.to[0] - st.x) * k;
      z = st.z + (act.to[1] - st.z) * k;
      if (k < 1) {
        action = "walk";
        facing = angleTo([st.x, st.z], act.to);
      }
    }
    // 前の beat の動作から なめらかに切り替える
    const prevAction = b.index > 0 ? beatAction(beats[b.index - 1], key, starts[b.index - 1][key]) : action;
    let pose = actionPose(action, local);
    if (prevAction !== action && local < 8) {
      const prevB = beats[b.index - 1];
      pose = blendPose(actionPose(prevAction, local + prevB.dur), pose, ease(local / 8));
    }
    if (talking && action !== "talk") pose = { ...pose, mouth: Math.max(0, Math.sin(local * 0.6)) };
    if (!talking && action === "talk") pose = { ...pose, mouth: 0 };
    const body = BODIES[actor.look.body];
    return {
      key,
      look: actor.look,
      pos: [x, 0, z],
      facing,
      pose,
      face: act.face ?? st.face,
      hide: act.hide ?? st.hide,
      head: heightOf(body) - body.head / 2 + pose.lift,
      talking,
    };
  });
};

const beatAction = (b: Timed, key: string, st: State): Action => {
  const act = b.acts?.[key];
  if (act?.to) return "idle";
  return act?.do ?? (st.action === "sit" ? "sit" : b.line?.who === key ? "talk" : "idle");
};

/** カメラ計算用：beat の終わりの位置 */
export const spotsAt = (s: Story, beats: Timed[], index: number): Record<string, Spot> => {
  const starts = statesAt(s, beats);
  const b = beats[index];
  const out: Record<string, Spot> = {};
  for (const [k, a] of Object.entries(s.cast)) {
    const st = starts[index][k];
    const to = b.acts?.[k]?.to;
    const body = BODIES[a.look.body];
    const hidden = b.acts?.[k]?.hide ?? st.hide;
    out[k] = { x: to ? to[0] : st.x, z: to ? to[1] : st.z, head: heightOf(body) - body.head / 2, hidden };
  }
  return out;
};
