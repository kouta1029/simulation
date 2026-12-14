// 別のAIが書いた台本JSON（docs/prompts/moshimo-script-prompt.md の出力形式）を Story に変換する。
// 知らない動作・表情・セット・人物名などがあれば、まとめてエラーにして止める。
import { ACTIONS, Action } from "../people/actions";
import { BODY_TYPES, BodyType } from "../people/bodies";
import { EXPRESSIONS, Expression } from "../people/Face";
import {
  BottomStyle,
  HairStyle,
  Look,
  makeLook,
  TopStyle,
} from "../people/looks";
import { SET_NAMES, SetName } from "../sets";
import { Shot } from "./camera";
import { Act, Beat, parseClock, Story, VoiceManifest } from "./story";

type ScriptLook = Partial<Omit<Look, "body">>;

export type ScriptJson = {
  title: string;
  situation: string;
  choices: { A: string; B: string };
  stamp: string;
  ask: string;
  set: string;
  cast: Record<
    string,
    {
      name: string;
      body: string;
      look?: ScriptLook;
      at: [number, number];
      facing?: number;
      voice?: string;
    }
  >;
  beats: (Omit<Beat, "acts" | "kind" | "shot"> & {
    kind?: string;
    shot?: Record<string, unknown>;
    acts?: Record<string, Record<string, unknown>>;
  })[];
  // 以下は動画には使わない（投稿用メモ）
  titleAlternatives?: string[];
  description?: string;
  pinnedComment?: string;
  thumbnailText?: string;
  newAssets?: string[];
  mechanism?: unknown;
  pitches?: unknown;
  estimatedSeconds?: number;
};

const HAIRS: HairStyle[] = [
  "short",
  "sidepart",
  "spiky",
  "buzz",
  "bald",
  "bob",
  "long",
  "ponytail",
  "twintails",
  "bun",
];
const TOPS: TopStyle[] = [
  "tshirt",
  "longsleeve",
  "suit",
  "hoodie",
  "cardigan",
  "dress",
  "apron",
];
const BOTTOMS: BottomStyle[] = ["pants", "shorts", "skirt"];
const KINDS = ["open", "choice", "story", "stamp", "ask"];
const SHOTS = ["wide", "two", "group", "close", "over"];
const ACTION_IDS = ACTIONS.map((a) => a.id as string);
const FACE_IDS = EXPRESSIONS.map((e) => e.id as string);

export const fromScript = (
  j: ScriptJson,
  id: string,
  voice?: VoiceManifest,
): Story => {
  const errors: string[] = [];
  const need = (ok: boolean, msg: string) => {
    if (!ok) errors.push(msg);
  };
  const who = (k: unknown, where: string) =>
    need(
      typeof k === "string" && k in j.cast,
      `${where}：登場人物「${String(k)}」が cast にいません`,
    );

  need(
    SET_NAMES.includes(j.set as SetName),
    `set：「${j.set}」はありません（使えるのは ${SET_NAMES.join(" / ")}）`,
  );
  need("you" in j.cast, "cast：「あなた」役の you がいません");

  const cast: Story["cast"] = {};
  for (const [k, c] of Object.entries(j.cast)) {
    need(
      BODY_TYPES.includes(c.body as BodyType),
      `cast.${k}.body：「${c.body}」はありません（${BODY_TYPES.join(" / ")}）`,
    );
    const look = c.look ?? {};
    if (look.hair)
      need(
        HAIRS.includes(look.hair),
        `cast.${k}.look.hair：「${look.hair}」はありません`,
      );
    if (look.top)
      need(
        TOPS.includes(look.top),
        `cast.${k}.look.top：「${look.top}」はありません`,
      );
    if (look.bottom)
      need(
        BOTTOMS.includes(look.bottom),
        `cast.${k}.look.bottom：「${look.bottom}」はありません`,
      );
    cast[k] = {
      name: c.name,
      at: c.at,
      facing: c.facing,
      look: makeLook(
        (BODY_TYPES.includes(c.body as BodyType) ? c.body : "man") as BodyType,
        look,
      ),
    };
  }

  const beats: Beat[] = j.beats.map((b, i) => {
    const at = `beats[${i}]`;
    if (b.kind)
      need(
        KINDS.includes(b.kind),
        `${at}.kind：「${b.kind}」はありません（${KINDS.join(" / ")}）`,
      );
    if (b.line) who(b.line.who, `${at}.line`);
    if (b.thought) who(b.thought.who, `${at}.thought`);
    if (b.clock) {
      try {
        parseClock(b.clock);
      } catch (e) {
        errors.push(`${at}.${(e as Error).message}`);
      }
    }
    if (b.shot) {
      const s = b.shot;
      need(
        SHOTS.includes(String(s.type)),
        `${at}.shot.type：「${String(s.type)}」はありません（${SHOTS.join(" / ")}）`,
      );
      if (s.type === "two")
        (["a", "b"] as const).forEach((x) => who(s[x], `${at}.shot.${x}`));
      if (s.type === "close") who(s.who, `${at}.shot.who`);
      if (s.type === "over")
        (["from", "to"] as const).forEach((x) => who(s[x], `${at}.shot.${x}`));
      if (s.type === "group")
        (Array.isArray(s.who) ? s.who : []).forEach((x: unknown) =>
          who(x, `${at}.shot.who`),
        );
    }
    const acts: Record<string, Act> = {};
    for (const [k, a] of Object.entries(b.acts ?? {})) {
      who(k, `${at}.acts`);
      if (a.do !== undefined)
        need(
          ACTION_IDS.includes(String(a.do)),
          `${at}.acts.${k}.do：動作「${String(a.do)}」はありません`,
        );
      if (a.face !== undefined)
        need(
          FACE_IDS.includes(String(a.face)),
          `${at}.acts.${k}.face：表情「${String(a.face)}」はありません`,
        );
      if (a.lookAt !== undefined) who(a.lookAt, `${at}.acts.${k}.lookAt`);
      acts[k] = {
        do: a.do as Action | undefined,
        face: a.face as Expression | undefined,
        to: a.to as [number, number] | undefined,
        facing: a.facing as number | undefined,
        lookAt: a.lookAt as string | undefined,
        hide: a.hide as boolean | undefined,
      };
    }
    return {
      ...b,
      kind: b.kind as Beat["kind"],
      shot: b.shot as Shot | undefined,
      acts,
    };
  });

  need(
    beats[0]?.kind === "open",
    'beats[0]：最初の場面は kind: "open" にしてください',
  );
  need(
    beats.some((b) => b.kind === "choice"),
    'beats：kind: "choice" の場面がありません',
  );
  need(
    beats[beats.length - 1]?.kind === "ask",
    'beats：最後の場面は kind: "ask" にしてください',
  );

  if (errors.length > 0)
    throw new Error(
      `台本「${id}」に ${errors.length} 件の問題があります：\n- ${errors.join("\n- ")}`,
    );

  return {
    id,
    title: j.title,
    situation: j.situation,
    choices: j.choices,
    stamp: j.stamp,
    ask: j.ask,
    set: j.set as SetName,
    cast,
    beats,
    voice,
  };
};
