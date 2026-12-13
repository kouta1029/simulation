"""BGMと効果音をコードで合成する（外部素材を使わないので権利上の制約なし）。
使い方: python3 scripts/audio/make_bgm.py public/audio
"""
import sys, os, wave
import numpy as np

SR = 44100
out = sys.argv[1]
os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(7)

def write(path, x):
    x = np.clip(x, -1, 1)
    if x.ndim == 1:
        x = np.stack([x, x], 1)
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype("<i2").tobytes())

def midi(n): return 440 * 2 ** ((n - 69) / 12)

def env(n, a, d, sustain=0.0, r=0.0):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * (sustain + (1 - sustain) * np.exp(-t / d))
    return e

def pluck(freq, dur, vol=0.3):
    n = int(dur * SR); t = np.arange(n) / SR
    tone = np.sin(2*np.pi*freq*t) + 0.35*np.sin(2*np.pi*2*freq*t) + 0.12*np.sin(2*np.pi*3*freq*t)
    return vol * tone * env(n, 0.004, 0.18)

def pad(freqs, dur, vol=0.06):
    n = int(dur * SR); t = np.arange(n) / SR
    x = sum(np.sin(2*np.pi*f*t + np.sin(2*np.pi*0.3*t)*0.2) for f in freqs)
    fade = np.minimum(1, np.minimum(t / 0.3, (dur - t) / 0.3))
    return vol * x * fade

def bass(freq, dur, vol=0.32):
    n = int(dur * SR); t = np.arange(n) / SR
    return vol * np.sin(2*np.pi*freq*t) * env(n, 0.005, 0.25, 0.3) * np.minimum(1, (dur - t) / 0.02)

def kick(vol=0.55):
    n = int(0.25 * SR); t = np.arange(n) / SR
    f = 50 + 90 * np.exp(-t / 0.03)
    return vol * np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-t / 0.09)

def hat(vol=0.05):
    n = int(0.05 * SR)
    x = rng.standard_normal(n); x = np.diff(np.concatenate([[0], x]))  # 高域寄りに
    return vol * x * np.exp(-np.arange(n) / SR / 0.012)

def clap(vol=0.12):
    n = int(0.15 * SR)
    x = rng.standard_normal(n)
    return vol * x * np.exp(-np.arange(n) / SR / 0.04)

def add(buf, x, at):
    i = int(at * SR); j = min(len(buf), i + len(x))
    if i < len(buf): buf[i:j] += x[: j - i]

# ---- BGM：112BPM、C - Am - F - G の明るいループ ----
BPM = 112; beat = 60 / BPM; bar = 4 * beat
LENGTH = 48.0  # 秒（動画より長めに作り、動画側で切る）
buf = np.zeros(int(LENGTH * SR))
chords = [(48, [60, 64, 67]), (45, [57, 60, 64]), (41, [53, 57, 60]), (43, [55, 59, 62])]
arp = [0, 1, 2, 1, 2, 1, 0, 2]
nbars = int(LENGTH / bar) + 1
for b in range(nbars):
    root, notes = chords[b % 4]
    t0 = b * bar
    add(buf, pad([midi(n) for n in notes], bar), t0)
    for i in range(8):  # 8分音符のアルペジオ（1オクターブ上）
        n = notes[arp[i]] + 12
        add(buf, pluck(midi(n), beat * 0.9, 0.11 if i % 2 else 0.14), t0 + i * beat / 2)
    for i in range(4):
        add(buf, bass(midi(root), beat * 0.95), t0 + i * beat)
        if b >= 1:  # 最初の1小節はドラムなし
            if i in (0, 2): add(buf, kick(), t0 + i * beat)
            if i in (1, 3): add(buf, clap(), t0 + i * beat)
        for h in range(2):
            add(buf, hat(), t0 + i * beat + h * beat / 2)
# ゆるいステレオ感：右チャンネルを少し遅らせる
d = int(0.012 * SR)
st = np.stack([buf, np.concatenate([np.zeros(d), buf[:-d]])], 1)
st /= np.abs(st).max() / 0.8
write(f"{out}/bgm.wav", st)

# ---- 効果音 ----
# 場面転換のシュッ（ノイズの音量を山なりに、帯域を下から上へ）
n = int(0.45 * SR); t = np.arange(n) / SR
x = rng.standard_normal(n)
sweep = np.zeros(n); y = 0.0
alpha = 0.02 + 0.5 * (t / t[-1]) ** 2  # だんだん高い音域へ
for i in range(n):
    y += alpha[i] * (x[i] - y); sweep[i] = y
w = sweep * np.sin(np.pi * t / t[-1]) ** 2
write(f"{out}/whoosh.wav", 0.8 * w / np.abs(w).max())

# 数字が出るときのポン（ベルの音）
n = int(0.6 * SR); t = np.arange(n) / SR
f0 = midi(84)
bell = (np.sin(2*np.pi*f0*t) + 0.5*np.sin(2*np.pi*f0*2.76*t)*np.exp(-t/0.08)) * np.exp(-t / 0.18)
write(f"{out}/ding.wav", 0.6 * bell / np.abs(bell).max())
print("ok")

# 着地のドスッ（低い音＋短いノイズ）。上の音を変えないよう、乱数は別に用意する
rng2 = np.random.default_rng(11)
n = int(0.5 * SR); t = np.arange(n) / SR
f = 45 + 120 * np.exp(-t / 0.025)
body = np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-t / 0.12)
crack = rng2.standard_normal(n) * np.exp(-t / 0.015) * 0.4
thud = body + crack
write(f"{out}/thud.wav", 0.9 * thud / np.abs(thud).max())
print("thud ok")
