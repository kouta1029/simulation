"""壊れたコマを自動で直して書き出す。
3D（WebGL）の画面を書き出すと、まれに上の部分が縞のように繰り返されたコマが混ざる（画面がちかちかする原因）。
連番画像で書き出し → 前後のコマと比べて1コマだけ大きく違うものを探す → そのコマだけ1枚ずつ描き直す →
音声と合わせて mp4 にし、音量を YouTube の目安（-14 LUFS・ピーク-1dB）にそろえる。

使い方: python3 scripts/render_clean.py CoinShort out/coin-short-final.mp4
（このクラウド環境では環境変数 REMOTION_BROWSER=/opt/pw-browsers/chromium を指定）
ナレーションのない静かな動画は、音量を上げないよう環境変数 LOUDNORM=off を付ける
（YouTube は大きすぎる音は下げるが、小さい音は上げない。BGMだけの動画を -14 LUFS まで上げるとうるさくなる）
"""
import glob, os, shutil, subprocess, sys
import numpy as np
from PIL import Image

comp, out = sys.argv[1], sys.argv[2]
work = os.path.splitext(out)[0] + "-work"
frames = os.path.join(work, "frames")
common = ["--gl=swangle"]
if os.environ.get("REMOTION_BROWSER"):
    common.append(f"--browser-executable={os.environ['REMOTION_BROWSER']}")

def run(args):
    print("+", " ".join(args), flush=True)
    subprocess.run(args, check=True, stdout=subprocess.DEVNULL)

shutil.rmtree(work, ignore_errors=True)
os.makedirs(work)
run(["npx", "remotion", "bundle", "--out-dir", os.path.join(work, "bundle")])
bundle = os.path.join(work, "bundle")
run(["npx", "remotion", "render", bundle, comp, frames, "--sequence", "--image-format=png", "--concurrency=2", *common])
files = sorted(glob.glob(os.path.join(frames, "*.png")))

def small(f):
    return np.asarray(Image.open(f).convert("L").resize((135, 240))).astype(float)

def striped(a):
    """壊れたコマは上の部分が縦に繰り返されるので、少しずらした自分自身とほぼ一致する"""
    return min(np.abs(a[:-p] - a[p:]).mean() for p in range(20, 90))

def glitches():
    a = [small(f) for f in files]
    d = lambda i, j: np.abs(a[i] - a[j]).mean()
    bad = []
    for i in range(len(a)):
        p, n = max(0, i - 1), min(len(a) - 1, i + 1)
        lonely = 0 < i < len(a) - 1 and d(i, p) > 12 and d(i, n) > 12 and d(p, n) < 6
        if striped(a[i]) < 14 or lonely:
            bad.append(i)
    return bad

for attempt in range(4):
    bad = glitches()
    print("壊れたコマ:", bad, flush=True)
    if not bad:
        break
    for i in bad:
        run(["npx", "remotion", "still", bundle, comp, files[i], f"--frame={i}", "--image-format=png", *common])
else:
    sys.exit("壊れたコマが直りませんでした")

audio = os.path.join(work, "audio.wav")
run(["npx", "remotion", "render", bundle, comp, audio, "--codec=wav", *common])
pattern = os.path.join(frames, os.path.basename(files[0]).rsplit("-", 1)[0] + "-%0" + str(len(os.path.basename(files[0]).rsplit("-", 1)[1]) - 4) + "d.png")
run([
    "ffmpeg", "-y", "-loglevel", "error", "-framerate", "30", "-i", pattern, "-i", audio,
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-preset", "slow",
    *([] if os.environ.get("LOUDNORM") == "off" else ["-af", "loudnorm=I=-14:TP=-1.0:LRA=11"]), "-ar", "48000", "-c:a", "aac", "-b:a", "192k",
    "-shortest", "-movflags", "+faststart", out,
])
shutil.rmtree(work)
print("ok", out)
