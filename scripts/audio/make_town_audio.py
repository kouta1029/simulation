"""権利クリアの完全オリジナルBGM（3ムード）＆専用効果音（6種）をコード合成する。

特徴:
  - 外部音源ゼロ（YouTube Content ID・商用曲分配リスク完全回避）
  - Python標準ライブラリのみで動作（numpyがあれば自動で高速化）
  - 「物悲しいオルゴール × 温かいローファイ・パッド」でチャンネル固有の音像を統一

使い方:
  python3 scripts/audio/make_town_audio.py public/audio/town
"""
from __future__ import annotations

import array
import math
import os
import random
import sys
import wave

SR = 22050  # 標準ライブラリ実行でも高速・十分なローファイ質感（numpy時44100）
try:
    import numpy as np  # type: ignore

    HAS_NUMPY = True
    SR = 44100
except ImportError:
    np = None
    HAS_NUMPY = False

OUT_DIR = sys.argv[1] if len(sys.argv) > 1 else "public/audio/town"
os.makedirs(OUT_DIR, exist_ok=True)


def midi(n: float) -> float:
    return 440.0 * (2.0 ** ((n - 69.0) / 12.0))


def write_wav_mono_to_stereo(path: str, samples: list[float], stereo_delay_ms: float = 14.0) -> None:
    peak = max((abs(x) for x in samples), default=1.0)
    scale = 0.82 / peak if peak > 1e-6 else 1.0
    delay = int((stereo_delay_ms / 1000.0) * SR)
    n = len(samples)
    pcm = array.array("h")
    for i in range(n):
        l = max(-1.0, min(1.0, samples[i] * scale))
        r_raw = samples[i - delay] if i >= delay else 0.0
        r = max(-1.0, min(1.0, r_raw * scale))
        pcm.append(int(l * 32767))
        pcm.append(int(r * 32767))
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def add_note(buf: list[float], start_sec: float, note_samples: list[float]) -> None:
    start = int(start_sec * SR)
    end = min(len(buf), start + len(note_samples))
    for i in range(start, end):
        buf[i] += note_samples[i - start]


def musicbox_note(freq: float, dur: float, vol: float = 0.26) -> list[float]:
    """金属的な倍音と繊細な減衰を持つオルゴール音色"""
    n = int(dur * SR)
    out = [0.0] * n
    two_pi = 2.0 * math.pi
    for i in range(n):
        t = i / SR
        att = min(1.0, t / 0.005)
        dec1 = math.exp(-t / 0.85)
        dec2 = math.exp(-t / 0.28)
        dec3 = math.exp(-t / 0.09)
        s = (
            math.sin(two_pi * freq * t) * dec1
            + 0.34 * math.sin(two_pi * freq * 2.0 * t) * dec2
            + 0.14 * math.sin(two_pi * freq * 3.98 * t) * dec3
        )
        out[i] = vol * att * s
    return out


def warm_pad(freqs: list[float], dur: float, vol: float = 0.055) -> list[float]:
    """柔らかなローファイ・コードパッド（緩やかなビブラート付き）"""
    n = int(dur * SR)
    out = [0.0] * n
    two_pi = 2.0 * math.pi
    for i in range(n):
        t = i / SR
        fade = min(1.0, t / 0.45, max(0.0, (dur - t) / 0.45))
        lfo = 0.003 * math.sin(two_pi * 0.35 * t)
        acc = 0.0
        for f in freqs:
            acc += math.sin(two_pi * f * (1.0 + lfo) * t)
            acc += 0.22 * math.sin(two_pi * (f * 0.5) * t)
        out[i] = vol * fade * acc / max(1, len(freqs))
    return out


def rhodes_chord(freqs: list[float], dur: float, vol: float = 0.14) -> list[float]:
    """温かいエレピ風和音（救済・夕焼け再会シーン用）"""
    n = int(dur * SR)
    out = [0.0] * n
    two_pi = 2.0 * math.pi
    for i in range(n):
        t = i / SR
        att = min(1.0, t / 0.012)
        env = att * (0.28 + 0.72 * math.exp(-t / 1.4)) * min(1.0, max(0.0, (dur - t) / 0.2))
        acc = 0.0
        for f in freqs:
            acc += math.sin(two_pi * f * t) + 0.18 * math.sin(two_pi * f * 2.0 * t) * math.exp(-t / 0.35)
        out[i] = vol * env * acc / max(1, len(freqs))
    return out


def soft_bass(freq: float, dur: float, vol: float = 0.18) -> list[float]:
    n = int(dur * SR)
    out = [0.0] * n
    two_pi = 2.0 * math.pi
    for i in range(n):
        t = i / SR
        env = min(1.0, t / 0.03) * math.exp(-t / 1.8) * min(1.0, max(0.0, (dur - t) / 0.08))
        out[i] = vol * env * math.sin(two_pi * freq * t)
    return out


