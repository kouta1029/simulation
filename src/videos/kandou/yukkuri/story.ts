// 感動ストーリー1本目「ゆっくりでいいよ」が言えなかった日（同じ言葉の2つの時代）
// 声は python3 scripts/moshimo_voice.py src/videos/kandou/yukkuri/script.json yukkuri で作る。
import { fromScript, ScriptJson } from "../../../lib/moshimo/fromScript";
import { VoiceManifest } from "../../../lib/moshimo/story";
import voice from "../../../../public/voice/moshimo/yukkuri/manifest.json";
import script from "./script.json";

// JSON は型が緩いので unknown を経由する（中身は fromScript が検査する）
export const story = fromScript(script as unknown as ScriptJson, "yukkuri", voice as unknown as VoiceManifest);
