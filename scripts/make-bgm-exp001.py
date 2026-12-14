#!/usr/bin/env python3
"""EXP-001 用の BGM を合成する（外部素材なし・著作権フリー）。

静かな SF アンビエント：パッド＋低音＋アルペジオ。動画の章に合わせて強弱と和音を変える。
使い方: python3 scripts/make-bgm-exp001.py [長さ秒] [出力]
"""
import sys
import wave

import numpy as np

SR = 48000
DUR = float(sys.argv[1]) if len(sys.argv) > 1 else 384.5
OUT = sys.argv[2] if len(sys.argv) > 2 else "public/music/exp001-bgm.wav"
BPM = 90
BEAT = 60 / BPM
CHORD_LEN = BEAT * 12  # 3小節 = 8秒

rng = np.random.default_rng(7)
N = int(DUR * SR) + SR * 4
L = np.zeros(N)
R = np.zeros(N)


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


# 章ごとの設定（開始秒, 強さ, 和音進行, 刻み）
#  A: Dm9 → B♭maj7 → Fadd9 → Csus2（落ち着いた観測）
#  B: Dm → E♭ → B♭ → A（不穏・止まっていく街）
PROG_A = [[50, 53, 57, 64], [46, 50, 53, 57], [41, 48, 55, 57], [48, 50, 55, 62]]
PROG_B = [[50, 53, 57, 62], [51, 55, 58, 63], [46, 50, 53, 58], [45, 49, 52, 57]]
SECTIONS = [
    (0.0, 0.45, PROG_B, 0.0),  # 冒頭：止まった街の予告
    (18.7, 0.65, PROG_A, 0.0),  # タイトル
    (29.7, 0.55, PROG_A, 0.0),  # 設定・現実との比較・基準
    (108.3, 0.7, PROG_A, 0.3),  # 予約・比較
    (184.7, 0.9, PROG_B, 1.0),  # グリッドロック
    (256.3, 0.7, PROG_A, 0.4),  # 通信の遅れ・A/B
    (336.2, 0.35, PROG_A, 0.0),  # 結論・限界・次回
]


def section_at(t):
    s = SECTIONS[0]
    for x in SECTIONS:
        if t >= x[0]:
            s = x
    return s


def smooth_param(idx):
    """章の切り替わりで 2 秒かけて滑らかに変わる値（サンプルごと）"""
    t = np.arange(N) / SR
    v = np.zeros(N)
    for i, s in enumerate(SECTIONS):
        start = s[0]
        end = SECTIONS[i + 1][0] if i + 1 < len(SECTIONS) else DUR + 10
        v[(t >= start) & (t < end)] = s[idx]
    k = int(2.0 * SR)
    ker = np.ones(k) / k
    return np.convolve(v, ker, mode="same")


intensity = smooth_param(1)
ticks = smooth_param(3)


def add(buf_l, buf_r, start, sig, pan=0.0):
    i0 = int(start * SR)
    if i0 >= N:
        return
    sig = sig[: N - i0]
    gl = np.cos((pan + 1) * np.pi / 4)
    gr = np.sin((pan + 1) * np.pi / 4)
    buf_l[i0 : i0 + len(sig)] += sig * gl
    buf_r[i0 : i0 + len(sig)] += sig * gr


# ---- パッド（和音ごとに重ねて、前後をクロスフェード）
t_chord = 0.0
ci = 0
while t_chord < DUR:
    sec = section_at(t_chord + 0.1)
    notes = sec[2][ci % 4]
    seg = CHORD_LEN + 3.0
    n = int(seg * SR)
    tt = np.arange(n) / SR
    env = np.minimum(1, tt / 2.5) * np.clip((seg - tt) / 3.0, 0, 1)
    sig_l = np.zeros(n)
    sig_r = np.zeros(n)
    for j, m in enumerate(notes):
        f = hz(m)
        for d, side in ((-5, 0), (5, 1)):
            fd = f * 2 ** (d / 1200)
            ph = rng.uniform(0, 2 * np.pi)
            s = np.zeros(n)
            for h in range(1, 7):
                if fd * h > 3000:
                    break
                s += np.sin(2 * np.pi * fd * h * tt + ph * h) / (h**1.6)
            lfo = 0.8 + 0.2 * np.sin(2 * np.pi * (0.07 + 0.02 * j) * tt + j)
            if side == 0:
                sig_l += s * lfo
            else:
                sig_r += s * lfo
    amp = 0.055
    add(L, R, t_chord, sig_l * env * amp, -1)
    add(L, R, t_chord, sig_r * env * amp, 1)

    # 低音（ルートの1オクターブ下、柔らかいサイン）
    root = hz(notes[0] - 12)
    bass = np.sin(2 * np.pi * root * tt) + 0.3 * np.sin(2 * np.pi * root * 2 * tt)
    add(L, R, t_chord, bass * env * 0.09, 0)

    t_chord += CHORD_LEN
    ci += 1

