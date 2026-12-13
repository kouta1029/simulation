"""「空気が1分だけ消えたら」用の音をコードで合成する（外部素材なし・権利の制約なし）。
使い方: python3 scripts/audio/make_air_audio.py public/audio/air
- city.wav     街の環境音（車の走行音・遠くの雑踏・横断歩道の誘導音ふうの電子音）
- heart.wav    心臓の音（空気がない間、体の中を伝わって聞こえる自分の音）
- bgm.wav      静かな緊張感のあるBGM（Am - F - C - E）。空気がある間（冒頭と最後）だけ流す
"""
import sys, os, wave
import numpy as np

SR = 44100
out = sys.argv[1]
os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(3)

def write(path, x):
    x = np.clip(x, -1, 1)
    ch = 1 if x.ndim == 1 else 2
    with wave.open(path, "wb") as w:
        w.setnchannels(ch); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype("<i2").tobytes())

def lowpass(x, a):
    y = np.empty_like(x); acc = 0.0
    for i, v in enumerate(x):
        acc += a * (v - acc); y[i] = acc
    return y

def midi(n): return 440 * 2 ** ((n - 69) / 12)

def add(buf, x, at):
    i = int(at * SR); j = min(len(buf), i + len(x))
    if i < len(buf): buf[i:j] += x[: j - i]

# ---- 街の環境音 ----
L = 12.0; n = int(L * SR); t = np.arange(n) / SR
rumble = lowpass(rng.standard_normal(n), 0.01) * 6
crowd = lowpass(rng.standard_normal(n), 0.15) - lowpass(rng.standard_normal(n), 0.02)
crowd *= 0.25 * (1 + 0.3 * np.sin(2 * np.pi * 0.13 * t))
city = rumble + crowd
# 車が通り過ぎる音（ノイズが近づいて離れる）
for k in range(5):
    at = rng.uniform(0, L - 3); d = rng.uniform(2.0, 3.5)
    m = int(d * SR); tt = np.arange(m) / SR
    env = np.exp(-((tt - d / 2) / (d / 5)) ** 2)
    car = lowpass(rng.standard_normal(m), 0.05) * env * rng.uniform(1.5, 3)
    add(city, car, at)
# 横断歩道の誘導音ふうの電子音（2音の短いさえずり）
for k in range(int(L / 1.6)):
    at = 0.3 + k * 1.6
    for j, f in enumerate([2400, 1900]):
        m = int(0.07 * SR); tt = np.arange(m) / SR
        tone = np.sin(2 * np.pi * (f + 600 * tt / 0.07) * tt) * np.sin(np.pi * tt / 0.07) * 0.06
        add(city, tone, at + j * 0.11)
city /= np.abs(city).max() / 0.7
d = int(0.017 * SR)
write(f"{out}/city.wav", np.stack([city, np.concatenate([np.zeros(d), city[:-d]])], 1))

# ---- 心臓の音（ドッ、ドクン）70回/分 ----
L = 30.0; n = int(L * SR); heart = np.zeros(n)
def thump(f0, dur, vol):
    m = int(dur * SR); tt = np.arange(m) / SR
    return vol * np.sin(2 * np.pi * (f0 + 30 * np.exp(-tt / 0.02)) * tt) * np.exp(-tt / (dur / 4))
for k in range(int(L / (60 / 70))):
    at = k * 60 / 70
    add(heart, thump(55, 0.18, 1.0), at)
    add(heart, thump(48, 0.16, 0.7), at + 0.26)
heart = lowpass(heart, 0.2)
write(f"{out}/heart.wav", 0.8 * heart / np.abs(heart).max())

# ---- BGM：68BPM、Am - F - C - E のゆっくりしたパッドと鼓動のようなベース ----
L = 12.0; n = int(L * SR); bgm = np.zeros(n)
beat = 60 / 68; bar = 4 * beat
chords = [(45, [57, 60, 64]), (41, [53, 57, 60]), (48, [55, 60, 64]), (40, [56, 59, 64])]
for b in range(int(L / bar) + 1):
    root, notes = chords[b % 4]; t0 = b * bar
    m = int(bar * SR); tt = np.arange(m) / SR
    fade = np.minimum(1, np.minimum(tt / 0.6, (bar - tt) / 0.6))
    pad = sum(np.sin(2 * np.pi * midi(x) * tt + 0.3 * np.sin(2 * np.pi * 0.2 * tt)) for x in notes)
    add(bgm, 0.07 * pad * fade, t0)
    for i in range(4):
        m2 = int(beat * SR); t2 = np.arange(m2) / SR
        add(bgm, 0.3 * np.sin(2 * np.pi * midi(root - 12) * t2) * np.exp(-t2 / 0.25), t0 + i * beat)
    # 高い音のきらめき
    for i in range(2):
        m3 = int(1.2 * SR); t3 = np.arange(m3) / SR
        add(bgm, 0.05 * np.sin(2 * np.pi * midi(notes[i % 3] + 24) * t3) * np.exp(-t3 / 0.4), t0 + i * 2 * beat + beat)
bgm /= np.abs(bgm).max() / 0.8
d = int(0.012 * SR)
write(f"{out}/bgm.wav", np.stack([bgm, np.concatenate([np.zeros(d), bgm[:-d]])], 1))
print("ok")
