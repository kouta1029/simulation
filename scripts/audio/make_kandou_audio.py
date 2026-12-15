"""感動ストーリー用のBGMをコードで合成する（外部素材なし・権利上の制約なし）。
ゆっくりのピアノ風アルペジオ＋やわらかい和音。72BPM、C-G/B-Am-F を16小節でループ。
使い方: python3 scripts/audio/make_kandou_audio.py public/audio/kandou
"""
import sys, os, wave
import numpy as np

SR = 44100
out = sys.argv[1]
os.makedirs(out, exist_ok=True)

def write(name, x, peak=0.7):
    x = x / max(1e-9, np.abs(x).max()) * peak
    st = np.stack([x, x], 1)
    with wave.open(os.path.join(out, name), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(st, -1, 1) * 32767).astype("<i2").tobytes())

def T(d): return np.arange(int(d * SR)) / SR
def midi(n): return 440 * 2 ** ((n - 69) / 12)
def add(buf, x, at):
    i = int(at * SR); j = min(len(buf), i + len(x))
    if i < len(buf): buf[i:j] += x[: j - i]

def piano(f, dur=2.5, vol=0.25):
    t = T(dur)
    # 倍音ごとに減衰の速さを変えて、ピアノらしい「ポーン」に
    x = sum(a * np.sin(2*np.pi*f*h*t) * np.exp(-t * (1.2 + h * 0.9)) for h, a in [(1, 1.0), (2, 0.45), (3, 0.2), (4, 0.1)])
    return vol * x * np.minimum(1, t / 0.004)

def pad(freqs, dur, vol=0.035):
    t = T(dur)
    x = sum(np.sin(2*np.pi*f*t + 0.3*np.sin(2*np.pi*0.25*t)) for f in freqs)
    return vol * x * np.minimum(1, np.minimum(t / 0.8, (dur - t) / 0.8))

BPM = 72; beat = 60 / BPM; bar = 4 * beat
# C - G/B - Am - F（ド・ソ・ラ・ファ）
chords = [(48, [60, 64, 67]), (47, [59, 62, 67]), (45, [57, 60, 64]), (41, [57, 60, 65])]
melody = [76, 74, 72, 74, 76, 79, 77, 76]
n_bars = 16
buf = np.zeros(int(n_bars * bar * SR) + 4 * SR)
for b in range(n_bars):
    root, tri = chords[b % 4]
    t0 = b * bar
    add(buf, piano(midi(root), 3.5, 0.22), t0)
    add(buf, pad([midi(n) for n in tri], bar), t0)
    arp = [tri[0], tri[1], tri[2], tri[1] + 12, tri[2], tri[1], tri[0] + 12, tri[2]]
    for i, n in enumerate(arp):  # 8分のアルペジオ
        add(buf, piano(midi(n), 2.0, 0.09), t0 + i * beat / 2)
    if b >= 4 and b % 2 == 0:  # 5小節目から、ゆっくりした旋律
        for i, n in enumerate(melody[:4] if (b // 2) % 2 == 0 else melody[4:]):
            add(buf, piano(midi(n), 2.5, 0.16), t0 + i * beat * 2)
L = int(n_bars * bar * SR)
loop = buf[:L].copy()
tail = buf[L:]
loop[:len(tail)] += tail  # 余韻を頭に重ねて切れ目なくループ
write("bgm.wav", loop)
print("ok", round(L / SR, 1), "s")

# ---- 効果音 ----
rng = np.random.default_rng(3)

# スプーンが床に落ちる「カラン」：金属の高い倍音（少しずつ違う高さ）が素早く減衰。2回はねる
def clink_once(vol):
    t = T(0.5)
    fs = [2350, 3870, 5230, 6890]
    x = sum(np.sin(2*np.pi*f*t) * np.exp(-t * (14 + i * 6)) / (i + 1) for i, f in enumerate(fs))
    x += rng.standard_normal(len(t)) * np.exp(-t / 0.004) * 0.6  # 当たった瞬間の「チッ」
    return vol * x
buf = np.zeros(int(0.8 * SR))
add(buf, clink_once(1.0), 0.0)
add(buf, clink_once(0.45), 0.13)
add(buf, clink_once(0.2), 0.22)
write("clink.wav", buf, 0.8)

# 時計の秒針「カチ」（1秒に1回。1秒でループ）
t = T(0.03)
tick = (rng.standard_normal(len(t)) * 0.5 + np.sin(2*np.pi*3200*t)) * np.exp(-t / 0.004)
buf = np.zeros(SR)
add(buf, tick, 0.0)
write("clock.wav", buf, 0.5)

# 電話のコール音（プルル…×2）
def burst(d):
    t = T(d)
    return (np.sign(np.sin(2*np.pi*16*t)) * 0.5 + 0.5) * (np.sin(2*np.pi*880*t) + 0.6*np.sin(2*np.pi*1320*t)) * np.minimum(1, np.minimum(t / 0.01, (d - t) / 0.01))
buf = np.zeros(int(2.5 * SR))
add(buf, burst(0.9), 0.0)
add(buf, burst(0.9), 1.4)
write("ring.wav", buf, 0.5)
print("sfx ok")