def add_tape_hiss(buf: list[float], level: float = 0.004, seed: int = 42) -> None:
    """微かなアナログ空気感（ローパス済みホワイトノイズ）"""
    rng = random.Random(seed)
    y = 0.0
    for i in range(len(buf)):
        x = rng.uniform(-1.0, 1.0)
        y += 0.12 * (x - y)
        buf[i] += y * level


def build_melancholy_bgm() -> None:
    """メインテーマ：78 BPM、Fmaj7 - Em7 - Dm7 - Cmaj7 の物悲しいオルゴール×パッド"""
    bpm = 78.0
    beat = 60.0 / bpm
    bar = 4.0 * beat
    bars = 12  # 約36.9秒のシームレスループ
    total_sec = bars * bar
    buf = [0.0] * int(total_sec * SR)

    progression = [
        (41, [53, 57, 60, 64], [72, 76, 79, 76, 72, 74, 72, 69]),  # Fmaj7
        (40, [52, 55, 59, 62], [71, 74, 76, 74, 71, 72, 71, 67]),  # Em7
        (38, [50, 53, 57, 60], [69, 72, 76, 72, 69, 72, 74, 72]),  # Dm7
        (36, [48, 52, 55, 59], [72, 76, 79, 76, 74, 72, 71, 67]),  # Cmaj7
    ]

    for b in range(bars):
        root, pad_notes, arp = progression[b % 4]
        t0 = b * bar
        add_note(buf, t0, warm_pad([midi(m) for m in pad_notes], bar + 0.15, vol=0.14))
        add_note(buf, t0, soft_bass(midi(root), bar * 0.95, vol=0.16))
        for step, note_m in enumerate(arp):
            # 8分音符のオルゴール旋律（少し強弱をつけて人間味を出す）
            v = 0.22 if step % 2 == 0 else 0.15
            if b % 4 == 3 and step == 7:
                v = 0.12
            add_note(buf, t0 + step * (beat * 0.5), musicbox_note(midi(note_m), beat * 1.6, vol=v))

    add_tape_hiss(buf, level=0.0035, seed=7)
    write_wav_mono_to_stereo(os.path.join(OUT_DIR, "bgm_melancholy.wav"), buf, stereo_delay_ms=15.0)


def build_tension_bgm() -> None:
    """切迫・儀式・改名機用：低音ドローン＋時計の秒針パルス＋不穏な単音"""
    bpm = 96.0
    beat = 60.0 / bpm
    bar = 4.0 * beat
    bars = 12  # 30秒ループ
    total_sec = bars * bar
    buf = [0.0] * int(total_sec * SR)
    two_pi = 2.0 * math.pi

    # 低音ドローン（D2 + A2 の揺らぎ）
    f1, f2 = midi(38), midi(45)
    for i in range(len(buf)):
        t = i / SR
        swell = 0.65 + 0.35 * math.sin(two_pi * 0.2 * t)
        buf[i] += 0.13 * swell * (math.sin(two_pi * f1 * t) + 0.45 * math.sin(two_pi * f2 * t))

    # 時計の秒針パルス＆ミニマルピアノ単音
    rng = random.Random(99)
    pulse_notes = [62, 65, 64, 62, 69, 67, 65, 64]
    for b in range(bars):
        t0 = b * bar
        for step in range(4):
            # 秒針のチック音
            tick_n = int(0.035 * SR)
            tick = [
                (0.20 if step == 0 else 0.11)
                * rng.uniform(-1.0, 1.0)
                * math.exp(-(k / SR) / 0.006)
                for k in range(tick_n)
            ]
            add_note(buf, t0 + step * beat, tick)
        note_m = pulse_notes[b % len(pulse_notes)]
        add_note(buf, t0, musicbox_note(midi(note_m), bar * 0.85, vol=0.18))

    write_wav_mono_to_stereo(os.path.join(OUT_DIR, "bgm_tension.wav"), buf, stereo_delay_ms=10.0)


def build_warm_bgm() -> None:
    """第2転・夕焼け再会用：同じモチーフを温かく長調寄りに開くエレピ＋オルゴール"""
    bpm = 78.0
    beat = 60.0 / bpm
    bar = 4.0 * beat
    bars = 8  # 約24.6秒ループ
    total_sec = bars * bar
    buf = [0.0] * int(total_sec * SR)

    progression = [
        (48, [60, 64, 67, 71], [76, 79, 84, 79]),  # Cmaj7
        (43, [55, 59, 62, 67], [74, 79, 83, 79]),  # G6
        (45, [57, 60, 64, 67], [76, 79, 81, 79]),  # Am7
        (41, [53, 57, 60, 64], [72, 76, 79, 84]),  # Fmaj7
    ]

    for b in range(bars):
        root, chord_m, top_m = progression[b % 4]
        t0 = b * bar
        add_note(buf, t0, rhodes_chord([midi(m) for m in chord_m], bar + 0.1, vol=0.26))
        add_note(buf, t0, warm_pad([midi(m) for m in chord_m], bar + 0.15, vol=0.11))
        add_note(buf, t0, soft_bass(midi(root), bar * 0.95, vol=0.17))
        for step, nm in enumerate(top_m):
            add_note(buf, t0 + step * beat, musicbox_note(midi(nm), beat * 1.8, vol=0.17))

    add_tape_hiss(buf, level=0.0025, seed=19)
    write_wav_mono_to_stereo(os.path.join(OUT_DIR, "bgm_warm.wav"), buf, stereo_delay_ms=16.0)


