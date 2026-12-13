"""「もし地球の自転が1秒だけ止まったら？」用の効果音をコードで合成する（外部素材なし）。
使い方: python3 scripts/audio/make_earth_audio.py public/audio/earth
- stop.wav  地面が急に止まる「ドンッ」（低い衝撃＋きしみ）
- wind.wav  東へ吹き抜ける時速1,360kmの風（ゴーッという轟音）
- boom.wav  音速をこえた風の衝撃波（ソニックブーム：2回続くドン、ドン）
- leap.wav  うるう秒の時報（ポーン）
BGM・街の音・時計・字幕の音は「空気」の動画と同じもの（public/audio/air）を使う。
"""
import sys, os, wave
import numpy as np

SR = 44100
out = sys.argv[1]
os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(5)

def write(path, x):
    x = np.clip(x, -1, 1)
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype("<i2").tobytes())

def lowpass(x, a):
    y = np.empty_like(x); acc = 0.0
    for i, v in enumerate(x):
        acc += a * (v - acc); y[i] = acc
    return y

# 地面が止まる：低い衝撃と、金属がきしむような音
m = int(1.4 * SR); t = np.arange(m) / SR
thud = np.sin(2 * np.pi * np.cumsum(30 + 80 * np.exp(-t / 0.05)) / SR) * np.exp(-t / 0.35)
crack = lowpass(rng.standard_normal(m), 0.3) * np.exp(-t / 0.08) * 0.8
groan = np.sin(2 * np.pi * np.cumsum(180 - 60 * t) / SR + 3 * np.sin(2 * np.pi * 7 * t)) * np.exp(-t / 0.6) * 0.15
stop = thud + crack + groan
write(f"{out}/stop.wav", 0.95 * stop / np.abs(stop).max())

# 轟音の風（3秒）：低い音が中心のノイズが、ふくらんでおさまる
m = int(3.0 * SR); t = np.arange(m) / SR
wind = lowpass(rng.standard_normal(m), 0.04) * 3 + lowpass(rng.standard_normal(m), 0.25) * 0.5
wind *= np.minimum(1, t / 0.15) * np.minimum(1, (3.0 - t) / 0.8) * (1 + 0.25 * np.sin(2 * np.pi * 1.7 * t))
write(f"{out}/wind.wav", 0.85 * wind / np.abs(wind).max())

# ソニックブーム：急に立ち上がって一度下がる波（N波）が2回
m = int(1.2 * SR); boom = np.zeros(m)
for at in (0.0, 0.12):
    i = int(at * SR); n = int(0.09 * SR)
    nwave = np.linspace(1, -1, n)
    boom[i:i + n] += nwave
low = lowpass(boom, 0.05)
tail = lowpass(rng.standard_normal(m), 0.02) * np.exp(-np.arange(m) / SR / 0.3) * 2
boom = boom * 0.6 + low * 4 + tail
write(f"{out}/boom.wav", 0.95 * boom / np.abs(boom).max())

# うるう秒の時報（ポーン）
m = int(1.5 * SR); t = np.arange(m) / SR
f0 = 880
leap = (np.sin(2 * np.pi * f0 * t) + 0.3 * np.sin(2 * np.pi * 2 * f0 * t)) * np.exp(-t / 0.5)
write(f"{out}/leap.wav", 0.8 * leap / np.abs(leap).max())
print("ok")
