"""「もしも〜」シリーズのBGMと効果音をコードで合成する（外部素材なし・権利上の制約なし）。
使い方: python3 scripts/audio/make_moshimo_audio.py public/audio/moshimo
"""
import sys, os, wave
import numpy as np

SR = 44100
out = sys.argv[1]
os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(11)

def write(name, x, peak=0.8):
    x = x / max(1e-9, np.abs(x).max()) * peak
    if x.ndim == 1:
        x = np.stack([x, x], 1)
    with wave.open(os.path.join(out, name), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())

def T(dur): return np.arange(int(dur * SR)) / SR
def midi(n): return 440 * 2 ** ((n - 69) / 12)
def add(buf, x, at):
    i = int(at * SR); j = min(len(buf), i + len(x))
    if i < len(buf): buf[i:j] += x[: j - i]

def marimba(f, dur=0.35, vol=0.3):
    t = T(dur)
    x = np.sin(2*np.pi*f*t) + 0.25*np.sin(2*np.pi*4*f*t)*np.exp(-t/0.02)
    return vol * x * np.exp(-t/0.12) * np.minimum(1, t/0.002)

def bass(f, dur, vol=0.35):
    t = T(dur)
    return vol * (np.sin(2*np.pi*f*t) + 0.2*np.sin(2*np.pi*2*f*t)) * np.exp(-t/0.3) * np.minimum(1, (dur - t)/0.02)

def kick(vol=0.5):
    t = T(0.2); f = 48 + 80*np.exp(-t/0.025)
    return vol * np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-t/0.08)

def snap(vol=0.12):
    t = T(0.08)
    return vol * rng.standard_normal(len(t)) * np.exp(-t/0.018)

# ---- BGM：軽くてとぼけた雰囲気。120BPM、F-Dm-B♭-C、16小節（32秒）でループ ----
BPM = 120; beat = 60 / BPM; bar = 4 * beat
chords = [(53, [65, 69, 72]), (50, [62, 65, 69]), (46, [58, 62, 65]), (48, [60, 64, 67])]
melody = [77, None, 76, 77, None, 72, None, 74, 76, None, 74, 72, None, 69, None, None]
n_bars = 16
buf = np.zeros(int(n_bars * bar * SR) + SR)
for b in range(n_bars):
    root, tri = chords[b % 4]
    t0 = b * bar
    for i in range(4):
        add(buf, kick() if i % 2 == 0 else snap(), t0 + i * beat)
        add(buf, bass(midi(root - 12 + (7 if i == 2 else 0)), beat * 0.9), t0 + i * beat)
    for i in range(8):  # 8分の伴奏
        add(buf, marimba(midi(tri[i % 3]), vol=0.1), t0 + i * beat / 2 + beat / 4)
    if b >= 4:  # 5小節目からメロディ
        for i, n in enumerate(melody[(b % 2) * 8:(b % 2) * 8 + 8]):
            if n is not None:
                add(buf, marimba(midi(n + (0 if b < 12 else 2 if (b % 4) == 3 else 0)), 0.4, 0.22), t0 + i * beat / 2)
L = int(n_bars * bar * SR)
loop = buf[:L].copy()
tail = buf[L:L + int(0.5*SR)]
loop[:len(tail)] += tail  # 余韻を頭に重ねて切れ目なくループ
write("bgm.wav", loop, 0.7)

# ---- 効果音 ----
t = T(0.12)  # 吹き出しのポン
f = 600 + 900 * (t / 0.12)
write("pop.wav", np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-t/0.04))

t = T(0.6)  # ハンコのドン
thud = np.sin(2*np.pi*np.cumsum(55 + 140*np.exp(-t/0.03))/SR) * np.exp(-t/0.18)
noise = rng.standard_normal(len(t)) * np.exp(-t/0.03) * 0.5
write("stamp.wav", thud + noise, 0.9)

t = T(0.45)  # 時間が飛ぶシュッ
n = rng.standard_normal(len(t))
k = np.convolve(n, np.ones(6)/6, "same")
write("swoosh.wav", (n - k) * np.sin(np.pi * t / 0.45) ** 2, 0.6)

t = T(0.09)  # 選択肢カードのコン
write("tick.wav", (np.sin(2*np.pi*1320*t) + 0.5*np.sin(2*np.pi*1980*t)) * np.exp(-t/0.025), 0.6)
print("ok")
