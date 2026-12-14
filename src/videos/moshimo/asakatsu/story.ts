// 1本目「もしも【朝活】が全員イヤだったら？」（テーマ：多元的無知）
// 台本は別のAIが書いた script.json。変更点は docs/moshimo/asakatsu.md を参照。
import { fromScript, ScriptJson } from "../../../lib/moshimo/fromScript";
import script from "./script.json";

// JSON は型が緩いので unknown を経由する（中身は fromScript が検査する）
export const story = fromScript(script as unknown as ScriptJson, "asakatsu");
