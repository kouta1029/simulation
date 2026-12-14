// 1本目「もしも【朝活】が全員イヤだったら？」（テーマ：多元的無知）
// 台本は別のAIが書いた script.json。変更点は docs/moshimo/asakatsu.md を参照。
// 声は python3 scripts/moshimo_voice.py src/videos/moshimo/asakatsu/script.json asakatsu で作る。
import { fromScript, ScriptJson } from "../../../lib/moshimo/fromScript";
import { VoiceManifest } from "../../../lib/moshimo/story";
import voice from "../../../../public/voice/moshimo/asakatsu/manifest.json";
import script from "./script.json";

// JSON は型が緩いので unknown を経由する（中身は fromScript が検査する）
export const story = fromScript(script as unknown as ScriptJson, "asakatsu", voice as unknown as VoiceManifest);