# ---- アルペジオ（8分音符のプラック、強さで音量と密度が変わる）
pattern = [0, 2, 1, 3, 2, 1, 3, 2]
step = BEAT / 2
k = 0
t = 0.0
while t < DUR:
    i = int(t * SR)
    inten = intensity[min(i, N - 1)]
    sec = section_at(t)
    notes = sec[2][int(t // CHORD_LEN) % 4]
    play = inten > 0.5 or (k % 2 == 0 and inten > 0.3)
    if play:
        m = notes[pattern[k % 8]] + 12
        f = hz(m)
        n = int(1.2 * SR)
        tt = np.arange(n) / SR
        e = np.exp(-tt / 0.35) * np.minimum(1, tt / 0.004)
        s = (np.sin(2 * np.pi * f * tt) + 0.25 * np.sin(2 * np.pi * 2 * f * tt) * np.exp(-tt / 0.1)) * e
        acc = 1.0 if k % 4 == 0 else 0.7
        add(L, R, t, s * 0.06 * acc * inten, 0.5 * np.sin(k * 0.7))
    k += 1
    t += step

# ---- 心拍のような低いパルス（4分音符）
t = 0.0
while t < DUR:
    i = int(t * SR)
    inten = intensity[min(i, N - 1)]
    n = int(0.5 * SR)
    tt = np.arange(n) / SR
    f = 55 * np.exp(-tt / 0.08) + 42
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) * np.exp(-tt / 0.12)
    add(L, R, t, s * 0.10 * max(0, inten - 0.4), 0)
    t += BEAT

# ---- 刻み（16分のチック音、グリッドロックの章で強く）
t = 0.0
k = 0
while t < DUR:
    i = int(t * SR)
    g = ticks[min(i, N - 1)]
    if g > 0.02:
        n = int(0.05 * SR)
        tt = np.arange(n) / SR
        noise = rng.standard_normal(n)
        noise = np.diff(noise, prepend=0)  # 高域寄りに
        s = noise * np.exp(-tt / 0.008)
        acc = 1.0 if k % 4 == 2 else 0.45
        add(L, R, t, s * 0.012 * g * acc, 0.6 if k % 2 else -0.6)
    k += 1
    t += BEAT / 4


# ---- 簡易リバーブ（減衰ノイズとの畳み込み、ブロックごと）
def reverb(x, seconds=3.2, mix=0.35, seed=1):
    r = np.random.default_rng(seed)
    n = int(seconds * SR)
    tt = np.arange(n) / SR
    ir = r.standard_normal(n) * np.exp(-tt / (seconds / 6.9))
    ir[: int(0.02 * SR)] = 0
    ir /= np.sqrt(np.sum(ir**2))
    block = 1 << 18
    fft_n = 1 << int(np.ceil(np.log2(block + n)))
    IR = np.fft.rfft(ir, fft_n)
    y = np.zeros(len(x) + n)
    for s0 in range(0, len(x), block):
        seg = x[s0 : s0 + block]
        Y = np.fft.irfft(np.fft.rfft(seg, fft_n) * IR, fft_n)[: len(seg) + n]
        y[s0 : s0 + len(Y)] += Y
    return x * (1 - mix) + y[: len(x)] * mix * 0.9


L = reverb(L, seed=1)
R = reverb(R, seed=2)

# ---- 仕上げ：長さを合わせ、頭と終わりをフェード、音量を揃える
n_out = int(DUR * SR)
L, R = L[:n_out], R[:n_out]
tt = np.arange(n_out) / SR
fade = np.minimum(1, tt / 1.5) * np.clip((DUR - tt) / 6.0, 0, 1)
L *= fade
R *= fade
peak = max(np.max(np.abs(L)), np.max(np.abs(R)))
gain = 0.89 / peak
st = np.stack([L * gain, R * gain], axis=1)
pcm = (np.clip(st, -1, 1) * 32767).astype("<i2")
with wave.open(OUT, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
rms = np.sqrt(np.mean(st**2))
print(f"{OUT}: {DUR:.1f}s, RMS {20*np.log10(rms):.1f} dBFS")
