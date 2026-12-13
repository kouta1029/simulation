"""「空気が1分だけ消えたら」用の音をコードで合成する（外部素材なし・権利の制約なし）。
使い方: python3 scripts/audio/make_air_audio.py public/audio/air
- city.wav     街の環境音（車の走行音・遠くの雑踏・横断歩道の誘導音ふうの電子音）
- heart.wav    心臓の音（空気がない間、体の中を伝わって聞こえる自分の音）
- bgm-soft.wav ゆっくりした静かなBGM。全編に小さく流す
- 効果音：tick（時計）・suck（音が吸い込まれて消える）・crackle（火）・rush（空気が戻る）・chime（字幕）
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

print("ok")

# ---- 文字だけ版のBGM：56BPMのゆっくりした静かな曲（全編に小さく流す）----
# Am9 - Fmaj7 - Cmaj7 - Em7。やわらかいパッドと、ときどき鳴る高い音
L = 46.0; n = int(L * SR); soft = np.zeros(n)
beat = 60 / 56; bar = 4 * beat
chords = [(45, [57, 60, 64, 71]), (41, [53, 57, 60, 64]), (48, [55, 59, 64, 67]), (40, [55, 59, 62, 67])]
for b in range(int(L / bar) + 1):
    root, notes = chords[b % 4]; t0 = b * bar
    m = int((bar + 1.0) * SR); tt = np.arange(m) / SR
    fade = np.minimum(1, np.minimum(tt / 1.2, np.maximum(0, (bar + 1.0 - tt)) / 1.2))
    pad = sum(np.sin(2 * np.pi * midi(x) * tt) * (0.9 + 0.1 * np.sin(2 * np.pi * 0.15 * tt + x)) for x in notes)
    add(soft, 0.05 * pad * fade, t0)
    m2 = int(bar * SR); t2 = np.arange(m2) / SR
    add(soft, 0.18 * np.sin(2 * np.pi * midi(root - 12) * t2) * np.minimum(1, t2 / 0.3) * np.exp(-t2 / 3.0), t0)
    for i, x in enumerate([notes[3] + 12, notes[1] + 12, notes[2] + 12]):
        m3 = int(2.0 * SR); t3 = np.arange(m3) / SR
        tone = np.sin(2 * np.pi * midi(x) * t3) + 0.3 * np.sin(4 * np.pi * midi(x) * t3)
        add(soft, 0.045 * tone * np.minimum(1, t3 / 0.01) * np.exp(-t3 / 0.7), t0 + (0.5 + i * 1.25) * beat)
soft = lowpass(soft, 0.35)
soft /= np.abs(soft).max() / 0.8
write(f"{out}/bgm-soft.wav", soft)
print("soft ok")

# ---- 効果音（上の音を変えないよう、乱数は別に用意する）----
rng2 = np.random.default_rng(21)

# 時計のカチッ（カウントダウン用）
m = int(0.06 * SR); tt = np.arange(m) / SR
tick = (np.sin(2 * np.pi * 3200 * tt) * 0.6 + rng2.standard_normal(m) * 0.4) * np.exp(-tt / 0.008)
write(f"{out}/tick.wav", 0.8 * tick / np.abs(tick).max())

# 音が吸い込まれて消える：高くなっていくノイズが大きくなり、最後にぷつっと切れる（1.0秒）
m = int(1.0 * SR); tt = np.arange(m) / SR
noise = rng2.standard_normal(m)
sweep = np.empty(m); acc = 0.0
for i in range(m):
    a = 0.01 + 0.6 * (tt[i] / tt[-1]) ** 3
    acc += a * (noise[i] - acc); sweep[i] = acc
tone = np.sin(2 * np.pi * np.cumsum(120 + 900 * (tt / tt[-1]) ** 2) / SR) * 0.3
suck = (sweep * 3 + tone) * (tt / tt[-1]) ** 2
suck[-int(0.004 * SR):] *= np.linspace(1, 0, int(0.004 * SR))
write(f"{out}/suck.wav", 0.9 * suck / np.abs(suck).max())

# 屋台の火のパチパチ（2秒）
m = int(2.0 * SR); crackle = lowpass(rng2.standard_normal(m), 0.05) * 0.6
for k in range(40):
    at = int(rng2.uniform(0, m - 2000)); w = int(rng2.uniform(80, 400))
    crackle[at:at + w] += rng2.standard_normal(w) * np.exp(-np.arange(w) / (w / 4)) * rng2.uniform(1, 3)
write(f"{out}/crackle.wav", 0.7 * crackle / np.abs(crackle).max())

# 空気が一気に戻るゴォッ（1.6秒）：低い音から広がり、ゆっくり消える
m = int(1.6 * SR); tt = np.arange(m) / SR
noise = rng2.standard_normal(m)
rush = np.empty(m); acc = 0.0
for i in range(m):
    a = 0.4 * np.exp(-tt[i] / 0.5) + 0.02
    acc += a * (noise[i] - acc); rush[i] = acc
boom = np.sin(2 * np.pi * np.cumsum(70 * np.exp(-tt / 0.6) + 30) / SR) * np.exp(-tt / 0.5)
rush = (rush * 2 + boom) * np.minimum(1, tt / 0.03) * np.exp(-tt / 0.6)
write(f"{out}/rush.wav", 0.9 * rush / np.abs(rush).max())

# 字幕が出るときの小さなポン
m = int(0.5 * SR); tt = np.arange(m) / SR
chime = (np.sin(2 * np.pi * midi(88) * tt) + 0.4 * np.sin(2 * np.pi * midi(95) * tt) * np.exp(-tt / 0.05)) * np.exp(-tt / 0.15)
write(f"{out}/chime.wav", 0.6 * chime / np.abs(chime).max())
print("sfx ok")