def build_sfx() -> None:
    two_pi = 2.0 * math.pi

    # 1. lantern_bell: 案内人ノア登場時の静かな鐘（チャンネルのサウンドロゴ）
    dur = 1.8
    n = int(dur * SR)
    f0 = midi(76)  # E5
    bell = [
        (
            0.55 * math.sin(two_pi * f0 * (i / SR)) * math.exp(-(i / SR) / 0.65)
            + 0.30 * math.sin(two_pi * f0 * 2.0 * (i / SR)) * math.exp(-(i / SR) / 0.35)
            + 0.15 * math.sin(two_pi * f0 * 3.01 * (i / SR)) * math.exp(-(i / SR) / 0.18)
        )
        * min(1.0, (i / SR) / 0.008)
        for i in range(n)
    ]
    write_wav_mono_to_stereo(os.path.join(OUT_DIR, "lantern_bell.wav"), bell, stereo_delay_ms=12.0)

    # 2. alarm_buzz: 共通文字ルール違反の赤い警告ブザー（2連パルス）
    dur = 0.75
    n = int(dur * SR)
    buzz = [0.0] * n
    for i in range(n):
        t = i / SR
        gate = 1.0 if (0.0 <= t < 0.28 or 0.36 <= t < 0.66) else 0.0
        s = math.sin(two_pi * 340.0 * t) + 0.55 * math.sin(two_pi * 510.0 * t) + 0.35 * math.sin(two_pi * 680.0 * t)
        buzz[i] = 0.45 * gate * math.tanh(s * 1.4)
    write_wav_mono_to_stereo(os.path.join(OUT_DIR, "alarm_buzz.wav"), buzz, stereo_delay_ms=4.0)

    # 3. chime_gold: 共通文字0・金色バッジ点灯の澄んだ和音チャイム
    dur = 1.5
    n = int(dur * SR)
    chime = [0.0] * n
    for idx, nm in enumerate([72, 76, 79, 84]):
        add_note(chime, idx * 0.075, musicbox_note(midi(nm), 1.2, vol=0.32))
    write_wav_mono_to_stereo(os.path.join(OUT_DIR, "chime_gold.wav"), chime, stereo_delay_ms=14.0)

    # 4. paper_slide: 折り紙メモが木のベンチを滑る乾いた紙音
    dur = 0.42
    n = int(dur * SR)
    rng = random.Random(101)
    paper = [0.0] * n
    prev = 0.0
    for i in range(n):
        t = i / SR
        x = rng.uniform(-1.0, 1.0)
        hp = x - 0.82 * prev
        prev = x
        env = math.sin(math.pi * t / dur) ** 1.4
        paper[i] = 0.5 * env * hp
    write_wav_mono_to_stereo(os.path.join(OUT_DIR, "paper_slide.wav"), paper, stereo_delay_ms=5.0)

    # 5. button_press: 改名機の重いスイッチ音（カチッ＋低い電子確認音）
    dur = 0.45
    n = int(dur * SR)
    rng = random.Random(202)
    btn = [0.0] * n
    for i in range(n):
        t = i / SR
        click = rng.uniform(-1.0, 1.0) * math.exp(-t / 0.012) * 0.65
        tone = math.sin(two_pi * 220.0 * t) * math.exp(-t / 0.14) * 0.55
        btn[i] = click + tone
    write_wav_mono_to_stereo(os.path.join(OUT_DIR, "button_press.wav"), btn, stereo_delay_ms=4.0)

    # 6. flash_whoosh: 深夜0時の記憶消去・白フラッシュ音（上昇スウィープ＋鐘余韻）
    dur = 1.4
    n = int(dur * SR)
    rng = random.Random(303)
    whoosh = [0.0] * n
    y = 0.0
    for i in range(n):
        t = i / SR
        p = t / dur
        alpha = 0.02 + 0.42 * (p ** 2)
        y += alpha * (rng.uniform(-1.0, 1.0) - y)
        env = math.sin(math.pi * p) ** 1.6
        gong = 0.35 * math.sin(two_pi * midi(60) * t) * math.exp(-t / 0.55)
        whoosh[i] = 0.65 * env * y + gong
    write_wav_mono_to_stereo(os.path.join(OUT_DIR, "flash_whoosh.wav"), whoosh, stereo_delay_ms=11.0)


if __name__ == "__main__":
    print(f"Synthesizing town audio assets to {OUT_DIR} (SR={SR}, numpy={HAS_NUMPY})...")
    build_melancholy_bgm()
    build_tension_bgm()
    build_warm_bgm()
    build_sfx()
    print("Generated 3 BGM tracks + 6 SFX files successfully.")
