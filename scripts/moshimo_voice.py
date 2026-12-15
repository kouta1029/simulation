"""「もしも〜」の台本JSONから、ナレーション・セリフ・心の声を VOICEVOX で音声にする。
使い方: python3 scripts/moshimo_voice.py src/videos/moshimo/asakatsu/script.json asakatsu
  → public/voice/moshimo/<id>/*.wav と manifest.json（各音声の長さ・話者）を作る
VOICEVOX エンジンを先に起動しておく（例: docker run -p 50021:50021 voicevox/voicevox_engine:cpu-latest）
"""
import json, os, sys, wave, io, urllib.request, urllib.parse

ENGINE = os.environ.get("VOICEVOX_URL", "http://localhost:50021")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
script_path, vid = sys.argv[1], sys.argv[2]
script = json.load(open(script_path, encoding="utf-8"))
cfg = json.load(open(os.path.join(ROOT, "src/lib/moshimo/voices.json"), encoding="utf-8"))
out_dir = os.path.join(ROOT, "public/voice/moshimo", vid)
os.makedirs(out_dir, exist_ok=True)
for f in os.listdir(out_dir):
    if f.endswith(".wav"):
        os.remove(os.path.join(out_dir, f))

def post(path, data=None, params=None):
    url = f"{ENGINE}{path}?{urllib.parse.urlencode(params or {})}"
    req = urllib.request.Request(url, data=data, method="POST", headers={"Content-Type": "application/json"} if data else {})
    return urllib.request.urlopen(req).read()

def synth(text, speaker, speed, soft=False, tune=None):
    q = json.loads(post("/audio_query", params={"text": text, "speaker": speaker}))
    q["speedScale"] = speed
    q["volumeScale"] = 1.5
    q["prePhonemeLength"] = 0.05
    q["postPhonemeLength"] = 0.12
    if soft:  # 心の声：本人の声のまま、抑揚を少し抑えて、少し低く・小さく（控えめに）
        q["intonationScale"] = 0.85
        q["pitchScale"] = -0.01
        q["volumeScale"] = 1.35
    # セリフごとの演技（怒ると早口、泣くとゆっくり・語尾を下げる など）
    tune = tune or {}
    if "speed" in tune: q["speedScale"] = tune["speed"]
    if "pitch" in tune: q["pitchScale"] = tune["pitch"]
    if "intonation" in tune: q["intonationScale"] = tune["intonation"]
    if tune.get("tailDown"):
        moras = [m for ph in q["accent_phrases"] for m in ph["moras"]]
        for i, m in enumerate(moras[-4:]):
            if m.get("pitch", 0) > 0:
                m["pitch"] = m["pitch"] - 0.12 * (i + 1)
    return post("/synthesis", data=json.dumps(q).encode(), params={"speaker": speaker})

def seconds(wav_bytes):
    w = wave.open(io.BytesIO(wav_bytes))
    return w.getnframes() / w.getframerate()

# ---- 話者の割り当て ----
used = {}
voices = {}
for key, c in script["cast"].items():
    name = c.get("voice")
    if not name:
        pool = cfg["byBody"][c["body"]]
        name = pool[used.get(c["body"], 0) % len(pool)]
        used[c["body"]] = used.get(c["body"], 0) + 1
    if name not in cfg["speakers"]:
        sys.exit(f"cast.{key}.voice: 「{name}」は voices.json にありません")
    voices[key] = name
narrator = cfg["narrator"]
sp = dict(cfg["speed"])
narrator_cast = script.get("narrator")  # 台本で "narrator": "you" と書くと、その人物の声で語る（一人称の語り）
series = script.get("series", "moshimo")
if series in cfg.get("series", {}):  # シリーズごとのナレーターと速さ（感動ストーリーは落ち着いた声でゆっくり）
    sc = cfg["series"][series]
    narrator = sc.get("narrator", narrator)
    sp["narration"] = sc.get("narrationSpeed", sp["narration"])
    sp["line"] = sc.get("lineSpeed", sp["line"])
if narrator_cast:
    if narrator_cast not in voices:
        sys.exit(f"narrator: 登場人物「{narrator_cast}」が cast にいません")
    narrator = voices[narrator_cast]

def clean(t):
    return t.replace("【", "").replace("】", "").replace("\n", "")

beats = []
for i, b in enumerate(script["beats"]):
    kind = b.get("kind", "story")
    parts = []  # この順に続けて再生する
    if kind == "open":
        parts.append(("title", clean(script["title"]), narrator, None))
    if kind == "stamp":
        parts.append(("stamp", clean(script["stamp"]) + "。", narrator, None))
    if kind == "ask" and series != "kandou":  # 感動シリーズの締めは文字だけ（声で読むと余韻が壊れる）
        tail = "　コメントで教えてください。" if series == "kandou" else "　AかBか、コメントで教えてね。"
        parts.append(("ask", clean(script["ask"]) + tail, narrator, None))
    if kind == "message":
        parts.append(("m", b["message"].replace("\n", ""), narrator, None))
    if b.get("narration") and kind != "ask":
        parts.append(("n", b["narration"], narrator, None))
    if b.get("line"):
        parts.append(("l", b["line"]["text"], voices[b["line"]["who"]], b["line"]["who"], b["line"].get("voice")))
    if b.get("thought"):
        parts.append(("t", b["thought"]["text"], voices[b["thought"]["who"]], b["thought"]["who"], b["thought"].get("voice")))
    rec = []
    for k, (part, text, name, who, *rest) in enumerate(parts):
        s = cfg["speakers"][name]
        tune = rest[0] if rest else None
        if part == "t":
            wav = synth(text, s["id"], sp["thought"], soft=True, tune=tune)
        else:
            wav = synth(text, s["id"], sp["narration"] if who is None else sp["line"], tune=tune)
        fn = f"{i:02d}-{k}-{part}.wav"
        open(os.path.join(out_dir, fn), "wb").write(wav)
        rec.append({"part": part, "file": f"voice/moshimo/{vid}/{fn}", "sec": round(seconds(wav), 3), "who": who})
    beats.append(rec)
    print(i, kind, [(r["part"], r["sec"]) for r in rec])

credits = [narrator] + [n for n in dict.fromkeys(voices.values()) if n != narrator]
manifest = {"voices": voices, "narrator": narrator, "credits": credits, "beats": beats}
json.dump(manifest, open(os.path.join(out_dir, "manifest.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("credits:", " / ".join(f"VOICEVOX:{c}" for c in credits))
